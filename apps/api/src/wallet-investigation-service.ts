import { assessFindings, type Finding } from "@rogue-police/forensics";
import {
  persistInvestigationCase,
  type D1Database,
  type FindingInput,
  type ObservationInput,
} from "./storage";
import { deriveWalletIntelligence } from "./wallet-intelligence";

export interface WalletPageOptions {
  perPage: number;
  cursor?: string;
  from: string;
  to: string;
}

export interface WalletPnlPageOptions {
  page: number;
  perPage: number;
}

export interface WalletBalancePageOptions {
  page: number;
  perPage: number;
}

export interface WalletAnnotation {
  id: string;
  title: string;
  detail: string;
  sourceKey: "balances" | "trades" | "transfers" | "pnl";
}

export interface CoinGeckoWalletSource {
  getWalletBalances(address: string, options?: WalletBalancePageOptions): Promise<unknown>;
  getWalletTrades(address: string, options?: WalletPageOptions): Promise<unknown>;
  getWalletTransfers(address: string, options?: WalletPageOptions): Promise<unknown>;
  getWalletPnl(address: string, options?: WalletPnlPageOptions): Promise<unknown>;
}

type EndpointKey = "balances" | "trades" | "transfers" | "pnl";
const ADDRESS_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const PAGE_SIZE = 25;
const BALANCE_PAGE_SIZE = 25;
const PNL_PAGE_SIZE = 300;
const MAX_BALANCE_PAGES = 5;
const MAX_ACTIVITY_PAGES = 10;
const MAX_PNL_PAGES = 5;
const DEFAULT_ACTIVITY_WINDOW_DAYS = 30;

interface PaginationSummary extends Record<string, unknown> {
  pageCount: number;
  returnedRecordCount: number;
  hasMore: boolean;
  complete: boolean;
  nextCursor: string | null;
  pageSize: number;
  pageLimit: number;
  windowDays: number;
  mode?: "cursor" | "page";
  totalRecords?: number | null;
  windowStart?: string;
  windowEnd?: string;
  cursorCycleDetected?: boolean;
}

