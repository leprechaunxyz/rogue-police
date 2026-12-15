import { assessFindings, isTradeWindowCoverageVerified } from "@rogue-police/forensics";
import type { Finding } from "@rogue-police/forensics";
import { CoinGeckoError } from "./coingecko";
import { deriveTokenCohortIntelligence } from "./token-cohort-intelligence";
import {
  persistInvestigationCase,
  type D1Database,
  type EvidenceInput,
  type FindingInput,
  type ObservationInput,
} from "./storage";

export interface CoinGeckoTokenSource {
  readonly mode?: "keyed" | "keyless";
  getToken(address: string): Promise<unknown>;
  getTokenInfo(address: string): Promise<unknown>;
  getPools(address: string, page?: number): Promise<unknown>;
  getTopHolders(address: string, holders?: number, includePnlDetails?: boolean): Promise<unknown>;
  getHoldersChart(address: string, days?: number): Promise<unknown>;
  getTokenOhlcv(address: string, timeframe?: "minute" | "hour" | "day", aggregate?: number, limit?: number, includeEmptyIntervals?: boolean, beforeTimestamp?: number): Promise<unknown>;
  getPoolOhlcv(poolAddress: string, timeframe?: "minute" | "hour" | "day", aggregate?: number, limit?: number, includeEmptyIntervals?: boolean, beforeTimestamp?: number): Promise<unknown>;
  getTokenTrades(address: string, options?: {
    perPage?: number;
    cursor?: string;
    tradingPeriod?: "1d" | "7d" | "30d";
    includeAnomalous?: boolean;
  }): Promise<unknown>;
  getTokenTradesRange(address: string, options: {
    from: string;
    to: string;
    perPage?: number;
    cursor?: string;
    includeAnomalous?: boolean;
    tradeVolumeInUsdGreaterThan?: number;
  }): Promise<unknown>;
  getPoolLiquidityEvents?(poolAddress: string, options?: {
    perPage?: number;
    cursor?: string;
    kind?: "add" | "remove";
    volumeInUsdGreaterThan?: number;
  }): Promise<unknown>;
}

interface ProviderCall {
  key: "token" | "info" | "pools" | "top_holders" | "holders_chart" | "ohlcv" | "trades" | "liquidity_events";
  endpoint: string;
  ok: boolean;
  payload: unknown;
  errorStatus?: number;
  errorMessage?: string;
  pagination?: Record<string, unknown>;
  completeness?: ObservationInput["completeness"];
}

export interface TokenInvestigationResult {
  investigationId: string;
  status: "complete" | "partial" | "failed";
  token: {
    address: string;
    name: string | null;
    symbol: string | null;
    imageUrl: string | null;
    priceUsd: number | null;
    marketCapUsd: number | null;
    fdvUsd: number | null;
    liquidityUsd: number | null;
    volume24hUsd: number | null;
    top10HolderConcentrationPct: number | null;
    topHoldersSampled: number;
  };
  marketHistory: {
    requestedDays: number;
    points: number;
    source: "token_ohlcv" | "pool_fallback" | "unavailable";
    startDate: string | null;
    endDate: string | null;
    spanDays: number | null;
    totalVolumeUsd: number | null;
    averageDailyVolumeUsd: number | null;
    maxDailyVolumeUsd: number | null;
    zeroVolumeDays: number;
    firstCloseUsd: number | null;
    lastCloseUsd: number | null;
    priceChangePct: number | null;
    priceChangeWindowDays: number;
    priceChangeWindowPoints: number;
    priceChangeWindowStartDate: string | null;
    priceChangeWindowEndDate: string | null;
    candles: Array<Pick<OhlcvPoint, "timestamp" | "date" | "close">>;
    pageCount: number;
    historyTruncated: boolean;
    complete: boolean;
  };
  holderTrend: {
    requestedDays: number;
    points: number;
    firstDate: string | null;
    lastDate: string | null;
    firstCount: number | null;
    lastCount: number | null;
    change: number | null;
    changePct: number | null;
    latestCountDifferencePct: number | null;
    latestCountMatchesCurrentInfo: boolean | null;
    complete: boolean;
  };
  assessment: ReturnType<typeof assessFindings>;
  provider: {
    successfulEndpoints: string[];
    unavailableEndpoints: Array<{ endpoint: string; status: number; reason: string }>;
    incompleteEndpoints: Array<{ endpoint: string; status: number; reason: string }>;
    coverage: number;
    tradePages: number;
    tradeRecords: number;
    tradePaginationComplete: boolean;
    tradeRecordsTruncated: boolean;
    tradeCursorCycleDetected: boolean;
    tradeWindowDaysRequested: number;
    tradeWindowVerified: boolean;
    tradeSamplingMode: "time_stratified_range" | "legacy_cursor";
    tradeSampleWindowCount: number;
    tradeSampleWindowDays: number;
    tradeSampleWindowPageLimit: number;
    tradeSampleWindowsQueried: number;
    tradeSampleWindowsUnqueried: number;
    tradeSampleWindowsWithMore: number;
    tradeSampleStart: string | null;
    tradeSampleEnd: string | null;
    tradeSampleSpanSeconds: number | null;
    tradePayloadBytes: number;
    tradePayloadSizeLimitReached: boolean;
    ohlcvPoints: number;
    ohlcvComplete: boolean;
    ohlcvSource: "token_ohlcv" | "pool_fallback" | "unavailable";
    ohlcvSpanDays: number | null;
    ohlcvTotalVolumeUsd: number | null;
    ohlcvPriceChangePct: number | null;
    ohlcvZeroVolumeDays: number;
    liquidityEvents: {
      poolAddress: string | null;
      dex: string | null;
      poolCreatedAt: string | null;
      poolAgeDays: number | null;
      poolSelection: string | null;
      historyAvailableFrom: string;
      pageCount: number;
      eventCount: number;
      addCount: number;
      removeCount: number;
      totalVolumeUsd: number;
      largestRemoveUsd: number | null;
      complete: boolean;
      cursorCycleDetected: boolean;
    };
    poolPages: number;
    poolRecords: number;
    poolPaginationComplete: boolean;
    poolRecordsTruncated: boolean;
    holderSampleCount: number;
    holderTotalCount: number | null;
    holderSampleComplete: boolean;
    holderLedgerComplete: boolean;
    holderHistoryPoints: number;
    holderHistoryComplete: boolean;
    holderHistoryDaysRequested: number;
  };
  activity: {
    tradeCount: number;
    requestedWindowDays: number;
    windowVerified: boolean;
    buyCount: number;
    sellCount: number;
    buyVolumeUsd: number | null;
    sellVolumeUsd: number | null;
    buyVolumePricedCount: number;
    sellVolumePricedCount: number;
    buyVolumeCoverage: number;
    sellVolumeCoverage: number;
    largestSellUsd: number | null;
    uniqueTraders: number;
    uniquePools: number;
    providerFlaggedAnomalousTrades: number;
    topSellerShare: number | null;
    topFiveSellerShare: number | null;
    topFiveBuyerShare: number | null;
    senderCoverage: number;
    senderConcentrationSampleComplete: boolean;
    paginationComplete: boolean;
    recordsTruncated: boolean;
  };
  walletCohortIntelligence: ReturnType<typeof deriveTokenCohortIntelligence>;
  relatedWallets: number;
  evidence: Array<{
    id: string;
    domain: string;
    title: string;
    detail: string;
    polarity: "risk" | "reassuring" | "neutral";
    severity: number;
    confidence: number;
    evidenceClass: "observed" | "derived" | "hypothesis" | "annotation";
    relatedEntityAddress: string | null;
  }>;
}

const MINT_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

