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
    bind: vi.fn(() => statement),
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
  return { db, batch };
}

function healthyClient(): CoinGeckoTokenSource {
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
            count: 5000,
            distribution_percentage: { top_10: "15.00" },
          },
          mint_authority: null,
          freeze_authority: null,
          is_honeypot: false,
        },
      },
    })),
    getPools: vi.fn(async () => ({
      data: [{ attributes: { reserve_in_usd: "20000" } }],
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
  };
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
    expect(result.assessment.coverage).toBeLessThan(0.75);
    expect(result.provider.coverage).toBe(0.5);
    expect(result.relatedWallets).toBe(1);
    expect(result.evidence).toHaveLength(6);
    expect(result.evidence.find((item) => item.relatedEntityAddress === HOLDER)?.polarity).toBe("neutral");
    expect(result.provider.successfulEndpoints).toHaveLength(2);
    expect(batch).toHaveBeenCalledOnce();
    expect(client.getTopHolders).toHaveBeenCalledWith(MINT, 40, false);
  });

  it("does not infer safety when provider data contains no scorable signals", async () => {
    const { db } = fakeDatabase();
    const client: CoinGeckoTokenSource = {
      getToken: vi.fn(async () => ({ data: { attributes: { name: "Unknown", symbol: "UNK" } } })),
      getTokenInfo: vi.fn(async () => ({ data: { attributes: { name: "Unknown", symbol: "UNK" } } })),
      getPools: vi.fn(async () => ({ data: [] })),
      getTopHolders: vi.fn(async () => ({ data: { attributes: { holders: [] } } })),
    };
    const result = await investigateToken(db, client, MINT);

    expect(result.status).toBe("partial");
    expect(result.assessment.verdict).toBe("INSUFFICIENT DATA");
    expect(result.assessment.riskScore).toBeNull();
    expect(result.assessment.coverage).toBe(0);
  });

  it("marks plan-restricted top-holder data unavailable without inventing wallets", async () => {
    const { db } = fakeDatabase();
    const base = healthyClient();
    const client: CoinGeckoTokenSource = {
      ...base,
      getTopHolders: vi.fn(async () => { throw new CoinGeckoError("CoinGecko request failed with HTTP 403.", 403); }),
    };
    const result = await investigateToken(db, client, MINT);

    expect(result.status).toBe("partial");
    expect(result.relatedWallets).toBe(0);
    expect(result.provider.unavailableEndpoints).toHaveLength(1);
    expect(result.provider.unavailableEndpoints[0].status).toBe(403);
    expect(result.provider.incompleteEndpoints).toHaveLength(1);
    expect(result.provider.incompleteEndpoints[0].status).toBe(200);
  });

  it("rejects malformed mint addresses before calling CoinGecko or D1", async () => {
    const { db, batch } = fakeDatabase();
    const client = healthyClient();
    await expect(investigateToken(db, client, "not-a-mint")).rejects.toThrow("Invalid Solana mint address");
    expect(client.getToken).not.toHaveBeenCalled();
    expect(batch).not.toHaveBeenCalled();
  });
});
