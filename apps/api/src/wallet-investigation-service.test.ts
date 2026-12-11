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
    getWalletBalances: vi.fn(async () => ({ data: [{ attributes: { value_usd: "100" } }] })),
    getWalletTrades: vi.fn(async () => ({ data: [{ attributes: { kind: "buy", volume_in_usd: "50" } }] })),
    getWalletTransfers: vi.fn(async () => ({ data: [{ attributes: { amount: "1" } }] })),
    getWalletPnl: vi.fn(async () => ({ data: { attributes: {
      total_realized_pnl_usd: "12.50",
      total_unrealized_pnl_usd: "4.25",
      total_tokens: 2,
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
    expect(result.wallet.observedTradeCount).toBe(1);
    expect(result.wallet.observedTransferCount).toBe(1);
    expect(result.wallet.realizedPnlUsd).toBe(12.5);
    expect(result.wallet.unrealizedPnlUsd).toBe(4.25);
    expect(result.assessment.verdict).toBe("INSUFFICIENT DATA");
    expect(result.provider.paginationComplete).toBe(false);
    expect(result.provider.coverage).toBe(1);
    expect(batch).toHaveBeenCalledOnce();
    expect(client.getWalletBalances).toHaveBeenCalledWith(WALLET);
    expect(client.getWalletTrades).toHaveBeenCalledWith(WALLET);
    expect(client.getWalletTransfers).toHaveBeenCalledWith(WALLET);
    expect(client.getWalletPnl).toHaveBeenCalledWith(WALLET);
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
