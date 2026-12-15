export interface CoinGeckoClientOptions {
  apiKey?: string;
  fetchImpl?: typeof fetch;
  baseUrl?: string;
  minRequestIntervalMs?: number;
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
  private readonly apiKey: string | null;
  private readonly fetchImpl: typeof fetch;
  private readonly baseUrl: string;
  private readonly minRequestIntervalMs: number;
  private requestTail: Promise<void> = Promise.resolve();
  private nextRequestAt = 0;
  readonly mode: "keyed" | "keyless";
  private readonly tokenRequests = new Map<string, Promise<unknown>>();

  constructor(options: CoinGeckoClientOptions) {
    this.apiKey = options.apiKey?.trim() || null;
    this.mode = this.apiKey ? "keyed" : "keyless";
    this.fetchImpl = options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));
    this.baseUrl = (options.baseUrl ?? (this.apiKey
      ? "https://pro-api.coingecko.com/api/v3"
      : "https://api.geckoterminal.com/api/v2")).replace(/\/$/, "");
    this.minRequestIntervalMs = Math.max(0, options.minRequestIntervalMs ?? (options.fetchImpl ? 0 : 2_000));
  }

  private async waitForRequestSlot(): Promise<void> {
    const previous = this.requestTail;
    let release!: () => void;
    this.requestTail = new Promise<void>((resolve) => { release = resolve; });
    await previous;
    try {
      const waitMs = Math.max(0, this.nextRequestAt - Date.now());
      if (waitMs > 0) await new Promise<void>((resolve) => setTimeout(resolve, waitMs));
      this.nextRequestAt = Date.now() + this.minRequestIntervalMs;
    } finally {
      release();
    }
  }

  private isKeylessPath(path: string): boolean {
    const pathname = path.split("?", 1)[0] ?? path;
    return /^\/onchain\/networks\/solana\/tokens\/[1-9A-HJ-NP-Za-km-z]{32,44}(?:\/info)?$/.test(pathname) ||
      /^\/onchain\/networks\/solana\/pools\/[1-9A-HJ-NP-Za-km-z]{32,44}\/trades$/.test(pathname) ||
      /^\/onchain\/networks\/solana\/pools\/[1-9A-HJ-NP-Za-km-z]{32,44}\/ohlcv\/(?:minute|hour|day)$/.test(pathname);
  }

  private async get<T>(path: string): Promise<T> {
    if (!path.startsWith("/onchain/") || path.includes("..")) {
      throw new CoinGeckoError("Only approved CoinGecko Onchain endpoints are allowed.", 400);
    }
    if (this.mode === "keyless" && !this.isKeylessPath(path)) {
      throw new CoinGeckoError(
        "This endpoint is not available through CoinGecko's public keyless API. A CoinGecko API key is required for this data.",
        501,
      );
    }

    const requestPath = this.mode === "keyless" ? path.replace(/^\/onchain/, "") : path;
    const headers: Record<string, string> = { accept: "application/json" };
    if (this.apiKey) headers["x-cg-pro-api-key"] = this.apiKey;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      await this.waitForRequestSlot();
      const response = await this.fetchImpl(`${this.baseUrl}${requestPath}`, {
        method: "GET",
        headers,
      });

      if (response.ok) return await response.json() as T;

      const retryAfter = Number(response.headers.get("retry-after"));
      const retryAfterSeconds = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined;
      const canRetry = response.status === 429 && attempt < 2 && (retryAfterSeconds === undefined || retryAfterSeconds <= 5);
      if (canRetry) {
        const delayMs = Math.max(250, (retryAfterSeconds ?? attempt + 1) * 1_000);
        await new Promise<void>((resolve) => setTimeout(resolve, delayMs));
        continue;
      }

      throw new CoinGeckoError(
        `CoinGecko request failed with HTTP ${response.status}.`,
        response.status,
        retryAfterSeconds,
      );
    }

    throw new CoinGeckoError("CoinGecko request failed after rate-limit retries.", 429);
  }

  getToken(address: string): Promise<unknown> {
    if (this.mode === "keyless") {
      const cached = this.tokenRequests.get(address);
      if (cached) return cached;
      const request = this.get(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}?include=top_pools`);
      this.tokenRequests.set(address, request);
      return request;
    }
    return this.get(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}`);
  }

  getTokenInfo(address: string): Promise<unknown> {
    return this.get(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/info`);
  }

  async getPools(address: string, page = 1): Promise<unknown> {
    if (this.mode === "keyless") {
      if (page !== 1) {
        throw new CoinGeckoError(
          "The public keyless API exposes only its included top-pool sample; full pool pagination requires an API key.",
          501,
        );
      }
      const token = await this.getToken(address);
      const included = Array.isArray(asRecord(token).included) ? asRecord(token).included as unknown[] : [];
      return { data: included.filter((item) => asRecord(item).type === "pool") };
    }
    const query = new URLSearchParams({ page: String(Math.max(1, Math.floor(page))) });
    return this.get(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/pools?${query}`);
  }

  getTopHolders(address: string, holders = 40, includePnlDetails = false): Promise<unknown> {
    const query = new URLSearchParams({
      holders: String(Math.min(40, Math.max(1, Math.floor(holders)))),
      include_pnl_details: String(includePnlDetails),
    });
    return this.get(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/top_holders?${query}`);
  }

  async getTokenTrades(address: string, options: TokenTradePaginationOptions = {}): Promise<unknown> {
    if (this.mode === "keyless") {
      if (options.cursor) {
        throw new CoinGeckoError(
          "The public keyless API exposes a recent pool-trade window without cursor pagination; the sample is intentionally marked partial.",
          501,
        );
      }
      const pools = await this.getPools(address, 1);
      const poolRows = Array.isArray(asRecord(pools).data) ? asRecord(pools).data as unknown[] : [];
      const targetPool = poolRows.find((item) => {
        const relationships = asRecord(asRecord(item).relationships);
        const baseToken = asRecord(asRecord(relationships.base_token).data);
        return baseToken.id === `solana_${address}` || baseToken.id === address;
      }) ?? poolRows[0];
      const poolAddress = text(asRecord(asRecord(targetPool).attributes).address);
      if (!poolAddress) {
        throw new CoinGeckoError("No indexed Solana pool was returned for this token in the public keyless sample.", 404);
      }
      const payload = await this.getPoolTrades(poolAddress, address);
      const data = Array.isArray(asRecord(payload).data) ? (asRecord(payload).data as unknown[]).slice(0, options.perPage ?? 75) : [];
      return {
        data,
        meta: {
          next_cursor: "__keyless_recent_pool_window__",
          source_endpoint: `/onchain/networks/solana/pools/${poolAddress}/trades?token=${address}`,
          sample_window: "recent pool trades; no cursor pagination",
        },
      };
    }

    const query = new URLSearchParams({
      per_page: String(Math.min(300, Math.max(1, Math.floor(options.perPage ?? 100)))),
      trading_period: options.tradingPeriod ?? "30d",
      include_anomalous: String(options.includeAnomalous ?? true),
    });
    if (options.cursor) query.set("cursor", options.cursor);
    return this.get(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/trades?${query}`);
  }

  async getTokenTradesRange(address: string, options: TokenTradeRangeOptions): Promise<unknown> {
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
    return this.get(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/trades/range?${query}`);
  }

  getTokenOhlcv(
    address: string,
    timeframe: "minute" | "hour" | "day" = "hour",
    aggregate = 1,
    limit = 100,
    includeEmptyIntervals = false,
    beforeTimestamp?: number,
  ): Promise<unknown> {
    if (this.mode === "keyless") {
      throw new CoinGeckoError(
        "Token-level OHLCV is not available in public keyless mode; the investigation will try the returned pool's OHLCV instead.",
        501,
      );
    }
    const query = new URLSearchParams({
      aggregate: String(Math.max(1, Math.floor(aggregate))),
      limit: String(Math.min(1000, Math.max(1, Math.floor(limit)))),
      currency: "usd",
    });
    if (includeEmptyIntervals) query.set("include_empty_intervals", "true");
    if (beforeTimestamp !== undefined && Number.isFinite(beforeTimestamp) && beforeTimestamp > 0) {
      query.set("before_timestamp", String(Math.floor(beforeTimestamp)));
    }
    return this.get(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/ohlcv/${timeframe}?${query}`);
  }

  getPoolTrades(poolAddress: string, tokenAddress?: string): Promise<unknown> {
    const query = tokenAddress ? `?token=${encodeURIComponent(tokenAddress)}` : "";
    return this.get(`/onchain/networks/solana/pools/${encodeURIComponent(poolAddress)}/trades${query}`);
  }

  getPoolOhlcv(
    poolAddress: string,
    timeframe: "minute" | "hour" | "day" = "hour",
    aggregate = 1,
    limit = 100,
    includeEmptyIntervals = false,
    beforeTimestamp?: number,
  ): Promise<unknown> {
    const query = new URLSearchParams({
      aggregate: String(Math.max(1, Math.floor(aggregate))),
      limit: String(Math.min(1000, Math.max(1, Math.floor(limit)))),
      currency: "usd",
    });
    if (includeEmptyIntervals) query.set("include_empty_intervals", "true");
    if (beforeTimestamp !== undefined && Number.isFinite(beforeTimestamp) && beforeTimestamp > 0) {
      query.set("before_timestamp", String(Math.floor(beforeTimestamp)));
    }
    return this.get(`/onchain/networks/solana/pools/${encodeURIComponent(poolAddress)}/ohlcv/${timeframe}?${query}`);
  }

  getPoolLiquidityEvents(poolAddress: string, options: PoolLiquidityEventPaginationOptions = {}): Promise<unknown> {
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
    return this.get(`/onchain/networks/solana/pools/${encodeURIComponent(poolAddress)}/liquidity_events?${query}`);
  }

  getHoldersChart(address: string, days = 30): Promise<unknown> {
    const query = new URLSearchParams({ days: String(Math.min(365, Math.max(1, Math.floor(days)))) });
    return this.get(`/onchain/networks/solana/tokens/${encodeURIComponent(address)}/holders_chart?${query}`);
  }

  getWalletBalances(address: string, options: WalletBalancePaginationOptions = {}): Promise<unknown> {
    const query = new URLSearchParams({
      networks: "solana",
      page: String(Math.max(1, Math.floor(options.page ?? 1))),
      per_page: String(Math.min(100, Math.max(1, Math.floor(options.perPage ?? 50)))),
    });
    return this.get(`/onchain/wallets/${encodeURIComponent(address)}/balances?${query}`);
  }

  getWalletTrades(address: string, options: WalletPaginationOptions = {}): Promise<unknown> {
    if (Boolean(options.from) !== Boolean(options.to)) throw new Error("Wallet activity range requires both from and to.");
    const query = new URLSearchParams({
      per_page: String(Math.min(300, Math.max(1, Math.floor(options.perPage ?? 100)))),
    });
    if (options.cursor) query.set("cursor", options.cursor);
    if (options.from && options.to) {
      query.set("from", options.from);
      query.set("to", options.to);
    }
    return this.get(`/onchain/networks/solana/wallets/${encodeURIComponent(address)}/trades?${query}`);
  }

  getWalletTransfers(address: string, options: WalletPaginationOptions = {}): Promise<unknown> {
    if (Boolean(options.from) !== Boolean(options.to)) throw new Error("Wallet activity range requires both from and to.");
    const query = new URLSearchParams({
      per_page: String(Math.min(300, Math.max(1, Math.floor(options.perPage ?? 100)))),
    });
    if (options.cursor) query.set("cursor", options.cursor);
    if (options.from && options.to) {
      query.set("from", options.from);
      query.set("to", options.to);
    }
    return this.get(`/onchain/networks/solana/wallets/${encodeURIComponent(address)}/transfers?${query}`);
  }

  getWalletPnl(address: string, options: WalletPnlPaginationOptions = {}): Promise<unknown> {
    const query = new URLSearchParams({
      networks: "solana",
      page: String(Math.max(1, Math.floor(options.page ?? 1))),
      per_page: String(Math.min(300, Math.max(1, Math.floor(options.perPage ?? 300)))),
    });
    return this.get(`/onchain/wallets/${encodeURIComponent(address)}/pnl?${query}`);
  }
}
