export interface CoinGeckoClientOptions {
  apiKey?: string;
  fetchImpl?: typeof fetch;
  baseUrl?: string;
}

export interface WalletPaginationOptions {
  perPage?: number;
  cursor?: string;
  from?: string;
  to?: string;
}

export interface TokenTradePaginationOptions {
  perPage?: number;
  cursor?: string;
  tradingPeriod?: "1d" | "7d" | "30d";
  includeAnomalous?: boolean;
}

export interface TokenTradeRangeOptions {
  from: string;
  to: string;
  perPage?: number;
  cursor?: string;
  includeAnomalous?: boolean;
  tradeVolumeInUsdGreaterThan?: number;
}

export interface PoolLiquidityEventPaginationOptions {
  perPage?: number;
  cursor?: string;
  kind?: "add" | "remove";
  volumeInUsdGreaterThan?: number;
}

export interface WalletPnlPaginationOptions {
  page?: number;
  perPage?: number;
}

export interface WalletBalancePaginationOptions {
  page?: number;
  perPage?: number;
}

export class CoinGeckoError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "CoinGeckoError";
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export class CoinGeckoClient {
  private readonly apiKey: string;
  private readonly fetchImpl: typeof fetch;
  private readonly baseUrl: string;

  constructor(options: CoinGeckoClientOptions) {
    if (!options.apiKey.trim()) throw new Error("CoinGecko API key is required.");
    this.apiKey = options.apiKey;
    this.fetchImpl = options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));
    this.baseUrl = (options.baseUrl ?? "https://pro-api.coingecko.com/api/v3").replace(/\/$/, "");
  }

  private async get<T>(path: string): Promise<T> {
    if (!path.startsWith("/onchain/") || path.includes("..")) {
      throw new Error("Only approved CoinGecko Onchain endpoints are allowed.");
    }

    const response = await this.fetchImpl(this.baseUrl + path, {
      method: "GET",
      headers: {
        accept: "application/json",
        "x-cg-pro-api-key": this.apiKey,
      },
    });

    if (!response.ok) {
      const retryAfter = Number(response.headers.get("retry-after"));
      throw new CoinGeckoError(
        `CoinGecko request failed with HTTP ${response.status}.`,
        response.status,
        Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
      );
    }

    return await response.json() as T;
  }

  getToken(address: string) {
    return this.get<unknown>(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}`);
  }

  getTokenInfo(address: string) {
    return this.get<unknown>(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/info`);
  }

  getPools(address: string, page = 1) {
    const query = new URLSearchParams({ page: String(Math.max(1, Math.floor(page))) });
    return this.get<unknown>(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/pools?${query}`);
  }

  getTopHolders(address: string, holders = 40, includePnlDetails = false) {
    const query = new URLSearchParams({
      holders: String(Math.min(40, Math.max(1, Math.floor(holders)))),
      include_pnl_details: String(includePnlDetails),
    });
    return this.get<unknown>(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/top_holders?${query}`);
  }

  getTokenTrades(address: string, options: TokenTradePaginationOptions = {}) {
    const query = new URLSearchParams({
      per_page: String(Math.min(300, Math.max(1, Math.floor(options.perPage ?? 100)))),
      trading_period: options.tradingPeriod ?? "30d",
      include_anomalous: String(options.includeAnomalous ?? true),
    });
    if (options.cursor) query.set("cursor", options.cursor);
    return this.get<unknown>(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/trades?${query}`);
  }

  async getTokenTradesRange(address: string, options: TokenTradeRangeOptions) {
    if (!options.from || !options.to) {
      throw new Error("Token trade range requires both from and to timestamps.");
    }
    const query = new URLSearchParams({
      from: options.from,
      to: options.to,
      per_page: String(Math.min(300, Math.max(1, Math.floor(options.perPage ?? 75)))),
      include_anomalous: String(options.includeAnomalous ?? true),
    });
    if (options.cursor) query.set("cursor", options.cursor);
    if (options.tradeVolumeInUsdGreaterThan !== undefined) {
      query.set("trade_volume_in_usd_greater_than", String(Math.max(0, options.tradeVolumeInUsdGreaterThan)));
    }
    return this.get<unknown>(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/trades/range?${query}`);
  }

  getTokenOhlcv(
    address: string,
    timeframe: "minute" | "hour" | "day" = "hour",
    aggregate = 1,
    limit = 100,
    includeEmptyIntervals = false,
    beforeTimestamp?: number,
  ) {
    const query = new URLSearchParams({
      aggregate: String(Math.max(1, Math.floor(aggregate))),
      limit: String(Math.min(1000, Math.max(1, Math.floor(limit)))),
      currency: "usd",
    });
    if (includeEmptyIntervals) query.set("include_empty_intervals", "true");
    if (beforeTimestamp !== undefined && Number.isFinite(beforeTimestamp) && beforeTimestamp > 0) {
      query.set("before_timestamp", String(Math.floor(beforeTimestamp)));
    }
    return this.get<unknown>(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/ohlcv/${timeframe}?${query}`);
  }

  getPoolTrades(poolAddress: string) {
    return this.get<unknown>(`/onchain/networks/solana/pools/${encodeURIComponent(poolAddress)}/trades`);
  }

  getPoolOhlcv(
    poolAddress: string,
    timeframe: "minute" | "hour" | "day" = "hour",
    aggregate = 1,
    limit = 100,
    includeEmptyIntervals = false,
    beforeTimestamp?: number,
  ) {
    const query = new URLSearchParams({
      aggregate: String(Math.max(1, Math.floor(aggregate))),
      limit: String(Math.min(1000, Math.max(1, Math.floor(limit)))),
      currency: "usd",
    });
    if (includeEmptyIntervals) query.set("include_empty_intervals", "true");
    if (beforeTimestamp !== undefined && Number.isFinite(beforeTimestamp) && beforeTimestamp > 0) {
      query.set("before_timestamp", String(Math.floor(beforeTimestamp)));
    }
    return this.get<unknown>(`/onchain/networks/solana/pools/${encodeURIComponent(poolAddress)}/ohlcv/${timeframe}?${query}`);
  }

  getPoolLiquidityEvents(poolAddress: string, options: PoolLiquidityEventPaginationOptions = {}) {
    if (
      options.volumeInUsdGreaterThan !== undefined &&
      (!Number.isFinite(options.volumeInUsdGreaterThan) || options.volumeInUsdGreaterThan <= 0)
    ) {
      throw new Error("Liquidity-event USD volume threshold must be a positive number.");
    }
    const query = new URLSearchParams({
      per_page: String(Math.min(50, Math.max(1, Math.floor(options.perPage ?? 50)))),
    });
    if (options.cursor) query.set("cursor", options.cursor);
    if (options.kind) query.set("kind", options.kind);
    if (options.volumeInUsdGreaterThan !== undefined) {
      query.set("volume_in_usd_greater_than", String(options.volumeInUsdGreaterThan));
    }
    return this.get<unknown>(`/onchain/networks/solana/pools/${encodeURIComponent(poolAddress)}/liquidity_events?${query}`);
  }

  getHoldersChart(address: string, days = 30) {
    const query = new URLSearchParams({ days: String(Math.min(365, Math.max(1, Math.floor(days)))) });
    return this.get<unknown>(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/holders_chart?${query}`);
  }

  getWalletBalances(address: string, options: WalletBalancePaginationOptions = {}) {
    const query = new URLSearchParams({
      networks: "solana",
      page: String(Math.max(1, Math.floor(options.page ?? 1))),
      per_page: String(Math.min(100, Math.max(1, Math.floor(options.perPage ?? 50)))),
    });
    return this.get<unknown>(`/onchain/wallets/${encodeURIComponent(address)}/balances?${query}`);
  }

  getWalletTrades(address: string, options: WalletPaginationOptions = {}) {
    if (Boolean(options.from) !== Boolean(options.to)) throw new Error("Wallet activity range requires both from and to.");
    const query = new URLSearchParams({
      per_page: String(Math.min(300, Math.max(1, Math.floor(options.perPage ?? 100)))),
    });
    if (options.cursor) query.set("cursor", options.cursor);
    if (options.from && options.to) {
      query.set("from", options.from);
      query.set("to", options.to);
    }
    return this.get<unknown>(`/onchain/networks/solana/wallets/${encodeURIComponent(address)}/trades?${query}`);
  }

  getWalletTransfers(address: string, options: WalletPaginationOptions = {}) {
    if (Boolean(options.from) !== Boolean(options.to)) throw new Error("Wallet activity range requires both from and to.");
    const query = new URLSearchParams({
      per_page: String(Math.min(300, Math.max(1, Math.floor(options.perPage ?? 100)))),
    });
    if (options.cursor) query.set("cursor", options.cursor);
    if (options.from && options.to) {
      query.set("from", options.from);
      query.set("to", options.to);
    }
    return this.get<unknown>(`/onchain/networks/solana/wallets/${encodeURIComponent(address)}/transfers?${query}`);
  }

  getWalletPnl(address: string, options: WalletPnlPaginationOptions = {}) {
    const query = new URLSearchParams({
      networks: "solana",
      page: String(Math.max(1, Math.floor(options.page ?? 1))),
      per_page: String(Math.min(300, Math.max(1, Math.floor(options.perPage ?? 300)))),
    });
    return this.get<unknown>(`/onchain/wallets/${encodeURIComponent(address)}/pnl?${query}`);
  }
}