const METHODOLOGY_CONFIGURATION = {
  version: "rp-evidence-v2.1",
  provisional: true,
  concentration: {
    top10RiskAtOrAbovePercent: 60,
    top10ReassuringAtOrBelowPercent: 20,
    sourceQuality: "CoinGecko holder distribution is beta and includes exchange and treasury wallets.",
    transactionSenders: {
      topFiveSellerWatchAtOrAboveShare: 0.6,
      topFiveSellerRiskAtOrAboveShare: 0.8,
      minimumDistinctSellers: 10,
      minimumSenderCoverage: 0.8,
      requiresVerifiedThirtyDayWindow: true,
      sourceQuality: "CoinGecko priced trades and sender addresses; a bounded sample, not beneficial ownership or proof of coordination.",
    },
  },
  liquidity: {
    riskBelowLiquidityToMarketCapRatio: 0.01,
    reassuringAtOrAboveLiquidityToMarketCapRatio: 0.1,
    source: "CoinGecko total reserve in USD divided by market capitalisation; no FDV substitution.",
  },
  authority: {
    activeMintAuthorityRiskSeverity: 65,
    activeFreezeAuthorityRiskSeverity: 70,
    revokedAuthorityReassuringSeverity: 60,
    nullMeansRevoked: true,
    unknownMeansNoFinding: true,
  },
  honeypot: {
    providerTrueRiskSeverity: 90,
    providerFalseReassuringSeverity: 55,
    providerFlagIsNotIndependentProof: true,
  },
  aggregation: {
    dependencyDeduplication: "strongest supported signal per domain and dependency key",
    riskAverage: "risk-bearing dependencies only",
    healthyRequires: "affirmative reassuring evidence, >=0.75 evidence coverage, >=0.75 complete provider-endpoint coverage and at least three independent domains",
    hypothesesAndAnnotations: "cannot independently establish a standard verdict",
  },
  caveats: [
    "Thresholds are provisional and require historical backtesting and calibration.",
    "Concentration is not proof of common ownership, coordination or manipulation.",
    "Liquidity ratio is not a sellability guarantee.",
    "A negative provider honeypot flag is not proof of safety.",
    "Missing fields and unavailable endpoints never count as reassuring evidence.",
    "CoinGecko exact-range token trades are plan-gated; the 30-day sample is verified only when all ten time-stratified windows are complete and observed timestamps span at least 29 days.",
    "The recurring-seller role is descriptive only: at least three observed sells across at least three distinct 3-day time-stratified windows; it is unavailable in legacy cursor fallback and never contributes to risk scoring.",
    "Historical holder chart data is beta; holder-count change is descriptive and does not independently establish manipulation, ownership or risk.",
    "30-day OHLCV fallback uses the highest-liquidity discovered pool where the investigated mint is the base token; quote-side pools are excluded to prevent paired-asset price attribution. It is descriptive market history, not a standalone risk verdict.",
  ],
};

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function array(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function attributes(payload: unknown): Record<string, unknown> {
  const root = record(payload);
  const data = record(root.data);
  const attrs = record(data.attributes);
  return Object.keys(attrs).length ? attrs : data;
}

function numeric(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function hasOwn(value: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, key);
}

function walletAddress(value: unknown): string | null {
  const candidate = text(value);
  return candidate && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(candidate) ? candidate : null;
}

function extractTopHolders(payload: unknown): Array<Record<string, unknown>> {
  const root = record(payload);
  const data = record(root.data);
  const attrs = record(data.attributes);
  return array(attrs.holders ?? data.holders).map(record);
}

function finding(
  id: string,
  domain: string,
  dependencyKey: string,
  severity: number,
  confidence: number,
  coverage: number,
  polarity: "risk" | "reassuring" | "neutral",
  evidenceClass: "observed" | "derived" | "hypothesis" | "annotation" = "derived",
): Finding {
  return {
    id,
    domain,
    dependencyKey,
    severity,
    confidence,
    coverage,
    recency: 1,
    polarity,
    status: "supported",
    evidenceClass,
  };
}

const POOL_PAGE_SIZE = 20;
// Bound discovery to 3 pages (up to 60 pools) so a full scan stays within the provider request budget; truncation is reported.
const POOL_PAGE_LIMIT = 3;

async function captureTokenPools(
  address: string,
  client: CoinGeckoTokenSource,
): Promise<ProviderCall> {
  const endpoint = `/onchain/networks/solana/tokens/${address}/pools?page=1`;
  const pages: unknown[] = [];
  let complete = false;
  let failure: unknown = null;

  for (let page = 1; page <= POOL_PAGE_LIMIT; page += 1) {
    try {
      const payload = await client.getPools(address, page);
      const data = record(payload).data;
      if (!Array.isArray(data)) {
        throw new Error("CoinGecko pool response is missing its data array.");
      }
      pages.push(payload);
      if (client.mode === "keyless") {
        complete = false;
        break;
      }
      if (data.length < POOL_PAGE_SIZE) {
        complete = true;
        break;
      }
    } catch (error) {
      failure = error;
      break;
    }
  }

  const ok = pages.length > 0;
  const pageRows = pages.flatMap((payload) => array(record(payload).data));
  return {
    key: "pools",
    endpoint,
    ok,
    payload: ok ? { pages, ...(failure ? { error: {
      status: failure instanceof CoinGeckoError ? failure.status : 0,
      message: failure instanceof Error ? failure.message : "Pool page request failed.",
    } } : {}) } : null,
    errorStatus: failure instanceof CoinGeckoError ? failure.status : failure ? 0 : undefined,
    errorMessage: failure instanceof Error ? failure.message : failure ? "Pool page request failed." : undefined,
    pagination: {
      pageCount: pages.length,
      pageSize: POOL_PAGE_SIZE,
      pageLimit: POOL_PAGE_LIMIT,
      returnedRecordCount: pageRows.length,
      complete,
      hasMore: !complete,
      nextPage: complete ? null : pages.length + 1,
    },
    completeness: !ok ? "unavailable" : complete ? "complete" : "partial",
  };
}

type HolderChartPoint = { date: string; count: number; timestamp: number };

function extractHolderChartPoints(payload: unknown): HolderChartPoint[] {
  const raw = attributes(payload).token_holders_list;
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((value) => {
    if (!Array.isArray(value) || value.length < 2) return [];
    const date = text(value[0]);
    const count = numeric(value[1]);
    const timestamp = date ? Date.parse(date) : Number.NaN;
    return date && Number.isFinite(timestamp) && count !== null
      ? [{ date, count, timestamp }]
      : [];
  }).sort((a, b) => a.timestamp - b.timestamp);
}

async function captureHoldersChart(
  address: string,
  client: CoinGeckoTokenSource,
): Promise<ProviderCall> {
  const endpoint = `/onchain/networks/solana/tokens/${address}/holders_chart?days=30`;
  try {
    const payload = await client.getHoldersChart(address, 30);
    const attrs = attributes(payload);
    if (!Array.isArray(attrs.token_holders_list)) {
      throw new Error("CoinGecko holder-chart response is missing token_holders_list.");
    }
    const points = extractHolderChartPoints(payload);
    const complete = points.length >= 30;
    return {
      key: "holders_chart",
      endpoint,
      ok: true,
      payload,
      pagination: {
        requestedDays: 30,
        returnedPoints: points.length,
        complete,
        hasMore: false,
        startDate: points[0]?.date ?? null,
        endDate: points[points.length - 1]?.date ?? null,
      },
      completeness: points.length === 0 ? "unknown" : complete ? "complete" : "partial",
    };
  } catch (error) {
    return {
      key: "holders_chart",
      endpoint,
      ok: false,
      payload: null,
      errorStatus: error instanceof CoinGeckoError ? error.status : 0,
      errorMessage: error instanceof Error ? error.message : "Holder chart request failed.",
      completeness: "unavailable",
    };
  }
}

function timestampMilliseconds(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value < 1_000_000_000_000 ? value * 1000 : value;
  }
  if (typeof value === "string" && /^\d{10,13}$/.test(value)) {
    const numericValue = Number(value);
    return value.length === 10 ? numericValue * 1000 : numericValue;
  }
  const parsed = Date.parse(text(value) ?? "");
  return Number.isFinite(parsed) ? parsed : null;
}

function tradeSampleRange(pages: unknown[]): {
  start: string | null;
  end: string | null;
  spanSeconds: number | null;
} {
  const timestamps = pages
    .flatMap((page) => array(record(page).data))
    .map((trade) => timestampMilliseconds(record(record(trade).attributes).block_timestamp))
    .filter((value): value is number => value !== null);
  if (!timestamps.length) return { start: null, end: null, spanSeconds: null };
  const earliest = Math.min(...timestamps);
  const latest = Math.max(...timestamps);
  return {
    start: new Date(earliest).toISOString(),
    end: new Date(latest).toISOString(),
    spanSeconds: Math.max(0, Math.round((latest - earliest) / 1000)),
  };
}

type OhlcvPoint = {
  timestamp: number;
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volumeUsd: number;
};

function extractOhlcvPoints(payload: unknown): OhlcvPoint[] {
  const raw = attributes(payload).ohlcv_list;
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((value) => {
    if (!Array.isArray(value) || value.length < 6) return [];
    const timestamp = timestampMilliseconds(value[0]);
    const values = value.slice(1, 6).map(numeric);
    if (timestamp === null || values.some((item) => item === null)) return [];
    return [{
      timestamp,
      date: new Date(timestamp).toISOString(),
      open: values[0] as number,
      high: values[1] as number,
      low: values[2] as number,
      close: values[3] as number,
      volumeUsd: values[4] as number,
    }];
  }).sort((a, b) => a.timestamp - b.timestamp);
}

// One six-month page is enough for 30-day analysis; older history is explicitly marked truncated.
const OHLCV_HISTORY_PAGE_LIMIT = 1;
const OHLCV_HISTORY_PAGE_DAYS = 183;

interface OhlcvHistory {
  points: OhlcvPoint[];
  rawPages: unknown[];
  pageCount: number;
  exhausted: boolean;
  beforeTimestamps: number[];
}

async function collectOhlcvHistory(
  fetchPage: (beforeTimestamp?: number) => Promise<unknown>,
): Promise<OhlcvHistory> {
  const byTimestamp = new Map<number, OhlcvPoint>();
  const rawPages: unknown[] = [];
  const beforeTimestamps: number[] = [];
  let beforeTimestamp: number | undefined;
  let exhausted = false;

  for (let page = 0; page < OHLCV_HISTORY_PAGE_LIMIT; page += 1) {
    const payload = await fetchPage(beforeTimestamp);
    const raw = attributes(payload).ohlcv_list;
    if (!Array.isArray(raw)) throw new Error("CoinGecko OHLCV response is missing ohlcv_list.");
    const points = extractOhlcvPoints(payload);
    if (points.length === 0) {
      exhausted = raw.length === 0;
      break;
    }
    rawPages.push(payload);
    const previousCount = byTimestamp.size;
    for (const point of points) byTimestamp.set(point.timestamp, point);
    if (byTimestamp.size === previousCount) {
      exhausted = false;
      break;
    }
    const oldest = Math.min(...points.map((point) => point.timestamp));
    const nextBeforeTimestamp = Math.floor(oldest / 1000) - 1;
    if (!Number.isFinite(nextBeforeTimestamp) || nextBeforeTimestamp <= 0 ||
        (beforeTimestamp !== undefined && nextBeforeTimestamp >= beforeTimestamp)) {
      exhausted = true;
      break;
    }
    beforeTimestamps.push(nextBeforeTimestamp);
    beforeTimestamp = nextBeforeTimestamp;
  }

  return {
    points: [...byTimestamp.values()].sort((a, b) => a.timestamp - b.timestamp),
    rawPages,
    pageCount: rawPages.length,
    exhausted,
    beforeTimestamps,
  };
}

