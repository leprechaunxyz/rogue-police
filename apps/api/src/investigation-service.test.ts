import { describe, expect, it, vi } from "vitest";
import { CoinGeckoError } from "./coingecko";
import {
  investigateToken,
  type CoinGeckoTokenSource,
} from "./investigation-service";
import type { D1Database, D1PreparedStatement } from "./storage";

const MINT = "So11111111111111111111111111111111111111112";
const HOLDER = "11111111111111111111111111111111";

function fakeDatabase() {
  let entityCount = 0;
  const statement = {
    bind: vi.fn((..._args: unknown[]) => statement),
    first: vi.fn(async () => ({ id: "entity-" + entityCount++ })),
    all: vi.fn(async () => ({ success: true, results: [] })),
    run: vi.fn(async () => ({ success: true })),
  };
  const batch = vi.fn(async (statements: D1PreparedStatement[]) =>
    statements.map(() => ({ success: true })),
  );
  const db = {
    prepare: vi.fn(() => statement),
    batch,
  } as unknown as D1Database;
  return { db, batch, statement };
}

function holderChartPayload(points = 30, startCount = 5000, dailyChange = 5) {
  const start = Date.UTC(2026, 10, 12);
  return {
    data: {
      attributes: {
        token_holders_list: Array.from({ length: points }, (_, index) => [
          new Date(start + index * 86_400_000).toISOString(),
          startCount + index * dailyChange,
        ]),
      },
    },
  };
}

function ohlcvPayload(points = 30, start = Date.UTC(2026, 10, 12)) {
  return {
    data: {
      attributes: {
        ohlcv_list: Array.from({ length: points }, (_, index) => {
          const timestamp = Math.floor((start + index * 86_400_000) / 1000);
          const close = 1 + index * 0.01;
          return [timestamp, close - 0.01, close + 0.02, close - 0.02, close, 1000 + index];
        }),
      },
    },
  };
}

function pagedOhlcv(payload: unknown) {
  let firstPage = true;
  return vi.fn(async () => {
    if (firstPage) {
      firstPage = false;
      return payload;
    }
    return { data: { attributes: { ohlcv_list: [] } } };
  });
}

function healthyClient(): CoinGeckoTokenSource {
  let tradeRangeCalls = 0;
  return {
    getToken: vi.fn(async () => ({
      data: {
        attributes: {
          name: "Example Token",
          symbol: "EX",
          price_usd: "1.00",
          market_cap_usd: "100000",
          fdv_usd: "120000",
          total_reserve_in_usd: "20000",
          volume_usd: { h24: "5000" },
        },
      },
    })),
    getTokenInfo: vi.fn(async () => ({
      data: {
        attributes: {
          name: "Example Token",
          symbol: "EX",
          holders: {
            count: 5145,
            distribution_percentage: { top_10: "15.00" },
          },
          mint_authority: null,
          freeze_authority: null,
          is_honeypot: false,
        },
      },
    })),
    getPools: vi.fn(async () => ({
      data: [{
        attributes: { address: "POOL-1", reserve_in_usd: "20000" },
        relationships: { base_token: { data: { id: `solana_${MINT}` } } },
      }],
    })),
    getTopHolders: vi.fn(async () => ({
      data: {
        attributes: {
          holders: [{
            rank: 1,
            address: HOLDER,
            amount: "1000",
            percentage: "3.14",
            value: "1000",
            label: null,
          }],
        },
      },
    })),
    getHoldersChart: vi.fn(async () => holderChartPayload()),
    getTokenOhlcv: pagedOhlcv(ohlcvPayload()),
    getPoolOhlcv: pagedOhlcv(ohlcvPayload()),
    getTokenTrades: vi.fn(async () => ({ data: [], meta: { next_cursor: null } })),
    getTokenTradesRange: vi.fn(async () => {
      if (tradeRangeCalls++ > 0) return { data: [], meta: { next_cursor: null } };
      return {
        data: [
          { attributes: { kind: "buy", volume_in_usd: "120", tx_from_address: "22222222222222222222222222222222", pool_address: "POOL-1", is_anomalous: false } },
          { attributes: { kind: "sell", volume_in_usd: "250", tx_from_address: "33333333333333333333333333333333", pool_address: "POOL-2", is_anomalous: true } },
        ],
        meta: { next_cursor: null },
      };
    }),
  };
}

function firstTradeRange(payload: unknown) {
  let calls = 0;
  return vi.fn(async () => calls++ === 0 ? payload : { data: [], meta: { next_cursor: null } });
}

