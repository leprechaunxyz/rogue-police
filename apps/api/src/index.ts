export interface WorkerEnv {
  APP_ORIGIN?: string;
  DB?: unknown;
  COINGECKO_API_KEY?: string;
}

const json = (body: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...headers,
    },
  });

function corsHeaders(request: Request, env: WorkerEnv): HeadersInit {
  const origin = request.headers.get("Origin");
  const allowed = env.APP_ORIGIN ?? "http://localhost:3000";
  if (!origin || origin !== allowed) return { vary: "Origin" };
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "Content-Type,Authorization",
    "access-control-max-age": "600",
    vary: "Origin",
  };
}

const worker = {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (url.pathname === "/api/v2/health" && request.method === "GET") {
      return json(
        {
          ok: true,
          service: "rogue-police-api",
          apiVersion: "v2",
          databaseConfigured: Boolean(env.DB),
          coinGeckoConfigured: Boolean(env.COINGECKO_API_KEY),
          externalDataProvider: "CoinGecko",
        },
        200,
        cors,
      );
    }

    return json(
      { error: { code: "NOT_FOUND", message: "API route not found." } },
      404,
      cors,
    );
  },
};

export default worker;
