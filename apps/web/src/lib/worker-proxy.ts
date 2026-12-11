const WORKER_ORIGIN = (process.env.ROGUE_POLICE_API_URL ?? "https://rogue-police-api.leprechaunxyz.workers.dev").replace(/\/$/, "");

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
  // Preserve Cloudflare's trusted ingress client IP for the same-zone API Worker.
  // The API hashes this value for session-bootstrap abuse controls; raw IPs are not stored.
  const clientIp = request.headers.get("CF-Connecting-IP");
  if (clientIp) headers.set("x-real-ip", clientIp);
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
        ...(upstream.headers.get("Retry-After") ? { "Retry-After": upstream.headers.get("Retry-After") as string } : {}),
      },
    });
  } catch {
    return jsonError("The investigation service is temporarily unavailable. Please retry.", 502);
  }
}