describe("investigateToken", () => {
  it("builds an evidence-led assessment and persists top-holder graph links", async () => {
    const { db, batch } = fakeDatabase();
    const client = healthyClient();
    const result = await investigateToken(db, client, MINT, "test-client-1234567890");

    expect(result.status).toBe("partial");
    expect(result.token.name).toBe("Example Token");
    expect(result.token.liquidityUsd).toBe(20000);
    expect(result.assessment.verdict).toBe("INSUFFICIENT DATA");
    expect(result.assessment.coverage).toBeGreaterThanOrEqual(0.75);
    expect(result.provider.coverage).toBe(0.571);
    expect(result.assessment.limitations.some((item) => item.includes("healthy verdict requires at least 75% provider coverage"))).toBe(true);
    expect(result.activity.tradeCount).toBe(2);
    expect(result.activity.requestedWindowDays).toBe(30);
    expect(result.activity.windowVerified).toBe(true);
    expect(result.provider.tradeWindowDaysRequested).toBe(30);
    expect(result.provider.tradeWindowVerified).toBe(true);
    const traderEvidence = result.evidence.find((item) => item.domain === "wallet_graph");
    expect(traderEvidence?.detail).toContain("queried in all 10 non-overlapping 3-day windows and pagination is complete");
    expect(traderEvidence?.detail).toContain("returned sample has no usable timestamps");
    expect(result.evidence.find((item) => item.title === "Very few trades observed")?.polarity).toBe("neutral");
    expect(traderEvidence?.detail).not.toContain("retrieved 30-day sample");
    expect(result.activity.buyCount).toBe(1);
    expect(result.activity.sellCount).toBe(1);
    expect(result.activity.buyVolumeUsd).toBe(120);
    expect(result.activity.sellVolumeUsd).toBe(250);
    expect(result.activity.largestSellUsd).toBe(250);
    expect(result.activity.uniqueTraders).toBe(2);
    expect(result.activity.uniquePools).toBe(2);
    expect(result.activity.providerFlaggedAnomalousTrades).toBe(1);
    expect(result.activity.paginationComplete).toBe(true);
    expect(result.provider.tradePages).toBe(10);
    expect(result.provider.tradeRecords).toBe(2);
    expect(result.provider.tradePaginationComplete).toBe(true);
    expect(result.provider.tradeSamplingMode).toBe("time_stratified_range");
    expect(result.provider.tradeSampleWindowCount).toBe(10);
    expect(result.relatedWallets).toBe(3);
    expect(result.evidence).toHaveLength(8);
    expect(result.evidence.some((item) => item.title === "High top-holder concentration" || item.title === "Broad top-holder distribution")).toBe(false);
    expect(result.evidence.find((item) => item.relatedEntityAddress === HOLDER)?.polarity).toBe("neutral");
    expect(result.provider.successfulEndpoints).toHaveLength(4);
    expect(result.holderTrend.points).toBe(30);
    expect(result.holderTrend.firstCount).toBe(5000);
    expect(result.holderTrend.lastCount).toBe(5145);
    expect(result.holderTrend.change).toBe(145);
    expect(result.holderTrend.changePct).toBe(2.9);
    expect(result.holderTrend.latestCountDifferencePct).toBe(0);
    expect(result.holderTrend.latestCountMatchesCurrentInfo).toBe(true);
    expect(result.holderTrend.complete).toBe(true);
    expect(client.getHoldersChart).toHaveBeenCalledWith(MINT, 30);
    expect(batch).toHaveBeenCalledOnce();
    expect(client.getTopHolders).toHaveBeenCalledWith(MINT, 40, false);
    expect(result.provider.holderSampleCount).toBe(1);
    expect(result.provider.holderTotalCount).toBe(5145);
    expect(result.provider.holderSampleComplete).toBe(false);
    expect(result.provider.holderLedgerComplete).toBe(false);
  });

  it("marks a fully returned top-40 request complete without claiming the full holder ledger", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getTopHolders = vi.fn(async () => ({
      data: {
        attributes: {
          holders: Array.from({ length: 40 }, (_, index) => ({
            rank: index + 1,
            address: index === 0 ? HOLDER : `${index + 1}${"2".repeat(39)}`,
            amount: String(1000 - index),
            percentage: "0.1",
            value: "100",
            label: null,
          })),
        },
      },
    }));

    const result = await investigateToken(db, client, MINT);

    expect(result.provider.holderSampleCount).toBe(40);
    expect(result.provider.holderTotalCount).toBe(5145);
    expect(result.provider.holderSampleComplete).toBe(true);
    expect(result.provider.holderLedgerComplete).toBe(false);
    expect(result.provider.coverage).toBeGreaterThan(0.571);
    expect(result.provider.incompleteEndpoints.some((item) => item.endpoint.includes("top_holders"))).toBe(false);
  });

  it("reports a severe CoinGecko price collapse even when verified 30-day trading activity is sparse", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    const start = Date.UTC(2026, 10, 12);
    client.getTokenOhlcv = vi.fn(async () => ({
      data: { attributes: { ohlcv_list: Array.from({ length: 30 }, (_, index) => {
        const timestamp = Math.floor((start + index * 86_400_000) / 1000);
        const close = index === 29 ? 0 : 1;
        return [timestamp, close, close, close, close, index === 29 ? 0 : 100];
      }) } },
    }));
    const fiveTrades = Array.from({ length: 5 }, (_, index) => ({
      attributes: {
        kind: index < 2 ? "buy" : "sell",
        volume_in_usd: "10",
        tx_from_address: `${index + 2}${"2".repeat(39)}`,
        block_timestamp: new Date(start + [0, 7, 14, 21, 29][index] * 86_400_000).toISOString(),
        pool_address: "POOL-1",
      },
    }));
    let rangeCalls = 0;
    client.getTokenTradesRange = vi.fn(async () => ({
      data: rangeCalls++ === 0 ? fiveTrades : [],
      meta: { next_cursor: null },
    }));

    const result = await investigateToken(db, client, MINT);
    const collapse = result.evidence.find((item) => item.id === "market-price-collapse");
    const sparse = result.evidence.find((item) => item.id === "sparse-observed-trading");

    expect(result.marketHistory.priceChangePct).toBe(-100);
    expect(collapse?.polarity).toBe("risk");
    expect(collapse?.title).toBe("Severe observed price collapse");
    expect(collapse?.detail).toContain("does not, by itself, prove a rug pull");
    expect(result.activity.tradeCount).toBe(5);
    expect(result.activity.windowVerified).toBe(true);
    expect(sparse?.polarity).toBe("neutral");
    expect(sparse?.evidenceClass).toBe("annotation");
    expect(result.assessment.verdict).toBe("CAUTION");
  });

  it("paginates top pools until a short page proves the returned set is complete", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    const getPools = vi.fn(async (_address: string, page = 1) => ({
      data: Array.from({ length: page < 3 ? 20 : 7 }, (_, index) => ({
        attributes: { address: `POOL-${page}-${index}`, reserve_in_usd: "10" },
      })),
    }));
    client.getPools = getPools;

    const result = await investigateToken(db, client, MINT);

    expect(getPools).toHaveBeenCalledTimes(3);
    expect(getPools.mock.calls.map((call) => call[1])).toEqual([1, 2, 3]);
    expect(result.provider.poolPages).toBe(3);
    expect(result.provider.poolRecords).toBe(47);
    expect(result.provider.poolPaginationComplete).toBe(true);
    expect(result.provider.poolRecordsTruncated).toBe(false);
  });

  it("caps top-pool pagination at three pages and marks the pool set partial", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    const getPools = vi.fn(async () => ({
      data: Array.from({ length: 20 }, (_, index) => ({
        attributes: { address: `POOL-${index}`, reserve_in_usd: "10" },
      })),
    }));
    client.getPools = getPools;

    const result = await investigateToken(db, client, MINT);

    expect(getPools).toHaveBeenCalledTimes(3);
    expect(result.provider.poolPages).toBe(3);
    expect(result.provider.poolRecords).toBe(60);
    expect(result.provider.poolPaginationComplete).toBe(false);
    expect(result.provider.poolRecordsTruncated).toBe(true);
    const poolIncomplete = result.provider.incompleteEndpoints.find((item) => item.endpoint.includes("/pools"));
    expect(poolIncomplete?.reason).toContain("3-page collection limit was reached");
  });

  it("selects an age-qualified supported pool and captures cursor-paginated liquidity events", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    const created = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();
    client.getPools = vi.fn(async () => ({
      data: [
        {
          attributes: { address: "NEW-POOL", pool_created_at: created(2), transactions: { h24: { sells: 5000 } } },
          relationships: { dex: { data: { id: "pumpswap" } } },
        },
        {
          attributes: { address: "OLD-POOL", pool_created_at: created(45), transactions: { h24: { sells: 100 } } },
          relationships: { dex: { data: { id: "pumpswap" } } },
        },
        {
          attributes: { address: "UNSUPPORTED-OLD-POOL", pool_created_at: created(90), transactions: { h24: { sells: 9000 } } },
          relationships: { dex: { data: { id: "raydium-clmm" } } },
        },
      ],
    }));
    const liquidity = vi.fn(async (_poolAddress: string, options?: { perPage?: number; cursor?: string }) =>
      options?.cursor
        ? { data: [{ attributes: { kind: "remove", volume_in_usd: "4500" } }], meta: { next_cursor: null } }
        : { data: [{ attributes: { kind: "add", volume_in_usd: "2000" } }], meta: { next_cursor: "cursor-2" } },
    );
    client.getPoolLiquidityEvents = liquidity;

    const result = await investigateToken(db, client, MINT);

    expect(liquidity).toHaveBeenCalledTimes(2);
    expect(liquidity.mock.calls[0][0]).toBe("OLD-POOL");
    expect(liquidity.mock.calls[0][1]).toEqual({ perPage: 50 });
    expect(liquidity.mock.calls[1][1]).toEqual({ perPage: 50, cursor: "cursor-2" });
    expect(result.provider.liquidityEvents.poolAddress).toBe("OLD-POOL");
    expect(result.provider.liquidityEvents.dex).toBe("pumpswap");
    expect(result.provider.liquidityEvents.poolSelection).toBe("supported_pool_with_29d_age_and_observed_sells");
    expect(result.provider.liquidityEvents.pageCount).toBe(2);
    expect(result.provider.liquidityEvents.eventCount).toBe(2);
    expect(result.provider.liquidityEvents.addCount).toBe(1);
    expect(result.provider.liquidityEvents.removeCount).toBe(1);
    expect(result.provider.liquidityEvents.totalVolumeUsd).toBe(6500);
    expect(result.provider.liquidityEvents.largestRemoveUsd).toBe(4500);
    expect(result.provider.liquidityEvents.complete).toBe(true);
  });

  it("does not query liquidity events for unsupported or unsampled pool DEXes", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getPools = vi.fn(async () => ({
      data: [{
        attributes: {
          address: "UNSUPPORTED-POOL",
          pool_created_at: new Date(Date.now() - 60 * 86_400_000).toISOString(),
          transactions: { h24: { sells: 100 } },
        },
        relationships: { dex: { data: { id: "raydium-clmm" } } },
      }],
    }));
    const liquidity = vi.fn(async () => ({ data: [], meta: { next_cursor: null } }));
    client.getPoolLiquidityEvents = liquidity;

    const result = await investigateToken(db, client, MINT);

    expect(liquidity).not.toHaveBeenCalled();
    expect(result.provider.liquidityEvents.poolAddress).toBeNull();
    expect(result.provider.liquidityEvents.eventCount).toBe(0);
  });

  it("falls back to top-pool daily OHLCV when token-level OHLCV is restricted", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getTokenOhlcv = vi.fn(async () => {
      throw new CoinGeckoError("Token OHLCV requires a higher CoinGecko plan.", 403);
    });
    client.getPoolOhlcv = pagedOhlcv(ohlcvPayload());

    const result = await investigateToken(db, client, MINT);

    expect(client.getPoolOhlcv).toHaveBeenCalledWith("POOL-1", "day", 1, 183, true);
    expect(result.marketHistory.source).toBe("pool_fallback");
    expect(result.marketHistory.complete).toBe(false);
    expect(result.marketHistory.historyTruncated).toBe(true);
    expect(result.provider.ohlcvSource).toBe("pool_fallback");
  });

  it("falls back to the first returned pool when token OHLCV has no valid candles", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getTokenOhlcv = vi.fn(async () => ({ data: { attributes: { ohlcv_list: [] } } }));
    client.getPoolOhlcv = pagedOhlcv(ohlcvPayload());
    const result = await investigateToken(db, client, MINT);
    expect(client.getPoolOhlcv).toHaveBeenCalledWith("POOL-1", "day", 1, 183, true);
    expect(result.marketHistory.source).toBe("pool_fallback");
    expect(result.marketHistory.complete).toBe(false);
    expect(result.marketHistory.historyTruncated).toBe(true);
  });

  it("selects the highest-liquidity pool with the investigated mint as its base token", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getPools = vi.fn(async () => ({
      data: [
        {
          attributes: { address: "QUOTE-SIDE-POOL", reserve_in_usd: "90000" },
          relationships: { base_token: { data: { id: "solana-OTHER" } }, quote_token: { data: { id: `solana_${MINT}` } } },
        },
        {
          attributes: { address: "BASE-LOW-LIQUIDITY", reserve_in_usd: "10000" },
          relationships: { base_token: { data: { id: `solana_${MINT}` } } },
        },
        {
          attributes: { address: "BASE-HIGH-LIQUIDITY", reserve_in_usd: "50000" },
          relationships: { base_token: { data: { id: `solana_${MINT}` } } },
        },
      ],
    }));
    client.getTokenOhlcv = vi.fn(async () => {
      throw new CoinGeckoError("Token OHLCV requires a higher CoinGecko plan.", 403);
    });
    client.getPoolOhlcv = pagedOhlcv(ohlcvPayload());

    await investigateToken(db, client, MINT);

    expect(client.getPoolOhlcv).toHaveBeenCalledWith("BASE-HIGH-LIQUIDITY", "day", 1, 183, true);
    expect(client.getPoolOhlcv).not.toHaveBeenCalledWith("QUOTE-SIDE-POOL", "day", 1, 183, true);
  });

  it("does not use a quote-side pool as a substitute for the token's own OHLCV", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getPools = vi.fn(async () => ({
      data: [{
        attributes: { address: "QUOTE-SIDE-POOL", reserve_in_usd: "90000" },
        relationships: { base_token: { data: { id: "solana-OTHER" } }, quote_token: { data: { id: `solana_${MINT}` } } },
      }],
    }));
    client.getTokenOhlcv = vi.fn(async () => {
      throw new CoinGeckoError("Token OHLCV requires a higher CoinGecko plan.", 403);
    });
    client.getPoolOhlcv = vi.fn(async () => ohlcvPayload());

    const result = await investigateToken(db, client, MINT);

    expect(client.getPoolOhlcv).not.toHaveBeenCalled();
    expect(result.marketHistory.source).toBe("unavailable");
    expect(result.marketHistory.complete).toBe(false);
  });

  it("caps token OHLCV to one six-month page and marks older history truncated", async () => {
    const { db, statement } = fakeDatabase();
    const client = healthyClient();
    const firstPage = ohlcvPayload(30, Date.UTC(2026, 10, 12));
    const tokenOhlcvMock = vi.fn(async () => firstPage);
    client.getTokenOhlcv = tokenOhlcvMock;

    const result = await investigateToken(db, client, MINT);

    expect(tokenOhlcvMock).toHaveBeenCalledTimes(1);
    expect(result.marketHistory.points).toBe(30);
    expect(result.marketHistory.spanDays).toBe(30);
    expect(result.marketHistory.complete).toBe(false);
    expect(result.marketHistory.historyTruncated).toBe(true);
    expect(result.marketHistory.candles).toHaveLength(30);
    const recordedEndpoints = statement.bind.mock.calls
      .map((call) => call[4])
      .filter((value): value is string => typeof value === "string" && value.includes("/ohlcv/day"));
    expect(recordedEndpoints).toContain(
      `/onchain/networks/solana/tokens/${MINT}/ohlcv/day?aggregate=1&limit=183&currency=usd&include_empty_intervals=true`,
    );
    expect(client.getPoolOhlcv).toHaveBeenCalledWith("POOL-1", "day", 1, 183, true);
    expect(result.marketHistory.source).toBe("token_ohlcv");
  });
  it("marks OHLCV history truncated after one six-month page when older candles remain", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    const start = Date.UTC(2026, 11, 14) - 182 * 86_400_000;
    const tokenOhlcvMock = vi.fn(async () => ohlcvPayload(183, start));
    client.getTokenOhlcv = tokenOhlcvMock;

    const result = await investigateToken(db, client, MINT);

    expect(tokenOhlcvMock).toHaveBeenCalledTimes(1);
    expect(result.marketHistory.pageCount).toBe(1);
    expect(result.marketHistory.points).toBe(183);
    expect(result.marketHistory.complete).toBe(false);
    expect(result.marketHistory.historyTruncated).toBe(true);
    expect(result.marketHistory.priceChangeWindowDays).toBe(30);
    expect(result.marketHistory.priceChangeWindowPoints).toBe(30);
    expect(client.getPoolOhlcv).not.toHaveBeenCalled();
  });
  it("prefers matching base-token pool OHLCV when it improves partial token history", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getTokenOhlcv = pagedOhlcv(ohlcvPayload(3));
    client.getPoolOhlcv = pagedOhlcv(ohlcvPayload(30));

    const result = await investigateToken(db, client, MINT);

    expect(client.getPoolOhlcv).toHaveBeenCalledWith("POOL-1", "day", 1, 183, true);
    expect(result.marketHistory.source).toBe("pool_fallback");
    expect(result.marketHistory.points).toBe(30);
    expect(result.marketHistory.complete).toBe(false);
    expect(result.marketHistory.historyTruncated).toBe(true);
  });

  it("retains token-level OHLCV when the matching pool fallback has worse coverage", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getTokenOhlcv = pagedOhlcv(ohlcvPayload(3));
    client.getPoolOhlcv = pagedOhlcv(ohlcvPayload(2));

    const result = await investigateToken(db, client, MINT);

    expect(result.marketHistory.source).toBe("token_ohlcv");
    expect(result.marketHistory.points).toBe(3);
    expect(result.marketHistory.complete).toBe(false);
    expect(result.marketHistory.historyTruncated).toBe(true);
    expect(result.provider.ohlcvSource).toBe("token_ohlcv");
  });

  it("keeps a short holder chart partial and reports its observed change", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getHoldersChart = vi.fn(async () => holderChartPayload(7, 1000, -10));

    const result = await investigateToken(db, client, MINT);

    expect(result.holderTrend.points).toBe(7);
    expect(result.holderTrend.firstCount).toBe(1000);
    expect(result.holderTrend.lastCount).toBe(940);
    expect(result.holderTrend.change).toBe(-60);
    expect(result.holderTrend.changePct).toBe(-6);
    expect(result.holderTrend.complete).toBe(false);
    expect(result.holderTrend.latestCountMatchesCurrentInfo).toBe(false);
    expect(result.provider.holderHistoryComplete).toBe(false);
    expect(result.provider.incompleteEndpoints.some((item) => item.endpoint.includes("/holders_chart"))).toBe(true);
  });

  it("treats the CoinGecko no-authority sentinel as revoked", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getTokenInfo = vi.fn(async () => ({
      data: { attributes: {
        name: "Wrapped SOL",
        symbol: "SOL",
        holders: { count: 3_900_000, distribution_percentage: { top_10: "59.44" } },
        mint_authority: "no",
        freeze_authority: "no",
        is_honeypot: false,
      } },
    }));
    const result = await investigateToken(db, client, MINT);
    const authorityFindings = result.evidence.filter((item) => item.domain === "authority");
    expect(authorityFindings).toHaveLength(2);
    expect(authorityFindings.every((item) => item.title.endsWith("revoked"))).toBe(true);
    expect(result.evidence.some((item) => item.title.includes("remains active"))).toBe(false);
  });

  it("continues to flag concrete active authority addresses", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getTokenInfo = vi.fn(async () => ({
      data: { attributes: {
        name: "Example Token",
        symbol: "EX",
        mint_authority: "MintAuthority111111111111111111111111111111",
        freeze_authority: "FreezeAuthority111111111111111111111111111",
        is_honeypot: false,
      } },
    }));
    const result = await investigateToken(db, client, MINT);
    const authorityFindings = result.evidence.filter((item) => item.domain === "authority");
    expect(authorityFindings).toHaveLength(2);
    expect(authorityFindings.every((item) => item.title.endsWith("remains active"))).toBe(true);
  });

  it("does not infer safety when provider data contains no scorable signals", async () => {
    const { db } = fakeDatabase();
    const client: CoinGeckoTokenSource = {
      getToken: vi.fn(async () => ({ data: { attributes: { name: "Unknown", symbol: "UNK" } } })),
      getTokenInfo: vi.fn(async () => ({ data: { attributes: { name: "Unknown", symbol: "UNK" } } })),
      getPools: vi.fn(async () => ({ data: [] })),
      getTopHolders: vi.fn(async () => ({ data: { attributes: { holders: [] } } })),
      getHoldersChart: vi.fn(async () => holderChartPayload()),
      getTokenOhlcv: pagedOhlcv(ohlcvPayload()),
      getPoolOhlcv: pagedOhlcv(ohlcvPayload()),
      getTokenTrades: vi.fn(async () => ({ data: [], meta: { next_cursor: null } })),
      getTokenTradesRange: vi.fn(async () => ({ data: [], meta: { next_cursor: null } })),
    };
    const result = await investigateToken(db, client, MINT);

    expect(result.status).toBe("partial");
    expect(result.assessment.verdict).toBe("INSUFFICIENT DATA");
    expect(result.assessment.riskScore).toBeNull();
    expect(result.assessment.coverage).toBe(0);
  });


  it("verifies empty trade windows for a low-cap token without scoring sparse activity as fraud", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getToken = vi.fn(async () => ({
      data: { attributes: {
        name: "Low Cap Example",
        symbol: "LOW",
        price_usd: "0.001",
        market_cap_usd: "5000",
        total_reserve_in_usd: "10",
        volume_usd: { h24: "0.05" },
      } },
    }));
    client.getTokenTradesRange = vi.fn(async () => ({ data: [], meta: { next_cursor: null } }));

    const result = await investigateToken(db, client, MINT);
    const sparse = result.evidence.find((item) => item.id === "sparse-observed-trading");
    const activityDomain = result.assessment.domains.find((item) => item.domain === "market_activity");

    expect(result.token.marketCapUsd).toBe(5000);
    expect(result.token.liquidityUsd).toBe(10);
    expect(result.activity.tradeCount).toBe(0);
    expect(result.activity.windowVerified).toBe(true);
    expect(result.provider.tradeWindowVerified).toBe(true);
    expect(sparse?.title).toBe("Very few trades observed");
    expect(sparse?.detail).toContain("CoinGecko returned 0 trades");
    expect(sparse?.polarity).toBe("neutral");
    expect(sparse?.evidenceClass).toBe("annotation");
    expect(activityDomain?.riskScore).toBeNull();
    expect(result.evidence.find((item) => item.id === "liquidity-depth-low")?.polarity).toBe("risk");
    expect(result.assessment.verdict).not.toBe("HEALTHY");
  });

  it("labels recurring seller activity only across distinct time-stratified windows", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    let responseWindow = 0;
    const seller = "22222222222222222222222222222222";
    const getTokenTradesRange = vi.fn(async (_address: string, options: { from: string; to: string }) => {
      responseWindow += 1;
      const from = Number(options.from);
      const to = Number(options.to);
      const timestamp = responseWindow === 1 ? from : responseWindow === 10 ? to : Math.floor((from + to) / 2);
      const data = [1, 5, 10].includes(responseWindow)
        ? [{
            attributes: {
              kind: "sell",
              volume_in_usd: "100",
              tx_from_address: seller,
              pool_address: "POOL-1",
              block_timestamp: new Date(timestamp * 1000).toISOString(),
            },
          }]
        : [];
      return { data, meta: { next_cursor: null } };
    });
    client.getTokenTradesRange = getTokenTradesRange;

    const result = await investigateToken(db, client, MINT);
    const sellerEvidence = result.evidence.find((item) => item.title.includes("recurring seller (sample)"));

    expect(getTokenTradesRange).toHaveBeenCalledTimes(10);
    expect(result.activity.tradeCount).toBe(3);
    expect(result.activity.sellCount).toBe(3);
    expect(result.activity.uniqueTraders).toBe(1);
    expect(result.provider.tradeWindowVerified).toBe(true);
    expect(result.evidence.map((item) => item.title)).toContain("Observed token trader #1 — recurring seller (sample)");
    expect(sellerEvidence?.detail).toContain("3 distinct 3-day sample windows out of 10");
    expect(sellerEvidence?.relatedEntityAddress).toBeTruthy();
    expect(result.relatedWallets).toBe(2);
    expect(sellerEvidence?.detail).toContain("this meets the descriptive recurring-seller threshold");
  });

  it("falls back to the legacy 30-day cursor endpoint when range access is plan restricted", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getTokenTradesRange = vi.fn(async () => {
      throw new CoinGeckoError("Range endpoint is not included in this plan.", 403);
    });
    client.getTokenTrades = vi.fn(async () => ({
      data: [{ attributes: { kind: "sell", volume_in_usd: "25", tx_from_address: "Trader-A", pool_address: "POOL-1" } }],
      meta: { next_cursor: null },
    }));

    const result = await investigateToken(db, client, MINT);

    expect(client.getTokenTradesRange).toHaveBeenCalledOnce();
    expect(client.getTokenTrades).toHaveBeenCalledOnce();
    expect(result.provider.tradeSamplingMode).toBe("legacy_cursor");
    expect(result.provider.tradeWindowVerified).toBe(false);
    expect(result.provider.tradeSampleWindowCount).toBe(0);
    expect(result.activity.tradeCount).toBe(1);
    expect(result.evidence.some((item) => item.title.includes("recurring seller"))).toBe(false);
  });

  it("does not coerce missing token trade volume into zero", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getTokenTradesRange = firstTradeRange({
      data: [
        { attributes: { kind: "buy", tx_from_address: "Trader-A", pool_address: "POOL-1" } },
        { attributes: { kind: "sell", volume_in_usd: "25", tx_from_address: "Trader-B", pool_address: "POOL-2" } },
      ],
      meta: { next_cursor: null },
    });
    const result = await investigateToken(db, client, MINT);

    expect(result.activity.buyCount).toBe(1);
    expect(result.activity.buyVolumeUsd).toBeNull();
    expect(result.activity.buyVolumePricedCount).toBe(0);
    expect(result.activity.buyVolumeCoverage).toBe(0);
    expect(result.activity.sellVolumeUsd).toBe(25);
    expect(result.activity.sellVolumePricedCount).toBe(1);
    expect(result.activity.sellVolumeCoverage).toBe(1);
  });

  it("measures transaction-sender buy and sell concentration without inferring ownership", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getTokenTradesRange = firstTradeRange({
      data: [
        { attributes: { kind: "sell", volume_in_usd: "60", tx_from_address: "Seller-A", pool_address: "POOL-1" } },
        { attributes: { kind: "sell", volume_in_usd: "30", tx_from_address: "Seller-B", pool_address: "POOL-1" } },
        { attributes: { kind: "sell", volume_in_usd: "10", tx_from_address: "Seller-C", pool_address: "POOL-2" } },
        { attributes: { kind: "buy", volume_in_usd: "100", tx_from_address: "Buyer-D", pool_address: "POOL-2" } },
      ],
      meta: { next_cursor: null },
    });

    const result = await investigateToken(db, client, MINT);

    expect(result.activity.topSellerShare).toBe(0.6);
    expect(result.activity.topFiveSellerShare).toBe(1);
    expect(result.activity.topFiveBuyerShare).toBe(1);
    expect(result.activity.senderCoverage).toBe(1);
    expect(result.activity.senderConcentrationSampleComplete).toBe(true);
  });

  it("scores concentrated selling only with a verified 30-day sample and broad sender coverage", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    const start = Date.now() - 29 * 86_400_000;
    const offsets = [0, 3, 6, 9, 12, 15, 18, 21, 24, 29];
    const trades = offsets.map((day, index) => ({
      attributes: {
        kind: "sell",
        volume_in_usd: index < 5 ? "17.8" : "2.2",
        tx_from_address: String(index + 1).repeat(32),
        block_timestamp: new Date(start + day * 86_400_000).toISOString(),
        pool_address: "POOL-1",
        is_anomalous: index === 0,
      },
    }));
    client.getTokenTradesRange = firstTradeRange({
      data: trades,
      meta: { next_cursor: null },
    });

    const result = await investigateToken(db, client, MINT);
    const concentration = result.evidence.find((item) => item.id === "top-five-seller-concentration");

    expect(result.provider.tradeWindowVerified).toBe(true);
    expect(result.activity.senderCoverage).toBe(1);
    expect(result.activity.topFiveSellerShare).toBe(0.89);
    expect(concentration?.polarity).toBe("risk");
    expect(concentration?.title).toBe("High observed seller concentration");
    expect(concentration?.detail).toContain("89.0%");
    const flaggedWallet = result.evidence.find((item) => item.relatedEntityAddress === "1".repeat(32));
    const unflaggedWallet = result.evidence.find((item) => item.relatedEntityAddress === "2".repeat(32));
    expect(flaggedWallet?.polarity).toBe("risk");
    expect(flaggedWallet?.evidenceClass).toBe("annotation");
    expect(unflaggedWallet?.polarity).toBe("reassuring");
    expect(unflaggedWallet?.evidenceClass).toBe("annotation");
    expect(result.assessment.verdict).toBe("CAUTION");
    expect(result.assessment.riskScore).not.toBeNull();
  });

  it("keeps a high seller-concentration warning visible when the returned trade sample is incomplete", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    const start = Date.now() - 29 * 86_400_000;
    const offsets = [0, 3, 6, 9, 12, 15, 18, 21, 24, 29];
    const trades = offsets.map((day, index) => ({
      attributes: {
        kind: "sell",
        volume_in_usd: index < 5 ? "17.8" : "2.2",
        tx_from_address: String(index + 1).repeat(32),
        block_timestamp: new Date(start + day * 86_400_000).toISOString(),
        pool_address: "POOL-1",
      },
    }));
    client.getTokenTradesRange = vi.fn(async () => ({
      data: trades,
      meta: { next_cursor: "repeating-cursor" },
    }));

    const result = await investigateToken(db, client, MINT);
    const concentration = result.evidence.find((item) => item.id === "top-five-seller-concentration-provisional");

    expect(result.provider.tradeWindowVerified).toBe(false);
    expect(result.activity.topFiveSellerShare).toBe(0.89);
    expect(concentration?.title).toBe("Preliminary high seller concentration");
    expect(concentration?.evidenceClass).toBe("derived");
    expect(concentration?.detail).toContain("not fully verified");
    expect(result.assessment.verdict).toBe("CAUTION");
    expect(result.assessment.riskScore).not.toBeNull();
    expect(result.assessment.confidence).not.toBe("insufficient");
  });

  it("calculates top-ten holder concentration only from ten complete percentage records", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getTopHolders = vi.fn(async () => ({
      data: {
        attributes: {
          holders: Array.from({ length: 10 }, (_, index) => ({
            rank: index + 1,
            address: `1111111111111111111111111111111${"123456789A"[index]}`,
            percentage: "8.5",
          })),
        },
      },
    }));
    const result = await investigateToken(db, client, MINT);
    expect(result.token.top10HolderConcentrationPct).toBe(85);
    expect(result.token.topHoldersSampled).toBe(10);
    const concentrationFinding = result.evidence.find((item) => item.title === "High top-holder concentration");
    expect(concentrationFinding?.detail).toContain("85.00%");
    expect(result.evidence.some((item) => item.title === "Broad top-holder distribution")).toBe(false);

    client.getTopHolders = vi.fn(async () => ({
      data: {
        attributes: {
          holders: Array.from({ length: 9 }, (_, index) => ({
            rank: index + 1,
            address: `1111111111111111111111111111111${"123456789A"[index]}`,
            percentage: "5.5",
          })),
        },
      },
    }));
    const incomplete = await investigateToken(db, client, MINT);
    expect(incomplete.token.top10HolderConcentrationPct).toBeNull();

    client.getTopHolders = vi.fn(async () => ({
      data: {
        attributes: {
          holders: Array.from({ length: 10 }, (_, index) => ({
            rank: index + 1,
            address: `1111111111111111111111111111111${"123456789A"[index]}`,
            ...(index === 4 ? {} : { percentage: "5.5" }),
          })),
        },
      },
    }));
    const missingPercentage = await investigateToken(db, client, MINT);
    expect(missingPercentage.token.top10HolderConcentrationPct).toBeNull();
  });

  it("keeps one page per time-stratified trade window and marks cursored windows partial", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    let firstWindowStart: number | null = null;
    const getTokenTradesRange = vi.fn(async (_address: string, options: { from: string; to: string; perPage?: number; cursor?: string }) => {
      const from = Number(options.from);
      const to = Number(options.to);
      if (firstWindowStart === null) firstWindowStart = from;
      const windowIndex = Math.round((from - firstWindowStart) / (3 * 24 * 60 * 60));
      const timestamp = windowIndex === 0 ? from : windowIndex === 9 ? to : Math.floor((from + to) / 2);
      return {
        data: [{
          attributes: {
            kind: "sell",
            volume_in_usd: "10",
            tx_from_address: "22222222222222222222222222222222",
            pool_address: "POOL-1",
            block_timestamp: new Date(timestamp * 1000).toISOString(),
          },
        }],
        meta: { next_cursor: !options.cursor && windowIndex === 4 ? "more-in-window" : null },
      };
    });
    client.getTokenTradesRange = getTokenTradesRange;
    const result = await investigateToken(db, client, MINT);

    expect(getTokenTradesRange).toHaveBeenCalledTimes(10);
    expect(getTokenTradesRange.mock.calls[0]?.[1]?.perPage).toBe(45);
    expect(Number(getTokenTradesRange.mock.calls[0]?.[1]?.to) - Number(getTokenTradesRange.mock.calls[0]?.[1]?.from)).toBe(259199);
    expect(Number(getTokenTradesRange.mock.calls[1]?.[1]?.from)).toBe(Number(getTokenTradesRange.mock.calls[0]?.[1]?.to) + 1);
    
    expect(result.activity.tradeCount).toBe(10);
    expect(result.provider.tradePages).toBe(10);
    expect(result.provider.tradeRecords).toBe(10);
    expect(result.provider.tradeSamplingMode).toBe("time_stratified_range");
    expect(result.provider.tradeSampleWindowCount).toBe(10);
    expect(result.provider.tradeSampleWindowPageLimit).toBe(1);
    expect(result.provider.tradeSampleWindowsQueried).toBe(10);
    expect(result.provider.tradeSampleWindowsUnqueried).toBe(0);
    expect(result.provider.tradeSampleWindowsWithMore).toBe(1);
    expect(result.provider.tradeSampleSpanSeconds).toBe(2591999);
    expect(result.provider.tradeWindowVerified).toBe(false);
    expect(result.provider.tradePayloadBytes).toBeGreaterThan(0);
    expect(result.provider.tradePayloadBytes).toBeLessThanOrEqual(1_000_000);
    expect(result.activity.paginationComplete).toBe(false);
    expect(result.activity.recordsTruncated).toBe(true);
    expect(result.provider.tradePaginationComplete).toBe(false);
    expect(result.provider.tradeRecordsTruncated).toBe(true);
  });

  it("verifies the requested trade window only when every sampled range is complete and spans at least 29 days", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    let responseWindow = 0;
    const getTokenTradesRange = vi.fn(async (_address: string, options: { from: string; to: string }) => {
      responseWindow += 1;
      const from = Number(options.from);
      const to = Number(options.to);
      const timestamp = responseWindow === 1 ? from : responseWindow === 10 ? to : Math.floor((from + to) / 2);
      return {
        data: [{ attributes: { kind: "sell", volume_in_usd: "10", block_timestamp: new Date(timestamp * 1000).toISOString() } }],
        meta: { next_cursor: null },
      };
    });
    client.getTokenTradesRange = getTokenTradesRange;
    const result = await investigateToken(db, client, MINT);

    expect(getTokenTradesRange).toHaveBeenCalledTimes(10);
    expect(result.provider.tradePaginationComplete).toBe(true);
    expect(result.provider.tradeSampleSpanSeconds).toBeGreaterThanOrEqual(29 * 24 * 60 * 60);
    expect(result.provider.tradeWindowVerified).toBe(true);
    expect(result.activity.windowVerified).toBe(true);
  });

  it("stops trade collection before the persisted observation exceeds its byte budget", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    let responsePage = 0;
    const getTokenTradesRange = vi.fn(async () => {
      responsePage += 1;
      return {
        data: Array.from({ length: 45 }, () => ({
          attributes: { kind: "sell", volume_in_usd: "10", description: "x".repeat(5000) },
        })),
        meta: { next_cursor: `budget-cursor-${responsePage}` },
      };
    });
    client.getTokenTradesRange = getTokenTradesRange;

    const result = await investigateToken(db, client, MINT);

    expect(getTokenTradesRange).toHaveBeenCalledTimes(5);
    expect(result.provider.tradePages).toBe(4);
    expect(result.provider.tradeRecords).toBe(180);
    expect(result.provider.tradePayloadSizeLimitReached).toBe(true);
    expect(result.provider.tradePayloadBytes).toBeLessThanOrEqual(1_000_000);
    expect(result.provider.tradeSampleWindowsQueried).toBe(4);
    expect(result.provider.tradeSampleWindowsUnqueried).toBe(6);
    expect(result.provider.tradeRecordsTruncated).toBe(true);
  });

  it("marks every sampled range with a next cursor as truncated without reusing cursors across windows", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    let responseWindow = 0;
    const getTokenTradesRange = vi.fn(async (_address: string, options: { from: string; to: string }) => {
      responseWindow += 1;
      const from = Number(options.from);
      const to = Number(options.to);
      const timestamp = responseWindow === 1 ? from : responseWindow === 10 ? to : Math.floor((from + to) / 2);
      return {
        data: [{ attributes: { kind: "sell", volume_in_usd: "10", block_timestamp: new Date(timestamp * 1000).toISOString() } }],
        meta: { next_cursor: "same-cursor" },
      };
    });
    client.getTokenTradesRange = getTokenTradesRange;
    const result = await investigateToken(db, client, MINT);

    expect(getTokenTradesRange).toHaveBeenCalledTimes(10);
    expect(result.activity.tradeCount).toBe(10);
    expect(result.activity.paginationComplete).toBe(false);
    expect(result.activity.recordsTruncated).toBe(true);
    expect(result.provider.tradeSampleWindowsWithMore).toBe(10);
    expect(result.provider.tradeCursorCycleDetected).toBe(false);
  });

  it("does not mark malformed trade responses as complete", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getTokenTradesRange = vi.fn(async () => ({ data: [] }));
    const result = await investigateToken(db, client, MINT);

    expect(result.activity.paginationComplete).toBe(false);
    expect(result.activity.recordsTruncated).toBe(false);
    expect(result.provider.tradeRecordsTruncated).toBe(false);
    expect(result.provider.unavailableEndpoints.some((item) => item.endpoint.includes("/trades"))).toBe(true);
  });

  it("does not report more trade pages when the CoinGecko range request times out", async () => {
    const { db } = fakeDatabase();
    const client = healthyClient();
    client.getTokenTradesRange = vi.fn(async () => {
      throw new CoinGeckoError("CoinGecko request failed with HTTP 408.", 408);
    });

    const result = await investigateToken(db, client, MINT);

    expect(result.activity.tradeCount).toBe(0);
    expect(result.activity.paginationComplete).toBe(false);
    expect(result.activity.recordsTruncated).toBe(false);
    expect(result.provider.tradeRecordsTruncated).toBe(false);
    expect(result.provider.unavailableEndpoints.some((item) =>
      item.endpoint.includes("/trades") && item.status === 408
    )).toBe(true);
  });

  it("marks plan-restricted top-holder data unavailable without inventing holder wallets", async () => {
    const { db } = fakeDatabase();
    const base = healthyClient();
    const client: CoinGeckoTokenSource = {
      ...base,
      getTopHolders: vi.fn(async () => { throw new CoinGeckoError("CoinGecko request failed with HTTP 403.", 403); }),
    };
    const result = await investigateToken(db, client, MINT);

    expect(result.status).toBe("partial");
    expect(result.relatedWallets).toBe(2);
    expect(result.evidence.map((item) => item.relatedEntityAddress)).not.toContain(HOLDER);
    expect(result.provider.unavailableEndpoints.some((item) => item.status === 403 && item.endpoint.includes("holders"))).toBe(true);
    expect(result.provider.unavailableEndpoints[0].status).toBe(403);
    expect(result.provider.incompleteEndpoints.some((item) => item.endpoint.includes("/ohlcv"))).toBe(true);
    expect(result.provider.incompleteEndpoints[0].endpoint).toContain("/trades/range");
    expect(result.provider.incompleteEndpoints[0].reason).toContain("full 30-day coverage is not verified");
  });

  it("rejects malformed mint addresses before calling CoinGecko or D1", async () => {
    const { db, batch } = fakeDatabase();
    const client = healthyClient();
    await expect(investigateToken(db, client, "not-a-mint")).rejects.toThrow("Invalid Solana mint address");
    expect(client.getToken).not.toHaveBeenCalled();
    expect(batch).not.toHaveBeenCalled();
  });
});
