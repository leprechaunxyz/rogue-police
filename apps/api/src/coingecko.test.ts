import { describe, expect, it, vi } from "vitest";
import { CoinGeckoClient, CoinGeckoError } from "./coingecko";

describe("CoinGeckoClient", () => {
  it("invokes the Worker global fetch with the correct receiver", async () => {
    const fetchImpl = vi.fn(function (this: unknown, _input: RequestInfo | URL, _init?: RequestInit) {
      expect(this).toBe(globalThis);
      return Promise.resolve(new Response(JSON.stringify({ data: [] }), { status: 200 }));
    });
    vi.stubGlobal("fetch", fetchImpl);
    try {
      const client = new CoinGeckoClient({ apiKey: "test" });
      await client.getToken("mint-address");
      expect(fetchImpl).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("uses only the CoinGecko Pro host and server-side API key header", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
    );
    const client = new CoinGeckoClient({ apiKey: "secret-test-key", fetchImpl });
    await client.getToken("mint-address");
    const [url, init] = fetchImpl.mock.calls[0];
    expect(String(url)).toContain("https://pro-api.coingecko.com/api/v3/onchain/");
    expect(new Headers(init?.headers).get("x-cg-pro-api-key")).toBe("secret-test-key");
    expect(String(url)).not.toContain("secret-test-key");
  });

  it("rejects paths outside the approved Onchain API family", async () => {
    const fetchImpl = vi.fn();
    const client = new CoinGeckoClient({ apiKey: "test", fetchImpl });
    await expect(client["get"]("/coins/list")).rejects.toThrow("Only approved CoinGecko Onchain endpoints");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("requests up to 40 Solana top holders with optional PnL detail", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify({ data: { attributes: { holders: [] } } }), { status: 200 }),
    );
    const client = new CoinGeckoClient({ apiKey: "test", fetchImpl });
    await client.getTopHolders("mint-address", 50, true);
    const [url] = fetchImpl.mock.calls[0];
    expect(String(url)).toContain("/top_holders?holders=40&include_pnl_details=true");
  });

  it("requests token trades for an inclusive exact time range", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify({ data: [], meta: { next_cursor: "range-cursor" } }), { status: 200 }),
    );
    const client = new CoinGeckoClient({ apiKey: "test", fetchImpl });
    await client.getTokenTradesRange("mint-address", {
      from: "1798675200",
      to: "1798934399",
      perPage: 75,
      cursor: "range-cursor-in",
      includeAnomalous: true,
      tradeVolumeInUsdGreaterThan: 125,
    });

    const [url] = fetchImpl.mock.calls[0];
    const parsed = new URL(String(url));
    expect(parsed.pathname).toContain("/onchain/networks/solana/tokens/mint-address/trades/range");
    expect(parsed.searchParams.get("from")).toBe("1798675200");
    expect(parsed.searchParams.get("to")).toBe("1798934399");
    expect(parsed.searchParams.get("per_page")).toBe("75");
    expect(parsed.searchParams.get("cursor")).toBe("range-cursor-in");
    expect(parsed.searchParams.get("include_anomalous")).toBe("true");
    expect(parsed.searchParams.get("trade_volume_in_usd_greater_than")).toBe("125");
  });

  it("rejects token trade range requests without both boundaries", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ data: [] }), { status: 200 }));
    const client = new CoinGeckoClient({ apiKey: "test", fetchImpl });
    await expect(client.getTokenTradesRange("mint-address", { from: "", to: "1798934399" })).rejects.toThrow("requires both from and to");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("uses bounded CoinGecko trade, OHLCV and holder-history endpoints", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
    );
    const client = new CoinGeckoClient({ apiKey: "test", fetchImpl });
    await client.getTokenTrades("mint-address", { perPage: 100, cursor: "trade-cursor", tradingPeriod: "30d", includeAnomalous: true });
    await client.getTokenOhlcv("mint-address", "day", 1, 30, true);
    await client.getTokenOhlcv("mint-address", "day", 1, 1000, true, 1700000000);
    await client.getPoolTrades("pool-address");
    await client.getPoolOhlcv("pool-address", "day", 1, 30, true);
    await client.getHoldersChart("mint-address", 500);
    const urls = fetchImpl.mock.calls.map(([url]) => new URL(String(url)));
    expect(urls[0].pathname).toContain("/tokens/mint-address/trades");
    expect(urls[0].searchParams.get("per_page")).toBe("100");
    expect(urls[0].searchParams.get("trading_period")).toBe("30d");
    expect(urls[0].searchParams.get("include_anomalous")).toBe("true");
    expect(urls[0].searchParams.get("cursor")).toBe("trade-cursor");
    expect(urls[1].searchParams.get("aggregate")).toBe("1");
    expect(urls[1].pathname).toContain("/tokens/mint-address/ohlcv/day");
    expect(urls[1].searchParams.get("limit")).toBe("30");
    expect(urls[1].searchParams.get("include_empty_intervals")).toBe("true");
    expect(urls[2].searchParams.get("before_timestamp")).toBe("1700000000");
    expect(urls[2].searchParams.get("limit")).toBe("1000");
    expect(urls[3].pathname).toContain("/pools/pool-address/trades");
    expect(urls[4].pathname).toContain("/pools/pool-address/ohlcv/day");
    expect(urls[4].searchParams.get("include_empty_intervals")).toBe("true");
    expect(urls[5].searchParams.get("days")).toBe("365");
  });

  it("uses cursor pagination for wallet activity and page pagination for wallet PnL", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify({ data: [] }), { status: 200 }),
    );
    const client = new CoinGeckoClient({ apiKey: "test", fetchImpl });
    await client.getWalletTrades("wallet-address", { perPage: 100, cursor: "trade-cursor", from: "1000", to: "2000" });
    await client.getWalletTransfers("wallet-address", { perPage: 75, cursor: "transfer-cursor", from: "1000", to: "2000" });
    await client.getWalletPnl("wallet-address", { page: 2, perPage: 300 });

    const urls = fetchImpl.mock.calls.map(([url]) => new URL(String(url)));
    expect(urls[0].pathname).toContain("/networks/solana/wallets/wallet-address/trades");
    expect(urls[0].searchParams.get("per_page")).toBe("100");
    expect(urls[0].searchParams.get("cursor")).toBe("trade-cursor");
    expect(urls[0].searchParams.get("from")).toBe("1000");
    expect(urls[0].searchParams.get("to")).toBe("2000");
    expect(urls[1].pathname).toContain("/networks/solana/wallets/wallet-address/transfers");
    expect(urls[1].searchParams.get("per_page")).toBe("75");
    expect(urls[1].searchParams.get("cursor")).toBe("transfer-cursor");
    expect(urls[1].searchParams.get("from")).toBe("1000");
    expect(urls[1].searchParams.get("to")).toBe("2000");
    expect(urls[2].pathname).toContain("/wallets/wallet-address/pnl");
    expect(urls[2].searchParams.get("networks")).toBe("solana");
    expect(urls[2].searchParams.get("page")).toBe("2");
    expect(urls[2].searchParams.get("per_page")).toBe("300");
  });

  it("paginates wallet balances with bounded page and per-page parameters", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify({ data: { attributes: { total_holdings: 1, balances: [] } } }), { status: 200 }),
    );
    const client = new CoinGeckoClient({ apiKey: "test", fetchImpl });
    await client.getWalletBalances("wallet-address", { page: 3, perPage: 25 });
    const [url] = fetchImpl.mock.calls[0];
    const parsed = new URL(String(url));
    expect(parsed.pathname).toContain("/wallets/wallet-address/balances");
    expect(parsed.searchParams.get("networks")).toBe("solana");
    expect(parsed.searchParams.get("page")).toBe("3");
    expect(parsed.searchParams.get("per_page")).toBe("25");
  });

  it("rejects one-sided wallet activity ranges before making a request", async () => {
    const fetchImpl = vi.fn();
    const client = new CoinGeckoClient({ apiKey: "test", fetchImpl });
    expect(() => client.getWalletTrades("wallet-address", { from: "1000" }))
      .toThrow("requires both from and to");
    expect(() => client.getWalletTransfers("wallet-address", { to: "2000" }))
      .toThrow("requires both from and to");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("requests bounded cursor-paginated pool liquidity events", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify({ data: [], meta: { next_cursor: "event-cursor" } }), { status: 200 }),
    );
    const client = new CoinGeckoClient({ apiKey: "test", fetchImpl });
    await client.getPoolLiquidityEvents("pool-address", {
      perPage: 75,
      cursor: "cursor-in",
      kind: "remove",
      volumeInUsdGreaterThan: 250,
    });
    const [url] = fetchImpl.mock.calls[0];
    const parsed = new URL(String(url));
    expect(parsed.pathname).toContain("/onchain/networks/solana/pools/pool-address/liquidity_events");
    expect(parsed.searchParams.get("per_page")).toBe("50");
    expect(parsed.searchParams.get("cursor")).toBe("cursor-in");
    expect(parsed.searchParams.get("kind")).toBe("remove");
    expect(parsed.searchParams.get("volume_in_usd_greater_than")).toBe("250");
  });

  it("rejects non-positive liquidity-event volume filters before making a request", async () => {
    const fetchImpl = vi.fn();
    const client = new CoinGeckoClient({ apiKey: "test", fetchImpl });
    expect(() => client.getPoolLiquidityEvents("pool-address", { volumeInUsdGreaterThan: 0 }))
      .toThrow("must be a positive number");
    expect(() => client.getPoolLiquidityEvents("pool-address", { volumeInUsdGreaterThan: -1 }))
      .toThrow("must be a positive number");
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("retries a transient CoinGecko 429 after the provider retry-after window", async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response("rate limited", {
        status: 429,
        headers: { "retry-after": "0.001" },
      }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [] }), { status: 200 }));
    const client = new CoinGeckoClient({ apiKey: "test", fetchImpl });
    await expect(client.getToken("mint")).resolves.toEqual({ data: [] });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("returns a structured rate-limit error without leaking provider response bodies", async () => {
    const fetchImpl = vi.fn(async () =>
      new Response("private provider detail", {
        status: 429,
        headers: { "retry-after": "30" },
      }),
    );
    const client = new CoinGeckoClient({ apiKey: "test", fetchImpl });
    try {
      await client.getToken("mint");
      throw new Error("Expected request to fail");
    } catch (error) {
      expect(error).toBeInstanceOf(CoinGeckoError);
      expect((error as CoinGeckoError).status).toBe(429);
      expect((error as CoinGeckoError).retryAfterSeconds).toBe(30);
      expect((error as Error).message).not.toContain("private provider detail");
    }
  });
});