async function captureTokenOhlcv(
  address: string,
  client: CoinGeckoTokenSource,
  fallbackPoolAddress: string | null,
): Promise<ProviderCall> {
  const tokenEndpoint = `/onchain/networks/solana/tokens/${address}/ohlcv/day?aggregate=1&limit=${OHLCV_HISTORY_PAGE_DAYS}&currency=usd&include_empty_intervals=true`;
  const poolEndpoint = fallbackPoolAddress
    ? `/onchain/networks/solana/pools/${fallbackPoolAddress}/ohlcv/day?aggregate=1&limit=${OHLCV_HISTORY_PAGE_DAYS}&currency=usd&include_empty_intervals=true`
    : null;
  const summarize = (history: OhlcvHistory) => {
    const points = history.points;
    const first = points[0] ?? null;
    const last = points[points.length - 1] ?? null;
    const spanDays = first && last
      ? Math.floor((last.timestamp - first.timestamp) / 86_400_000) + 1
      : null;
    const totalVolumeUsd = points.reduce((sum, point) => sum + point.volumeUsd, 0);
    const priceWindow = last ? points.filter((point) => point.timestamp >= last.timestamp - 29 * 86_400_000) : [];
    const priceWindowFirst = priceWindow[0] ?? null;
    const priceWindowLast = priceWindow[priceWindow.length - 1] ?? null;
    const priceWindowDays = priceWindowFirst && priceWindowLast
      ? Math.floor((priceWindowLast.timestamp - priceWindowFirst.timestamp) / 86_400_000) + 1
      : 0;
    return {
      requestedDays: history.pageCount * OHLCV_HISTORY_PAGE_DAYS,
      returnedPoints: points.length,
      complete: history.exhausted,
      historyExhausted: history.exhausted,
      historyTruncated: !history.exhausted,
      pageCount: history.pageCount,
      pageLimit: OHLCV_HISTORY_PAGE_LIMIT,
      pageRangeDays: OHLCV_HISTORY_PAGE_DAYS,
      beforeTimestamps: history.beforeTimestamps,
      startDate: first?.date ?? null,
      endDate: last?.date ?? null,
      spanDays,
      totalVolumeUsd: points.length ? Number(totalVolumeUsd.toFixed(2)) : null,
      averageDailyVolumeUsd: points.length ? Number((totalVolumeUsd / points.length).toFixed(2)) : null,
      maxDailyVolumeUsd: points.length ? Number(Math.max(...points.map((point) => point.volumeUsd)).toFixed(2)) : null,
      zeroVolumeDays: points.filter((point) => point.volumeUsd === 0).length,
      firstCloseUsd: priceWindowFirst?.close ?? null,
      lastCloseUsd: priceWindowLast?.close ?? null,
      priceChangePct: priceWindowFirst && priceWindowLast && priceWindowFirst.close > 0
        ? Number((((priceWindowLast.close / priceWindowFirst.close) - 1) * 100).toFixed(3))
        : null,
      priceChangeWindowDays: priceWindowDays,
      priceChangeWindowPoints: priceWindow.length,
      priceChangeWindowStartDate: priceWindowFirst?.date ?? null,
      priceChangeWindowEndDate: priceWindowLast?.date ?? null,
    };
  };
  const storedPayload = (history: OhlcvHistory) => ({
    data: { attributes: { ohlcv_list: history.points.map((point) => [
      Math.floor(point.timestamp / 1000), point.open, point.high, point.low, point.close, point.volumeUsd,
    ]) } },
    raw_pages: history.rawPages,
    pagination: {
      pageCount: history.pageCount,
      pageLimit: OHLCV_HISTORY_PAGE_LIMIT,
      exhausted: history.exhausted,
      beforeTimestamps: history.beforeTimestamps,
    },
  });
  const fetchTokenHistory = () => collectOhlcvHistory((beforeTimestamp) =>
    client.getTokenOhlcv(address, "day", 1, OHLCV_HISTORY_PAGE_DAYS, true, ...(beforeTimestamp === undefined ? [] : [beforeTimestamp])));
  const fetchPoolHistory = () => {
    if (!fallbackPoolAddress) throw new Error("No matching base-token pool is available.");
    return collectOhlcvHistory((beforeTimestamp) =>
      client.getPoolOhlcv(fallbackPoolAddress, "day", 1, OHLCV_HISTORY_PAGE_DAYS, true, ...(beforeTimestamp === undefined ? [] : [beforeTimestamp])));
  };

  try {
    const tokenHistory = await fetchTokenHistory();
    const tokenSummary = summarize(tokenHistory);
    const tokenResult: ProviderCall = {
      key: "ohlcv",
      endpoint: tokenEndpoint,
      ok: tokenHistory.points.length > 0,
      payload: storedPayload(tokenHistory),
      pagination: { ...tokenSummary, source: "token_ohlcv", historyBoundary: "earliest provider candle returned" },
      completeness: tokenHistory.points.length === 0 ? "unknown" : tokenHistory.exhausted ? "complete" : "partial",
    };

    // If the token-level history is empty or unusually short, compare it with the
    // first returned pool only when that pool has the investigated mint as base token.
    if (fallbackPoolAddress && (tokenHistory.points.length === 0 || (tokenSummary.spanDays ?? 0) < 180)) {
      try {
        const poolHistory = await fetchPoolHistory();
        const poolSummary = summarize(poolHistory);
        const improves = (poolSummary.spanDays ?? 0) > (tokenSummary.spanDays ?? 0) ||
          ((poolSummary.spanDays ?? 0) === (tokenSummary.spanDays ?? 0) && poolHistory.points.length > tokenHistory.points.length);
        if (improves) {
          return {
            key: "ohlcv",
            endpoint: poolEndpoint as string,
            ok: poolHistory.points.length > 0,
            payload: storedPayload(poolHistory),
            pagination: { ...poolSummary, source: "pool_fallback", historyBoundary: "earliest provider candle returned", tokenEndpointSummary: tokenSummary },
            completeness: poolHistory.points.length === 0 ? "unknown" : poolHistory.exhausted ? "complete" : "partial",
          };
        }
        return {
          ...tokenResult,
          pagination: { ...tokenResult.pagination, poolFallbackAttempt: { ...poolSummary, selected: false } },
        };
      } catch (poolError) {
        return {
          ...tokenResult,
          pagination: { ...tokenResult.pagination, poolFallbackAttempt: {
            selected: false,
            error: poolError instanceof Error ? poolError.message : "Matching base-token pool history failed.",
          } },
        };
      }
    }
    return tokenResult;
  } catch (tokenError) {
    if (!fallbackPoolAddress) {
      return {
        key: "ohlcv",
        endpoint: tokenEndpoint,
        ok: false,
        payload: null,
        errorStatus: tokenError instanceof CoinGeckoError ? tokenError.status : 0,
        errorMessage: tokenError instanceof Error ? tokenError.message : "Token OHLCV request failed.",
        pagination: { requestedDays: 0, returnedPoints: 0, complete: false, source: "unavailable", historyTruncated: false },
        completeness: "unavailable",
      };
    }
    try {
      const poolHistory = await fetchPoolHistory();
      const poolSummary = summarize(poolHistory);
      return {
        key: "ohlcv",
        endpoint: poolEndpoint as string,
        ok: poolHistory.points.length > 0,
        payload: storedPayload(poolHistory),
        pagination: { ...poolSummary, source: "pool_fallback", historyBoundary: "earliest provider candle returned", tokenEndpointError: tokenError instanceof Error ? tokenError.message : "Token OHLCV unavailable." },
        completeness: poolHistory.points.length === 0 ? "unknown" : poolHistory.exhausted ? "complete" : "partial",
      };
    } catch (poolError) {
      return {
        key: "ohlcv",
        endpoint: tokenEndpoint,
        ok: false,
        payload: null,
        errorStatus: poolError instanceof CoinGeckoError ? poolError.status : tokenError instanceof CoinGeckoError ? tokenError.status : 0,
        errorMessage: `Token OHLCV failed (${tokenError instanceof Error ? tokenError.message : "unavailable"}); matching base-token pool fallback failed (${poolError instanceof Error ? poolError.message : "unavailable"}).`,
        pagination: { requestedDays: 0, returnedPoints: 0, complete: false, source: "unavailable", historyTruncated: false },
        completeness: "unavailable",
      };
    }
  }
}

async function captureLegacyTokenTrades(
  address: string,
  client: CoinGeckoTokenSource,
  rangeFallbackStatus?: number,
): Promise<ProviderCall> {
  const pageSize = 75;
  const pageLimit = 10;
  const payloadByteBudget = 900_000;
  let endpoint = client.mode === "keyless"
    ? `CoinGecko keyless pool-trade sample for token ${address} (recent window; non-paginated)`
    : `/onchain/networks/solana/tokens/${address}/trades?trading_period=30d&per_page=${pageSize}&include_anomalous=true`;
  const pages: unknown[] = [];
  let cursor: string | undefined;
  let complete = false;
  let cursorCycleDetected = false;
  let sizeLimitReached = false;
  let failure: unknown = null;
  let payloadBytes = 0;
  const seenCursors = new Set<string>();

  for (let page = 0; page < pageLimit; page += 1) {
    try {
      const payload = await client.getTokenTrades(address, {
        perPage: pageSize,
        cursor,
        tradingPeriod: "30d",
        includeAnomalous: true,
      });
      const root = record(payload);
      const meta = record(root.meta);
      if (client.mode === "keyless" && typeof meta.source_endpoint === "string") endpoint = meta.source_endpoint;
      if (!Array.isArray(root.data) || !hasOwn(meta, "next_cursor")) {
        throw new Error("CoinGecko trade response is missing data or cursor metadata.");
      }
      const candidatePayload = { pages: [...pages, payload], sizeLimitReached: false };
      const candidateBytes = new TextEncoder().encode(JSON.stringify(candidatePayload)).length;
      if (candidateBytes > payloadByteBudget) {
        sizeLimitReached = true;
        break;
      }
      pages.push(payload);
      payloadBytes = candidateBytes;
      const nextCursor = text(meta.next_cursor);
      if (!nextCursor) {
        complete = true;
        cursor = undefined;
        break;
      }
      if (seenCursors.has(nextCursor) || nextCursor === cursor) {
        cursorCycleDetected = true;
        cursor = nextCursor;
        break;
      }
      seenCursors.add(nextCursor);
      cursor = nextCursor;
    } catch (error) {
      failure = error;
      break;
    }
  }

  const ok = pages.length > 0;
  const returnedRecordCount = pages.reduce<number>((total, payload) => total + array(record(payload).data).length, 0);
  const sampleRange = tradeSampleRange(pages);
  const hasMore = !complete && Boolean(cursor);
  return {
    key: "trades",
    endpoint,
    ok,
    payload: ok ? { pages, sizeLimitReached } : null,
    errorStatus: failure instanceof CoinGeckoError ? failure.status : failure ? 0 : undefined,
    errorMessage: failure instanceof Error
      ? failure.message
      : failure
        ? "Token trade request failed."
        : !ok && sizeLimitReached
          ? "Token trade page exceeded the 900 KB observation budget before any page could be persisted."
          : undefined,
    pagination: {
      pageCount: pages.length,
      pageSize,
      pageLimit,
      requestedWindowDays: client.mode === "keyless" ? 1 : 30,
      returnedRecordCount,
      payloadBytes,
      sizeLimitReached,
      sampleStart: sampleRange.start,
      sampleEnd: sampleRange.end,
      sampleSpanSeconds: sampleRange.spanSeconds,
      complete,
      windowVerified: false,
      hasMore,
      cursorCycleDetected,
      nextCursor: cursor ?? null,
      samplingMode: "legacy_cursor",
      sampleWindowCount: 0,
      sampleWindowDays: 0,
      sampleWindowsWithMore: 0,
      rangeEndpointFallbackStatus: rangeFallbackStatus ?? null,
    },
    completeness: !ok ? "unavailable" : complete ? "complete" : "partial",
  };
}

