import { describe, expect, it, vi } from "vitest";
import { enforceKeylessScanRateLimit, enforceScanRateLimit, enforceSessionCreationRateLimit } from "./rate-limit";
import type { D1Database } from "./storage";

function fakeDb(first: ReturnType<typeof vi.fn>) {
  const statement = {
    bind: vi.fn(() => statement),
    first,
    all: vi.fn(async () => ({ success: true, results: [] })),
    run: vi.fn(async () => ({ success: true })),
  };
  return {
    db: {
      prepare: vi.fn(() => statement),
      batch: vi.fn(async () => []),
    } as unknown as D1Database,
    statement,
  };
}

describe("enforceScanRateLimit", () => {
  it("reserves minute, hourly and hashed-IP windows atomically", async () => {
    const first = vi.fn(async () => ({ request_count: 1 }));
    const { db, statement } = fakeDb(first);
    const result = await enforceScanRateLimit(db, "browser-client-id", "203.0.113.10", 120_000);

    expect(result.allowed).toBe(true);
    expect(first).toHaveBeenCalledTimes(3);
    const bound = statement.bind.mock.calls.flat();
    expect(bound).not.toContain("203.0.113.10");
    expect(bound.some((value) => typeof value === "string" && /^ip:[0-9a-f]{64}$/.test(value))).toBe(true);
  });

  it("stops immediately when the per-minute client quota is exhausted", async () => {
    const first = vi.fn(async () => null);
    const { db } = fakeDb(first);
    const result = await enforceScanRateLimit(db, "browser-client-id", null, 61_000);

    expect(result.allowed).toBe(false);
    expect(result.limitedBy).toBe("client-minute");
    expect(result.retryAfterSeconds).toBe(59);
    expect(first).toHaveBeenCalledOnce();
  });

  it("enforces the hourly quota after the minute reservation", async () => {
    const first = vi.fn()
      .mockResolvedValueOnce({ request_count: 1 })
      .mockResolvedValueOnce(null);
    const { db } = fakeDb(first);
    const result = await enforceScanRateLimit(db, "browser-client-id", null, 120_000);

    expect(result.allowed).toBe(false);
    expect(result.limitedBy).toBe("client-hour");
    expect(first).toHaveBeenCalledTimes(2);
  });

  it("enforces a separate per-IP minute quota", async () => {
    const first = vi.fn()
      .mockResolvedValueOnce({ request_count: 1 })
      .mockResolvedValueOnce({ request_count: 1 })
      .mockResolvedValueOnce(null);
    const { db } = fakeDb(first);
    const result = await enforceScanRateLimit(db, "browser-client-id", "203.0.113.10", 120_000);

    expect(result.allowed).toBe(false);
    expect(result.limitedBy).toBe("ip-minute");
    expect(first).toHaveBeenCalledTimes(3);
  });
});



describe("enforceKeylessScanRateLimit", () => {
  it("adds a shared one-scan-per-minute provider reservation", async () => {
    const first = vi.fn(async () => ({ request_count: 1 }));
    const { db, statement } = fakeDb(first);
    const result = await enforceKeylessScanRateLimit(db, "browser-client-id", "203.0.113.10", 120_000);

    expect(result.allowed).toBe(true);
    expect(first).toHaveBeenCalledTimes(4);
    expect(statement.bind.mock.calls[3]).toContain("coingecko-keyless-global");
  });

  it("blocks a second browser session during the shared provider minute", async () => {
    const first = vi.fn()
      .mockResolvedValueOnce({ request_count: 1 })
      .mockResolvedValueOnce({ request_count: 1 })
      .mockResolvedValueOnce({ request_count: 1 })
      .mockResolvedValueOnce(null);
    const { db } = fakeDb(first);
    const result = await enforceKeylessScanRateLimit(db, "another-browser-id", "203.0.113.11", 120_000);

    expect(result.allowed).toBe(false);
    expect(result.limitedBy).toBe("provider-minute");
    expect(result.retryAfterSeconds).toBe(60);
    expect(first).toHaveBeenCalledTimes(4);
  });
});

describe("enforceSessionCreationRateLimit", () => {
  it("reserves hashed-IP minute and hourly windows without storing the raw address", async () => {
    const first = vi.fn(async () => ({ request_count: 1 }));
    const { db, statement } = fakeDb(first);
    const result = await enforceSessionCreationRateLimit(db, "203.0.113.10", 120_000);

    expect(result.allowed).toBe(true);
    expect(first).toHaveBeenCalledTimes(2);
    const bound = statement.bind.mock.calls.flat();
    expect(bound).not.toContain("203.0.113.10");
    expect(bound.some((value) => typeof value === "string" && /^session-ip:[0-9a-f]{64}$/.test(value))).toBe(true);
  });

  it("rejects excess session creation in the minute window", async () => {
    const first = vi.fn(async () => null);
    const { db } = fakeDb(first);
    const result = await enforceSessionCreationRateLimit(db, "203.0.113.10", 121_000);

    expect(result.allowed).toBe(false);
    expect(result.limitedBy).toBe("session-ip-minute");
    expect(result.retryAfterSeconds).toBe(59);
    expect(first).toHaveBeenCalledOnce();
  });

  it("enforces the hourly session quota after the minute reservation", async () => {
    const first = vi.fn()
      .mockResolvedValueOnce({ request_count: 1 })
      .mockResolvedValueOnce(null);
    const { db } = fakeDb(first);
    const result = await enforceSessionCreationRateLimit(db, "203.0.113.10", 120_000);

    expect(result.allowed).toBe(false);
    expect(result.limitedBy).toBe("session-ip-hour");
    expect(first).toHaveBeenCalledTimes(2);
  });

  it("does not reserve a quota when the client IP is unavailable", async () => {
    const first = vi.fn(async () => ({ request_count: 1 }));
    const { db } = fakeDb(first);
    const result = await enforceSessionCreationRateLimit(db, null, 120_000);

    expect(result.allowed).toBe(true);
    expect(first).not.toHaveBeenCalled();
  });
});