interface WalletCall {
  key: EndpointKey;
  endpoint: string;
  ok: boolean;
  payload: unknown;
  pagination: PaginationSummary | Record<string, never>;
  completeness: "complete" | "partial" | "unknown" | "unavailable";
  reason?: string;
  status?: number;
}

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function number(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function rows(payload: unknown, keys: string[]): unknown[] {
  const root = record(payload);
  if (Array.isArray(root.pages)) {
    return root.pages.flatMap((page) => rows(page, keys));
  }
  if (Array.isArray(root.data)) return root.data;
  const attrs = record(record(root.data).attributes);
  for (const key of keys) if (Array.isArray(attrs[key])) return attrs[key] as unknown[];
  return [];
}

function attributes(payload: unknown): Record<string, unknown> {
  const data = record(record(payload).data);
  return record(data.attributes);
}

function rowAttributes(row: unknown): Record<string, unknown> {
  return record(record(row).attributes);
}

function timestampMilliseconds(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value < 1_000_000_000_000 ? value * 1000 : value;
  }
  if (typeof value === "string" && value.trim()) {
    const trimmed = value.trim();
    if (/^\\d+(?:\\.\\d+)?$/.test(trimmed)) {
      const numeric = Number(trimmed);
      return numeric < 1_000_000_000_000 ? numeric * 1000 : numeric;
    }
    const parsed = Date.parse(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function rounded(value: number | null): number | null {
  return value === null ? null : Math.round(value * 100) / 100;
}

function uniqueStrings(values: unknown[]): Set<string> {
  return new Set(values.filter((value): value is string => typeof value === "string" && value.length > 0));
}

function errorDetails(error: unknown) {
  const status = typeof error === "object" && error !== null && "status" in error
    ? Number((error as { status: unknown }).status) || 0
    : 0;
  return {
    status,
    reason: error instanceof Error ? error.message : "CoinGecko request failed.",
  };
}

async function captureSingle(
  key: "balances" | "pnl",
  endpoint: string,
  run: () => Promise<unknown>,
): Promise<WalletCall> {
  try {
    return {
      key,
      endpoint,
      ok: true,
      payload: await run(),
      pagination: {},
      completeness: "unknown",
    };
  } catch (error) {
    const details = errorDetails(error);
    return {
      key,
      endpoint,
      ok: false,
      payload: { error: details },
      pagination: {},
      completeness: "unavailable",
      ...details,
    };
  }
}

async function captureBalances(
  endpoint: string,
  runPage: (options: WalletBalancePageOptions) => Promise<unknown>,
): Promise<WalletCall> {
  const pages: unknown[] = [];
  let totalRecords: number | null = null;
  let returnedRecordCount = 0;
  let complete = false;
  let failure: ReturnType<typeof errorDetails> | undefined;

  for (let page = 1; page <= MAX_BALANCE_PAGES; page += 1) {
    let payload: unknown;
    try {
      payload = await runPage({ page, perPage: BALANCE_PAGE_SIZE });
    } catch (error) {
      failure = errorDetails(error);
      break;
    }

    pages.push(payload);
    const attrs = attributes(payload);
    const balances = Array.isArray(attrs.balances) ? attrs.balances : null;
    const declaredTotal = number(attrs.total_holdings);
    if (totalRecords === null && declaredTotal !== null) totalRecords = declaredTotal;
    if (!balances) break;
    returnedRecordCount += balances.length;

    if (totalRecords !== null) {
      if (returnedRecordCount >= totalRecords) {
        complete = true;
        break;
      }
      if (balances.length === 0) break;
      continue;
    }
    if (balances.length < BALANCE_PAGE_SIZE) break;
  }

  const pagination: PaginationSummary = {
    pageCount: pages.length,
    returnedRecordCount,
    hasMore: !complete && (totalRecords === null || returnedRecordCount < totalRecords),
    complete: complete && !failure,
    nextCursor: null,
    pageSize: BALANCE_PAGE_SIZE,
    pageLimit: MAX_BALANCE_PAGES,
    windowDays: 0,
    mode: "page",
    totalRecords,
  };
  const ok = pages.length > 0;
  return {
    key: "balances",
    endpoint,
    ok,
    payload: ok ? { pages } : { error: failure ?? { reason: "No balance page was returned." } },
    pagination,
    completeness: !ok ? "unavailable" : pagination.complete ? "complete" : "partial",
    ...(failure ?? {}),
  };
}

async function capturePaged(
  key: "trades" | "transfers",
  endpoint: string,
  window: { from: string; to: string },
  runPage: (options: WalletPageOptions) => Promise<unknown>,
): Promise<WalletCall> {
  const pages: unknown[] = [];
  const seenCursors = new Set<string>();
  const seenRowIds = new Set<string>();
  let cursor: string | undefined;
  let nextCursor: string | null = null;
  let hasMore = false;
  let complete = false;
  let cursorCycleDetected = false;
  let returnedRecordCount = 0;
  let failure: ReturnType<typeof errorDetails> | undefined;

  for (let pageNumber = 1; pageNumber <= MAX_ACTIVITY_PAGES; pageNumber += 1) {
    let payload: unknown;
    try {
      payload = await runPage({ perPage: PAGE_SIZE, ...window, ...(cursor ? { cursor } : {}) });
    } catch (error) {
      failure = errorDetails(error);
      break;
    }

    const root = record(payload);
    if (!Array.isArray(root.data)) break;
    const uniqueRows = root.data.filter((row) => {
      const id = record(row).id;
      if (typeof id !== "string" || !id.trim()) return true;
      const rowKey = `${key}:${id}`;
      if (seenRowIds.has(rowKey)) return false;
      seenRowIds.add(rowKey);
      return true;
    });
    pages.push(uniqueRows.length === root.data.length ? payload : { ...root, data: uniqueRows });
    returnedRecordCount += uniqueRows.length;

    const meta = record(root.meta);
    const candidate = typeof meta.next_cursor === "string" && meta.next_cursor.trim()
      ? meta.next_cursor.trim()
      : null;

    if (!candidate) {
      complete = Object.prototype.hasOwnProperty.call(meta, "next_cursor");
      nextCursor = null;
      hasMore = false;
      break;
    }

    if (seenCursors.has(candidate)) {
      cursorCycleDetected = true;
      nextCursor = candidate;
      hasMore = true;
      break;
    }

    seenCursors.add(candidate);
    nextCursor = candidate;
    hasMore = true;
    cursor = candidate;
  }

  const pagination: PaginationSummary = {
    pageCount: pages.length,
    returnedRecordCount,
    hasMore,
    complete: complete && !failure,
    nextCursor,
    pageSize: PAGE_SIZE,
    pageLimit: MAX_ACTIVITY_PAGES,
    windowDays: DEFAULT_ACTIVITY_WINDOW_DAYS,
    windowStart: window.from,
    windowEnd: window.to,
    cursorCycleDetected,
    mode: "cursor",
  };
  const ok = pages.length > 0;
  return {
    key,
    endpoint,
    ok,
    payload: ok ? { pages } : { error: failure ?? { reason: "No page was returned." } },
    pagination,
    completeness: !ok ? "unavailable" : pagination.complete ? "complete" : "partial",
    ...(failure ?? {}),
  };
}

async function capturePnl(
  endpoint: string,
  runPage: (options: WalletPnlPageOptions) => Promise<unknown>,
): Promise<WalletCall> {
  const pages: unknown[] = [];
  let totalRecords: number | null = null;
  let returnedRecordCount = 0;
  let complete = false;
  let failure: ReturnType<typeof errorDetails> | undefined;

  for (let page = 1; page <= MAX_PNL_PAGES; page += 1) {
    let payload: unknown;
    try {
      payload = await runPage({ page, perPage: PNL_PAGE_SIZE });
    } catch (error) {
      failure = errorDetails(error);
      break;
    }

    pages.push(payload);
    const attrs = attributes(payload);
    const stats = Array.isArray(attrs.token_stats) ? attrs.token_stats : null;
    const declaredTotal = number(attrs.total_tokens);
    if (totalRecords === null && declaredTotal !== null) totalRecords = declaredTotal;
    if (!stats) break;
    returnedRecordCount += stats.length;

    if (totalRecords !== null) {
      if (returnedRecordCount >= totalRecords) {
        complete = true;
        break;
      }
      if (stats.length === 0) break;
      continue;
    }
    if (stats.length < PNL_PAGE_SIZE) break;
  }

  const pagination: PaginationSummary = {
    pageCount: pages.length,
    returnedRecordCount,
    hasMore: !complete && (totalRecords === null || returnedRecordCount < totalRecords),
    complete: complete && !failure,
    nextCursor: null,
    pageSize: PNL_PAGE_SIZE,
    pageLimit: MAX_PNL_PAGES,
    windowDays: 0,
    mode: "page",
    totalRecords,
  };
  const ok = pages.length > 0;
  return {
    key: "pnl",
    endpoint,
    ok,
    payload: ok ? { pages } : { error: failure ?? { reason: "No PnL page was returned." } },
    pagination,
    completeness: !ok ? "unavailable" : pagination.complete ? "complete" : "partial",
    ...(failure ?? {}),
  };
}

/**
 * Independent wallet profile. Trade and transfer cursors are followed within
 * a bounded ten-page / 30-day window; PnL token statistics are paginated in
 * five provider-maximum pages of 300 token rows.
 * The wallet-intelligence layer emits an evidence-gated, sample-scoped classification.
 * It never treats behavioural heuristics or an absent registry match as proof of safety.
 */
export async function investigateWallet(
  db: D1Database,
  client: CoinGeckoWalletSource,
  address: string,
  actorId?: string | null,
) {
  if (!ADDRESS_PATTERN.test(address)) throw new Error("Invalid Solana wallet address.");

  const windowEnd = Math.floor(Date.now() / 1000);
  const windowStart = windowEnd - DEFAULT_ACTIVITY_WINDOW_DAYS * 24 * 60 * 60;
  const activityWindow = { from: String(windowStart), to: String(windowEnd) };
  const calls = await Promise.all([
    captureBalances(
      `/onchain/wallets/${address}/balances?networks=solana&page=1&per_page=${BALANCE_PAGE_SIZE}`,
      (options) => client.getWalletBalances(address, options),
    ),
    capturePaged("trades", `/onchain/networks/solana/wallets/${address}/trades?from=${activityWindow.from}&to=${activityWindow.to}&per_page=${PAGE_SIZE}`, activityWindow, (options) => client.getWalletTrades(address, options)),
    capturePaged("transfers", `/onchain/networks/solana/wallets/${address}/transfers?from=${activityWindow.from}&to=${activityWindow.to}&per_page=${PAGE_SIZE}`, activityWindow, (options) => client.getWalletTransfers(address, options)),
    capturePnl(`/onchain/wallets/${address}/pnl?networks=solana&per_page=${PNL_PAGE_SIZE}`, (options) => client.getWalletPnl(address, options)),
  ]);

  const observations: ObservationInput[] = calls.map((call) => ({
    entity: { type: "wallet", address },
    endpoint: call.endpoint,
    retrievedAt: new Date().toISOString(),
    payload: call.payload,
    pagination: call.pagination,
    completeness: call.completeness,
  }));

  const balanceRows = rows(calls.find((call) => call.key === "balances")?.payload, ["token_balances", "balances"]);
  const tradeRows = rows(calls.find((call) => call.key === "trades")?.payload, ["trades"]);
  const transferRows = rows(calls.find((call) => call.key === "transfers")?.payload, ["transfers"]);
  const pnlPayload = calls.find((call) => call.key === "pnl")?.payload;
  const pnlPages = record(pnlPayload).pages;
  const pnlAttrs = attributes(Array.isArray(pnlPages) ? pnlPages[0] : pnlPayload);
  const pnlStats = rows(pnlPayload, ["token_stats"]);
  const tradeAttributes = tradeRows.map(rowAttributes);
  const buyTrades = tradeAttributes.filter((item) => item.kind === "buy");
  const sellTrades = tradeAttributes.filter((item) => item.kind === "sell");
  const buyVolumeValues = buyTrades.map((item) => number(item.volume_in_usd))
    .filter((value): value is number => value !== null);
  const sellVolumeValues = sellTrades.map((item) => number(item.volume_in_usd))
    .filter((value): value is number => value !== null);
  const buyVolumeUsd = buyVolumeValues.reduce((sum, value) => sum + value, 0);
  const sellVolumeUsd = sellVolumeValues.reduce((sum, value) => sum + value, 0);
  const totalTradeVolumeUsd = buyVolumeUsd + sellVolumeUsd;
  const pricedTradeCount = buyVolumeValues.length + sellVolumeValues.length;
  const totalDirectionalTrades = buyTrades.length + sellTrades.length;
  const buyVolumeCoverage = buyTrades.length ? buyVolumeValues.length / buyTrades.length : 0;
  const sellVolumeCoverage = sellTrades.length ? sellVolumeValues.length / sellTrades.length : 0;
  const pricedTradeCoverage = totalDirectionalTrades ? pricedTradeCount / totalDirectionalTrades : 0;
  const activeTradeDays = uniqueStrings(tradeAttributes.map((item) => {
    const timestamp = timestampMilliseconds(item.block_timestamp);
    return timestamp !== null ? new Date(timestamp).toISOString().slice(0, 10) : "";
  }));
  const tradedTokenGroups = new Map<string, Record<string, unknown>[]>();
  for (const item of tradeAttributes) {
    const tokenAddress = item.kind === "buy" ? item.to_token_address : item.kind === "sell" ? item.from_token_address : null;
    if (typeof tokenAddress !== "string" || !tokenAddress.trim()) continue;
    const group = tradedTokenGroups.get(tokenAddress) ?? [];
    group.push(item);
    tradedTokenGroups.set(tokenAddress, group);
  }
  const tradedTokens = [...tradedTokenGroups.entries()].map(([tokenAddress, records]) => {
    const buys = records.filter((item) => item.kind === "buy");
    const sells = records.filter((item) => item.kind === "sell");
    const values = records.map((item) => number(item.volume_in_usd)).filter((value): value is number => value !== null);
    const timestamps = records.map((item) => timestampMilliseconds(item.block_timestamp)).filter((value): value is number => value !== null);
    return {
      address: tokenAddress,
      tradeCount: records.length,
      buyCount: buys.length,
      sellCount: sells.length,
      volumeUsd: values.length ? rounded(values.reduce((sum, value) => sum + value, 0)) : null,
      firstSeen: timestamps.length ? new Date(Math.min(...timestamps)).toISOString() : null,
      lastSeen: timestamps.length ? new Date(Math.max(...timestamps)).toISOString() : null,
    };
  }).sort((left, right) => right.tradeCount - left.tradeCount);
  const uniqueTradedTokens = new Set(tradedTokens.map((item) => item.address));
  const uniquePools = uniqueStrings(tradeAttributes.map((item) => item.pool_address));
  const transferAttributes = transferRows.map(rowAttributes);
  const incomingTransfers = transferAttributes.filter((item) => item.direction === "in");
  const outgoingTransfers = transferAttributes.filter((item) => item.direction === "out");
  const transferCounterparties = uniqueStrings(transferAttributes.map((item) =>
    item.direction === "in" ? item.from_address : item.direction === "out" ? item.to_address : "",
  ).filter((counterparty) => counterparty !== address));
  const uniqueTransferTokens = uniqueStrings(transferAttributes.map((item) => item.token_address));
  const pnlTokenValues = pnlStats.map((item) => {
    const stats = record(item);
    const realized = number(stats.realized_pnl_usd);
    const unrealized = number(stats.unrealized_pnl_usd);
    return realized === null && unrealized === null ? null : (realized ?? 0) + (unrealized ?? 0);
  }).filter((value): value is number => value !== null);
  const successful = calls.filter((call) => call.ok);
  const tradesPagination = calls.find((call) => call.key === "trades")?.pagination as Partial<PaginationSummary>;
  const transfersPagination = calls.find((call) => call.key === "transfers")?.pagination as Partial<PaginationSummary>;
  const paginationComplete = tradesPagination.complete === true && transfersPagination.complete === true;
  const walletIntelligence = deriveWalletIntelligence(
    address,
    tradeAttributes.map((item) => ({
      kind: typeof item.kind === "string" ? item.kind : null,
      tokenAddress: item.kind === "buy"
        ? (typeof item.to_token_address === "string" ? item.to_token_address : null)
        : item.kind === "sell"
          ? (typeof item.from_token_address === "string" ? item.from_token_address : null)
          : null,
      timestamp: timestampMilliseconds(item.block_timestamp),
      volumeUsd: number(item.volume_in_usd),
    })),
    {
      requestedWindowDays: DEFAULT_ACTIVITY_WINDOW_DAYS,
      paginationComplete,
      pricedTradeCoverage,
    },
  );
  const walletSummary = {
    address,
    tradedTokens,
    balanceAssetCount: balanceRows.length,
    observedTradeCount: tradeRows.length,
    observedTransferCount: transferRows.length,
    realizedPnlUsd: number(pnlAttrs.total_realized_pnl_usd),
    unrealizedPnlUsd: number(pnlAttrs.total_unrealized_pnl_usd),
    pnlTokenCount: number(pnlAttrs.total_tokens),
  };
  const profitablePnlTokenCount = pnlTokenValues.filter((value) => value > 0).length;
  const losingPnlTokenCount = pnlTokenValues.filter((value) => value < 0).length;
  const largestSellUsd = sellVolumeValues.length ? Math.max(...sellVolumeValues) : null;
  const buyVolumeComplete = buyTrades.length === 0 || buyVolumeValues.length === buyTrades.length;
  const sellVolumeComplete = sellTrades.length === 0 || sellVolumeValues.length === sellTrades.length;
  const behavior = {
    buyCount: buyTrades.length,
    sellCount: sellTrades.length,
    buyVolumeUsd: buyTrades.length === 0 || buyVolumeValues.length > 0 ? rounded(buyVolumeUsd) : null,
    sellVolumeUsd: sellTrades.length === 0 || sellVolumeValues.length > 0 ? rounded(sellVolumeUsd) : null,
    buyVolumePricedCount: buyVolumeValues.length,
    sellVolumePricedCount: sellVolumeValues.length,
    buyVolumeCoverage: rounded(buyVolumeCoverage),
    sellVolumeCoverage: rounded(sellVolumeCoverage),
    pricedTradeCount,
    pricedTradeCoverage: rounded(pricedTradeCoverage),
    netSellVolumeUsd: buyVolumeComplete && sellVolumeComplete ? rounded(sellVolumeUsd - buyVolumeUsd) : null,
    sellToBuyVolumeRatio: buyVolumeUsd > 0 && buyVolumeValues.length > 0 && sellVolumeValues.length > 0
      ? rounded(sellVolumeUsd / buyVolumeUsd)
      : null,
    largestSellUsd: largestSellUsd === null ? null : rounded(largestSellUsd),
    averageTradeUsd: pricedTradeCount ? rounded(totalTradeVolumeUsd / pricedTradeCount) : null,
    activeTradeDays: activeTradeDays.size,
    uniquePools: uniquePools.size,
    uniqueTradedTokens: uniqueTradedTokens.size,
    incomingTransferCount: incomingTransfers.length,
    outgoingTransferCount: outgoingTransfers.length,
    uniqueTransferCounterparties: transferCounterparties.size,
    uniqueTransferTokens: uniqueTransferTokens.size,
    profitablePnlTokenCount,
    losingPnlTokenCount,
  };
  const behavioralDna = {
    activityStyle: totalDirectionalTrades === 0
      ? "unknown"
      : buyTrades.length > sellTrades.length
        ? "buy-dominant"
        : sellTrades.length > buyTrades.length ? "sell-dominant" : "two-sided",
    tradeIntensityPerActiveDay: activeTradeDays.size
      ? rounded(tradeRows.length / activeTradeDays.size)
      : null,
    sellVolumeShare: totalTradeVolumeUsd > 0 ? rounded(sellVolumeUsd / totalTradeVolumeUsd) : null,
    largestSellShare: sellVolumeUsd > 0 && largestSellUsd !== null
      ? rounded(largestSellUsd / sellVolumeUsd)
      : null,
    poolDiversity: tradeRows.length ? rounded(uniquePools.size / tradeRows.length) : null,
    tokenBreadth: uniqueTradedTokens.size,
    transferCounterpartyDiversity: transferRows.length
      ? rounded(transferCounterparties.size / transferRows.length)
      : null,
    pnlWinRate: pnlTokenValues.length ? rounded(profitablePnlTokenCount / pnlTokenValues.length) : null,
    pricedTradeCoverage: rounded(pricedTradeCoverage),
    sample: {
      tradeCount: tradeRows.length,
      transferCount: transferRows.length,
      activeTradeDays: activeTradeDays.size,
      requestedWindowDays: DEFAULT_ACTIVITY_WINDOW_DAYS,
      paginationComplete,
    },
    interpretation: "A descriptive multi-dimensional activity fingerprint from CoinGecko observations. Similarity is not identity, common ownership, control, intent, coordination or wrongdoing.",
  };
  const balancePagination = calls.find((call) => call.key === "balances")?.pagination as Partial<PaginationSummary>;
  const pnlPagination = calls.find((call) => call.key === "pnl")?.pagination as Partial<PaginationSummary>;
  const provider = {
    balancePages: balancePagination.pageCount ?? 0,
    balanceRecords: balancePagination.returnedRecordCount ?? 0,
    balancePaginationComplete: balancePagination.complete === true,
    balanceRecordsTruncated: balancePagination.hasMore === true,
    successfulEndpoints: successful.map((call) => call.endpoint),
    unavailableEndpoints: calls.filter((call) => !call.ok).map((call) => ({
      endpoint: call.endpoint,
      status: call.status ?? 0,
      reason: call.reason ?? "Unavailable",
    })),
    coverage: Number((successful.length / calls.length).toFixed(3)),
    activityWindowDays: DEFAULT_ACTIVITY_WINDOW_DAYS,
    activityWindowStart: activityWindow.from,
    activityWindowEnd: activityWindow.to,
    historyCompleteness: paginationComplete ? "complete_for_30_day_window" : "partial_or_unknown_30_day_window",
    paginationComplete,
    tradePages: tradesPagination.pageCount ?? 0,
    transferPages: transfersPagination.pageCount ?? 0,
    tradeCursorCycleDetected: tradesPagination.cursorCycleDetected === true,
    transferCursorCycleDetected: transfersPagination.cursorCycleDetected === true,
    activityRecordsTruncated: tradesPagination.hasMore === true || transfersPagination.hasMore === true,
    pnlPages: pnlPagination.pageCount ?? 0,
    pnlRecords: pnlStats.length,
    pnlTotalRecords: pnlPagination.totalRecords ?? null,
    pnlPaginationComplete: pnlPagination.complete === true,
    pnlRecordsTruncated: pnlPagination.hasMore === true,
  };

  const observationIndexes = new Map(calls.map((call, index) => [call.key, index]));
  const annotations: WalletAnnotation[] = [];
  const evidence: Array<{ finding: Finding; title: string; detail: string; observationIndex?: number }> = [];
  const findings: FindingInput[] = [];
  const addAnnotation = (
    id: string,
    title: string,
    detail: string,
    sourceKey: WalletAnnotation["sourceKey"],
    coverage = 1,
  ) => {
    const evidenceIndex = evidence.length;
    const finding: Finding = {
      id,
      domain: "wallet_observation",
      dependencyKey: id,
      severity: 0,
      confidence: 1,
      coverage,
      recency: 1,
      polarity: "neutral",
      status: "supported",
      evidenceClass: "annotation",
    };
    evidence.push({
      finding,
      title,
      detail,
      observationIndex: observationIndexes.get(sourceKey),
    });
    findings.push({
      domain: "wallet_observation",
      title,
      status: "supported",
      summary: detail,
      evidenceIndexes: [evidenceIndex],
      counterEvidenceIndexes: [],
    });
    annotations.push({ id, title, detail, sourceKey });
  };

  if (balanceRows.length > 0) {
    addAnnotation(
      "wallet-balance-snapshot",
      "Current balance snapshot",
      `CoinGecko returned ${balanceRows.length} balance rows across ${provider.balancePages} page(s). Balance pagination is ${provider.balancePaginationComplete ? "complete for the provider response" : "partial or unknown"}. This is a current provider snapshot, not a historical balance ledger; token coverage and transferred-in assets may differ from on-chain holdings.`,
      "balances",
      provider.balancePaginationComplete ? 1 : 0.5,
    );
  }
  if (tradeRows.length > 0) {
    addAnnotation(
      "wallet-trade-sample",
      "Observed trade sample",
      `CoinGecko returned ${tradeRows.length} trades in the requested ${DEFAULT_ACTIVITY_WINDOW_DAYS}-day window: ${buyTrades.length} buys and ${sellTrades.length} sells across ${uniquePools.size} pools and ${activeTradeDays.size} active UTC days. USD pricing coverage is ${pricedTradeCount}/${tradeRows.length} records. Cursor pagination is ${tradesPagination.complete === true ? "complete for the returned response" : "partial or unknown"}; this sample does not establish intent, ownership, coordination or future sell pressure.`,
      "trades",
      rounded(pricedTradeCoverage) ?? 0,
    );
  }
  if (transferRows.length > 0) {
    addAnnotation(
      "wallet-transfer-sample",
      "Observed transfer sample",
      `CoinGecko returned ${transferRows.length} transfers: ${incomingTransfers.length} incoming and ${outgoingTransfers.length} outgoing, involving ${transferCounterparties.size} distinct observed counterparties and ${uniqueTransferTokens.size} token contracts. Cursor pagination is ${transfersPagination.complete === true ? "complete for the returned response" : "partial or unknown"}. Counterparty addresses are not identity or common-ownership links.`,
      "transfers",
      transfersPagination.complete === true ? 1 : 0.5,
    );
  }
  if (pnlStats.length > 0 || pnlPagination.totalRecords != null) {
    const pnlCoverage = pnlPagination.totalRecords && pnlPagination.totalRecords > 0
      ? Math.min(1, pnlStats.length / pnlPagination.totalRecords)
      : 0;
    addAnnotation(
      "wallet-pnl-sample",
      "Provider PnL sample coverage",
      `Per-token PnL detail contains ${pnlStats.length} sampled rows of ${pnlPagination.totalRecords ?? "an unknown provider total"} across ${pnlPagination.pageCount ?? 0} page(s). ${pnlPagination.hasMore === true ? "More provider rows remain beyond the bounded sample." : pnlPagination.complete === true ? "The provider-declared total was reached." : "Completeness is not verified."} PnL win-rate and positive/negative row counts are sample-level, not lifetime-complete; CoinGecko PnL excludes native SOL and gas fees and covers supported GeckoTerminal DEX tokens only.`,
      "pnl",
      pnlCoverage,
    );
  }
  const assessment = assessFindings(evidence.map((item) => item.finding));

  const persisted = await persistInvestigationCase(db, {
    subject: { type: "wallet", address },
    status: successful.length === 0 ? "failed" : "partial",
    assessment,
    methodologyVersion: "rp-wallet-observation-v7",
    methodologyDescription: "Independent Solana wallet source capture with ten-page CoinGecko activity cursor pagination, bounded 300-row PnL pages, a descriptive multi-dimensional behavioural fingerprint, and an evidence-gated wallet classification scoped to the returned 30-day sample. Behavioural heuristics are review leads, not proof of intent or wrongdoing.",
    methodologyConfiguration: {
      version: "rp-wallet-observation-v7",
      provider: "CoinGecko",
      network: "solana",
      pageSize: PAGE_SIZE,
      maxPagesPerActivityEndpoint: MAX_ACTIVITY_PAGES,
      pnlPageSize: PNL_PAGE_SIZE,
      maxPnlPages: MAX_PNL_PAGES,
      activityWindowDays: DEFAULT_ACTIVITY_WINDOW_DAYS,
      verdictPolicy: "Wallet classification is separate from the aggregate case assessment: dubious requires a dated sanctions match or a registry record marked confirmed; neutral means review-only signals or unverified source leads in a sufficiently covered sample; clean is limited to a complete, sufficiently covered 30-day sample with no configured adverse signal; insufficient_history is returned when coverage gates fail. Clean never means lifetime-safe.",
      limitations: [
        "Trades and transfers use the provider's explicit 30-day activity window.",
        "Trade and transfer cursor pagination is bounded to ten pages per activity endpoint; a remaining cursor means the response is partial.",
        "PnL token statistics are bounded to five pages of 300 rows; the provider total is retained and a larger total remains partial.",
        "Balances and PnL are current provider snapshots, not a historical balance ledger.",
        "PnL is descriptive and is not, by itself, evidence of manipulation.",
        "CoinGecko PnL coverage is limited to tokens traded on supported GeckoTerminal DEXs; native SOL is not covered and gas fees are excluded.",
        "Provider PnL current token balances can differ from onchain balances, particularly where tokens were transferred into the wallet.",
        "Wallet similarity or shared counterparties do not establish common ownership.",
        "Behavioural DNA is a descriptive feature vector, not a unique identity signature or evidence of intent, control, coordination or wrongdoing.",
        "Trade volume aggregates expose priced-record coverage; missing USD values remain unknown and are not treated as zero.",
      ],
    },
    observations,
    report: { wallet: walletSummary, behavior, behavioralDna, walletIntelligence, provider, annotations },
    evidence,
    findings,
    actorId,
  });

  return {
    investigationId: persisted.investigationId,
    status: successful.length === 0 ? "failed" as const : "partial" as const,
    wallet: walletSummary,
    behavior,
    behavioralDna,
    walletIntelligence,
    annotations,
    assessment,
    provider,
  };
}

export function isValidSolanaWallet(value: string): boolean {
  return ADDRESS_PATTERN.test(value);
}
