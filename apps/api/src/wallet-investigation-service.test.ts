import { describe, expect, it, vi } from "vitest";
import { investigateWallet, isValidSolanaWallet, type CoinGeckoWalletSource } from "./wallet-investigation-service";
import type { D1Database, D1PreparedStatement } from "./storage";

const WALLET = "11111111111111111111111111111111";

function fakeDatabase() {
  const statement = {
    bind: vi.fn(() => statement),
    first: vi.fn(async () => ({ id: "entity-wallet" })),
    all: vi.fn(async () => ({ success: true, results: [] })),
    run: vi.fn(async () => ({ success: true })),
  };
  const batch = vi.fn(async (statements: D1PreparedStatement[]) =>
    statements.map(() => ({ success: true })),
  );
  return {
    db: { prepare: vi.fn(() => statement), batch } as unknown as D1Database,
    batch,
  };
}

function walletClient(): CoinGeckoWalletSource {
  return {
    getWalletBalances: vi.fn(async () => ({ data: { attributes: {
      wallet_address: WALLET,
      total_holdings: 1,
      balances: [{ network: "solana", address: "TOKEN", symbol: "TEST", value_usd: "100" }],
    } } })),
    getWalletTrades: vi.fn(async () => ({ data: [
      { attributes: {
        kind: "buy", volume_in_usd: "50", from_token_address: "USDC",
        to_token_address: "TOKEN", pool_address: "POOL-1", block_timestamp: "2026-12-01T00:00:00Z",
      } },
      { attributes: {
        kind: "sell", volume_in_usd: "150", from_token_address: "TOKEN",
        to_token_address: "USDC", pool_address: "POOL-2", block_timestamp: "2026-12-02T00:00:00Z",
      } },
    ], meta: { next_cursor: null } })),
    getWalletTransfers: vi.fn(async () => ({ data: [
      { attributes: {
        direction: "in", from_address: "sender-wallet", to_address: WALLET, token_address: "TOKEN", amount: "1",
      } },
      { attributes: {
        direction: "out", from_address: WALLET, to_address: "receiver-wallet", token_address: "TOKEN-2", amount: "2",
      } },
    ], meta: { next_cursor: null } })),
    getWalletPnl: vi.fn(async () => ({ data: { attributes: {
      total_realized_pnl_usd: "12.50",
      total_unrealized_pnl_usd: "4.25",
      total_tokens: 2,
      token_stats: [
        { realized_pnl_usd: "10", unrealized_pnl_usd: "5" },
        { realized_pnl_usd: "-3", unrealized_pnl_usd: "0" },
      ],
    } } })),
  };
}