async function captureTokenTrades(
  address: string,
  client: CoinGeckoTokenSource,
): Promise<ProviderCall> {
  const pageSize = 45;
  const sampleWindowCount = 10;
  const sampleWindowDays = 3;
  const pageLimitPerWindow = 1;
  const sampleWindowSeconds = sampleWindowDays * 24 * 60 * 60;
  // Keep the serialized observation below the app's 1 MiB per-observation storage guard.
  const payloadByteBudget = 1_000_000;
  const rangeEndSeconds = Math.floor(Date.now() / 1000) - 5;
  const rangeStartSeconds = rangeEndSeconds - sampleWindowCount * sampleWindowSeconds;
  const endpoint = `/onchain/networks/solana/tokens/${address}/trades/range?window_days=30&sample_windows=10&per_page=${pageSize}`;
  const pages: unknown[] = [];
  const windows = Array.from({ length: sampleWindowCount }, (_, index) => {
    const fromSeconds = rangeStartSeconds + index * sampleWindowSeconds;
    return {
      fromSeconds,
      toSeconds: fromSeconds + sampleWindowSeconds - 1,
      nextCursor: undefined as string | undefined,
      seenCursors: new Set<string>(),
      hasMore: false,
      pageCount: 0,
    };
  });
  let sizeLimitReached = false;
  let cursorCycleDetected = false;
  let failure: unknown = null;
  let payloadBytes = 0;
  let stop = false;

  // Fetch one page from every time window first, then make a second fair
  // round for windows that expose a cursor. This avoids one busy window
  // consuming the entire persisted sample before other periods are covered.
  for (let pageNumber = 0; pageNumber < pageLimitPerWindow && !stop; pageNumber += 1) {
    for (let windowIndex = 0; windowIndex < sampleWindowCount; windowIndex += 1) {
      const window = windows[windowIndex];
      if (pageNumber > 0 && !window.nextCursor) continue;
      const cursor = window.nextCursor;
      try {
        const payload = await client.getTokenTradesRange(address, {
          from: String(window.fromSeconds),
          to: String(window.toSeconds),
          perPage: pageSize,
          includeAnomalous: true,
          ...(cursor ? { cursor } : {}),
        });
        const root = record(payload);
        const meta = record(root.meta);
        if (!Array.isArray(root.data) || !hasOwn(meta, "next_cursor")) {
          throw new Error("CoinGecko range-trade response is missing data or cursor metadata.");
        }
        const normalizedPage = {
          ...root,
          range: { from: String(window.fromSeconds), to: String(window.toSeconds) },
          sampleWindow: windowIndex,
          samplePage: pageNumber + 1,
        };
        const candidatePayload = { pages: [...pages, normalizedPage], sizeLimitReached: false };
        const candidateBytes = new TextEncoder().encode(JSON.stringify(candidatePayload)).length;
        if (candidateBytes > payloadByteBudget) {
          sizeLimitReached = true;
          window.hasMore = Boolean(cursor);
          stop = true;
          break;
        }
        pages.push(normalizedPage);
        window.pageCount += 1;
        payloadBytes = candidateBytes;

        const nextCursor = text(meta.next_cursor) ?? undefined;
        if (nextCursor && window.seenCursors.has(nextCursor)) {
          cursorCycleDetected = true;
          window.hasMore = true;
          window.nextCursor = undefined;
        } else {
          window.nextCursor = nextCursor;
          window.hasMore = Boolean(nextCursor);
          if (nextCursor) window.seenCursors.add(nextCursor);
        }
      } catch (error) {
        if (
          pageNumber === 0 &&
          windowIndex === 0 &&
          error instanceof CoinGeckoError &&
          (error.status === 401 || error.status === 403)
        ) {
          // Preserve the established 30-day cursor path on plans that cannot access the range endpoint.
          return captureLegacyTokenTrades(address, client, error.status);
        }
        failure = error;
        stop = true;
        break;
      }
    }
  }

  const ok = pages.length > 0;
  const returnedRecordCount = pages.reduce<number>((total, payload) => total + array(record(payload).data).length, 0);
  const sampleRange = tradeSampleRange(pages);
  const sampleWindowsQueried = windows.filter((window) => window.pageCount > 0).length;
  const sampleWindowsUnqueried = sampleWindowCount - sampleWindowsQueried;
  const sampleWindowsWithMore = windows.filter((window) => window.hasMore).length;
  const complete = sampleWindowsQueried === sampleWindowCount &&
    sampleWindowsWithMore === 0 &&
    !sizeLimitReached &&
    !failure &&
    !cursorCycleDetected;
  const windowVerified = complete &&
    sampleRange.spanSeconds !== null &&
    sampleRange.spanSeconds >= 29 * 24 * 60 * 60;
  const hasMore = windows.some((window) => window.hasMore) || sizeLimitReached || cursorCycleDetected;
  return {
    key: "trades",
    endpoint,
    ok,
    payload: ok ? { pages, sizeLimitReached } : null,
    errorStatus: failure instanceof CoinGeckoError ? failure.status : failure ? 0 : undefined,
    errorMessage: failure instanceof Error
      ? failure.message
      : failure
        ? "Token trade range request failed."
        : !ok && sizeLimitReached
          ? "Token trade range sample exceeded the 1 MB observation budget before any window could be persisted."
          : undefined,
    pagination: {
      pageCount: pages.length,
      pageSize,
      pageLimit: sampleWindowCount * pageLimitPerWindow,
      pageLimitPerWindow,
      requestedWindowDays: 30,
      returnedRecordCount,
      payloadBytes,
      sizeLimitReached,
      sampleStart: sampleRange.start,
      sampleEnd: sampleRange.end,
      sampleSpanSeconds: sampleRange.spanSeconds,
      complete,
      windowVerified,
      hasMore,
      cursorCycleDetected,
      nextCursor: null,
      samplingMode: "time_stratified_range",
      sampleWindowCount,
      sampleWindowDays,
      sampleWindowsQueried,
      sampleWindowsUnqueried,
      sampleWindowsWithMore,
      rangeStart: new Date(rangeStartSeconds * 1000).toISOString(),
      rangeEnd: new Date(rangeEndSeconds * 1000).toISOString(),
    },
    completeness: !ok ? "unavailable" : windowVerified ? "complete" : "partial",
  };
}

const LIQUIDITY_EVENT_SUPPORTED_DEXES = new Set(["pumpswap", "meteora-damm-v2"]);
const LIQUIDITY_EVENT_MAX_PAGES = 2;
const LIQUIDITY_EVENT_HISTORY_START = "2026-05";

async function capturePoolLiquidityEvents(
  poolRows: unknown[],
  client: CoinGeckoTokenSource,
): Promise<ProviderCall | null> {
  if (!client.getPoolLiquidityEvents) return null;
  const candidates = poolRows.flatMap((item) => {
    const pool = record(item);
    const attrs = record(pool.attributes);
    const dex = text(record(record(pool.relationships).dex).data
      ? record(record(record(pool.relationships).dex).data).id
      : null);
    const address = text(attrs.address);
    const createdAt = text(attrs.pool_created_at);
    const createdAtMs = createdAt ? Date.parse(createdAt) : Number.NaN;
    const ageDays = Number.isFinite(createdAtMs)
      ? Math.max(0, Math.floor((Date.now() - createdAtMs) / 86_400_000))
      : null;
    const sells = numeric(record(record(attrs.transactions).h24).sells) ?? 0;
    if (
      !address ||
      !createdAt ||
      ageDays === null ||
      sells < 1 ||
      !dex ||
      !LIQUIDITY_EVENT_SUPPORTED_DEXES.has(dex)
    ) return [];
    return [{ address, createdAt, ageDays, sells, dex }];
  });
  if (candidates.length === 0) return null;
  const ageQualified = candidates.filter((pool) => pool.ageDays >= 29);
  const pool = (ageQualified.length > 0 ? ageQualified : candidates)
    .sort((a, b) =>
      ageQualified.length > 0
        ? b.sells - a.sells || b.ageDays - a.ageDays
        : b.ageDays - a.ageDays || b.sells - a.sells
    )[0];
  const selection = ageQualified.length > 0
    ? "supported_pool_with_29d_age_and_observed_sells"
    : "oldest_supported_pool_with_observed_sells_age_limited";
  const endpoint = `/onchain/networks/solana/pools/${pool.address}/liquidity_events?per_page=50`;
  const pages: unknown[] = [];
  const seenCursors = new Set<string>();
  let cursor: string | undefined;
  let nextCursor: string | null = null;
  let cursorCycleDetected = false;
  try {
    for (let page = 0; page < LIQUIDITY_EVENT_MAX_PAGES; page += 1) {
      const payload = await client.getPoolLiquidityEvents(pool.address, {
        perPage: 50,
        ...(cursor ? { cursor } : {}),
      });
      const data = record(payload).data;
      if (!Array.isArray(data)) throw new Error("CoinGecko liquidity-event response is missing its data array.");
      pages.push(payload);
      nextCursor = text(record(record(payload).meta).next_cursor);
      if (!nextCursor) break;
      if (seenCursors.has(nextCursor)) {
        cursorCycleDetected = true;
        break;
      }
      seenCursors.add(nextCursor);
      cursor = nextCursor;
    }
    const events = pages.flatMap((page) => array(record(page).data));
    const addEvents = events.filter((event) => text(record(record(event).attributes).kind) === "add");
    const removeEvents = events.filter((event) => text(record(record(event).attributes).kind) === "remove");
    const volumes = events.map((event) => numeric(record(record(event).attributes).volume_in_usd)).filter((value): value is number => value !== null);
    const removeVolumes = removeEvents.map((event) => numeric(record(record(event).attributes).volume_in_usd)).filter((value): value is number => value !== null);
    const hasMore = Boolean(nextCursor) && !cursorCycleDetected;
    const complete = !hasMore && !cursorCycleDetected;
    return {
      key: "liquidity_events",
      endpoint,
      ok: true,
      payload: { pages },
      pagination: {
        poolAddress: pool.address,
        dex: pool.dex,
        poolCreatedAt: pool.createdAt,
        poolAgeDays: pool.ageDays,
        poolSelection: selection,
        historyAvailableFrom: LIQUIDITY_EVENT_HISTORY_START,
        pageCount: pages.length,
        pageLimit: LIQUIDITY_EVENT_MAX_PAGES,
        returnedRecordCount: events.length,
        addCount: addEvents.length,
        removeCount: removeEvents.length,
        totalVolumeUsd: Number(volumes.reduce((sum, value) => sum + value, 0).toFixed(2)),
        largestRemoveUsd: removeVolumes.length ? Number(Math.max(...removeVolumes).toFixed(2)) : null,
        complete,
        hasMore,
        cursorCycleDetected,
        nextCursor: hasMore ? nextCursor : null,
      },
      completeness: complete ? "complete" : "partial",
    };
  } catch (error) {
    return {
      key: "liquidity_events",
      endpoint,
      ok: false,
      payload: null,
      errorStatus: error instanceof CoinGeckoError ? error.status : 0,
      errorMessage: error instanceof Error ? error.message : "CoinGecko liquidity-event request failed.",
      pagination: {
        poolAddress: pool.address,
        dex: pool.dex,
        poolCreatedAt: pool.createdAt,
        poolAgeDays: pool.ageDays,
        poolSelection: selection,
        historyAvailableFrom: LIQUIDITY_EVENT_HISTORY_START,
        pageCount: pages.length,
        pageLimit: LIQUIDITY_EVENT_MAX_PAGES,
        returnedRecordCount: pages.reduce<number>((sum, page) => sum + array(record(page).data).length, 0),
        complete: false,
        hasMore: Boolean(cursor),
      },
      completeness: "unavailable",
    };
  }
}

async function capture(
  key: ProviderCall["key"],
  endpoint: string,
  run: () => Promise<unknown>,
): Promise<ProviderCall> {
  try {
    return { key, endpoint, ok: true, payload: await run() };
  } catch (error) {
    return {
      key,
      endpoint,
      ok: false,
      payload: null,
      errorStatus: error instanceof CoinGeckoError ? error.status : 0,
      errorMessage: error instanceof Error ? error.message : "Provider request failed.",
    };
  }
}

