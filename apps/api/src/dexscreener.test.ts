import { describe, expect, it, vi } from "vitest";
import { getDexScreenerMarketSnapshot, DexScreenerApiError } from "./dexscreener";

const MINT = "8VLwJvZyp8pXQtHazQXXYx4U6doBpz3hrvTi9FHDTki5";

describe("getDexScreenerMarketSnapshot", () => {
  it("selects the highest-liquidity Solana base-token pair and labels its limits", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify([
      { chainId: "ethereum", baseToken: { address: MINT }, liquidity: { usd: 999999 } },
      { chainId: "solana", baseToken: { address: MINT, name: "Token", symbol: "TKN" }, quoteToken: { symbol: "USDC" }, pairAddress: "pool-low", dexId: "raydium", url: "https://dexscreener.com/solana/pool-low", priceUsd: "0.2", liquidity: { usd: 1000 }, volume: { h24: 500 }, txns: { h24: { buys: 8, sells: 4 } }, priceChange: { h24: -12 }, fdv: 10000, marketCap: 8000, pairCreatedAt: 1700000000000 },
      { chainId: "solana", baseToken: { address: MINT, name: "Token", symbol: "TKN" }, quoteToken: { symbol: "SOL" }, pairAddress: "pool-high", dexId: "orca", priceUsd: "0.21", liquidity: { usd: 5000 }, volume: { h24: 900 }, txns: { h24: { buys: 10, sells: 6 } }, priceChange: { h24: 3 }, fdv: 12000, marketCap: 9000, pairCreatedAt: 1700000000000 },
    ]), { status: 200 }));
    const result = await getDexScreenerMarketSnapshot(MINT, fetchImpl);
    expect(result?.pairAddress).toBe("pool-high");
    expect(result?.priceUsd).toBe(0.21);
    expect(result?.liquidityUsd).toBe(5000);
    expect(result?.source).toBe("dexscreener");
    expect(result?.limitations.some((item) => item.includes("historical OHLCV"))).toBe(true);
  });

  it("returns null when no Solana base-token pair exists", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify([]), { status: 200 }));
    await expect(getDexScreenerMarketSnapshot(MINT, fetchImpl)).resolves.toBeNull();
  });

  it("surfaces provider errors", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("{}", { status: 429 }));
    await expect(getDexScreenerMarketSnapshot(MINT, fetchImpl)).rejects.toBeInstanceOf(DexScreenerApiError);
  });
  it("uses a short edge cache for repeat snapshots to reduce upstream rate pressure", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify([]), { status: 200 }));
    await getDexScreenerMarketSnapshot(MINT, fetchImpl);
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.stringContaining(encodeURIComponent(MINT)),
      expect.objectContaining({ cf: { cacheTtl: 60, cacheEverything: true } }),
    );
  });

});
