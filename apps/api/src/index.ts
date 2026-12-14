import { CoinGeckoClient } from "./coingecko";
import { getHeliusWalletGraph, HeliusApiError } from "./helius";
import { getDexScreenerMarketSnapshot, DexScreenerApiError } from "./dexscreener";
import { investigateToken, isValidSolanaMint } from "./investigation-service";
import { enforceScanRateLimit, enforceSessionCreationRateLimit } from "./rate-limit";
import { resolveTrustedClientIp } from "./trusted-client-ip";
import { getInvestigationCase, getTokenHistory, getWalletGraph, listInvestigationCases, type D1Database } from "./storage";
import { investigateWallet, isValidSolanaWallet } from "./wallet-investigation-service";
import { screenWalletRiskHistory } from "./raiden";

export interface WorkerEnv {
  APP_ORIGIN?: string;
  DB?: D1Database;
  COINGECKO_API_KEY?: string;
  HELIUS_API_KEY?: string;
  RAIDEN_API_KEY?: string;
  ROGUE_POLICE_PROXY_SECRET?: string;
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

async function databaseHealth(db?: D1Database): Promise<boolean> {
  if (!db) return false;
  try {
    const result = await db.prepare("SELECT 1 AS ok").first<{ ok: number }>();
    return result?.ok === 1;
  } catch {
    return false;
  }
}


const SESSION_COOKIE = "rp_session";
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

function readSessionCookie(request: Request): string | null {
  const cookie = request.headers.get("Cookie") ?? "";
  const match = cookie.split(";").map((part) => part.trim())
    .find((part) => part.startsWith(SESSION_COOKIE + "="));
  const token = match?.slice(SESSION_COOKIE.length + 1) ?? "";
  return /^[A-Za-z0-9_-]{40,50}$/.test(token) ? token : null;
}

async function hashSessionToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function resolveSessionActor(request: Request, db?: D1Database): Promise<string | null> {
  if (!db) return null;
  const token = readSessionCookie(request);
  if (!token) return null;
  try {
    const tokenHash = await hashSessionToken(token);
    const row = await db.prepare(
      "SELECT actor_id FROM browser_sessions WHERE token_hash = ? AND expires_at > ? LIMIT 1",
    ).bind(tokenHash, new Date().toISOString()).first<{ actor_id: string }>();
    return typeof row?.actor_id === "string" && row.actor_id ? row.actor_id : null;
  } catch {
    return null;
  }
}

function createSessionToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

const worker = {
  async scheduled(_controller: unknown, env: WorkerEnv): Promise<void> {
    if (!env.DB) return;
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    await Promise.all([
      env.DB.prepare("DELETE FROM api_rate_limits WHERE window_start < ?").bind(cutoff).run(),
      env.DB.prepare("DELETE FROM browser_sessions WHERE expires_at < ?").bind(new Date().toISOString()).run(),
    ]);
  },

  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (url.pathname === "/api/v2/session" && request.method === "POST") {
      if (!env.DB) {
        return json({ error: { code: "DATABASE_UNAVAILABLE", message: "Session storage is not configured." } }, 503, cors);
      }
      let failureStage = "session_actor_lookup";
      try {
        const existingActor = await resolveSessionActor(request, env.DB);
        if (existingActor) return json({ ok: true, session: "active" }, 200, cors);
        failureStage = "rate_limit_reservation";
        const sessionLimit = await enforceSessionCreationRateLimit(
          env.DB,
          await resolveTrustedClientIp(request, env.ROGUE_POLICE_PROXY_SECRET),
        );
        if (!sessionLimit.allowed) {
          return json(
            { error: { code: "SESSION_RATE_LIMITED", message: "Too many session requests. Wait before trying again." } },
            429,
            { ...cors, "retry-after": String(sessionLimit.retryAfterSeconds) },
          );
        }
        const token = createSessionToken();
        const actorId = crypto.randomUUID();
        const createdAt = new Date();
        const expiresAt = new Date(createdAt.getTime() + SESSION_TTL_SECONDS * 1000);
        failureStage = "browser_session_insert";
        const result = await env.DB.prepare(
          "INSERT INTO browser_sessions (token_hash, actor_id, created_at, expires_at, last_seen_at) VALUES (?, ?, ?, ?, ?)",
        ).bind(
          await hashSessionToken(token),
          actorId,
          createdAt.toISOString(),
          expiresAt.toISOString(),
          createdAt.toISOString(),
        ).run();
        if (!result.success) throw new Error("Session record was not stored.");
        const cookie = SESSION_COOKIE + "=" + token + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" + SESSION_TTL_SECONDS;
        return json({ ok: true, session: "created" }, 200, { ...cors, "set-cookie": cookie });
      } catch (error) {
        const failure = error instanceof Error ? { stage: failureStage, name: error.name } : { stage: failureStage, name: "UnknownError" };
        console.error("[session-bootstrap] D1-backed session creation failed", failure);
        return json({ error: { code: "SESSION_UNAVAILABLE", message: "A secure browser session could not be created." } }, 503, cors);
      }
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
          heliusConfigured: Boolean(env.HELIUS_API_KEY),
          externalDataProvider: "CoinGecko",
        },
        databaseReachable ? 200 : 503,
        cors,
      );
    }

    const marketSnapshotPrefix = "/api/v2/market-snapshot/";
    const marketSnapshotMint = url.pathname.startsWith(marketSnapshotPrefix)
      ? url.pathname.slice(marketSnapshotPrefix.length)
      : "";
    if (marketSnapshotMint && request.method === "GET") {
      if (!env.DB) {
        return json({ error: { code: "DATABASE_UNAVAILABLE", message: "Investigation storage is not configured." } }, 503, cors);
      }
      const clientId = await resolveSessionActor(request, env.DB);
      if (!clientId) {
        return json({ error: { code: "INVALID_CLIENT", message: "Secure browser session missing or expired. Refresh the application." } }, 401, cors);
      }
      if (!isValidSolanaMint(marketSnapshotMint)) {
        return json({ error: { code: "INVALID_MINT", message: "Enter a valid Solana mint address." } }, 400, cors);
      }
      try {
        const result = await getDexScreenerMarketSnapshot(marketSnapshotMint);
        return json({ result }, 200, cors);
      } catch (error) {
        const status = error instanceof DexScreenerApiError ? 502 : 500;
        return json({ error: { code: "SECONDARY_MARKET_UNAVAILABLE", message: error instanceof DexScreenerApiError ? error.message : "Secondary market snapshot could not be loaded." } }, status, cors);
      }
    }

    const walletGraphPrefix = "/api/v2/graph/wallet/";
    const graphWalletAddress = url.pathname.startsWith(walletGraphPrefix)
      ? url.pathname.slice(walletGraphPrefix.length)
      : "";
    if (graphWalletAddress && request.method === "GET") {
      if (!env.DB) {
        return json({ error: { code: "DATABASE_UNAVAILABLE", message: "Investigation storage is not configured." } }, 503, cors);
      }
      const clientId = await resolveSessionActor(request, env.DB);
      if (!clientId) {
        return json({ error: { code: "INVALID_CLIENT", message: "Secure browser session missing or expired. Refresh the application." } }, 401, cors);
      }
      if (!isValidSolanaWallet(graphWalletAddress)) {
        return json({ error: { code: "INVALID_WALLET", message: "Enter a valid Solana wallet address." } }, 400, cors);
      }
      const requestedLimit = Number(url.searchParams.get("limit") ?? 50);
      const limit = Number.isFinite(requestedLimit) ? Math.min(200, Math.max(1, Math.floor(requestedLimit))) : 50;
      try {
        const result = env.HELIUS_API_KEY
          ? await getHeliusWalletGraph(graphWalletAddress, env.HELIUS_API_KEY)
          : {
              ...(await getWalletGraph(env.DB, graphWalletAddress, clientId, limit)),
              source: "saved_cases" as const,
              nodes: [],
              edges: [],
              transferCount: 0,
              pageCount: 0,
              paginationComplete: false,
              recordsTruncated: false,
            };
        return json({ result }, 200, cors);
      } catch (error) {
        const status = error instanceof HeliusApiError ? 502 : 500;
        const message = error instanceof HeliusApiError
          ? error.message
          : "Wallet graph could not be loaded.";
        return json({ error: { code: "WALLET_GRAPH_UNAVAILABLE", message } }, status, cors);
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
      const clientId = await resolveSessionActor(request, env.DB);
      if (!clientId) {
        return json({ error: { code: "INVALID_CLIENT", message: "Secure browser session missing or expired. Refresh the application." } }, 401, cors);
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
      const clientId = await resolveSessionActor(request, env.DB);
      if (!clientId) {
        return json({ error: { code: "INVALID_CLIENT", message: "Secure browser session missing or expired. Refresh the application." } }, 401, cors);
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
      const clientId = await resolveSessionActor(request, env.DB);
      if (!clientId) {
        return json({ error: { code: "INVALID_CLIENT", message: "Secure browser session missing or expired. Refresh the application." } }, 401, cors);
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

      const clientId = await resolveSessionActor(request, env.DB);
      if (!clientId) {
        return json({ error: { code: "INVALID_CLIENT", message: "Secure browser session missing or expired. Refresh the application." } }, 401, cors);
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
          await resolveTrustedClientIp(request, env.ROGUE_POLICE_PROXY_SECRET),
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
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown investigation error.";
        const safeMessage = env.COINGECKO_API_KEY ? message.replaceAll(env.COINGECKO_API_KEY, "[redacted]") : message;
        console.error("[rogue-police] token investigation failed", { name: error instanceof Error ? error.name : "UnknownError", message: safeMessage.slice(0, 300) });
        return json({ error: { code: "INVESTIGATION_FAILED", message: "The investigation could not be persisted. No verdict was produced." } }, 500, cors);
      }
    }

    if (url.pathname === "/api/v2/investigations/wallet" && request.method === "POST") {
      if (!env.DB) {
        return json({ error: { code: "DATABASE_UNAVAILABLE", message: "Investigation storage is not configured." } }, 503, cors);
      }
      const clientId = await resolveSessionActor(request, env.DB);
      if (!clientId) {
        return json({ error: { code: "INVALID_CLIENT", message: "Secure browser session missing or expired. Refresh the application." } }, 401, cors);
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
          await resolveTrustedClientIp(request, env.ROGUE_POLICE_PROXY_SECRET),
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
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown wallet investigation error.";
        const safeMessage = env.COINGECKO_API_KEY ? message.replaceAll(env.COINGECKO_API_KEY, "[redacted]") : message;
        console.error("[rogue-police] wallet investigation failed", { name: error instanceof Error ? error.name : "UnknownError", message: safeMessage.slice(0, 300) });
        return json({ error: { code: "WALLET_INVESTIGATION_FAILED", message: "The wallet investigation could not be persisted." } }, 500, cors);
      }
    }

    if (url.pathname === "/api/v2/screening/wallets" && request.method === "POST") {
      if (!env.DB) {
        return json({ error: { code: "DATABASE_UNAVAILABLE", message: "Wallet screening requires a secure browser session." } }, 503, cors);
      }
      const clientId = await resolveSessionActor(request, env.DB);
      if (!clientId) {
        return json({ error: { code: "INVALID_CLIENT", message: "Secure browser session missing or expired. Refresh the application." } }, 401, cors);
      }
      const contentType = request.headers.get("Content-Type") ?? "";
      if (!contentType.toLowerCase().includes("application/json")) {
        return json({ error: { code: "UNSUPPORTED_MEDIA_TYPE", message: "Content-Type must be application/json." } }, 415, cors);
      }
      const rawBody = await request.text();
      if (rawBody.length > 16_384) {
        return json({ error: { code: "BODY_TOO_LARGE", message: "Wallet screening request is too large." } }, 413, cors);
      }
      let body: unknown;
      try {
        body = JSON.parse(rawBody);
      } catch {
        return json({ error: { code: "INVALID_JSON", message: "Request body must be valid JSON." } }, 400, cors);
      }
      const addresses = (body as Record<string, unknown>)?.addresses;
      if (!Array.isArray(addresses) || addresses.length < 1 || addresses.length > 60 ||
          addresses.some((address) => typeof address !== "string" || !isValidSolanaWallet(address))) {
        return json({ error: { code: "INVALID_WALLET_BATCH", message: "Provide 1–60 valid Solana wallet addresses." } }, 400, cors);
      }
      if (!env.RAIDEN_API_KEY) {
        return json({ error: { code: "RUG_HISTORY_PROVIDER_NOT_CONFIGURED", message: "Historical rug-wallet screening is not configured. Add the optional RAIDEN_API_KEY Worker secret to enable it." } }, 503, cors);
      }
      try {
        const rateLimit = await enforceScanRateLimit(
          env.DB,
          clientId,
          await resolveTrustedClientIp(request, env.ROGUE_POLICE_PROXY_SECRET),
        );
        if (!rateLimit.allowed) {
          return json(
            { error: { code: "RATE_LIMITED", message: "Wallet screening request limit reached. Try again shortly." } },
            429,
            { ...cors, "retry-after": String(rateLimit.retryAfterSeconds) },
          );
        }
      } catch {
        return json({ error: { code: "RATE_LIMIT_UNAVAILABLE", message: "Request quota could not be verified; no wallet screening was started." } }, 503, cors);
      }
      try {
        const result = await screenWalletRiskHistory(addresses as string[], env.RAIDEN_API_KEY);
        return json({ result }, 200, cors);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Wallet screening failed.";
        return json({ error: { code: "WALLET_SCREENING_FAILED", message } }, 500, cors);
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