export async function investigateToken(
  db: D1Database,
  client: CoinGeckoTokenSource,
  mint: string,
  actorId?: string | null,
): Promise<TokenInvestigationResult> {
  if (!MINT_PATTERN.test(mint)) throw new Error("Invalid Solana mint address.");

  const endpoints = [
    capture("token", `/onchain/networks/solana/tokens/${mint}`, () => client.getToken(mint)),
    capture("info", `/onchain/networks/solana/tokens/${mint}/info`, () => client.getTokenInfo(mint)),
    captureTokenPools(mint, client),
    capture("top_holders", `/onchain/networks/solana/tokens/${mint}/top_holders?holders=40&include_pnl_details=false`, () => client.getTopHolders(mint, 40, false)),
    captureHoldersChart(mint, client),
    captureTokenTrades(mint, client),
  ];
  const calls = await Promise.all(endpoints);
  const initialByKey = new Map(calls.map((call) => [call.key, call]));
  const poolPayload = initialByKey.get("pools")?.payload;
  const poolPages = array(record(poolPayload).pages);
  const poolRows = poolPages.flatMap((page) => array(record(page).data));
  const poolAttrs = poolRows.map((item) => record(record(item).attributes));
  const fallbackPoolAddress = poolRows
    .flatMap((item) => {
      const pool = record(item);
      const attrs = record(pool.attributes);
      const relationships = record(pool.relationships);
      const baseToken = record(record(relationships.base_token).data);
      const baseTokenId = text(baseToken.id);
      // CoinGecko pool OHLCV is denominated in the pool's base token.
      // A pool where the investigated mint is only the quote token would
      // silently attribute the paired asset's price history to this token.
      if (baseTokenId !== `solana_${mint}` && baseTokenId !== mint) return [];
      const address = text(attrs.address);
      if (!address) return [];
      return [{ address, liquidity: numeric(attrs.reserve_in_usd) ?? 0 }];
    })
    .sort((a, b) => b.liquidity - a.liquidity)[0]?.address ?? null;
  calls.push(await captureTokenOhlcv(mint, client, fallbackPoolAddress));
  const liquidityEventsCall = await capturePoolLiquidityEvents(poolRows, client);
  if (liquidityEventsCall) calls.push(liquidityEventsCall);
  const byKey = new Map(calls.map((call) => [call.key, call]));
  const liquidityEventCall = byKey.get("liquidity_events");
  const liquidityEventPagination = record(liquidityEventCall?.pagination);
  const liquidityEvents = {
    poolAddress: text(liquidityEventPagination.poolAddress),
    dex: text(liquidityEventPagination.dex),
    poolCreatedAt: text(liquidityEventPagination.poolCreatedAt),
    poolAgeDays: numeric(liquidityEventPagination.poolAgeDays),
    poolSelection: text(liquidityEventPagination.poolSelection),
    historyAvailableFrom: text(liquidityEventPagination.historyAvailableFrom) ?? LIQUIDITY_EVENT_HISTORY_START,
    pageCount: numeric(liquidityEventPagination.pageCount) ?? 0,
    eventCount: numeric(liquidityEventPagination.returnedRecordCount) ?? 0,
    addCount: numeric(liquidityEventPagination.addCount) ?? 0,
    removeCount: numeric(liquidityEventPagination.removeCount) ?? 0,
    totalVolumeUsd: numeric(liquidityEventPagination.totalVolumeUsd) ?? 0,
    largestRemoveUsd: numeric(liquidityEventPagination.largestRemoveUsd),
    complete: liquidityEventCall?.completeness === "complete",
    cursorCycleDetected: liquidityEventPagination.cursorCycleDetected === true,
  };
  const tokenAttrs = attributes(byKey.get("token")?.payload);
  const infoAttrs = attributes(byKey.get("info")?.payload);
  const poolPagination = record(byKey.get("pools")?.pagination);
  const poolPaginationComplete = poolPagination.complete === true;
  const holdersPayload = byKey.get("top_holders")?.payload;
  const holders = extractTopHolders(holdersPayload);
  const holderSummary = record(infoAttrs.holders);
  const holderTotalCount = numeric(holderSummary.count);
  const holderSampleCount = holders.length;
  // The endpoint is a bounded top-40 request, not a full holder-ledger export.
  // Mark the requested sample complete when all expected top-40 rows arrived;
  // keep full-ledger completeness as a separate fact.
  const expectedHolderSampleCount = holderTotalCount === null
    ? null
    : Math.min(40, holderTotalCount);
  const holderSampleComplete = expectedHolderSampleCount !== null &&
    holderSampleCount === expectedHolderSampleCount;
  const holderLedgerComplete = holderTotalCount !== null &&
    holderSampleCount === holderTotalCount;
  const holderSampleBounded = holderTotalCount === null ||
    holderSampleCount < holderTotalCount;
  const holderCall = byKey.get("top_holders");
  if (holderCall) {
    holderCall.pagination = {
      requestedHolders: 40,
      maxHolders: 40,
      expectedHolders: expectedHolderSampleCount,
      sampledHolders: holderSampleCount,
      totalHolderCount: holderTotalCount,
      sampleComplete: holderSampleComplete,
      ledgerComplete: holderLedgerComplete,
      boundedSample: holderSampleBounded,
    };
    holderCall.completeness = holderCall.ok
      ? holderSampleComplete ? "complete" : "partial"
      : "unavailable";
  }
  const holderChartCall = byKey.get("holders_chart");
  const holderChartPoints = extractHolderChartPoints(holderChartCall?.payload);
  const firstHolderPoint = holderChartPoints[0] ?? null;
  const lastHolderPoint = holderChartPoints[holderChartPoints.length - 1] ?? null;
  const holderCountChange = firstHolderPoint && lastHolderPoint && holderChartPoints.length >= 2
    ? lastHolderPoint.count - firstHolderPoint.count
    : null;
  const holderCountChangePct = firstHolderPoint && holderCountChange !== null && firstHolderPoint.count > 0
    ? Number(((holderCountChange / firstHolderPoint.count) * 100).toFixed(3))
    : null;
  const latestHolderCountDifferencePct = lastHolderPoint && holderTotalCount !== null && holderTotalCount > 0
    ? Number((Math.abs(lastHolderPoint.count - holderTotalCount) / holderTotalCount * 100).toFixed(3))
    : null;
  const latestHolderCountMatchesInfo = latestHolderCountDifferencePct === null
    ? null
    : latestHolderCountDifferencePct <= 1;
  const ohlcvCall = byKey.get("ohlcv");
  const ohlcvPoints = extractOhlcvPoints(ohlcvCall?.payload);
  const ohlcvPagination = record(ohlcvCall?.pagination);
  const marketHistory = {
    requestedDays: numeric(ohlcvPagination.requestedDays) ?? 0,
    points: ohlcvPoints.length,
    source: (text(ohlcvPagination.source) ?? "unavailable") as "token_ohlcv" | "pool_fallback" | "unavailable",
    startDate: text(ohlcvPagination.startDate),
    endDate: text(ohlcvPagination.endDate),
    spanDays: numeric(ohlcvPagination.spanDays),
    totalVolumeUsd: numeric(ohlcvPagination.totalVolumeUsd),
    averageDailyVolumeUsd: numeric(ohlcvPagination.averageDailyVolumeUsd),
    maxDailyVolumeUsd: numeric(ohlcvPagination.maxDailyVolumeUsd),
    zeroVolumeDays: numeric(ohlcvPagination.zeroVolumeDays) ?? 0,
    firstCloseUsd: numeric(ohlcvPagination.firstCloseUsd),
    lastCloseUsd: numeric(ohlcvPagination.lastCloseUsd),
    priceChangePct: numeric(ohlcvPagination.priceChangePct),
    priceChangeWindowDays: numeric(ohlcvPagination.priceChangeWindowDays) ?? 0,
    priceChangeWindowPoints: numeric(ohlcvPagination.priceChangeWindowPoints) ?? 0,
    priceChangeWindowStartDate: text(ohlcvPagination.priceChangeWindowStartDate),
    priceChangeWindowEndDate: text(ohlcvPagination.priceChangeWindowEndDate),
    // Full OHLCV rows remain in the linked raw observation; the report keeps only chart fields to stay within the bounded report size.
    candles: ohlcvPoints.map(({ timestamp, date, close }) => ({ timestamp, date, close })),
    pageCount: numeric(ohlcvPagination.pageCount) ?? 0,
    historyTruncated: ohlcvPagination.historyTruncated === true,
    complete: ohlcvCall?.completeness === "complete",
  };
  const holderTrend = {
    requestedDays: 30,
    points: holderChartPoints.length,
    firstDate: firstHolderPoint?.date ?? null,
    lastDate: lastHolderPoint?.date ?? null,
    firstCount: firstHolderPoint?.count ?? null,
    lastCount: lastHolderPoint?.count ?? null,
    change: holderCountChange,
    changePct: holderCountChangePct,
    latestCountDifferencePct: latestHolderCountDifferencePct,
    latestCountMatchesCurrentInfo: latestHolderCountMatchesInfo,
    complete: holderChartCall?.completeness === "complete",
  };
  const topTenHolders = holders.slice(0, 10);
  const top10HolderConcentrationPct = topTenHolders.length === 10 &&
    topTenHolders.every((holder) => numeric(holder.percentage) !== null)
    ? Number(topTenHolders.reduce((sum, holder) => sum + (numeric(holder.percentage) ?? 0), 0).toFixed(3))
    : null;
  const tradePages = array(record(byKey.get("trades")?.payload).pages);
  const tradeRowsWithWindow = tradePages.flatMap((page, windowIndex) =>
    array(record(page).data).map((row) => ({ row, windowIndex })),
  );
  const tradeRows = tradeRowsWithWindow.map((item) => item.row);
  const tradeAttributes = tradeRows.map((row) => record(record(row).attributes));
  const buyTrades = tradeAttributes.filter((item) => item.kind === "buy");
  const sellTrades = tradeAttributes.filter((item) => item.kind === "sell");
  const buyVolumeValues = buyTrades.map((item) => numeric(item.volume_in_usd))
    .filter((value): value is number => value !== null);
  const sellValues = sellTrades.map((item) => numeric(item.volume_in_usd))
    .filter((value): value is number => value !== null);
  const buyVolumeUsd = buyVolumeValues.reduce((sum, value) => sum + value, 0);
  const sellVolumeUsd = sellValues.reduce((sum, value) => sum + value, 0);
  const uniqueTraders = new Set(tradeAttributes.map((item) => text(item.tx_from_address)).filter((value): value is string => value !== null));
  const uniqueTradePools = new Set(tradeAttributes.map((item) => text(item.pool_address)).filter((value): value is string => value !== null));
  const senderVolume = new Map<string, { buyUsd: number; sellUsd: number; buyCount: number; sellCount: number }>();
  let tradesWithSender = 0;
  for (const item of tradeAttributes) {
    const sender = text(item.tx_from_address);
    if (!sender) continue;
    tradesWithSender += 1;
    const current = senderVolume.get(sender) ?? { buyUsd: 0, sellUsd: 0, buyCount: 0, sellCount: 0 };
    const volume = numeric(item.volume_in_usd);
    if (item.kind === "buy") {
      current.buyCount += 1;
      if (volume !== null) current.buyUsd += volume;
    } else if (item.kind === "sell") {
      current.sellCount += 1;
      if (volume !== null) current.sellUsd += volume;
    }
    senderVolume.set(sender, current);
  }
  const traderVolumes = [...senderVolume.values()];
  const sellersByVolume = traderVolumes.filter((item) => item.sellCount > 0).sort((a, b) => b.sellUsd - a.sellUsd);
  const buyersByVolume = traderVolumes.filter((item) => item.buyCount > 0).sort((a, b) => b.buyUsd - a.buyUsd);
  const topSellerShare = sellVolumeUsd > 0 && sellersByVolume.length
    ? Number((sellersByVolume[0].sellUsd / sellVolumeUsd).toFixed(4))
    : null;
  const topFiveSellerShare = sellVolumeUsd > 0 && sellersByVolume.length
    ? Number((sellersByVolume.slice(0, 5).reduce((sum, item) => sum + item.sellUsd, 0) / sellVolumeUsd).toFixed(4))
    : null;
  const topFiveBuyerShare = buyVolumeUsd > 0 && buyersByVolume.length
    ? Number((buyersByVolume.slice(0, 5).reduce((sum, item) => sum + item.buyUsd, 0) / buyVolumeUsd).toFixed(4))
    : null;
  const senderCoverage = tradeRows.length ? Number((tradesWithSender / tradeRows.length).toFixed(3)) : 0;
  const tradePagination = record(byKey.get("trades")?.pagination);
  const tradePaginationComplete = tradePagination.complete === true;
  const tradeSampleSpanSeconds = numeric(tradePagination.sampleSpanSeconds);
  const tradeSamplingMode = tradePagination.samplingMode === "time_stratified_range"
    ? "time_stratified_range"
    : "legacy_cursor";
  const tradeSampleWindowCount = numeric(tradePagination.sampleWindowCount) ?? 0;
  const tradeSampleWindowDays = numeric(tradePagination.sampleWindowDays) ?? 0;
  const tradeSampleWindowPageLimit = numeric(tradePagination.pageLimitPerWindow) ?? 1;
  const tradeSampleWindowsQueried = numeric(tradePagination.sampleWindowsQueried) ?? tradeSampleWindowCount;
  const tradeSampleWindowsUnqueried = numeric(tradePagination.sampleWindowsUnqueried) ?? 0;
  const tradeSampleWindowsWithMore = numeric(tradePagination.sampleWindowsWithMore) ?? 0;
  const tradeWindowVerified = isTradeWindowCoverageVerified(tradePagination);
  const tradeWindowContext = tradeSamplingMode === "time_stratified_range"
    ? tradeWindowVerified
      ? "The requested 30-day token-trade range was queried in all " + tradeSampleWindowCount + " non-overlapping " + tradeSampleWindowDays + "-day windows and pagination is complete. " + tradeRows.length + " trades were returned" + (tradeSampleSpanSeconds === null ? "; the returned sample has no usable timestamps." : "; observed trade timestamps span " + tradeSampleSpanSeconds + " seconds.")
      : "The requested 30-day token-trade range was queried in " + tradeSampleWindowsQueried + " of " + tradeSampleWindowCount + " non-overlapping " + tradeSampleWindowDays + "-day windows with up to " + tradeSampleWindowPageLimit + " pages per window; " + tradeSampleWindowsWithMore + " windows still have additional cursor pages and " + tradeSampleWindowsUnqueried + " windows were not sampled, so query coverage is incomplete."
    : tradeSampleSpanSeconds === null
      ? "The legacy relative 30-day token-trade endpoint returned a bounded sample without usable timestamps; full 30-day coverage is not verified."
      : "The legacy relative 30-day token-trade endpoint returned a bounded sample spanning " + tradeSampleSpanSeconds + " seconds; full 30-day coverage is not verified.";
  const activity = {
    tradeCount: tradeRows.length,
    requestedWindowDays: 30,
    windowVerified: tradeWindowVerified,
    buyCount: buyTrades.length,
    sellCount: sellTrades.length,
    buyVolumeUsd: buyVolumeValues.length ? Number(buyVolumeUsd.toFixed(2)) : null,
    sellVolumeUsd: sellValues.length ? Number(sellVolumeUsd.toFixed(2)) : null,
    buyVolumePricedCount: buyVolumeValues.length,
    sellVolumePricedCount: sellValues.length,
    buyVolumeCoverage: buyTrades.length ? Number((buyVolumeValues.length / buyTrades.length).toFixed(3)) : 0,
    sellVolumeCoverage: sellTrades.length ? Number((sellValues.length / sellTrades.length).toFixed(3)) : 0,
    largestSellUsd: sellValues.length ? Number(Math.max(...sellValues).toFixed(2)) : null,
    uniqueTraders: uniqueTraders.size,
    uniquePools: uniqueTradePools.size,
    providerFlaggedAnomalousTrades: tradeAttributes.filter((item) => item.is_anomalous === true).length,
    topSellerShare,
    topFiveSellerShare,
    topFiveBuyerShare,
    senderCoverage,
    senderConcentrationSampleComplete: tradePaginationComplete,
    paginationComplete: tradePaginationComplete,
    recordsTruncated: tradePagination.hasMore === true,
  };
  const walletCohortIntelligence = deriveTokenCohortIntelligence(
    tradeAttributes.map((item) => ({
      sender: walletAddress(item.tx_from_address),
      kind: typeof item.kind === "string" ? item.kind : null,
      timestamp: timestampMilliseconds(item.block_timestamp),
      volumeUsd: numeric(item.volume_in_usd),
    })),
    {
      requestedWindowDays: 30,
      paginationComplete: tradeWindowVerified && tradePaginationComplete,
      senderCoverage,
    },
  );

  // Trader links are graph observations only. A transaction sender is not assumed
  // to be the beneficial owner, deployer, or controller of the signing wallet.
  const traderStats = new Map<string, {
    tradeCount: number;
    buyCount: number;
    sellCount: number;
    buyVolumeUsd: number;
    sellVolumeUsd: number;
    pricedBuyCount: number;
    pricedSellCount: number;
    pools: Set<string>;
    sellWindows: Set<number>;
    anomalousCount: number;
  }>();
  for (const [tradeIndex, trade] of tradeAttributes.entries()) {
    const address = walletAddress(trade.tx_from_address);
    if (!address) continue;
    const current = traderStats.get(address) ?? {
      tradeCount: 0, buyCount: 0, sellCount: 0,
      buyVolumeUsd: 0, sellVolumeUsd: 0,
      pricedBuyCount: 0, pricedSellCount: 0,
      pools: new Set<string>(), sellWindows: new Set<number>(), anomalousCount: 0,
    };
    current.tradeCount += 1;
    const kind = trade.kind;
    const volume = numeric(trade.volume_in_usd);
    if (kind === "buy") {
      current.buyCount += 1;
      if (volume !== null) { current.buyVolumeUsd += volume; current.pricedBuyCount += 1; }
    } else if (kind === "sell") {
      current.sellCount += 1;
      if (volume !== null) { current.sellVolumeUsd += volume; current.pricedSellCount += 1; }
      const windowIndex = tradeRowsWithWindow[tradeIndex]?.windowIndex;
      if (tradeSamplingMode === "time_stratified_range" && windowIndex !== undefined) current.sellWindows.add(windowIndex);
    }
    const pool = text(trade.pool_address);
    if (pool) current.pools.add(pool);
    if (trade.is_anomalous === true) current.anomalousCount += 1;
    traderStats.set(address, current);
  }
  const observedTraders = [...traderStats.entries()]
    .sort((a, b) => (tradeSamplingMode === "time_stratified_range" ? b[1].sellWindows.size - a[1].sellWindows.size : 0) || b[1].sellVolumeUsd - a[1].sellVolumeUsd || b[1].tradeCount - a[1].tradeCount)
    .slice(0, 20);

  const observations: ObservationInput[] = calls.map((call) => ({
    entity: { type: "token", address: mint },
    endpoint: call.endpoint,
    retrievedAt: new Date().toISOString(),
    payload: call.ok ? call.payload : { error: { status: call.errorStatus ?? 0, message: call.errorMessage ?? "Unavailable" } },
    pagination: call.pagination ?? {},
    completeness: call.completeness ?? (!call.ok
      ? "unavailable"
      : (call.key === "token" || call.key === "info") && Object.keys(attributes(call.payload)).length > 0
        ? "complete"
        : "partial"),
  }));
  const observationIndex = new Map(calls.map((call, index) => [call.key, index]));

  const evidence: EvidenceInput[] = [];
  const findings: FindingInput[] = [];
  const addEvidence = (
    item: Finding,
    title: string,
    detail: string,
    sourceKey: ProviderCall["key"],
  ) => {
    const index = evidence.length;
    evidence.push({
      finding: item,
      title,
      detail,
      observationIndex: observationIndex.get(sourceKey),
    });
    findings.push({
      domain: item.domain,
      title,
      status: "supported",
      summary: detail,
      evidenceIndexes: [index],
      counterEvidenceIndexes: [],
    });
  };

  // Concentrated selling is a provisional market-activity risk indicator only when
  // the full requested trade window and sender pagination are verified, sender
  // coverage is high, and at least ten distinct sellers are represented.
  const sellerConcentration = METHODOLOGY_CONFIGURATION.concentration.transactionSenders;
  const verifiedSellerConcentration =
    tradeWindowVerified &&
    tradePaginationComplete &&
    senderCoverage >= sellerConcentration.minimumSenderCoverage &&
    sellersByVolume.length >= sellerConcentration.minimumDistinctSellers &&
    topFiveSellerShare !== null &&
    topFiveSellerShare >= sellerConcentration.topFiveSellerWatchAtOrAboveShare;
  if (verifiedSellerConcentration && topFiveSellerShare !== null) {
    const highConcentration = topFiveSellerShare >= sellerConcentration.topFiveSellerRiskAtOrAboveShare;
    addEvidence(
      finding(
        "top-five-seller-concentration",
        "market_activity",
        "top-five-seller-share",
        highConcentration ? 65 : 45,
        0.8,
        senderCoverage,
        "risk",
      ),
      highConcentration ? "High observed seller concentration" : "Elevated observed seller concentration",
      `The five largest observed transaction senders account for ${(topFiveSellerShare * 100).toFixed(1)}% of priced sell volume across ${sellersByVolume.length} distinct sellers in a verified 30-day trade sample. This is a concentration warning, not proof of common ownership, coordination, manipulation or intent.`,
      "trades",
    );
  } else if (
    topFiveSellerShare !== null &&
    topFiveSellerShare >= sellerConcentration.topFiveSellerWatchAtOrAboveShare &&
    sellersByVolume.length >= 5 &&
    sellValues.length >= 10 &&
    senderCoverage >= 0.6
  ) {
    // A partial sample must not disappear from the assessment. Keep it as a
    // low-confidence, low-coverage derived warning rather than a verified finding.
    const highConcentration = topFiveSellerShare >= sellerConcentration.topFiveSellerRiskAtOrAboveShare;
    addEvidence(
      finding(
        "top-five-seller-concentration-provisional",
        "market_activity",
        "top-five-seller-share",
        highConcentration ? 65 : 45,
        0.6,
        Math.min(senderCoverage, 0.6),
        "risk",
        "derived",
      ),
      highConcentration ? "Preliminary high seller concentration" : "Preliminary elevated seller concentration",
      `In the returned ${tradeRows.length}-trade sample, the five largest observed senders account for ${(topFiveSellerShare * 100).toFixed(1)}% of priced sell volume across ${sellersByVolume.length} distinct sellers. Sender coverage is ${Math.round(senderCoverage * 100)}%; ${tradeWindowVerified && tradePaginationComplete ? "the requested trade window and pagination are verified" : "the requested 30-day range or pagination is not fully verified"}. Treat this as a preliminary warning only: more trades may change the share, and sender addresses do not establish beneficial ownership or coordination.`,
      "trades",
    );
  }

  // Severe price deterioration is a market-risk finding in its own right.
  // It remains useful when trade history is sparse; it does not establish a rug pull.
  if (marketHistory.priceChangePct !== null &&
      marketHistory.priceChangeWindowPoints >= 2 &&
      marketHistory.priceChangeWindowDays >= 2 &&
      marketHistory.priceChangePct <= -50) {
    const severeCollapse = marketHistory.priceChangePct <= -80;
    addEvidence(
      finding(
        "market-price-collapse",
        "market_behaviour",
        "30d-price-deterioration",
        severeCollapse ? 85 : 70,
        marketHistory.complete ? 0.9 : 0.75,
        0.45,
        "risk",
      ),
      severeCollapse ? "Severe observed price collapse" : "Material observed price decline",
      `CoinGecko OHLCV shows a ${marketHistory.priceChangePct.toFixed(2)}% close-to-close price change from ${marketHistory.priceChangeWindowStartDate ?? "the first returned candle"} to ${marketHistory.priceChangeWindowEndDate ?? "the last returned candle"} (${marketHistory.priceChangeWindowPoints} daily candles across ${marketHistory.priceChangeWindowDays} days; ${marketHistory.complete ? "provider history exhausted" : "history truncated or partial"}). This is a market-risk signal even when few trades are observed; it does not, by itself, prove a rug pull or identify its cause.`,
      "ohlcv",
    );
  }

  // Low activity is descriptive only and is stated only when the sampled 30-day
  // trade window is verified. It never contributes to the risk score.
  if (tradeWindowVerified && tradeRows.length <= 5) {
    addEvidence(
      finding("sparse-observed-trading", "market_activity", "verified-30d-trade-count", 0, 0.95, 0, "neutral", "annotation"),
      "Very few trades observed",
      `CoinGecko returned ${tradeRows.length} trades in the verified 30-day time-stratified sample (${buyTrades.length} buys and ${sellTrades.length} sells). This describes observed activity only; low trade count is not independently evidence of fraud or a rug pull.`,
      "trades",
    );
  }

  // Use the ten returned holder records directly so the finding and displayed
  // sample agree; the provider's distribution buckets are rank-based.
  if (top10HolderConcentrationPct !== null) {
    if (top10HolderConcentrationPct >= 60) {
      addEvidence(
        finding("holder-top10-concentration", "distribution", "top10-holder-concentration", 70, 0.68, 0.45, "risk"),
        "High top-holder concentration",
        `The ten highest-ranked CoinGecko holder records account for ${top10HolderConcentrationPct.toFixed(2)}% of supply. Holder data is beta and can include exchange and treasury wallets; this is concentration evidence, not proof of collusion.`,
        "top_holders",
      );
    } else if (top10HolderConcentrationPct <= 20) {
      addEvidence(
        finding("holder-top10-distribution", "distribution", "top10-holder-concentration", 60, 0.68, 0.45, "reassuring"),
        "Broad top-holder distribution",
        `The ten highest-ranked CoinGecko holder records account for ${top10HolderConcentrationPct.toFixed(2)}% of supply. Holder data is beta and does not establish beneficial ownership.`,
        "top_holders",
      );
    }
  }

  // Link the most active observed transaction senders to the token case.
  // These neutral graph edges never contribute to the token verdict.
  const tradeObservationIndex = observationIndex.get("trades");
  if (byKey.get("trades")?.ok && tradeObservationIndex !== undefined) {
    observedTraders.forEach(([address, stats], index) => {
      const evidenceIndex = evidence.length;
      const direction = stats.buyCount > 0 && stats.sellCount > 0
        ? "bidirectional"
        : stats.buyCount > 0 ? "inbound" : "outbound";
      const recurringSeller = tradeSamplingMode === "time_stratified_range" &&
        stats.sellCount >= 3 &&
        stats.sellWindows.size >= 3;
      const traderTitle = recurringSeller
        ? `Observed token trader #${index + 1} — recurring seller (sample)`
        : `Observed token trader #${index + 1}`;
      const sellRecurrenceDetail = stats.sellCount === 0
        ? "No sells were observed in this sample."
        : tradeSamplingMode === "time_stratified_range"
          ? `Observed sells occurred in ${stats.sellWindows.size} distinct ${tradeSampleWindowDays}-day sample windows out of ${tradeSampleWindowCount}; ${recurringSeller ? "this meets the descriptive recurring-seller threshold (at least three sells across at least three windows)." : "this does not meet the descriptive recurring-seller threshold."}`
          : "Temporal recurrence is not classified from legacy cursor pages because they are not independent time windows.";
      const walletSamplePolarity = stats.anomalousCount > 0
        ? "risk"
        : tradeWindowVerified
          ? "reassuring"
          : "neutral";
      const anomalyInterpretation = stats.anomalousCount > 0
        ? "CoinGecko flagged one or more trades from this sender as anomalous in the returned sample; reason codes are unavailable."
        : tradeWindowVerified
          ? "No CoinGecko anomaly flags were returned for this sender in the verified sample; absence of a flag does not establish safety."
          : "Provider anomaly status is inconclusive because the requested trade window is not verified.";
      const detail = `CoinGecko returned this address as a transaction sender in ${stats.tradeCount} observed trades (${stats.buyCount} buys, ${stats.sellCount} sells; ${stats.pools.size} pools). ${sellRecurrenceDetail} ${tradeWindowContext} Priced volume coverage: ${stats.pricedBuyCount}/${stats.buyCount} buys and ${stats.pricedSellCount}/${stats.sellCount} sells. Provider anomaly flags: ${stats.anomalousCount}. ${anomalyInterpretation} This is a transaction-participation link only; it does not establish beneficial ownership, control, coordination, intent, wrongdoing or price impact.`;
      evidence.push({
        entity: {
          type: "wallet",
          address,
          metadata: {
            tokenTradeCount: stats.tradeCount,
            tokenBuyCount: stats.buyCount,
            tokenSellCount: stats.sellCount,
            tokenBuyVolumeUsd: stats.pricedBuyCount ? Number(stats.buyVolumeUsd.toFixed(2)) : null,
            tokenSellVolumeUsd: stats.pricedSellCount ? Number(stats.sellVolumeUsd.toFixed(2)) : null,
            tokenBuyVolumePricedCount: stats.pricedBuyCount,
            tokenSellVolumePricedCount: stats.pricedSellCount,
            tokenPoolCount: stats.pools.size,
            tokenProviderAnomalyFlags: stats.anomalousCount,
            requestedActivityWindowDays: 30,
            activityWindowVerified: tradeWindowVerified,
            observedTradeSampleSpanSeconds: tradeSampleSpanSeconds,
            observedTradeSamplingMode: tradeSamplingMode,
            observedTradeSampleWindowCount: tradeSampleWindowCount,
            observedTradeSampleWindowsWithMore: tradeSampleWindowsWithMore,
            observedSellWindowCount: tradeSamplingMode === "time_stratified_range" ? stats.sellWindows.size : null,
            recurringSellerInSample: recurringSeller,
            observedWalletRole: recurringSeller ? "recurring_seller" : "observed_trader",
          },
        },
        observationIndex: tradeObservationIndex,
        relationshipType: "traded_token",
        direction,
        finding: finding(
          `token-trader-${index + 1}`,
          "wallet_graph",
          `token-trader:${address}`,
          0,
          0.95,
          0,
          walletSamplePolarity,
          "annotation",
        ),
        title: traderTitle,
        detail,
      });
      findings.push({
        domain: "wallet_graph",
        title: traderTitle,
        status: "supported",
        summary: detail,
        evidenceIndexes: [evidenceIndex],
        counterEvidenceIndexes: [],
      });
    });
  }

  // CoinGecko uses both null and the literal string "no" to represent a revoked/absent authority.
  // Treat provider sentinel values as no authority; only a concrete non-sentinel string is active.
  for (const [field, domain, label, severity] of [
    ["mint_authority", "mint_authority", "Mint authority", 65],
    ["freeze_authority", "freeze_authority", "Freeze authority", 70],
  ] as const) {
    if (!hasOwn(infoAttrs, field)) continue;
    const value = infoAttrs[field];
    const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
    const revoked = value === null || value === false || ["no", "none", "null", "false", "0"].includes(normalized);
    if (revoked) {
      addEvidence(
        finding(`${domain}-revoked`, "authority", domain, 60, 0.92, 0.95, "reassuring", "observed"),
        `${label} revoked`,
        value === null
          ? `CoinGecko reports that the ${label.toLowerCase()} is null (revoked) in the returned token metadata.`
          : `CoinGecko reports "${String(value)}" for the ${label.toLowerCase()}, its no-authority marker.`,
        "info",
      );
    } else if (typeof value === "string" && normalized && normalized !== "unknown") {
      addEvidence(
        finding(`${domain}-active`, "authority", domain, severity, 0.9, 0.95, "risk", "observed"),
        `${label} remains active`,
        `CoinGecko reports an active ${label.toLowerCase()} address. This is an administrative control risk, not evidence of abuse.`,
        "info",
      );
    }
  }

  const honeypot = infoAttrs.is_honeypot;
  if (honeypot === true || (typeof honeypot === "string" && honeypot.toLowerCase() === "true")) {
    addEvidence(
      finding("coingecko-honeypot-flag", "token_security", "honeypot-flag", 90, 0.8, 0.8, "risk", "observed"),
      "CoinGecko honeypot flag",
      "CoinGecko's returned security metadata marks this token as a honeypot. Preserve this as a provider flag and independently validate before any final conclusion.",
      "info",
    );
  } else if (honeypot === false || (typeof honeypot === "string" && honeypot.toLowerCase() === "false")) {
    addEvidence(
      finding("coingecko-no-honeypot-flag", "token_security", "honeypot-flag", 55, 0.7, 0.75, "reassuring", "observed"),
      "No CoinGecko honeypot flag",
      "CoinGecko's returned security metadata does not flag this token as a honeypot. This does not prove the token is safe or sellable.",
      "info",
    );
  }

  const marketCap = numeric(tokenAttrs.market_cap_usd);
  const tokenLiquidity = numeric(tokenAttrs.total_reserve_in_usd ?? tokenAttrs.reserve_in_usd);
  const poolLiquidity = poolAttrs.reduce((sum, attrs) => sum + (numeric(attrs.reserve_in_usd) ?? 0), 0);
  const liquidity = tokenLiquidity ?? (poolLiquidity > 0 ? poolLiquidity : null);
  if (marketCap !== null && marketCap > 0 && liquidity !== null) {
    const ratio = liquidity / marketCap;
    if (ratio < 0.01) {
      addEvidence(
        finding("liquidity-depth-low", "liquidity", "liquidity-to-marketcap", 65, 0.78, 0.45, "risk"),
        "Thin liquidity relative to market value",
        `Observed pool reserves are ${(ratio * 100).toFixed(2)}% of market capitalisation. This is a depth/exit-risk indicator, not a guarantee of sell failure.`,
        tokenLiquidity !== null ? "token" : "pools",
      );
    } else if (ratio >= 0.1) {
      addEvidence(
        finding("liquidity-depth-strong", "liquidity", "liquidity-to-marketcap", 60, 0.78, 0.45, "reassuring"),
        "Liquidity is substantial relative to market value",
        `Observed pool reserves are ${(ratio * 100).toFixed(2)}% of market capitalisation. Actual exit slippage still depends on trade size and pool state.`,
        tokenLiquidity !== null ? "token" : "pools",
      );
    }
  }

  // Top-holder addresses are factual graph edges; they do not contribute to the verdict.
  const holderObservationIndex = observationIndex.get("top_holders");
  if (byKey.get("top_holders")?.ok && holderObservationIndex !== undefined) {
    holders.forEach((holder, index) => {
      const address = walletAddress(holder.address ?? holder.wallet_address);
      if (!address) return;
      const rank = numeric(holder.rank) ?? index + 1;
      const percentage = numeric(holder.percentage);
      const label = text(holder.label);
      const detail = `CoinGecko returned this address as top holder rank ${rank}${percentage === null ? "" : ` with ${percentage.toFixed(4)}% of supply`}${label ? ` (label: ${label})` : ""}. This is an observed holder relationship, not proof of common ownership or wrongdoing.`;
      const evidenceIndex = evidence.length;
      evidence.push({
        entity: {
          type: "wallet",
          address,
          metadata: {
            topHolderRank: rank,
            percentage,
            amount: holder.amount ?? null,
            value: holder.value ?? null,
            label,
          },
        },
        observationIndex: holderObservationIndex,
        relationshipType: "top_holder",
        direction: "outbound",
        finding: finding(
          `top-holder-${rank}`,
          "wallet_graph",
          `top-holder-${rank}`,
          0,
          0.95,
          0,
          "neutral",
          "observed",
        ),
        title: `Top holder #${rank}`,
        detail,
      });
      findings.push({
        domain: "wallet_graph",
        title: `Top holder #${rank}`,
        status: "supported",
        summary: detail,
        evidenceIndexes: [evidenceIndex],
        counterEvidenceIndexes: [],
      });
    });
  }

  const completeObservationCount = observations.filter((observation) => observation.completeness === "complete").length;
  const providerCoverage = Number((completeObservationCount / calls.length).toFixed(3));
  const assessment = assessFindings(evidence.map((item) => item.finding), METHODOLOGY_CONFIGURATION.version);
  if (assessment.verdict === "HEALTHY" && providerCoverage < 0.75) {
    assessment.verdict = "INSUFFICIENT DATA";
    assessment.riskScore = null;
    assessment.limitations.push(
      `CoinGecko complete-endpoint coverage is ${Math.round(providerCoverage * 100)}%; a healthy verdict requires at least 75% provider coverage.`,
    );
  }
  const successful = calls.filter((call) => call.ok);
  const poolRecords = poolRows.length;
  const poolPagesCount = poolPages.length;
  const poolRecordsTruncated = poolPagination.hasMore === true;
  const tradeRecords = tradeRows.length;
  const unavailableEndpoints = calls
    .filter((call) => !call.ok)
    .map((call) => ({
      endpoint: call.endpoint,
      status: call.errorStatus ?? 0,
      reason: call.errorMessage ?? "Unavailable",
    }));
  const incompleteEndpoints = calls
    .map((call, index) => ({ call, observation: observations[index] }))
    .filter(({ call, observation }) => call.ok && observation.completeness !== "complete")
    .map(({ call, observation }) => ({
      endpoint: call.endpoint,
      status: 200,
      reason: call.key === "pools"
        ? `Retrieved ${poolRecords} pools across ${poolPagesCount} pages; ${poolRecordsTruncated ? `the ${POOL_PAGE_LIMIT}-page collection limit was reached` : "the provider response remains incomplete"}.`
        : call.key === "top_holders"
          ? `Retrieved ${holderSampleCount} top-holder records out of ${holderTotalCount ?? "an unknown"} total holders; the Solana endpoint is capped at 40 and this is not a full holder ledger.`
          : call.key === "holders_chart"
            ? `Returned ${holderTrend.points} valid daily holder-count points for a 30-day request; the full requested history is not verified.`
            : call.key === "trades"
              ? tradeSamplingMode === "time_stratified_range"
                ? tradeSampleWindowsUnqueried > 0
                  ? `Retrieved ${tradeRecords} trades across ${tradeSampleWindowsQueried} of ${tradeSampleWindowCount} time-stratified ${tradeSampleWindowDays}-day windows; ${tradeSampleWindowsWithMore} windows have additional cursor pages; ${tradeSampleWindowsUnqueried} windows were not sampled because the payload budget was reached; observed span ${tradeSampleSpanSeconds ?? "unknown"} seconds; full 30-day coverage is not verified.`
                  : `Retrieved ${tradeRecords} trades across ${tradeSampleWindowCount} time-stratified ${tradeSampleWindowDays}-day windows; ${tradeSampleWindowsWithMore} ${tradeSampleWindowsWithMore === 1 ? "window has" : "windows have"} additional cursor pages; observed span ${tradeSampleSpanSeconds ?? "unknown"} seconds; full 30-day coverage is not verified.`
                : `Retrieved ${tradeRecords} trades across ${tradePages.length} legacy cursor pages; full 30-day coverage is not verified.`
              : call.key === "ohlcv"
                ? `Returned ${ohlcvPoints.length} OHLCV candles for a 30-day request; full 30-day price history is not verified.`
                : call.key === "liquidity_events"
                  ? `Retrieved ${numeric(record(call.pagination).returnedRecordCount) ?? 0} liquidity events across ${numeric(record(call.pagination).pageCount) ?? 0} cursor pages; the bounded sample has more pages or a cursor cycle.`
                  : "Endpoint returned incomplete or bounded data.",
    }));
  const successfulEndpoints = calls
    .filter((call, index) => call.ok && observations[index].completeness === "complete")
    .map((call) => call.endpoint);
  const status = completeObservationCount === observations.length
    ? "complete"
    : successful.length > 0
      ? "partial"
      : "failed";

  const persisted = await persistInvestigationCase(db, {
    subject: {
      type: "token",
      address: mint,
      metadata: {
        name: text(tokenAttrs.name),
        symbol: text(tokenAttrs.symbol),
        imageUrl: text(infoAttrs.image_url),
      },
    },
    status,
    assessment,
    methodologyVersion: assessment.methodologyVersion,
    methodologyDescription: "Rogue Police evidence-led Solana token methodology; provisional thresholds pending historical calibration.",
    methodologyConfiguration: METHODOLOGY_CONFIGURATION,
    report: {
      token: {
        address: mint,
        name: text(tokenAttrs.name) ?? text(infoAttrs.name),
        symbol: text(tokenAttrs.symbol) ?? text(infoAttrs.symbol),
        imageUrl: text(infoAttrs.image_url),
        priceUsd: numeric(tokenAttrs.price_usd),
        marketCapUsd: marketCap,
        fdvUsd: numeric(tokenAttrs.fdv_usd),
        liquidityUsd: liquidity,
        volume24hUsd: numeric(record(tokenAttrs.volume_usd).h24),
        top10HolderConcentrationPct,
        topHoldersSampled: holders.length,
      },
      holderTrend,
      marketHistory,
      activity,
      walletCohortIntelligence,
      provider: {
        successfulEndpoints,
        unavailableEndpoints,
        incompleteEndpoints,
        coverage: providerCoverage,
      liquidityEvents,
        poolPages: poolPagesCount,
        poolRecords,
        poolPaginationComplete,
        poolRecordsTruncated,
        holderSampleCount,
        holderTotalCount,
        holderSampleComplete,
        holderLedgerComplete,
        holderHistoryPoints: holderTrend.points,
        holderHistoryComplete: holderTrend.complete,
        holderHistoryDaysRequested: holderTrend.requestedDays,
        tradePages: tradePages.length,
        tradeRecords,
        tradePaginationComplete,
        tradeRecordsTruncated: tradePagination.hasMore === true,
        tradeCursorCycleDetected: tradePagination.cursorCycleDetected === true,
        tradeWindowDaysRequested: 30,
        tradeWindowVerified,
        tradeSamplingMode,
        tradeSampleWindowCount,
        tradeSampleWindowDays,
        tradeSampleWindowPageLimit,
        tradeSampleWindowsQueried,
        tradeSampleWindowsUnqueried,
        tradeSampleWindowsWithMore,
        tradeSampleStart: text(tradePagination.sampleStart),
        tradeSampleEnd: text(tradePagination.sampleEnd),
        tradeSampleSpanSeconds: numeric(tradePagination.sampleSpanSeconds),
        tradePayloadBytes: numeric(tradePagination.payloadBytes) ?? 0,
        tradePayloadSizeLimitReached: tradePagination.sizeLimitReached === true,
      },
      relatedWallets: new Set(evidence
        .filter((item) => item.entity?.type === "wallet")
        .map((item) => item.entity?.address)
        .filter((address): address is string => Boolean(address))).size,
    },
    observations,
    evidence,
    findings,
    actorId,
  });

  return {
    investigationId: persisted.investigationId,
    status,
    token: {
      address: mint,
      name: text(tokenAttrs.name) ?? text(infoAttrs.name),
      symbol: text(tokenAttrs.symbol) ?? text(infoAttrs.symbol),
      imageUrl: text(infoAttrs.image_url),
      priceUsd: numeric(tokenAttrs.price_usd),
      marketCapUsd: marketCap,
      fdvUsd: numeric(tokenAttrs.fdv_usd),
      liquidityUsd: liquidity,
      volume24hUsd: numeric(record(tokenAttrs.volume_usd).h24),
      top10HolderConcentrationPct,
      topHoldersSampled: holders.length,
    },
    holderTrend,
    marketHistory,
    assessment,
    provider: {
      successfulEndpoints,
      unavailableEndpoints,
      incompleteEndpoints,
      coverage: providerCoverage,
      liquidityEvents,
      tradePages: tradePages.length,
      tradeRecords: tradeRows.length,
      tradePaginationComplete,
      tradeRecordsTruncated: tradePagination.hasMore === true,
      tradeCursorCycleDetected: tradePagination.cursorCycleDetected === true,
      tradeWindowDaysRequested: 30,
      tradeWindowVerified,
      tradeSamplingMode,
      tradeSampleWindowCount,
      tradeSampleWindowDays,
      tradeSampleWindowPageLimit,
      tradeSampleWindowsQueried,
      tradeSampleWindowsUnqueried,
      tradeSampleWindowsWithMore,
      tradeSampleStart: text(tradePagination.sampleStart),
      tradeSampleEnd: text(tradePagination.sampleEnd),
      tradeSampleSpanSeconds: numeric(tradePagination.sampleSpanSeconds),
      tradePayloadBytes: numeric(tradePagination.payloadBytes) ?? 0,
      tradePayloadSizeLimitReached: tradePagination.sizeLimitReached === true,
      ohlcvPoints: marketHistory.points,
      ohlcvComplete: marketHistory.complete,
      ohlcvSource: marketHistory.source,
      ohlcvSpanDays: marketHistory.spanDays,
      ohlcvTotalVolumeUsd: marketHistory.totalVolumeUsd,
      ohlcvPriceChangePct: marketHistory.priceChangePct,
      ohlcvZeroVolumeDays: marketHistory.zeroVolumeDays,
      poolPages: poolPagesCount,
      poolRecords,
      poolPaginationComplete,
      poolRecordsTruncated,
      holderSampleCount,
      holderTotalCount,
      holderSampleComplete,
      holderLedgerComplete,
      holderHistoryPoints: holderTrend.points,
      holderHistoryComplete: holderTrend.complete,
      holderHistoryDaysRequested: holderTrend.requestedDays,
    },
    activity,
    walletCohortIntelligence,
    relatedWallets: new Set(evidence
      .filter((item) => item.entity?.type === "wallet")
      .map((item) => item.entity?.address)
      .filter((address): address is string => Boolean(address))).size,
    evidence: evidence.map((item) => ({
      id: item.finding.id,
      domain: item.finding.domain,
      title: item.title,
      detail: item.detail,
      polarity: item.finding.polarity,
      severity: item.finding.severity,
      confidence: item.finding.confidence,
      evidenceClass: item.finding.evidenceClass,
      relatedEntityAddress: item.entity?.address ?? null,
    })),
  };
}

export function isValidSolanaMint(value: string): boolean {
  return MINT_PATTERN.test(value);
}
