import { CoinGeckoClient } from "./coingecko";
import { investigateToken, isValidSolanaMint } from "./investigation-service";
import { enforceScanRateLimit } from "./rate-limit";
import { getInvestigationCase, getTokenHistory, getWalletGraph, listInvestigationCases, type D1Database } from "./storage";
import { investigateWallet, isValidSolanaWallet } from "./wallet-investigation-service";

export interface WorkerEnv {
  APP_ORIGIN?: string;
  DB?: D1Database;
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
    "access-control-allow-headers": "Content-Type,Authorization,X-RP-Client",
    "access-control-max-age": "600",
    vary: "Origin",
  };
}

async function databaseHealth(db?: D1Database): Promise<boolean> {
  if (!db) return false;
  try {
    const result = await db.prepare("SELECT 1 AS ok").first<{ ok: number }>();
    return result?.ok === 1;
  } catch {
    return false;
  }
}

const worker = {
  async scheduled(_controller: unknown, env: WorkerEnv): Promise<void> {
    if (!env.DB) return;
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    await env.DB.prepare("DELETE FROM api_rate_limits WHERE window_start < ?").bind(cutoff).run();
  },

  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (url.pathname === "/api/v2/health" && request.method === "GET") {
      const databaseReachable = await databaseHealth(env.DB);
      return json(
        {
          ok: databaseReachable,
          service: "rogue-police-api",
          apiVersion: "v2",
          databaseConfigured: Boolean(env.DB),
          databaseReachable,
          coinGeckoConfigured: Boolean(env.COINGECKO_API_KEY),
          externalDataProvider: "CoinGecko",
        },
        databaseReachable ? 200 : 503,
        cors,
      );
    }

    const walletGraphPrefix = "/api/v2/graph/wallet/";
    const graphWalletAddress = url.pathname.startsWith(walletGraphPrefix)
      ? url.pathname.slice(walletGraphPrefix.length)
      : "";
    if (graphWalletAddress && request.method === "GET") {
      if (!env.DB) {
        return json({ error: { code: "DATABASE_UNAVAILABLE", message: "Investigation storage is not configured." } }, 503, cors);
      }
      const clientId = request.headers.get("X-RP-Client") ?? "";
      if (!/^[a-zA-Z0-9-]{20,80}$/.test(clientId)) {
        return json({ error: { code: "INVALID_CLIENT", message: "Client session missing or invalid." } }, 400, cors);
      }
      if (!isValidSolanaWallet(graphWalletAddress)) {
        return json({ error: { code: "INVALID_WALLET", message: "Enter a valid Solana wallet address." } }, 400, cors);
      }
      const requestedLimit = Number(url.searchParams.get("limit") ?? 50);
      const limit = Number.isFinite(requestedLimit) ? Math.min(200, Math.max(1, Math.floor(requestedLimit))) : 50;
      try {
        const result = await getWalletGraph(env.DB, graphWalletAddress, clientId, limit);
        return json({ result }, 200, cors);
      } catch {
        return json({ error: { code: "WALLET_GRAPH_UNAVAILABLE", message: "Wallet graph could not be loaded." } }, 500, cors);
      }
    }

    const tokenHistoryPrefix = "/api/v2/history/token/";
    const historyMint = url.pathname.startsWith(tokenHistoryPrefix)
      ? url.pathname.slice(tokenHistoryPrefix.length)
      : "";
    if (historyMint && request.method === "GET") {
      if (!env.DB) {
        return json({ error: { code: "DATABASE_UNAVAILABLE", message: "Investigation storage is not configured." } }, 503, cors);
      }
      const clientId = request.headers.get("X-RP-Client") ?? "";
      if (!/^[a-zA-Z0-9-]{20,80}$/.test(clientId)) {
        return json({ error: { code: "INVALID_CLIENT", message: "Client session missing or invalid." } }, 400, cors);
      }
      if (!isValidSolanaMint(historyMint)) {
        return json({ error: { code: "INVALID_MINT", message: "Enter a valid Solana mint address." } }, 400, cors);
      }
      const requestedLimit = Number(url.searchParams.get("limit") ?? 20);
      const limit = Number.isFinite(requestedLimit) ? Math.min(100, Math.max(1, Math.floor(requestedLimit))) : 20;
      try {
        const result = await getTokenHistory(env.DB, historyMint, clientId, limit);
        return json({ result }, 200, cors);
      } catch {
        return json({ error: { code: "TOKEN_HISTORY_UNAVAILABLE", message: "Token investigation history could not be loaded." } }, 500, cors);
      }
    }

    if (url.pathname === "/api/v2/history" && request.method === "GET") {
      if (!env.DB) {
        return json({ error: { code: "DATABASE_UNAVAILABLE", message: "Investigation storage is not configured." } }, 503, cors);
      }
      const clientId = request.headers.get("X-RP-Client") ?? "";
      if (!/^[a-zA-Z0-9-]{20,80}$/.test(clientId)) {
        return json({ error: { code: "INVALID_CLIENT", message: "Client session missing or invalid." } }, 400, cors);
      }
      const requestedLimit = Number(url.searchParams.get("limit") ?? 20);
      const limit = Number.isFinite(requestedLimit) ? Math.min(100, Math.max(1, Math.floor(requestedLimit))) : 20;
      try {
        const items = await listInvestigationCases(env.DB, clientId, limit);
        return json({ items }, 200, cors);
      } catch {
        return json({ error: { code: "HISTORY_UNAVAILABLE", message: "Investigation history could not be loaded." } }, 500, cors);
      }
    }

    const investigationPrefix = "/api/v2/investigations/";
    const investigationId = url.pathname.startsWith(investigationPrefix)
      ? url.pathname.slice(investigationPrefix.length)
      : "";
    if (investigationId && /^[a-zA-Z0-9-]{1,80}$/.test(investigationId) && request.method === "GET") {
      if (!env.DB) {
        return json({ error: { code: "DATABASE_UNAVAILABLE", message: "Investigation storage is not configured." } }, 503, cors);
      }
      const clientId = request.headers.get("X-RP-Client") ?? "";
      if (!/^[a-zA-Z0-9-]{20,80}$/.test(clientId)) {
        return json({ error: { code: "INVALID_CLIENT", message: "Client session missing or invalid." } }, 400, cors);
      }
      try {
        const result = await getInvestigationCase(env.DB, investigationId);
        const owned = result?.auditEvents.some((event) => event.actor_id === clientId) ?? false;
        if (!result || !owned) {
          return json({ error: { code: "NOT_FOUND", message: "Investigation not found." } }, 404, cors);
        }
        return json({ result }, 200, cors);
      } catch {
        return json({ error: { code: "INVESTIGATION_UNAVAILABLE", message: "Investigation could not be loaded." } }, 500, cors);
      }
    }

    if (url.pathname === "/api/v2/investigations/token" && request.method === "POST") {
      if (!env.DB) {
        return json({ error: { code: "DATABASE_UNAVAILABLE", message: "Investigation storage is not configured." } }, 503, cors);
      }

      const clientId = request.headers.get("X-RP-Client") ?? "";
      if (!/^[a-zA-Z0-9-]{20,80}$/.test(clientId)) {
        return json({ error: { code: "INVALID_CLIENT", message: "Client session missing or invalid." } }, 400, cors);
      }

      const contentType = request.headers.get("Content-Type") ?? "";
      if (!contentType.toLowerCase().includes("application/json")) {
        return json({ error: { code: "UNSUPPORTED_MEDIA_TYPE", message: "Content-Type must be application/json." } }, 415, cors);
      }

      const rawBody = await request.text();
      if (rawBody.length > 16_384) {
        return json({ error: { code: "BODY_TOO_LARGE", message: "Request body is too large." } }, 413, cors);
      }

      let body: unknown;
      try {
        body = JSON.parse(rawBody);
      } catch {
        return json({ error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } }, 400, cors);
      }

      const mint = typeof (body as Record<string, unknown>)?.mint === "string"
        ? (body as Record<string, string>).mint.trim()
        : "";
      if (!isValidSolanaMint(mint)) {
        return json({ error: { code: "INVALID_MINT", message: "Enter a valid Solana mint address." } }, 400, cors);
      }

      if (!env.COINGECKO_API_KEY) {
        return json({ error: { code: "PROVIDER_NOT_CONFIGURED", message: "CoinGecko credentials are not configured." } }, 503, cors);
      }

      try {
        const rateLimit = await enforceScanRateLimit(
          env.DB,
          clientId,
          request.headers.get("CF-Connecting-IP"),
        );
        if (!rateLimit.allowed) {
          return json(
            { error: { code: "RATE_LIMITED", message: "Investigation request limit reached. Try again shortly." } },
            429,
            { ...cors, "retry-after": String(rateLimit.retryAfterSeconds) },
          );
        }
      } catch {
        return json({ error: { code: "RATE_LIMIT_UNAVAILABLE", message: "Request quota could not be verified; no investigation was started." } }, 503, cors);
      }

      try {
        const client = new CoinGeckoClient({ apiKey: env.COINGECKO_API_KEY });
        const result = await investigateToken(env.DB, client, mint, clientId);
        return json({ result }, 200, cors);
      } catch {
        return json({ error: { code: "INVESTIGATION_FAILED", message: "The investigation could not be persisted. No verdict was produced." } }, 500, cors);
      }
    }

    if (url.pathname === "/api/v2/investigations/wallet" && request.method === "POST") {
      if (!env.DB) {
        return json({ error: { code: "DATABASE_UNAVAILABLE", message: "Investigation storage is not configured." } }, 503, cors);
      }
      const clientId = request.headers.get("X-RP-Client") ?? "";
      if (!/^[a-zA-Z0-9-]{20,80}$/.test(clientId)) {
        return json({ error: { code: "INVALID_CLIENT", message: "Client session missing or invalid." } }, 400, cors);
      }
      const contentType = request.headers.get("Content-Type") ?? "";
      if (!contentType.toLowerCase().includes("application/json")) {
        return json({ error: { code: "UNSUPPORTED_MEDIA_TYPE", message: "Content-Type must be application/json." } }, 415, cors);
      }
      const rawBody = await request.text();
      if (rawBody.length > 16_384) {
        return json({ error: { code: "BODY_TOO_LARGE", message: "Request body is too large." } }, 413, cors);
      }
      let body: unknown;
      try {
        body = JSON.parse(rawBody);
      } catch {
        return json({ error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } }, 400, cors);
      }
      const address = typeof (body as Record<string, unknown>)?.address === "string"
        ? (body as Record<string, string>).address.trim()
        : "";
      if (!isValidSolanaWallet(address)) {
        return json({ error: { code: "INVALID_WALLET", message: "Enter a valid Solana wallet address." } }, 400, cors);
      }
      if (!env.COINGECKO_API_KEY) {
        return json({ error: { code: "PROVIDER_NOT_CONFIGURED", message: "CoinGecko credentials are not configured." } }, 503, cors);
      }
      try {
        const rateLimit = await enforceScanRateLimit(
          env.DB,
          clientId,
          request.headers.get("CF-Connecting-IP"),
        );
        if (!rateLimit.allowed) {
          return json(
            { error: { code: "RATE_LIMITED", message: "Investigation request limit reached. Try again shortly." } },
            429,
            { ...cors, "retry-after": String(rateLimit.retryAfterSeconds) },
          );
        }
      } catch {
        return json({ error: { code: "RATE_LIMIT_UNAVAILABLE", message: "Request quota could not be verified; no investigation was started." } }, 503, cors);
      }
      try {
        const client = new CoinGeckoClient({ apiKey: env.COINGECKO_API_KEY });
        const result = await investigateWallet(env.DB, client, address, clientId);
        return json({ result }, 200, cors);
      } catch {
        return json({ error: { code: "WALLET_INVESTIGATION_FAILED", message: "The wallet investigation could not be persisted." } }, 500, cors);
      }
    }

    return json(
      { error: { code: "NOT_FOUND", message: "API route not found." } },
      404,
      cors,
    );
  },
};

export default worker;
