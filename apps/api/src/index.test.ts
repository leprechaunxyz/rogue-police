import { describe, expect, it, vi } from "vitest";
import worker from "./index";
import type { D1Database } from "./storage";

const healthyDb = {
  prepare: (sql: string) => ({
    bind() { return this; },
    first: async () => sql.startsWith("SELECT 1") ? ({ ok: 1 }) : ({ actor_id: "server-issued-test-actor" }),
    all: async () => ({ success: true, results: [] }),
    run: async () => ({ success: true }),
  }),
  batch: async () => [],
} as unknown as D1Database;

describe("Worker API v2", () => {
  it("cleans expired rate-limit windows on the scheduled trigger", async () => {
    const run = vi.fn(async () => ({ success: true }));
    const statement = { bind: vi.fn(() => statement), run };
    const db = {
      prepare: vi.fn(() => statement),
      batch: async () => [],
    } as unknown as D1Database;
    await worker.scheduled({}, { DB: db });
    expect(db.prepare).toHaveBeenCalledWith("DELETE FROM api_rate_limits WHERE window_start < ?");
    expect(db.prepare).toHaveBeenCalledWith("DELETE FROM browser_sessions WHERE expires_at < ?");
    expect(statement.bind).toHaveBeenCalledTimes(2);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("exposes a versioned health endpoint without leaking secrets", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/health"),
      { DB: healthyDb, COINGECKO_API_KEY: "must-not-be-returned" },
    );
    const body = await response.json() as Record<string, unknown>;
    expect(response.status).toBe(200);
    expect(body.apiVersion).toBe("v2");
    expect(body.databaseReachable).toBe(true);
    expect(body.coinGeckoConfigured).toBe(true);
    expect(JSON.stringify(body)).not.toContain("must-not-be-returned");
  });


  it("issues a high-entropy HttpOnly browser session cookie", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/session", { method: "POST" }),
      { DB: healthyDb },
    );
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(response.status).toBe(200);
    expect(cookie).toMatch(/^rp_session=[A-Za-z0-9_-]{40,50};/);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).not.toContain("server-issued-test-actor");
  });

  it("throttles anonymous session bootstrap by the Cloudflare client IP", async () => {
    const first = vi.fn(async () => null);
    const statement = {
      bind: vi.fn(() => statement),
      first,
      all: async () => ({ success: true, results: [] }),
      run: async () => ({ success: true }),
    };
    const db = {
      prepare: vi.fn(() => statement),
      batch: async () => [],
    } as unknown as D1Database;

    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/session", {
        method: "POST",
        headers: { "CF-Connecting-IP": "203.0.113.10" },
      }),
      { DB: db },
    );

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBeTruthy();
    expect((await response.json() as { error: { code: string } }).error.code).toBe("SESSION_RATE_LIMITED");
    expect(first).toHaveBeenCalledOnce();
  });

  it("does not trust a spoofed X-RP-Client header", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/history", {
        headers: { "X-RP-Client": "12345678-1234-1234-1234-123456789abc" },
      }),
      { DB: healthyDb },
    );
    expect(response.status).toBe(401);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("INVALID_CLIENT");
  });

  it("rejects unknown routes with a stable error envelope", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/unknown"),
      {},
    );
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: "NOT_FOUND", message: "API route not found." },
    });
  });

  it("does not grant CORS to arbitrary origins", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/health", {
        headers: { Origin: "https://malicious.example" },
      }),
      { DB: healthyDb, APP_ORIGIN: "https://rogue-police.example" },
    );
    expect(response.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("allows the configured frontend origin without exposing a client identity header", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/health", {
        headers: { Origin: "https://rogue-police.example" },
      }),
      { DB: healthyDb, APP_ORIGIN: "https://rogue-police.example" },
    );
    expect(response.headers.get("access-control-allow-origin")).toBe(
      "https://rogue-police.example",
    );
    expect(response.headers.get("access-control-allow-headers")).not.toContain("X-RP-Client");
  });

  it("returns actor-scoped investigation history", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/history", {
        headers: { "Cookie": "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq" },
      }),
      { DB: healthyDb },
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ items: [] });
  });

  it("rejects token history reads without a browser session", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/history/token/So11111111111111111111111111111111111111112"),
      { DB: healthyDb },
    );
    expect(response.status).toBe(401);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("INVALID_CLIENT");
  });

  it("returns actor-scoped token risk history", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/history/token/So11111111111111111111111111111111111111112", {
        headers: { "Cookie": "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq" },
      }),
      { DB: healthyDb },
    );
    const body = await response.json() as { result: { tokenAddress: string; entryCount: number } };
    expect(response.status).toBe(200);
    expect(body.result.tokenAddress).toBe("So11111111111111111111111111111111111111112");
    expect(body.result.entryCount).toBe(0);
  });

  it("rejects malformed token history addresses", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/history/token/not-a-mint", {
        headers: { "Cookie": "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq" },
      }),
      { DB: healthyDb },
    );
    expect(response.status).toBe(400);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("INVALID_MINT");
  });

  it("returns only the current session's saved wallet graph", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/graph/wallet/11111111111111111111111111111111", {
        headers: { "Cookie": "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq" },
      }),
      { DB: healthyDb },
    );
    const body = await response.json() as { result: { walletAddress: string; connectionCount: number } };
    expect(response.status).toBe(200);
    expect(body.result.walletAddress).toBe("11111111111111111111111111111111");
    expect(body.result.connectionCount).toBe(0);
  });

  it("rejects malformed wallet graph addresses", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/graph/wallet/not-a-wallet", {
        headers: { "Cookie": "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq" },
      }),
      { DB: healthyDb },
    );
    expect(response.status).toBe(400);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("INVALID_WALLET");
  });

  it("requires a browser session for wallet graph reads", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/graph/wallet/11111111111111111111111111111111"),
      { DB: healthyDb },
    );
    expect(response.status).toBe(401);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("INVALID_CLIENT");
  });

  it("does not disclose investigations to a different browser session", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/investigations/case-123", {
        headers: { "Cookie": "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq" },
      }),
      { DB: healthyDb },
    );
    expect(response.status).toBe(404);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("NOT_FOUND");
  });

  it("rejects malformed mint addresses before provider access", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/investigations/token", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Cookie": "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq" },
        body: JSON.stringify({ mint: "not-a-solana-address" }),
      }),
      { DB: healthyDb, COINGECKO_API_KEY: "test" },
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: { code: "INVALID_MINT", message: "Enter a valid Solana mint address." },
    });
  });

  it("rejects caller-supplied client identifiers without a server-issued session", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/investigations/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mint: "So11111111111111111111111111111111111111112" }),
      }),
      { DB: healthyDb, COINGECKO_API_KEY: "test" },
    );
    expect(response.status).toBe(401);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("INVALID_CLIENT");
  });

  it("blocks exhausted scan quotas before calling CoinGecko", async () => {
    const limitedDb = {
      prepare: (sql: string) => ({
        bind() { return this; },
        first: async () => sql.startsWith("SELECT actor_id") ? ({ actor_id: "server-issued-test-actor" }) : null,
        all: async () => ({ success: true, results: [] }),
        run: async () => ({ success: true }),
      }),
      batch: async () => [],
    } as unknown as D1Database;
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/investigations/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Cookie": "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq",
          "CF-Connecting-IP": "203.0.113.10",
        },
        body: JSON.stringify({ mint: "So11111111111111111111111111111111111111112" }),
      }),
      { DB: limitedDb, COINGECKO_API_KEY: "test" },
    );
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBeTruthy();
    expect((await response.json() as { error: { code: string } }).error.code).toBe("RATE_LIMITED");
  });

  it("applies the same quota gate to independent wallet investigations", async () => {
    const limitedDb = {
      prepare: (sql: string) => ({
        bind() { return this; },
        first: async () => sql.startsWith("SELECT actor_id") ? ({ actor_id: "server-issued-test-actor" }) : null,
        all: async () => ({ success: true, results: [] }),
        run: async () => ({ success: true }),
      }),
      batch: async () => [],
    } as unknown as D1Database;
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/investigations/wallet", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Cookie": "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq",
          "CF-Connecting-IP": "203.0.113.10",
        },
        body: JSON.stringify({ address: "11111111111111111111111111111111" }),
      }),
      { DB: limitedDb, COINGECKO_API_KEY: "test" },
    );
    expect(response.status).toBe(429);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("RATE_LIMITED");
  });

  it("fails closed when the rate-limit database check errors", async () => {
    const brokenDb = {
      prepare: (sql: string) => ({
        bind() { return this; },
        first: async () => { if (sql.startsWith("SELECT actor_id")) return { actor_id: "server-issued-test-actor" }; throw new Error("D1 unavailable"); },
        all: async () => ({ success: true, results: [] }),
        run: async () => ({ success: true }),
      }),
      batch: async () => [],
    } as unknown as D1Database;
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/investigations/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Cookie": "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq",
        },
        body: JSON.stringify({ mint: "So11111111111111111111111111111111111111112" }),
      }),
      { DB: brokenDb, COINGECKO_API_KEY: "test" },
    );
    expect(response.status).toBe(503);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("RATE_LIMIT_UNAVAILABLE");
  });

  it("fails closed when CoinGecko credentials are not configured", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/investigations/token", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Cookie": "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq" },
        body: JSON.stringify({ mint: "So11111111111111111111111111111111111111112" }),
      }),
      { DB: healthyDb },
    );
    expect(response.status).toBe(503);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("PROVIDER_NOT_CONFIGURED");
  });

  it("requires a configured Raiden key before starting historical wallet screening", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/screening/wallets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Cookie": "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq",
        },
        body: JSON.stringify({ addresses: ["11111111111111111111111111111111"] }),
      }),
      { DB: healthyDb },
    );
    expect(response.status).toBe(503);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("RUG_HISTORY_PROVIDER_NOT_CONFIGURED");
  });

  it("rejects malformed wallet batches before contacting Raiden", async () => {
    const fetchImpl = vi.fn();
    vi.stubGlobal("fetch", fetchImpl);
    try {
      const response = await worker.fetch(
        new Request("https://api.example.test/api/v2/screening/wallets", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Cookie": "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq",
          },
          body: JSON.stringify({ addresses: ["not-a-wallet"] }),
        }),
        { DB: healthyDb, RAIDEN_API_KEY: "test-key" },
      );
      expect(response.status).toBe(400);
      expect((await response.json() as { error: { code: string } }).error.code).toBe("INVALID_WALLET_BATCH");
      expect(fetchImpl).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("serves authenticated wallet batches from the configured Raiden source", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({
      as_of: "2026-12-14T10:00:00Z",
      data: [],
      summary: { total_dumps: 0, same_slot: 0 },
    }), {
      status: 200,
      headers: { "content-type": "application/json", "X-Credits-Cost": "3", "X-Credits-Remaining": "199997" },
    }));
    vi.stubGlobal("fetch", fetchImpl);
    try {
      const response = await worker.fetch(
        new Request("https://api.example.test/api/v2/screening/wallets", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Cookie": "rp_session=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopq",
          },
          body: JSON.stringify({ addresses: ["11111111111111111111111111111111"] }),
        }),
        { DB: healthyDb, RAIDEN_API_KEY: "test-key" },
      );
      const body = await response.json() as { result: { screenedCount: number; noKnownRugHistoryCount: number; creditsCost: number } };
      expect(response.status).toBe(200);
      expect(body.result.screenedCount).toBe(1);
      expect(body.result.noKnownRugHistoryCount).toBe(1);
      expect(body.result.creditsCost).toBe(3);
      expect(fetchImpl).toHaveBeenCalledTimes(1);
      expect(fetchImpl).toHaveBeenCalledWith(
        expect.stringContaining("/wallets/11111111111111111111111111111111/dumps?limit=500"),
        expect.objectContaining({ headers: expect.objectContaining({ "X-API-Key": "test-key" }) }),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });

});
