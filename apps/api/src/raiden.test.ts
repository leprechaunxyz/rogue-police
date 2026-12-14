import { describe, expect, it, vi } from "vitest";
import { screenWalletRiskHistory } from "./raiden";

const wallet = (suffix: string) => "1111111111111111111111111111111" + suffix;
const MINT = "So11111111111111111111111111111111111111112";

function response(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...(status < 400 ? { "X-Credits-Cost": "3", "X-Credits-Remaining": "199997" } : {}), ...headers },
  });
}

describe("Raiden wallet rug-history screening", () => {
  it("flags a provider-reported operator match as suspicious", async () => {
    const fetchImpl = vi.fn(async () => response({
      as_of: "2026-12-14T10:00:00Z",
      data: [{ mint: MINT, as_operator: true, as_sniper: false, same_slot: false, token_created_at: "2026-11-01T00:00:00Z" }],
      summary: { total_dumps: 1, same_slot: 0 },
    }));
    const result = await screenWalletRiskHistory([wallet("1")], "test-key", fetchImpl as unknown as typeof fetch);
    expect(result.suspiciousCount).toBe(1);
    expect(result.suspiciousShare).toBe(1);
    expect(result.results[0].status).toBe("SUSPICIOUS");
    expect(result.results[0].role).toBe("operator");
    expect(result.results[0].matchedEvents[0].mint).toBe(MINT);
    expect(result.creditsCost).toBe(3);
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.stringContaining("/wallets/" + wallet("1") + "/dumps?limit=500"),
      expect.objectContaining({ headers: expect.objectContaining({ "X-API-Key": "test-key" }) }),
    );
  });

  it("flags same-slot co-dumping as suspicious but keeps it distinct from operator", async () => {
    const fetchImpl = vi.fn(async () => response({
      data: [{ mint: MINT, as_operator: false, as_sniper: true, same_slot: true }],
      summary: { total_dumps: 1, same_slot: 1 },
    }));
    const result = await screenWalletRiskHistory([wallet("2")], "test-key", fetchImpl as unknown as typeof fetch);
    expect(result.results[0].status).toBe("SUSPICIOUS");
    expect(result.results[0].role).toBe("same-slot co-dumper");
    expect(result.results[0].matchedEvents[0].role).toBe("same_slot_co_dumper");
  });

  it("keeps sniper-only matches in WATCH rather than calling them operators", async () => {
    const fetchImpl = vi.fn(async () => response({
      data: [{ mint: MINT, as_operator: false, as_sniper: true, same_slot: false }],
    }));
    const result = await screenWalletRiskHistory([wallet("3")], "test-key", fetchImpl as unknown as typeof fetch);
    expect(result.results[0].status).toBe("WATCH");
    expect(result.suspiciousCount).toBe(0);
    expect(result.watchCount).toBe(1);
  });

  it("returns a green-eligible no-known-match status only when the provider history is exhausted", async () => {
    const fetchImpl = vi.fn(async () => response({ data: [], summary: { total_dumps: 0, same_slot: 0 } }));
    const result = await screenWalletRiskHistory([wallet("4")], "test-key", fetchImpl as unknown as typeof fetch);
    expect(result.results[0].status).toBe("NO_KNOWN_RUG_HISTORY");
    expect(result.results[0].historyComplete).toBe(true);
  });

  it("keeps a clean first page inconclusive when more history remains", async () => {
    const fetchImpl = vi.fn(async () => response({ data: [], next_cursor: "more-history" }));
    const result = await screenWalletRiskHistory([wallet("5")], "test-key", fetchImpl as unknown as typeof fetch);
    expect(result.results[0].status).toBe("INCONCLUSIVE");
    expect(result.inconclusiveCount).toBe(1);
    expect(result.screeningCoverage).toBe(0);
  });

  it("does not convert provider errors into safe results", async () => {
    const fetchImpl = vi.fn(async () => response({ error: "credits exhausted" }, 402));
    const result = await screenWalletRiskHistory([wallet("6")], "test-key", fetchImpl as unknown as typeof fetch);
    expect(result.results[0].status).toBe("INCONCLUSIVE");
    expect(result.results[0].error).toContain("credits are exhausted");
    expect(result.results[0].creditsCost).toBe(0);
  });

  it("deduplicates addresses and rejects oversized or invalid batches", async () => {
    const fetchImpl = vi.fn(async () => response({ data: [] }));
    const result = await screenWalletRiskHistory([wallet("7"), wallet("7")], "test-key", fetchImpl as unknown as typeof fetch);
    expect(result.requestedCount).toBe(1);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    await expect(screenWalletRiskHistory(["invalid"], "test-key", fetchImpl as unknown as typeof fetch)).rejects.toThrow("valid Solana");
    await expect(screenWalletRiskHistory(Array(61).fill(wallet("8")), "test-key", fetchImpl as unknown as typeof fetch)).rejects.toThrow("between 1 and 60");
  });

  it("uses the short-lived isolate cache for repeat wallet lookups", async () => {
    const fetchImpl = vi.fn(async () => response({ data: [] }));
    const first = await screenWalletRiskHistory([wallet("Z")], "test-key", fetchImpl as unknown as typeof fetch);
    const second = await screenWalletRiskHistory([wallet("Z")], "test-key", fetchImpl as unknown as typeof fetch);
    expect(first.results[0].cached).toBe(false);
    expect(second.results[0].cached).toBe(true);
    expect(second.creditsCost).toBe(0);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("bounds parallel provider requests", async () => {
    let active = 0;
    let maximum = 0;
    const fetchImpl = vi.fn(async () => {
      active += 1;
      maximum = Math.max(maximum, active);
      await Promise.resolve();
      active -= 1;
      return response({ data: [] });
    });
    await screenWalletRiskHistory(Array.from({ length: 12 }, (_, index) => {
      return wallet("123456789ABC"[index]);
    }), "test-key", fetchImpl as unknown as typeof fetch);
    expect(maximum).toBeLessThanOrEqual(4);
  });
});
