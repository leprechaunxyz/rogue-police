const WORKER_ORIGIN = (process.env.ROGUE_POLICE_API_URL ?? "https://rogue-police-api.leprechaunxyz.workers.dev").replace(/\/$/, "");

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function proxyWorker(
  request: Request,
  path: string,
  options: { requiresClient?: boolean; method?: "GET" | "POST" } = {},
): Promise<Response> {
  const method = options.method ?? "GET";
  const headers = new Headers({ Accept: "application/json" });
  if (options.requiresClient) {
    const client = request.headers.get("X-RP-Client") ?? "";
    if (!/^[a-zA-Z0-9-]{20,80}$/.test(client)) {
      return jsonError("Client session missing or invalid. Refresh and try again.", 400);
    }
    headers.set("X-RP-Client", client);
  }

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
      },
    });
  } catch {
    return jsonError("The investigation service is temporarily unavailable. Please retry.", 502);
  }
}
