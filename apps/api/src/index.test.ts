import { describe, expect, it, vi } from "vitest";
import worker from "./index";
import type { D1Database } from "./storage";

const healthyDb = {
  prepare: () => ({
    bind() { return this; },
    first: async () => ({ ok: 1 }),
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
    expect(statement.bind).toHaveBeenCalledOnce();
    expect(run).toHaveBeenCalledOnce();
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

  it("allows the configured frontend origin and custom client header", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/health", {
        headers: { Origin: "https://rogue-police.example" },
      }),
      { DB: healthyDb, APP_ORIGIN: "https://rogue-police.example" },
    );
    expect(response.headers.get("access-control-allow-origin")).toBe(
      "https://rogue-police.example",
    );
    expect(response.headers.get("access-control-allow-headers")).toContain("X-RP-Client");
  });

  it("returns actor-scoped investigation history", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/history", {
        headers: { "X-RP-Client": "12345678-1234-1234-1234-123456789abc" },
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
    expect(response.status).toBe(400);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("INVALID_CLIENT");
  });

  it("returns actor-scoped token risk history", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/history/token/So11111111111111111111111111111111111111112", {
        headers: { "X-RP-Client": "12345678-1234-1234-1234-123456789abc" },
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
        headers: { "X-RP-Client": "12345678-1234-1234-1234-123456789abc" },
      }),
      { DB: healthyDb },
    );
    expect(response.status).toBe(400);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("INVALID_MINT");
  });

  it("returns only the current session's saved wallet graph", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/graph/wallet/11111111111111111111111111111111", {
        headers: { "X-RP-Client": "12345678-1234-1234-1234-123456789abc" },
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
        headers: { "X-RP-Client": "12345678-1234-1234-1234-123456789abc" },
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
    expect(response.status).toBe(400);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("INVALID_CLIENT");
  });

  it("does not disclose investigations to a different browser session", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/investigations/case-123", {
        headers: { "X-RP-Client": "12345678-1234-1234-1234-123456789abc" },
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
        headers: { "Content-Type": "application/json", "X-RP-Client": "12345678-1234-1234-1234-123456789abc" },
        body: JSON.stringify({ mint: "not-a-solana-address" }),
      }),
      { DB: healthyDb, COINGECKO_API_KEY: "test" },
    );
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: { code: "INVALID_MINT", message: "Enter a valid Solana mint address." },
    });
  });

  it("rejects missing client session identifiers", async () => {
    const response = await worker.fetch(
      new Request("https://api.example.test/api/v2/investigations/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mint: "So11111111111111111111111111111111111111112" }),
      }),
      { DB: healthyDb, COINGECKO_API_KEY: "test" },
    );
    expect(response.status).toBe(400);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("INVALID_CLIENT");
  });

  it("blocks exhausted scan quotas before calling CoinGecko", async () => {
    const limitedDb = {
      prepare: () => ({
        bind() { return this; },
        first: async () => null,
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
          "X-RP-Client": "12345678-1234-1234-1234-123456789abc",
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
      prepare: () => ({
        bind() { return this; },
        first: async () => null,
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
          "X-RP-Client": "12345678-1234-1234-1234-123456789abc",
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
      prepare: () => ({
        bind() { return this; },
        first: async () => { throw new Error("D1 unavailable"); },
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
          "X-RP-Client": "12345678-1234-1234-1234-123456789abc",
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
        headers: { "Content-Type": "application/json", "X-RP-Client": "12345678-1234-1234-1234-123456789abc" },
        body: JSON.stringify({ mint: "So11111111111111111111111111111111111111112" }),
      }),
      { DB: healthyDb },
    );
    expect(response.status).toBe(503);
    expect((await response.json() as { error: { code: string } }).error.code).toBe("PROVIDER_NOT_CONFIGURED");
  });
});