describe("independent wallet investigations", () => {
  it("captures four CoinGecko endpoints without inventing a safety verdict", async () => {
    const { db, batch } = fakeDatabase();
    const client = walletClient();
    const result = await investigateWallet(db, client, WALLET, "test-client-1234567890");

    expect(result.status).toBe("partial");
    expect(result.wallet.balanceAssetCount).toBe(1);
    expect(result.wallet.observedTradeCount).toBe(2);
    expect(result.wallet.observedTransferCount).toBe(2);
    expect(result.wallet.realizedPnlUsd).toBe(12.5);
    expect(result.wallet.unrealizedPnlUsd).toBe(4.25);
    expect(result.assessment.verdict).toBe("INSUFFICIENT DATA");
    expect(result.assessment.riskScore).toBeNull();
    expect(result.annotations).toHaveLength(4);
    expect(result.annotations.map((item) => item.sourceKey)).toEqual(["balances", "trades", "transfers", "pnl"]);
    expect(result.annotations.every((item) => item.detail.length > 20)).toBe(true);
    expect(result.provider.paginationComplete).toBe(true);
    expect(result.provider.historyCompleteness).toBe("complete_for_30_day_window");
    expect(result.provider.coverage).toBe(1);
    expect(result.behavior.buyCount).toBe(1);
    expect(result.behavior.sellCount).toBe(1);
    expect(result.behavior.buyVolumeUsd).toBe(50);
    expect(result.behavior.sellVolumeUsd).toBe(150);
    expect(result.behavior.buyVolumeCoverage).toBe(1);
    expect(result.behavior.sellVolumeCoverage).toBe(1);
    expect(result.behavior.pricedTradeCoverage).toBe(1);
    expect(result.behavior.netSellVolumeUsd).toBe(100);
    expect(result.behavioralDna.activityStyle).toBe("two-sided");
    expect(result.behavioralDna.tradeIntensityPerActiveDay).toBe(1);
    expect(result.behavioralDna.sellVolumeShare).toBe(0.75);
    expect(result.behavioralDna.largestSellShare).toBe(1);
    expect(result.behavioralDna.poolDiversity).toBe(1);
    expect(result.behavioralDna.tokenBreadth).toBe(1);
    expect(result.behavioralDna.transferCounterpartyDiversity).toBe(1);
    expect(result.behavioralDna.pnlWinRate).toBe(0.5);
    expect(result.behavioralDna.pricedTradeCoverage).toBe(1);
    expect(result.behavior.sellToBuyVolumeRatio).toBe(3);
    expect(result.behavior.largestSellUsd).toBe(150);
    expect(result.behavior.activeTradeDays).toBe(2);
    expect(result.behavior.incomingTransferCount).toBe(1);
    expect(result.behavior.outgoingTransferCount).toBe(1);
    expect(result.behavior.uniqueTransferCounterparties).toBe(2);
    expect(result.behavior.uniqueTransferTokens).toBe(2);
    expect(result.behavior.uniqueTradedTokens).toBe(1);
    expect(result.wallet.tradedTokens).toEqual([expect.objectContaining({
      address: "TOKEN", tradeCount: 2, buyCount: 1, sellCount: 1, volumeUsd: 200,
    })]);
    expect(result.behavior.uniquePools).toBe(2);
    expect(result.behavior.profitablePnlTokenCount).toBe(1);
    expect(result.behavior.losingPnlTokenCount).toBe(1);
    expect(result.provider.pnlPaginationComplete).toBe(true);
    expect(batch).toHaveBeenCalledOnce();
    expect(client.getWalletBalances).toHaveBeenCalledWith(WALLET, { page: 1, perPage: 25 });
    expect(result.provider.balancePages).toBe(1);
    expect(result.provider.balanceRecords).toBe(1);
    expect(result.provider.balancePaginationComplete).toBe(true);
    expect(client.getWalletTrades).toHaveBeenCalledWith(WALLET, expect.objectContaining({ perPage: 25, from: expect.any(String), to: expect.any(String) }));
    expect(client.getWalletTransfers).toHaveBeenCalledWith(WALLET, expect.objectContaining({ perPage: 25, from: expect.any(String), to: expect.any(String) }));
    expect(client.getWalletPnl).toHaveBeenCalledWith(WALLET, { page: 1, perPage: 300 });
  });

  it("paginates wallet balances until the provider-declared holding total is reached", async () => {
    const { db } = fakeDatabase();
    const client = walletClient();
    const balances = vi.fn(async (_address: string, options?: { page: number; perPage: number }) =>
      options?.page === 1
        ? { data: { attributes: {
            total_holdings: 26,
            balances: Array.from({ length: 25 }, (_, index) => ({ address: `token-${index}` })),
          } } }
        : { data: { attributes: {
            total_holdings: 26,
            balances: [{ address: "token-25" }],
          } } },
    );
    client.getWalletBalances = balances;

    const result = await investigateWallet(db, client, WALLET);

    expect(balances).toHaveBeenCalledTimes(2);
    expect(balances.mock.calls[0]?.[1]).toEqual({ page: 1, perPage: 25 });
    expect(balances.mock.calls[1]?.[1]).toEqual({ page: 2, perPage: 25 });
    expect(result.wallet.balanceAssetCount).toBe(26);
    expect(result.provider.balancePages).toBe(2);
    expect(result.provider.balanceRecords).toBe(26);
    expect(result.provider.balancePaginationComplete).toBe(true);
    expect(result.provider.balanceRecordsTruncated).toBe(false);
  });

  it("continues balance pagination when a short page has not reached the declared total", async () => {
    const { db } = fakeDatabase();
    const client = walletClient();
    const balances = vi.fn(async (_address: string, options?: { page: number; perPage: number }) =>
      options?.page === 1
        ? { data: { attributes: { total_holdings: 26, balances: Array.from({ length: 20 }, (_, index) => ({ address: `token-${index}` })) } } }
        : { data: { attributes: { total_holdings: 26, balances: Array.from({ length: 6 }, (_, index) => ({ address: `token-${index + 20}` })) } } },
    );
    client.getWalletBalances = balances;
    const result = await investigateWallet(db, client, WALLET);
    expect(balances).toHaveBeenCalledTimes(2);
    expect(result.provider.balanceRecords).toBe(26);
    expect(result.provider.balancePaginationComplete).toBe(true);
  });

  it("preserves missing trade USD values as unknown in wallet behaviour", async () => {
    const { db } = fakeDatabase();
    const client = walletClient();
    client.getWalletTrades = vi.fn(async () => ({
      data: [
        { attributes: { kind: "buy", from_token_address: "USDC", to_token_address: "TOKEN", pool_address: "POOL-1" } },
        { attributes: { kind: "sell", volume_in_usd: "10", from_token_address: "TOKEN", to_token_address: "USDC", pool_address: "POOL-2" } },
      ],
      meta: { next_cursor: null },
    }));
    const result = await investigateWallet(db, client, WALLET);

    expect(result.behavior.buyVolumeUsd).toBeNull();
    expect(result.behavior.sellVolumeUsd).toBe(10);
    expect(result.behavior.buyVolumeCoverage).toBe(0);
    expect(result.behavior.sellVolumeCoverage).toBe(1);
    expect(result.behavior.netSellVolumeUsd).toBeNull();
    expect(result.behavior.pricedTradeCoverage).toBe(0.5);
    expect(result.behavior.averageTradeUsd).toBe(10);
    expect(result.behavioralDna.sellVolumeShare).toBe(1);
  });

  it("returns an unknown DNA style when no directional trades are observed", async () => {
    const { db } = fakeDatabase();
    const client = walletClient();
    client.getWalletTrades = vi.fn(async () => ({ data: [], meta: { next_cursor: null } }));
    const result = await investigateWallet(db, client, WALLET);

    expect(result.behavioralDna.activityStyle).toBe("unknown");
    expect(result.behavioralDna.tradeIntensityPerActiveDay).toBeNull();
    expect(result.behavioralDna.sellVolumeShare).toBeNull();
    expect(result.behavioralDna.pricedTradeCoverage).toBe(0);
    expect(result.behavior.buyVolumeUsd).toBe(0);
    expect(result.behavior.sellVolumeUsd).toBe(0);
    expect(result.behavior.netSellVolumeUsd).toBe(0);
  });

  it("records unavailable wallet endpoints as partial coverage", async () => {
    const { db } = fakeDatabase();
    const client = walletClient();
    client.getWalletTrades = vi.fn(async () => { throw new Error("plan restricted"); });
    const result = await investigateWallet(db, client, WALLET);

    expect(result.status).toBe("partial");
    expect(result.provider.coverage).toBe(0.75);
    expect(result.provider.unavailableEndpoints).toHaveLength(1);
    expect(result.assessment.verdict).toBe("INSUFFICIENT DATA");
  });

  it("follows trade and transfer cursors and reports a complete 30-day window", async () => {
    const { db } = fakeDatabase();
    const client = walletClient();
    const tradePages = vi.fn(async (_address: string, options?: { perPage: number; cursor?: string; from?: string; to?: string }) =>
      options?.cursor
        ? { data: [{ id: "trade-2" }], meta: { next_cursor: null } }
        : { data: [{ id: "trade-1" }], meta: { next_cursor: "trade-cursor-2" } },
    );
    const transferPages = vi.fn(async (_address: string, options?: { perPage: number; cursor?: string; from?: string; to?: string }) =>
      options?.cursor
        ? { data: [{ id: "transfer-2" }], meta: { next_cursor: null } }
        : { data: [{ id: "transfer-1" }], meta: { next_cursor: "transfer-cursor-2" } },
    );
    client.getWalletTrades = tradePages;
    client.getWalletTransfers = transferPages;

    const result = await investigateWallet(db, client, WALLET);

    expect(result.wallet.observedTradeCount).toBe(2);
    expect(result.wallet.observedTransferCount).toBe(2);
    expect(result.provider.tradePages).toBe(2);
    expect(result.provider.transferPages).toBe(2);
    expect(result.provider.activityWindowDays).toBe(30);
    expect(Number(result.provider.activityWindowEnd) - Number(result.provider.activityWindowStart)).toBe(30 * 24 * 60 * 60);
    expect(result.provider.paginationComplete).toBe(true);
    expect(result.provider.historyCompleteness).toBe("complete_for_30_day_window");
    expect(tradePages).toHaveBeenCalledTimes(2);
    expect(transferPages).toHaveBeenCalledTimes(2);
    expect(tradePages.mock.calls[1]?.[1]?.cursor).toBe("trade-cursor-2");
    expect(transferPages.mock.calls[1]?.[1]?.cursor).toBe("transfer-cursor-2");
    expect(result.assessment.verdict).toBe("INSUFFICIENT DATA");
  });

  it("caps pagination and flags a remaining cursor as truncated", async () => {
    const { db } = fakeDatabase();
    const client = walletClient();
    const tradePages = vi.fn(async (_address: string, options?: { cursor?: string }) => {
      const page = options?.cursor ? Number(options.cursor.replace("cursor-", "")) : 1;
      return {
        data: [{ id: `trade-${page}` }],
        meta: { next_cursor: `cursor-${page + 1}` },
      };
    });
    client.getWalletTrades = tradePages;

    const result = await investigateWallet(db, client, WALLET);

    expect(tradePages).toHaveBeenCalledTimes(10);
    expect(result.provider.tradePages).toBe(10);
    expect(result.provider.paginationComplete).toBe(false);
    expect(result.provider.activityRecordsTruncated).toBe(true);
    expect(result.assessment.verdict).toBe("INSUFFICIENT DATA");
  });

  it("stops repeated activity cursors and deduplicates repeated rows", async () => {
    const { db } = fakeDatabase();
    const client = walletClient();
    const tradePages = vi.fn(async () => ({
      data: [{
        id: "repeated-trade",
        attributes: {
          kind: "buy",
          volume_in_usd: "25",
          from_token_address: "USDC",
          to_token_address: "TOKEN",
          pool_address: "POOL-1",
          block_timestamp: "2026-12-01T00:00:00Z",
        },
      }],
      meta: { next_cursor: "cursor-loop" },
    }));
    client.getWalletTrades = tradePages;

    const result = await investigateWallet(db, client, WALLET);

    expect(tradePages).toHaveBeenCalledTimes(2);
    expect(result.wallet.observedTradeCount).toBe(1);
    expect(result.provider.tradePages).toBe(2);
    expect(result.provider.tradeCursorCycleDetected).toBe(true);
    expect(result.provider.paginationComplete).toBe(false);
    expect(result.provider.activityRecordsTruncated).toBe(true);
    expect(result.assessment.verdict).toBe("INSUFFICIENT DATA");
  });

  it("paginates PnL token statistics without double-counting summary totals", async () => {
    const { db } = fakeDatabase();
    const client = walletClient();
    const firstPage = Array.from({ length: 50 }, (_, index) => ({ address: `token-${index}` }));
    const pnlPages = vi.fn(async (_address: string, options?: { page: number; perPage: number }) =>
      options?.page === 2
        ? { data: { attributes: {
            total_tokens: 51,
            total_realized_pnl_usd: "250.00",
            total_unrealized_pnl_usd: "30.00",
            token_stats: [{ address: "token-50" }],
          } } }
        : { data: { attributes: {
            total_tokens: 51,
            total_realized_pnl_usd: "250.00",
            total_unrealized_pnl_usd: "30.00",
            token_stats: firstPage,
          } } },
    );
    client.getWalletPnl = pnlPages;

    const result = await investigateWallet(db, client, WALLET);

    expect(pnlPages).toHaveBeenCalledTimes(2);
    expect(pnlPages.mock.calls[1]?.[1]).toEqual({ page: 2, perPage: 300 });
    expect(result.wallet.pnlTokenCount).toBe(51);
    expect(result.wallet.realizedPnlUsd).toBe(250);
    expect(result.wallet.unrealizedPnlUsd).toBe(30);
    expect(result.provider.pnlPages).toBe(2);
    expect(result.provider.pnlRecords).toBe(51);
    expect(result.provider.pnlPaginationComplete).toBe(true);
    expect(result.assessment.verdict).toBe("INSUFFICIENT DATA");
  });

  it("parses numeric-string Unix timestamps in the active-day fingerprint", async () => {
    const { db } = fakeDatabase();
    const client = walletClient();
    client.getWalletTrades = vi.fn(async () => ({
      data: [{ attributes: { kind: "buy", volume_in_usd: "10", block_timestamp: String(Math.floor(Date.now() / 1000)) } }],
      meta: { next_cursor: null },
    }));
    const result = await investigateWallet(db, client, WALLET);
    expect(result.behavior.activeTradeDays).toBe(1);
    expect(result.behavioralDna.tradeIntensityPerActiveDay).toBe(1);
  });

  it("records numeric Unix timestamps in the active-day fingerprint", async () => {
    const { db } = fakeDatabase();
    const client = walletClient();
    client.getWalletTrades = vi.fn(async () => ({
      data: [{ attributes: { kind: "buy", volume_in_usd: "10", block_timestamp: Math.floor(Date.now() / 1000) } }],
      meta: { next_cursor: null },
    }));
    const result = await investigateWallet(db, client, WALLET);
    expect(result.behavior.activeTradeDays).toBe(1);
    expect(result.behavioralDna.tradeIntensityPerActiveDay).toBe(1);
  });

  it("retains provider PnL totals when the bounded 1,500-row sample is incomplete", async () => {
    const { db } = fakeDatabase();
    const client = walletClient();
    const pnlPages = vi.fn(async (_address: string, _options?: { page: number; perPage: number }) => ({
      data: { attributes: {
        total_tokens: 6895,
        total_realized_pnl_usd: "100",
        total_unrealized_pnl_usd: "20",
        token_stats: Array.from({ length: 300 }, (_, index) => ({ address: `token-${index}`, realized_pnl_usd: "1" })),
      } },
    }));
    client.getWalletPnl = pnlPages;
    const result = await investigateWallet(db, client, WALLET);
    expect(pnlPages).toHaveBeenCalledTimes(5);
    expect(pnlPages.mock.calls[0]?.[1]).toEqual({ page: 1, perPage: 300 });
    expect(result.provider.pnlRecords).toBe(1500);
    expect(result.provider.pnlTotalRecords).toBe(6895);
    expect(result.provider.pnlPaginationComplete).toBe(false);
    expect(result.provider.pnlRecordsTruncated).toBe(true);
    expect(result.annotations.find((item) => item.id === "wallet-pnl-sample")?.detail).toContain("1500 sampled rows of 6895");
    expect(result.assessment.verdict).toBe("INSUFFICIENT DATA");
    expect(result.assessment.riskScore).toBeNull();
  });

  it("rejects invalid wallet addresses before any provider request", async () => {
    const { db, batch } = fakeDatabase();
    const client = walletClient();
    await expect(investigateWallet(db, client, "invalid", "test-client-1234567890"))
      .rejects.toThrow("Invalid Solana wallet address");
    expect(client.getWalletBalances).not.toHaveBeenCalled();
    expect(batch).not.toHaveBeenCalled();
    expect(isValidSolanaWallet(WALLET)).toBe(true);
  });
});
