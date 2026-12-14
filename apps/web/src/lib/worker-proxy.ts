import { getCloudflareContext } from "@opennextjs/cloudflare";

export function resolveWorkerOrigin(environment: {
  apiUrl?: string;
  vercelEnv?: string;
}): string {
  // Vercel Preview deployments must route to the isolated Preview API,
  // never canonical staging or production. A branch-scoped URL takes precedence.
  const fallback = environment.vercelEnv === "preview"
    ? "https://coinbundlecap-staging-integration-rogue-police-api-staging.leprechaunxyz.workers.dev"
    : "https://rogue-police-api.leprechaunxyz.workers.dev";
  return (environment.apiUrl?.trim() || fallback).replace(/\/+$/, "");
}

const WORKER_ORIGIN = resolveWorkerOrigin({
  apiUrl: process.env.ROGUE_POLICE_API_URL,
  vercelEnv: process.env.VERCEL_ENV,
});

async function getProxySecret(): Promise<string | undefined> {
  try {
    const context = getCloudflareContext();
    const secret = (context.env as unknown as { ROGUE_POLICE_PROXY_SECRET?: string }).ROGUE_POLICE_PROXY_SECRET;
    if (secret) return secret;
  } catch {
    // Local Node.js tests and development can use the matching .env value.
  }
  return process.env.ROGUE_POLICE_PROXY_SECRET;
}

async function signProxyRequest(
  secret: string,
  timestamp: string,
  method: string,
  path: string,
  clientIp: string,
  body: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const payload = [timestamp, method, path, clientIp, body].join("\n");
  const signature = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)),
  );
  let binary = "";
  for (const byte of signature) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function proxyWorker(
  request: Request,
  path: string,
  options: { requiresSession?: boolean; method?: "GET" | "POST" } = {},
): Promise<Response> {
  const method = options.method ?? "GET";
  const headers = new Headers({ Accept: "application/json" });
  // Cloudflare overwrites CF-Connecting-IP on worker-to-worker fetches. Forward
  // the ingress IP with a short-lived HMAC so the API can authenticate the proxy.
  const clientIp = request.headers.get("CF-Connecting-IP")?.trim();
  const sessionCookie = (request.headers.get("Cookie") ?? "")
    .split(";").map((part) => part.trim())
    .find((part) => /^rp_session=[A-Za-z0-9_-]{40,50}$/.test(part));
  if (options.requiresSession && !sessionCookie) {
    return jsonError("Secure browser session missing or expired. Refresh and try again.", 401);
  }
  if (sessionCookie) headers.set("Cookie", sessionCookie);

  let body: string | undefined;
  if (method === "POST") {
    const contentType = request.headers.get("Content-Type") ?? "";
    if (!contentType.toLowerCase().includes("application/json")) {
      return jsonError("Content-Type must be application/json.", 415);
    }
    body = await request.text();
    if (body.length > 16_384) return jsonError("Request body is too large.", 413);
    headers.set("Content-Type", "application/json");
  }

  if (clientIp) {
    const secret = await getProxySecret();
    if (secret) {
      const timestamp = String(Math.floor(Date.now() / 1000));
      const signature = await signProxyRequest(secret, timestamp, method, path, clientIp, body ?? "");
      headers.set("x-real-ip", clientIp);
      headers.set("x-rogue-proxy-timestamp", timestamp);
      headers.set("x-rogue-proxy-signature", signature);
    }
  }

  try {
    const upstream = await fetch(WORKER_ORIGIN + path, {
      method,
      headers,
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(45_000),
    });
    const responseBody = await upstream.text();
    return new Response(responseBody, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("Content-Type") ?? "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        ...(upstream.headers.get("Set-Cookie") ? { "Set-Cookie": upstream.headers.get("Set-Cookie") as string } : {}),
        ...(upstream.headers.get("Retry-After") ? { "Retry-After": upstream.headers.get("Retry-After") as string } : {}),
      },
    });
  } catch {
    return jsonError("The investigation service is temporarily unavailable. Please retry.", 502);
  }
}
