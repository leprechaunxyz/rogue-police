const ADDRESS_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const BASE_URL = "https://api.dexscreener.com/token-pairs/v1/solana";

type DexPair = {
  chainId?: unknown;
  dexId?: unknown;
  url?: unknown;
  pairAddress?: unknown;
  baseToken?: { address?: unknown; name?: unknown; symbol?: unknown };
  quoteToken?: { address?: unknown; symbol?: unknown };
  priceUsd?: unknown;
  liquidity?: { usd?: unknown };
  volume?: { h24?: unknown };
  txns?: { h24?: { buys?: unknown; sells?: unknown } };
  priceChange?: { h24?: unknown };
  fdv?: unknown;
  marketCap?: unknown;
  pairCreatedAt?: unknown;
};

const finite = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
};

const textValue = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value.trim() : null;

export interface DexScreenerMarketSnapshot {
  source: "dexscreener";
  chain: "solana";
  tokenAddress: string;
  retrievedAt: string;
  pairAddress: string;
  pairUrl: string | null;
  dexId: string | null;
  tokenName: string | null;
  tokenSymbol: string | null;
  quoteSymbol: string | null;
  priceUsd: number | null;
  liquidityUsd: number | null;
  volume24hUsd: number | null;
  buys24h: number | null;
  sells24h: number | null;
  priceChange24hPct: number | null;
  fdvUsd: number | null;
  marketCapUsd: number | null;
  poolCreatedAt: string | null;
  returnedPairCount: number;
  limitations: string[];
}

export class DexScreenerApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "DexScreenerApiError";
  }
}

export async function getDexScreenerMarketSnapshot(
  tokenAddress: string,
  fetchImpl: typeof fetch = fetch,
): Promise<DexScreenerMarketSnapshot | null> {
  if (!ADDRESS_PATTERN.test(tokenAddress)) throw new Error("Invalid Solana token mint address.");
  const requestInit = {
    method: "GET",
    headers: { accept: "application/json" },
    // DexScreener is a public market snapshot. Edge-cache successful GETs briefly
    // so repeated case views do not consume another provider request or amplify 429s.
    cf: { cacheTtl: 60, cacheEverything: true },
  } as RequestInit & { cf: { cacheTtl: number; cacheEverything: boolean } };
  const response = await fetchImpl(`${BASE_URL}/${encodeURIComponent(tokenAddress)}`, requestInit);
  if (!response.ok) {
    throw new DexScreenerApiError(`DEX Screener request failed with HTTP ${response.status}.`, response.status);
  }
  const payload = await response.json() as unknown;
  if (!Array.isArray(payload)) return null;
  const pairs = (payload as DexPair[]).filter((pair) =>
    pair.chainId === "solana" && pair.baseToken?.address === tokenAddress,
  );
  const ranked = pairs
    .map((pair) => ({ pair, liquidity: finite(pair.liquidity?.usd) ?? -1 }))
    .sort((a, b) => b.liquidity - a.liquidity);
  const selected = ranked[0]?.pair;
  if (!selected) return null;
  const createdAt = finite(selected.pairCreatedAt);
  return {
    source: "dexscreener",
    chain: "solana",
    tokenAddress,
    retrievedAt: new Date().toISOString(),
    pairAddress: textValue(selected.pairAddress) ?? "",
    pairUrl: textValue(selected.url),
    dexId: textValue(selected.dexId),
    tokenName: textValue(selected.baseToken?.name),
    tokenSymbol: textValue(selected.baseToken?.symbol),
    quoteSymbol: textValue(selected.quoteToken?.symbol),
    priceUsd: finite(selected.priceUsd),
    liquidityUsd: finite(selected.liquidity?.usd),
    volume24hUsd: finite(selected.volume?.h24),
    buys24h: finite(selected.txns?.h24?.buys),
    sells24h: finite(selected.txns?.h24?.sells),
    priceChange24hPct: finite(selected.priceChange?.h24),
    fdvUsd: finite(selected.fdv),
    marketCapUsd: finite(selected.marketCap),
    poolCreatedAt: createdAt === null ? null : new Date(createdAt).toISOString(),
    returnedPairCount: pairs.length,
    limitations: [
      "Current pair snapshot only; this endpoint does not provide historical OHLCV or trade-level history.",
      "Pool creation time is not token mint creation time.",
      "No holder, mint-authority, freeze-authority or wallet-ownership evidence is supplied.",
      "Secondary-source snapshot is descriptive only and is excluded from Rogue Police risk scoring.",
    ],
  };
}
