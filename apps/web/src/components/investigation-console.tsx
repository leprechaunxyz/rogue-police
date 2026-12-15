"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { deriveRecentOhlcvWindow, extractOhlcvCandles, isTradeWindowCoverageVerified } from "@rogue-police/forensics";
import { deriveSparseTradeAnnotation } from "../lib/trade-window-annotation";
import { buildEvidenceReportMarkdown } from "../lib/evidence-report";
import { sortTokenHolders, summarizeLinkedWallets } from "../lib/linked-wallet-report";
import type { TokenHolderRecord } from "../lib/linked-wallet-report";
import type { FormEvent } from "react";

type WalletFinding = {
  wallet_address: string;
  pattern: string;
  risk_score: number;
  summary: string;
  evidence: Array<{ token_address: string; symbol: string; realized_pnl_usd: number; drawdown_pct: number }>;
};
type MarketHistory = {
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
  candles?: Array<{ timestamp: number; date: string; close: number }>;
  pageCount?: number;
  historyTruncated?: boolean;
  complete: boolean;
};
type HolderTrend = {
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
type TokenActivity = {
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
type TokenCohortIntelligence = {
  status: string;
  signals: Array<{
    id: string;
    label: string;
    severity: string;
    summary: string;
    threshold: string;
    evidence: Array<{ sender: string; buys: number; sells: number; firstBuyAt: string | null; firstSellAt: string | null; firstBuyToSellMinutes: number | null; sellVolumeUsd: number | null }>;
  }>;
  coverage: { requestedWindowDays: number; paginationComplete: boolean; senderCoverage: number; senderCoverageAdequate?: boolean; timestampCoverage?: number; timestampCoverageAdequate?: boolean; observedTrades: number; observedSenders: number; fullChainHistory: boolean };
  interpretation: string;
};
type DexScreenerMarketSnapshot = {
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
};
type Investigation = {
  top_holders?: TokenHolderRecord[];
  token: { address: string; name: string; symbol: string; image_url?: string | null; price_usd: number | null; liquidity_usd: number | null; market_cap_usd: number | null; fdv_usd: number | null; top10_holder_concentration_pct?: number | null; top_holders_sampled?: number | null };
  activity?: TokenActivity;
  walletCohortIntelligence?: TokenCohortIntelligence;
  holderTrend?: HolderTrend;
  marketHistory?: MarketHistory;
  verdict: string;
  verdict_reason: string;
  composite_risk_score: number | null;
  token_risk_score: number | null;
  network_risk_score: number | null;
  confidence: string;
  wallets_examined: number;
  collapse_candidates: number;
  token_signals: Array<{ label: string; detail: string }>;
  wallet_findings: WalletFinding[];
  evidence: Array<{ id?: string; domain?: string; title?: string; severity?: number | null; confidence?: number | null; relatedEntityType?: string | null; sourceProvider?: string | null; sourceEndpoint?: string | null; sourceCompleteness?: string | null; sourceObservedAt?: string | null; sourceTimeType?: string | null; label: string; detail: string; relatedEntityAddress?: string | null; polarity?: string; evidenceClass?: string }>;
  limitations: string[];
  scanned_at: string;
  api_version?: "v2";
  investigationId?: string;
  provider_coverage?: number;
  provider?: V2TokenResult["provider"];
  related_wallets?: number;
  evidence_coverage?: number;
  independent_domains?: number;
};
type HistoryItem = {
  id: string;
  token_address: string;
  token_name: string;
  token_symbol: string;
  verdict: string;
  created_at: string;
  subject_type?: string;
};
type PumpFunDeployerHistory = {
  status: "available" | "no_launches" | "rate_limited" | "unavailable";
  address: string;
  dataAsOf: string | null;
  message: string | null;
  record: {
    launches: number;
    graduations: number;
    graduationRate: number | null;
    bestPeakUsd: number | null;
    launchesLastDay: number | null;
    lastLaunch: string | null;
  } | null;
  last90Days: {
    launchesMeasured: number;
    doubled: number;
    tenX: number;
    held2x: number;
    deadNextDay: number;
    deadShare: number | null;
    graduatedBy5m: number | null;
  } | null;
  recentLaunches: Array<{
    mint: string;
    created: string | null;
    marketCapUsdAt5m: number | null;
    buyersFirst10s: number | null;
    peakMult24h: number | null;
    closeMult24h: number | null;
    deadNextDay: boolean | null;
    graduated: boolean | null;
  }>;
};

type PumpFunWalletProfile = {
  status: "available" | "no_record" | "rate_limited" | "unavailable";
  address: string;
  dataAsOf: string | null;
  message: string | null;
  walletClass: string | null;
  pnlSol: number | null;
  putInSol: number | null;
  tookOutSol: number | null;
  coins: number | null;
  firstSeen: string | null;
  why: string | null;
  summary: string | null;
  recent: {
    daysActive: number | null;
    tradesPerDay: number | null;
    medianHoldSeconds: number | null;
    fastShare: number | null;
    snipeShare: number | null;
    flipShare: number | null;
  } | null;
};

type PumpFunFundingWalk = {
  status: "available" | "queued" | "rate_limited" | "unavailable";
  address: string;
  state: string | null;
  answer: string | null;
  hops: Array<{
    wallet: string;
    funder: string;
    amountSol: number | null;
    method: string;
    at: string | null;
    slot: number | null;
    signature: string | null;
  }>;
  stopReason: string | null;
  stopWhy: string | null;
  sharedFunders: Array<{
    funder: string;
    alsoFundedFirst: string[];
    sample: string[];
    walksThrough: string[];
  }>;
  walkedAt: string | null;
  message: string | null;
};

type PumpFunLaunchCheck = {
  status: "available" | "no_record" | "rate_limited" | "unavailable";
  mint: string;
  checkedAt: string | null;
  dataAsOf: string | null;
  answer: string[];
  rulesSay: string | null;
  flags: Array<{ flag: string; says: string }>;
  message: string | null;
};

type PumpFunHistoryResult = {
  walletProfile: PumpFunWalletProfile;
  deployerHistory: PumpFunDeployerHistory;
  fundingWalk: PumpFunFundingWalk;
  launchChecks: PumpFunLaunchCheck[];
};
type WalletGraph = {
  source: "helius" | "saved_cases";
  walletAddress: string;
  connectionCount: number;
  transferCount: number;
  pageCount: number;
  paginationComplete: boolean;
  recordsTruncated: boolean;
  paginationIssue?: "page_limit" | "missing_cursor" | "missing_pagination" | "missing_data" | null;
  interpretation?: string;
  edges: Array<{
    counterparty: string;
    transferCount: number;
    incomingCount: number;
    outgoingCount: number;
    mints: string[];
    symbols: string[];
    lastSeen: number | null;
  }>;
};

type SolrpdsTokenRecord = {
  inactivePoolCount: number;
  observedPoolCount: number;
  inactivityShare: number | null;
  evidence: { poolAddress: string; lastPoolActivityAt: string | null; lastSwapAt?: string | null; lastSwapSignature?: string | null };
};
type SolrpdsShard = { tokens?: Record<string, SolrpdsTokenRecord> };
type SolrpdsMatch = { mint: string; record: SolrpdsTokenRecord };
function solrpdsShardForMint(mint: string): number {
  let hash = 2166136261;
  for (let i = 0; i < mint.length; i += 1) hash = Math.imul(hash ^ mint.charCodeAt(i), 16777619) >>> 0;
  return hash % 16;
}

type WalletInvestigation = {
  investigationId: string;
  status: "partial" | "failed";
  annotations: Array<{
    id: string;
    title: string;
    detail: string;
    sourceKey: "balances" | "trades" | "transfers" | "pnl";
  }>;
  wallet: {
    address: string;
    tradedTokens: Array<{ address: string; tradeCount: number; buyCount: number; sellCount: number; volumeUsd: number | null; firstSeen: string | null; lastSeen: string | null }>;
    balanceAssetCount: number;
    observedTradeCount: number;
    observedTransferCount: number;
    realizedPnlUsd: number | null;
    unrealizedPnlUsd: number | null;
    pnlTokenCount: number | null;
  };
  behavior: {
    buyCount: number;
    sellCount: number;
    buyVolumeUsd: number | null;
    sellVolumeUsd: number | null;
    buyVolumePricedCount: number | null;
    sellVolumePricedCount: number | null;
    buyVolumeCoverage: number | null;
    sellVolumeCoverage: number | null;
    pricedTradeCount: number | null;
    pricedTradeCoverage: number | null;
    netSellVolumeUsd: number | null;
    sellToBuyVolumeRatio: number | null;
    largestSellUsd: number | null;
    averageTradeUsd: number | null;
    activeTradeDays: number;
    uniquePools: number;
    uniqueTradedTokens: number;
    incomingTransferCount: number;
    outgoingTransferCount: number;
    uniqueTransferCounterparties: number;
    uniqueTransferTokens: number;
    profitablePnlTokenCount: number;
    losingPnlTokenCount: number;
  };
  behavioralDna: {
    activityStyle: string;
    tradeIntensityPerActiveDay: number | null;
    sellVolumeShare: number | null;
    largestSellShare: number | null;
    poolDiversity: number | null;
    tokenBreadth: number;
    transferCounterpartyDiversity: number | null;
    pnlWinRate: number | null;
    pricedTradeCoverage: number | null;
    sample: { tradeCount: number; transferCount: number; activeTradeDays: number; requestedWindowDays: number; paginationComplete: boolean };
    interpretation: string;
  };
  walletIntelligence: {
    classification: "dubious" | "neutral" | "clean" | "insufficient_history";
    classificationReason: string;
    observedTokenAddresses: string[];
    status: string;
    label: string;
    signals: Array<{
      id: string; label: string; severity: "informational" | "review"; summary: string;
      threshold: string;
      evidence: Array<{ tokenAddress: string; buys: number; sells: number; firstBuyAt: string | null; firstSellAt: string | null; firstBuyToSellMinutes: number | null; buyVolumeUsd: number | null; sellVolumeUsd: number | null }>;
    }>;
    registryMatches: Array<{ address: string; sourceId: string; sourceStatus: string; pattern: string; evidenceUrl: string; observedAt: string; sourceName: string; sourceUrl: string | null }>;
    sanctionsMatches: Array<{ address: string; chain: string; asset: string; sanctionsProgram: string; entityName: string; sdnEntry: string; sourceName: string; sourceUrl: string; snapshotDate: string; reverifyBeforeReliance: boolean }>;
    sanctionsEvaluated: boolean;
    sanctionsSnapshotDate: string;
    sanctionsSourceUrl: string;
    sources: Array<{ id: string; name: string; url: string; status: string }>;
    coverage: { activityWindowDays: number; activityPaginationComplete: boolean; pricedTradeCoverage: number; pricedCoverageAdequate?: boolean; tokenAddressCoverage?: number; tokenAddressCoverageAdequate?: boolean; timestampCoverage?: number; timestampCoverageAdequate?: boolean; observedTrades: number; observedTokens: number; fullChainHistory: boolean; registryCoverage: string };
    interpretation: string;
  };
  assessment: { verdict: string; confidence: string; coverage: number };
  provider: {
    successfulEndpoints: string[];
    unavailableEndpoints: Array<{ endpoint: string; status: number; reason: string }>;
    coverage: number;
    historyCompleteness: string;
    paginationComplete: boolean;
    activityWindowDays: number;
    activityWindowStart: string;
    activityWindowEnd: string;
    tradePages: number;
    transferPages: number;
    tradeCursorCycleDetected: boolean;
    transferCursorCycleDetected: boolean;
    activityRecordsTruncated: boolean;
    balancePages: number;
    balanceRecords: number;
    balancePaginationComplete: boolean;
    balanceRecordsTruncated: boolean;
    pnlPages: number;
    pnlRecords: number;
    pnlTotalRecords: number | null;
    pnlPaginationComplete: boolean;
    pnlRecordsTruncated: boolean;
  };
};


type TokenHistory = {
  tokenAddress: string;
  entryCount: number;
  interpretation: string;
  change: {
    methodologyComparable: boolean | null;
    verdictChanged: boolean | null;
    riskScoreDelta: number | null;
    coverageDelta: number | null;
    metrics: {
      priceChangePct: number | null;
      marketCapDeltaUsd: number | null;
      liquidityDeltaUsd: number | null;
      volume24hDeltaUsd: number | null;
      tradeCountDelta: number | null;
      uniqueTradersDelta: number | null;
      uniquePoolsDelta: number | null;
      anomalyFlagDelta: number | null;
      relatedWalletsDelta: number | null;
      top10HolderConcentrationDeltaPct: number | null;
    };
  };
  entries: Array<{
    investigationId: string;
    verdict: string | null;
    riskScore: number | null;
    confidence: string | null;
    coverage: number | null;
    methodologyVersion: string;
    createdAt: string;
    snapshotNumber: number | null;
    snapshotCreatedAt: string | null;
  }>;
};
type V2Assessment = {
  verdict: string;
  riskScore: number | null;
  confidence: string;
  coverage: number;
  domains: Array<{ domain: string; riskScore: number | null; evidenceCount: number; scorableEvidenceCount: number }>;
  criticalFindings: string[];
  limitations: string[];
};
type V2TokenResult = {
  topHolders: TokenHolderRecord[];
  investigationId: string;
  status: string;
  token: { address: string; name: string | null; symbol: string | null; imageUrl?: string | null; priceUsd: number | null; marketCapUsd: number | null; fdvUsd: number | null; liquidityUsd: number | null; top10HolderConcentrationPct: number | null; topHoldersSampled: number };
  holderTrend: HolderTrend;
  marketHistory: MarketHistory;
  assessment: V2Assessment;
  provider: {
    successfulEndpoints: string[];
    unavailableEndpoints: Array<{ endpoint: string; status: number; reason: string }>;
    incompleteEndpoints: Array<{ endpoint: string; status: number; reason: string }>;
    coverage: number;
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
    liquidityEvents?: {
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
  };
  relatedWallets: number;
  evidence: Array<{ id: string; domain: string; title: string; detail: string; polarity: string; severity: number | null; confidence: number | null; evidenceClass: string; relatedEntityAddress: string | null; relatedEntityType: string | null; sourceProvider: string | null; sourceEndpoint: string | null; sourceCompleteness: string | null; sourceObservedAt: string | null; sourceTimeType: string | null }>;
  activity?: TokenActivity;
  walletCohortIntelligence?: TokenCohortIntelligence;
};
type V2Case = {
  investigation: Record<string, unknown>;
  subject: Record<string, unknown>;
  observations: Array<{ id?: string; provider?: string; endpoint: string; event_at?: string | null; retrieved_at?: string | null; completeness: string; pagination?: unknown; payload: unknown }>;
  evidence: Array<Record<string, unknown>>;
  evidenceLinks: Array<Record<string, unknown>>;
  snapshots: Array<{ payload: unknown }>;
};

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};}function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}
function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}
function nextActionForProviderGap(endpoint: string, status: number, reason: string): string {
  const normalizedReason = reason.toLowerCase();
  if (status === 401 || status === 403 || /api key|not configured|plan restricted|permission/.test(normalizedReason)) {
    return "Check the provider key, subscription and endpoint permissions, then rerun this investigation.";
  }
  if (status === 429 || /rate limit|too many requests/.test(normalizedReason)) {
    return "Wait for the provider rate limit to reset, then rerun this check.";
  }
  if (endpoint.includes("top_holders")) {
    return "Use the returned holder sample and investigate those addresses individually; this endpoint does not provide a full holder ledger.";
  }
  if (endpoint.includes("holders_chart")) {
    return "Treat the current holder count as a snapshot; rerun later to build a comparable history.";
  }
  if (endpoint.includes("trades")) {
    return "Do not read missing records as no activity; retry the provider check and inspect the wallet's transactions directly if this is decision-critical.";
  }
  if (endpoint.includes("pools")) {
    return "Use the pools returned so far; rerun when the provider can return the remaining pages.";
  }
  if (endpoint.includes("ohlcv") || endpoint.includes("candles")) {
    return "Use the available market snapshot without assuming full price history; retry the history check later.";
  }
  if (endpoint.includes("liquidity")) {
    return "Treat liquidity-event totals as partial; inspect the pool's transaction history before drawing a conclusion.";
  }
  return "Use the evidence that was returned and rerun this check when the source is available.";
}

function explainAuthorityFinding(title: string, detail: string) {
  const normalized = title.toLowerCase();
  if (normalized.includes("freeze authority revoked")) return { title: "No one can freeze token accounts", detail: "The data source reports that no freeze authority is assigned. The token creator can no longer use this authority to freeze token accounts. This is based on the token metadata returned for this check." };
  if (normalized.includes("mint authority revoked")) return { title: "No one can create more tokens", detail: "The data source reports that no mint authority is assigned. No wallet can use this authority to create additional tokens. This is based on the token metadata returned for this check." };
  if (normalized.includes("freeze authority remains active")) return { title: "A wallet can still freeze token accounts", detail: "The data source reports an active freeze-authority address. That wallet can use this authority to freeze token accounts. This is an administrative control, not proof of misuse." };
  if (normalized.includes("mint authority remains active")) return { title: "A wallet can still create more tokens", detail: "The data source reports an active mint-authority address. That wallet can use this authority to create additional tokens. This is an administrative control, not proof of misuse." };
  return { title, detail };
}

function v2Display(result: V2TokenResult): Investigation {
  const { token, assessment, provider, activity, holderTrend, walletCohortIntelligence, topHolders } = result;
  const rawMarketHistory = result.marketHistory;
  const marketHistory: MarketHistory = {
    ...rawMarketHistory,
    priceChangeWindowDays: rawMarketHistory.priceChangeWindowDays
      ?? Math.min(rawMarketHistory.spanDays ?? 0, rawMarketHistory.requestedDays),
    priceChangeWindowPoints: rawMarketHistory.priceChangeWindowPoints
      ?? Math.min(rawMarketHistory.points, rawMarketHistory.requestedDays),
  };
  const issues = [...provider.unavailableEndpoints, ...provider.incompleteEndpoints].map((item) =>
    `${item.endpoint}: ${item.reason} (HTTP ${item.status || "unavailable"}). Next step: ${nextActionForProviderGap(item.endpoint, item.status, item.reason)}`,
  );
  if (provider.poolPages > 0) {
    issues.push(`Top pools: ${provider.poolRecords} records across ${provider.poolPages} pages; ${provider.poolPaginationComplete ? "complete within the returned page set" : "partial or bounded by the 15-page limit"}.`);
  }
  if (provider.holderSampleCount > 0 || provider.holderTotalCount !== null) {
    issues.push(`Largest-wallet records: ${provider.holderSampleCount} of ${provider.holderTotalCount ?? "unknown"} wallets. The data source returns up to 40 wallet records, so this is a bounded sample, not a full holder ledger. Next step: investigate returned addresses individually; use a separate indexed holder source if full holder coverage is required.`);
  }
  if (holderTrend.points > 0) {
    const currentMatch = holderTrend.latestCountMatchesCurrentInfo === true
      ? "latest chart point aligns with current token-info count (within 1%)"
      : holderTrend.latestCountMatchesCurrentInfo === false
        ? "latest chart point differs from current token-info count by more than 1%"
        : "latest chart point could not be compared with current token-info count";
    issues.push(`Historical holder chart is beta and excluded from the verdict score. ${holderTrend.points}/${holderTrend.requestedDays} daily points returned; ${currentMatch}.`);
  }
  if (provider.tradePages > 0) {
    issues.push(`Trade records checked: ${provider.tradeRecords} records across ${provider.tradeSamplingMode === "time_stratified_range" ? `${provider.tradeSampleWindowCount} time-stratified ${provider.tradeSampleWindowDays}-day windows` : `${provider.tradePages} older result pages`}, spanning ${provider.tradeSampleSpanSeconds ?? "an unknown number of"} seconds; ${provider.tradeSampleWindowsWithMore} sampled ${provider.tradeSampleWindowsWithMore === 1 ? "window has" : "windows have"} additional result pages; ${provider.tradeWindowVerified ? "the requested 30-day window is verified" : "the full 30-day period has not been confirmed"}.`);
  }
  if (marketHistory.points > 0 && marketHistory.priceChangeWindowDays < 30) {
    issues.push(`Recent 30-day price history: ${marketHistory.priceChangeWindowPoints} daily price records spanning ${marketHistory.priceChangeWindowDays} days; full 30-day price coverage is not verified.`);
  }
  if (marketHistory.historyTruncated) {
    const paginationStatus = (marketHistory.pageCount ?? 0) >= 12
      ? "the 12-page history limit was reached"
      : "not all available price records were retrieved";
    issues.push(`Past price history: ${marketHistory.points} daily price records from ${marketHistory.startDate ?? "an unknown start date"} to ${marketHistory.endDate ?? "an unknown end date"}; ${paginationStatus}, so older price records may exist. Recent 30-day coverage is ${marketHistory.priceChangeWindowDays >= 30 ? "verified" : "not verified"}.`);
  }
  return {
    top_holders: topHolders,
    activity,
    walletCohortIntelligence,
    holderTrend,
    marketHistory,
    provider,
    token: {
      address: token.address,
      name: token.name ?? "Unknown token",
      image_url: token.imageUrl ?? null,
      symbol: token.symbol ?? "—",
      price_usd: token.priceUsd,
      liquidity_usd: token.liquidityUsd,
      market_cap_usd: token.marketCapUsd,
      fdv_usd: token.fdvUsd,
      top10_holder_concentration_pct: token.top10HolderConcentrationPct,
      top_holders_sampled: token.topHoldersSampled,
    },
    verdict: assessment.verdict,
    verdict_reason: assessment.criticalFindings.length
      ? "A critical supported finding overrides reassuring indicators."
      : [
          result.evidence.some((item) => item.polarity === "risk")
            ? `Observed risk: ${result.evidence.filter((item) => item.polarity === "risk").slice(0, 3).map((item) => item.domain === "authority" ? explainAuthorityFinding(item.title, item.detail).title : item.title).join("; ")}.`
            : "",
          result.evidence.some((item) => item.polarity === "reassuring")
            ? `Reassuring observations: ${result.evidence.filter((item) => item.polarity === "reassuring").slice(0, 3).map((item) => item.domain === "authority" ? explainAuthorityFinding(item.title, item.detail).title : item.title).join("; ")}.`
            : "",
          assessment.limitations[0] ?? "Evidence-led assessment from available CoinGecko observations.",
        ].filter(Boolean).join("\n\n"),
    composite_risk_score: assessment.riskScore,
    token_risk_score: null,
    network_risk_score: null,
    confidence: assessment.confidence,
    wallets_examined: result.relatedWallets,
    collapse_candidates: 0,
    token_signals: assessment.domains.map((domain) => ({
      label: domain.domain === "mint_authority" ? "Ability to create more tokens" : domain.domain === "freeze_authority" ? "Ability to freeze token accounts" : domain.domain.replaceAll("_", " "),
      detail: domain.riskScore == null
        ? `${domain.evidenceCount} records; no scorable signal`
        : `${domain.riskScore}/100 · ${domain.scorableEvidenceCount} independent signals`,
    })),
    wallet_findings: [],
    evidence: result.evidence.map((item) => {
      const authorityCopy = item.domain === "authority" ? explainAuthorityFinding(item.title, item.detail) : { title: item.title, detail: item.detail };
      return ({
      label: `${item.polarity.toUpperCase()} · ${item.evidenceClass.toUpperCase()} · ${item.domain} · ${authorityCopy.title}${item.relatedEntityAddress ? ` · ${shorten(item.relatedEntityAddress)}` : ""}`,
      detail: authorityCopy.detail,
      relatedEntityAddress: item.relatedEntityAddress,
      polarity: item.polarity,
      evidenceClass: item.evidenceClass,
      id: item.id,
      domain: item.domain,
      title: authorityCopy.title,
      severity: item.severity,
      confidence: item.confidence,
      relatedEntityType: item.relatedEntityType,
      sourceProvider: item.sourceProvider,
      sourceEndpoint: item.sourceEndpoint,
      sourceCompleteness: item.sourceCompleteness,
      sourceObservedAt: item.sourceObservedAt,
      sourceTimeType: item.sourceTimeType,
    });
    }),
    limitations: [...assessment.limitations, ...issues, `CoinGecko data sources returned ${Math.round(provider.coverage * 100)}% of the requested information.`],
    scanned_at: new Date().toISOString(),
    api_version: "v2",
    investigationId: result.investigationId,
    provider_coverage: provider.coverage,
    related_wallets: result.relatedWallets,
    evidence_coverage: assessment.coverage,
    independent_domains: assessment.domains.filter((domain) => domain.scorableEvidenceCount > 0).length,
  };
}
function normalizeHistory(payload: unknown, useV2: boolean): HistoryItem[] {
  const items = Array.isArray(asRecord(payload).items) ? asRecord(payload).items as unknown[] : [];
  if (!useV2) return items as HistoryItem[];
  return items
    .filter((value) => ["token", "wallet"].includes(String(asRecord(value).subject_type)))
    .map((value) => {
      const item = asRecord(value);
      const metadata = asRecord(item.subjectMetadata);
      const subjectType = String(item.subject_type);
      return {
        id: String(item.id ?? ""),
        token_address: String(item.subject_address ?? ""),
        token_name: subjectType === "wallet" ? "Solana wallet" : asString(metadata.name) ?? "",
        token_symbol: subjectType === "wallet" ? "WALLET" : asString(metadata.symbol) ?? "",
        verdict: String(item.verdict ?? (subjectType === "wallet" ? "INSUFFICIENT DATA" : item.status ?? "INSUFFICIENT DATA")),
        created_at: String(item.created_at ?? ""),
        subject_type: subjectType,
      };
    });
}
function v2CaseDisplay(data: V2Case): Investigation {
  const subject = data.subject;
  const metadata = asRecord(subject.metadata);
  const tradeObservation = data.observations.find((item) => item.endpoint.includes("/trades/range"));
  const tradeQueryCoverageVerified = isTradeWindowCoverageVerified(tradeObservation?.pagination);
  const tokenObservation = data.observations.find((item) =>
    item.endpoint.includes("/tokens/") &&
    !item.endpoint.includes("/info") &&
    !item.endpoint.includes("/pools") &&
    !item.endpoint.includes("/top_holders"),
  );
  const tokenAttrs = asRecord(asRecord(asRecord(tokenObservation?.payload).data).attributes);
  const infoObservation = data.observations.find((item) => item.endpoint.includes("/info"));
  const infoAttrs = asRecord(asRecord(asRecord(infoObservation?.payload).data).attributes);
  const snapshotPayload = asRecord(data.snapshots[data.snapshots.length - 1]?.payload);
  const assessment = asRecord(snapshotPayload.assessment ?? snapshotPayload) as V2Assessment;
  const report = asRecord(snapshotPayload.report);
  const tokenReport = asRecord(report.token);
  const activityRecord = asRecord(report.activity);
  const cohortRecord = asRecord(report.walletCohortIntelligence);
  const walletCohortIntelligence: TokenCohortIntelligence | undefined = Object.keys(cohortRecord).length
    ? {
        status: String(cohortRecord.status ?? "insufficient_history"),
        signals: Array.isArray(cohortRecord.signals) ? cohortRecord.signals.map((value) => {
          const signal = asRecord(value);
          return {
            id: String(signal.id ?? ""),
            label: String(signal.label ?? "Pattern across wallets"),
            severity: String(signal.severity ?? "review"),
            summary: String(signal.summary ?? ""),
            threshold: String(signal.threshold ?? ""),
            evidence: Array.isArray(signal.evidence) ? signal.evidence.map((entry) => {
              const item = asRecord(entry);
              return {
                sender: String(item.sender ?? ""),
                buys: asNumber(item.buys) ?? 0,
                sells: asNumber(item.sells) ?? 0,
                firstBuyAt: asString(item.firstBuyAt),
                firstSellAt: asString(item.firstSellAt),
                firstBuyToSellMinutes: asNumber(item.firstBuyToSellMinutes),
                sellVolumeUsd: asNumber(item.sellVolumeUsd),
              };
            }) : [],
          };
        }) : [],
        coverage: {
          requestedWindowDays: asNumber(asRecord(cohortRecord.coverage).requestedWindowDays) ?? 30,
          paginationComplete: asRecord(cohortRecord.coverage).paginationComplete === true,
          senderCoverage: asNumber(asRecord(cohortRecord.coverage).senderCoverage) ?? 0,
          senderCoverageAdequate: asRecord(cohortRecord.coverage).senderCoverageAdequate === true,
          timestampCoverage: asNumber(asRecord(cohortRecord.coverage).timestampCoverage) ?? 0,
          timestampCoverageAdequate: asRecord(cohortRecord.coverage).timestampCoverageAdequate === true,
          observedTrades: asNumber(asRecord(cohortRecord.coverage).observedTrades) ?? 0,
          observedSenders: asNumber(asRecord(cohortRecord.coverage).observedSenders) ?? 0,
          fullChainHistory: asRecord(cohortRecord.coverage).fullChainHistory === true,
        },
        interpretation: String(cohortRecord.interpretation ?? "There is not enough wallet information to describe patterns."),
      }
    : {
        status: "insufficient_history",
        signals: [],
        coverage: {
          requestedWindowDays: 30,
          paginationComplete: false,
          senderCoverage: 0,
          senderCoverageAdequate: false,
          timestampCoverage: 0,
          timestampCoverageAdequate: false,
          observedTrades: 0,
          observedSenders: 0,
          fullChainHistory: false,
        },
        interpretation: "This saved report was created before wallet-pattern checks were added. The missing past data has not been filled in, so no conclusion can be drawn from it.",
      };
  const holderTrendRecord = asRecord(report.holderTrend);
  const holderTrend: HolderTrend = {
    requestedDays: asNumber(holderTrendRecord.requestedDays) ?? 30,
    points: asNumber(holderTrendRecord.points) ?? 0,
    firstDate: asString(holderTrendRecord.firstDate),
    lastDate: asString(holderTrendRecord.lastDate),
    firstCount: asNumber(holderTrendRecord.firstCount),
    lastCount: asNumber(holderTrendRecord.lastCount),
    change: asNumber(holderTrendRecord.change),
    changePct: asNumber(holderTrendRecord.changePct),
    latestCountDifferencePct: asNumber(holderTrendRecord.latestCountDifferencePct),
    latestCountMatchesCurrentInfo: typeof holderTrendRecord.latestCountMatchesCurrentInfo === "boolean"
      ? holderTrendRecord.latestCountMatchesCurrentInfo
      : null,
    complete: holderTrendRecord.complete === true,
  };
  const marketHistoryRecord = asRecord(report.marketHistory);
  const candles = Array.isArray(marketHistoryRecord.candles)
    ? marketHistoryRecord.candles as MarketHistory["candles"]
    : extractOhlcvCandles(data.observations);
  const recentWindow = deriveRecentOhlcvWindow(
    candles ?? [],
    asNumber(marketHistoryRecord.requestedDays) ?? 30,
  );
  const marketHistory: MarketHistory = {
    requestedDays: asNumber(marketHistoryRecord.requestedDays) ?? 30,
    points: asNumber(marketHistoryRecord.points) ?? 0,
    source: marketHistoryRecord.source === "token_ohlcv" || marketHistoryRecord.source === "pool_fallback"
      ? marketHistoryRecord.source
      : "unavailable",
    startDate: asString(marketHistoryRecord.startDate),
    endDate: asString(marketHistoryRecord.endDate),
    spanDays: asNumber(marketHistoryRecord.spanDays),
    totalVolumeUsd: asNumber(marketHistoryRecord.totalVolumeUsd),
    averageDailyVolumeUsd: asNumber(marketHistoryRecord.averageDailyVolumeUsd),
    maxDailyVolumeUsd: asNumber(marketHistoryRecord.maxDailyVolumeUsd),
    zeroVolumeDays: asNumber(marketHistoryRecord.zeroVolumeDays) ?? 0,
    firstCloseUsd: asNumber(marketHistoryRecord.firstCloseUsd),
    lastCloseUsd: asNumber(marketHistoryRecord.lastCloseUsd),
    priceChangePct: asNumber(marketHistoryRecord.priceChangePct),
    priceChangeWindowDays: asNumber(marketHistoryRecord.priceChangeWindowDays) ?? recentWindow.days,
    priceChangeWindowPoints: asNumber(marketHistoryRecord.priceChangeWindowPoints) ?? recentWindow.points,
    priceChangeWindowStartDate: asString(marketHistoryRecord.priceChangeWindowStartDate),
    priceChangeWindowEndDate: asString(marketHistoryRecord.priceChangeWindowEndDate),
    candles,
    pageCount: asNumber(marketHistoryRecord.pageCount) ?? 0,
    historyTruncated: marketHistoryRecord.historyTruncated === true,
    complete: marketHistoryRecord.complete === true,
  };
  const activity: TokenActivity | undefined = Object.keys(activityRecord).length ? {
    tradeCount: asNumber(activityRecord.tradeCount) ?? 0,
    requestedWindowDays: asNumber(activityRecord.requestedWindowDays) ?? 30,
    windowVerified: activityRecord.windowVerified === true || tradeQueryCoverageVerified,
    buyCount: asNumber(activityRecord.buyCount) ?? 0,
    sellCount: asNumber(activityRecord.sellCount) ?? 0,
    buyVolumeUsd: asNumber(activityRecord.buyVolumeUsd),
    sellVolumeUsd: asNumber(activityRecord.sellVolumeUsd),
    buyVolumePricedCount: asNumber(activityRecord.buyVolumePricedCount) ?? 0,
    sellVolumePricedCount: asNumber(activityRecord.sellVolumePricedCount) ?? 0,
    buyVolumeCoverage: asNumber(activityRecord.buyVolumeCoverage) ?? 0,
    sellVolumeCoverage: asNumber(activityRecord.sellVolumeCoverage) ?? 0,
    largestSellUsd: asNumber(activityRecord.largestSellUsd),
    uniqueTraders: asNumber(activityRecord.uniqueTraders) ?? 0,
    uniquePools: asNumber(activityRecord.uniquePools) ?? 0,
    providerFlaggedAnomalousTrades: asNumber(activityRecord.providerFlaggedAnomalousTrades) ?? 0,
    topSellerShare: asNumber(activityRecord.topSellerShare),
    topFiveSellerShare: asNumber(activityRecord.topFiveSellerShare),
    topFiveBuyerShare: asNumber(activityRecord.topFiveBuyerShare),
    senderCoverage: asNumber(activityRecord.senderCoverage) ?? 0,
    senderConcentrationSampleComplete: activityRecord.senderConcentrationSampleComplete === true,
    paginationComplete: activityRecord.paginationComplete === true,
    recordsTruncated: activityRecord.recordsTruncated === true,
  } : undefined;
  const links = data.evidenceLinks;
  const reportProvider = asRecord(report.provider);
  const poolObservation = data.observations.find((item) => item.endpoint.includes("/pools"));
  const poolPagination = asRecord(poolObservation?.pagination);
  const liquidityObservation = data.observations.find((item) => item.endpoint.includes("/liquidity_events"));
  const liquidityPagination = asRecord(liquidityObservation?.pagination);
  const reportLiquidityEvents = asRecord(reportProvider.liquidityEvents);
  const holderObservation = data.observations.find((item) => item.endpoint.includes("/top_holders"));
  const holderPagination = asRecord(holderObservation?.pagination);
  const holderPayload = asRecord(holderObservation?.payload);
  const holderAttributes = asRecord(asRecord(holderPayload.data).attributes);
  const topHolders = sortTokenHolders((Array.isArray(holderAttributes.holders) ? holderAttributes.holders : []).map((value, index) => {
    const holder = asRecord(value);
    return { rank: asNumber(holder.rank) ?? index + 1, address: asString(holder.address) ?? "", amount: holder.amount == null ? "" : String(holder.amount), percentage: asNumber(holder.percentage), value: holder.value == null ? null : String(holder.value), label: asString(holder.label) };
  }).filter((holder) => holder.address && holder.amount));
  const complete = data.observations.filter((item) => item.completeness === "complete");
  const unavailableEndpoints = data.observations.filter((item) => item.completeness === "unavailable").map((item) => ({
    endpoint: item.endpoint,
    status: 0,
    reason: "This data source is unavailable.",
  }));
  const incompleteEndpoints = data.observations.filter((item) => item.completeness === "partial" || item.completeness === "unknown").map((item) => ({
    endpoint: item.endpoint,
    status: 200,
    reason: item === tradeObservation && tradeQueryCoverageVerified
      ? "All ten requested time-stratified trade windows completed; the returned trade sample remains sparse or lacks timestamps."
      : `How complete this data is: ${item.completeness}.`,
  }));
  const relatedWallets = links.filter((item) => item.related_entity_type === "wallet").length;
  const provider: V2TokenResult["provider"] = {
    successfulEndpoints: complete.map((item) => item.endpoint),
    unavailableEndpoints,
    incompleteEndpoints,
    coverage: data.observations.length ? complete.length / data.observations.length : 0,
    poolPages: asNumber(reportProvider.poolPages) ?? asNumber(poolPagination.pageCount) ?? 0,
    poolRecords: asNumber(reportProvider.poolRecords) ?? asNumber(poolPagination.returnedRecordCount) ?? 0,
    poolPaginationComplete: reportProvider.poolPaginationComplete === true || poolPagination.complete === true,
    poolRecordsTruncated: reportProvider.poolRecordsTruncated === true || poolPagination.hasMore === true,
    holderSampleCount: asNumber(reportProvider.holderSampleCount) ?? asNumber(holderPagination.sampledHolders) ?? asNumber(tokenReport.topHoldersSampled) ?? 0,
    holderTotalCount: asNumber(reportProvider.holderTotalCount) ?? asNumber(holderPagination.totalHolderCount),
    holderSampleComplete: reportProvider.holderSampleComplete === true || holderPagination.sampleComplete === true,
    holderLedgerComplete: reportProvider.holderLedgerComplete === true || holderPagination.ledgerComplete === true || (reportProvider.holderLedgerComplete == null && reportProvider.holderSampleComplete === true),
    holderHistoryPoints: asNumber(reportProvider.holderHistoryPoints) ?? asNumber(asRecord(data.observations.find((item) => item.endpoint.includes("/holders_chart"))?.pagination).returnedPoints) ?? 0,
    holderHistoryComplete: reportProvider.holderHistoryComplete === true || asRecord(data.observations.find((item) => item.endpoint.includes("/holders_chart"))?.pagination).complete === true,
    holderHistoryDaysRequested: asNumber(reportProvider.holderHistoryDaysRequested) ?? asNumber(asRecord(data.observations.find((item) => item.endpoint.includes("/holders_chart"))?.pagination).requestedDays) ?? 30,
    tradePages: asNumber(reportProvider.tradePages) ?? 0,
    tradeRecords: asNumber(reportProvider.tradeRecords) ?? 0,
    tradePaginationComplete: reportProvider.tradePaginationComplete === true,
    tradeRecordsTruncated: reportProvider.tradeRecordsTruncated === true,
    tradeCursorCycleDetected: reportProvider.tradeCursorCycleDetected === true,
    tradeWindowDaysRequested: asNumber(reportProvider.tradeWindowDaysRequested) ?? 30,
    tradeWindowVerified: reportProvider.tradeWindowVerified === true || tradeQueryCoverageVerified,
    tradeSamplingMode: reportProvider.tradeSamplingMode === "time_stratified_range" ? "time_stratified_range" : "legacy_cursor",
    tradeSampleWindowCount: asNumber(reportProvider.tradeSampleWindowCount) ?? 0,
    tradeSampleWindowDays: asNumber(reportProvider.tradeSampleWindowDays) ?? 0,
    tradeSampleWindowsWithMore: asNumber(reportProvider.tradeSampleWindowsWithMore) ?? 0,
    tradeSampleStart: asString(reportProvider.tradeSampleStart),
    tradeSampleEnd: asString(reportProvider.tradeSampleEnd),
    tradeSampleSpanSeconds: asNumber(reportProvider.tradeSampleSpanSeconds),
    tradePayloadBytes: asNumber(reportProvider.tradePayloadBytes) ?? 0,
    tradePayloadSizeLimitReached: reportProvider.tradePayloadSizeLimitReached === true,
    ohlcvPoints: asNumber(reportProvider.ohlcvPoints) ?? 0,
    ohlcvComplete: reportProvider.ohlcvComplete === true,
    ohlcvSource: reportProvider.ohlcvSource === "token_ohlcv" || reportProvider.ohlcvSource === "pool_fallback" ? reportProvider.ohlcvSource : "unavailable",
    ohlcvSpanDays: asNumber(reportProvider.ohlcvSpanDays),
    ohlcvTotalVolumeUsd: asNumber(reportProvider.ohlcvTotalVolumeUsd),
    ohlcvPriceChangePct: asNumber(reportProvider.ohlcvPriceChangePct),
    ohlcvZeroVolumeDays: asNumber(reportProvider.ohlcvZeroVolumeDays) ?? 0,
    liquidityEvents: {
      poolAddress: asString(reportLiquidityEvents.poolAddress) ?? asString(liquidityPagination.poolAddress),
      dex: asString(reportLiquidityEvents.dex) ?? asString(liquidityPagination.dex),
      poolCreatedAt: asString(reportLiquidityEvents.poolCreatedAt) ?? asString(liquidityPagination.poolCreatedAt),
      poolAgeDays: asNumber(reportLiquidityEvents.poolAgeDays) ?? asNumber(liquidityPagination.poolAgeDays),
      poolSelection: asString(reportLiquidityEvents.poolSelection) ?? asString(liquidityPagination.poolSelection),
      historyAvailableFrom: asString(reportLiquidityEvents.historyAvailableFrom) ?? asString(liquidityPagination.historyAvailableFrom) ?? "2026-05",
      pageCount: asNumber(reportLiquidityEvents.pageCount) ?? asNumber(liquidityPagination.pageCount) ?? 0,
      eventCount: asNumber(reportLiquidityEvents.eventCount) ?? asNumber(liquidityPagination.returnedRecordCount) ?? 0,
      addCount: asNumber(reportLiquidityEvents.addCount) ?? asNumber(liquidityPagination.addCount) ?? 0,
      removeCount: asNumber(reportLiquidityEvents.removeCount) ?? asNumber(liquidityPagination.removeCount) ?? 0,
      totalVolumeUsd: asNumber(reportLiquidityEvents.totalVolumeUsd) ?? asNumber(liquidityPagination.totalVolumeUsd) ?? 0,
      largestRemoveUsd: asNumber(reportLiquidityEvents.largestRemoveUsd) ?? asNumber(liquidityPagination.largestRemoveUsd),
      complete: reportLiquidityEvents.complete === true || liquidityObservation?.completeness === "complete",
      cursorCycleDetected: reportLiquidityEvents.cursorCycleDetected === true || liquidityPagination.cursorCycleDetected === true,
    },
  };
  const evidence = data.evidence.map((item) => {
    const link = links.find((candidate) => candidate.evidence_id === item.id);
    return {
      id: String(item.id ?? ""),
      domain: String(item.domain ?? "evidence"),
      title: String(item.title ?? "Finding"),
      detail: String(item.detail ?? ""),
      polarity: String(item.polarity ?? "neutral"),
      severity: asNumber(item.severity),
      confidence: asNumber(item.confidence),
      evidenceClass: String(item.evidence_class ?? "observed"),
      relatedEntityAddress: asString(link?.related_entity_address),
      relatedEntityType: asString(link?.related_entity_type),
      sourceProvider: asString(data.observations.find((observation) => observation.id === item.observation_id)?.provider),
      sourceEndpoint: asString(data.observations.find((observation) => observation.id === item.observation_id)?.endpoint),
      sourceCompleteness: asString(data.observations.find((observation) => observation.id === item.observation_id)?.completeness),
      sourceObservedAt: asString(data.observations.find((observation) => observation.id === item.observation_id)?.event_at) ?? asString(data.observations.find((observation) => observation.id === item.observation_id)?.retrieved_at),
      sourceTimeType: asString(data.observations.find((observation) => observation.id === item.observation_id)?.event_at) ? "Source event time" : asString(data.observations.find((observation) => observation.id === item.observation_id)?.retrieved_at) ? "Retrieved at" : null,
    };
  });
  if (
    tradeQueryCoverageVerified &&
    activity &&
    activity.tradeCount <= 5 &&
    !evidence.some((item) => item.id === "sparse-observed-trading")
  ) {
    evidence.push({
      id: "sparse-observed-trading",
      domain: "market_activity",
      title: "Very few trades observed",
      detail: "CoinGecko returned " + activity.tradeCount + " trades in the verified 30-day query window. Low trade count is descriptive only; it is not independently evidence of fraud or a rug pull.",
      polarity: "neutral",
      severity: 0,
      confidence: 0.95,
      evidenceClass: "annotation",
      relatedEntityAddress: null,
      relatedEntityType: null,
      sourceProvider: null,
      sourceEndpoint: null,
      sourceCompleteness: null,
      sourceObservedAt: null,
      sourceTimeType: null,
    });
  }
  return v2Display({
    topHolders,
    investigationId: String(data.investigation.id ?? ""),
    status: String(data.investigation.status ?? "partial"),
    token: {
      address: String(subject.address ?? ""),
      name: asString(metadata.name) ?? asString(tokenAttrs.name),
      symbol: asString(metadata.symbol) ?? asString(tokenAttrs.symbol),
      imageUrl: asString(tokenReport.imageUrl) ?? asString(metadata.imageUrl) ?? asString(infoAttrs.image_url),
      priceUsd: asNumber(tokenAttrs.price_usd),
      marketCapUsd: asNumber(tokenAttrs.market_cap_usd),
      fdvUsd: asNumber(tokenAttrs.fdv_usd),
      liquidityUsd: asNumber(tokenAttrs.total_reserve_in_usd ?? tokenAttrs.reserve_in_usd),
      top10HolderConcentrationPct: asNumber(tokenReport.top10HolderConcentrationPct),
      topHoldersSampled: asNumber(tokenReport.topHoldersSampled) ?? 0,
    },
    assessment,
    provider,
    holderTrend,
    marketHistory,
    relatedWallets,
    activity,
    walletCohortIntelligence,
    evidence,
  });
}

function v2WalletCaseDisplay(data: V2Case): WalletInvestigation {
  const investigation = asRecord(data.investigation);
  const subject = asRecord(data.subject);
  const snapshot = data.snapshots[data.snapshots.length - 1];
  const snapshotPayload = asRecord(snapshot?.payload);
  const assessment = asRecord(snapshotPayload.assessment ?? snapshotPayload);
  const report = asRecord(snapshotPayload.report);
  const wallet = asRecord(report.wallet);
  const behavior = asRecord(report.behavior);
  const behavioralDnaRecord = asRecord(report.behavioralDna);
  const dnaSample = asRecord(behavioralDnaRecord.sample);
  const provider = asRecord(report.provider);
  const unavailableEndpoints = Array.isArray(provider.unavailableEndpoints)
    ? provider.unavailableEndpoints.map((item) => {
        const endpoint = asRecord(item);
        return {
          endpoint: String(endpoint.endpoint ?? ""),
          status: asNumber(endpoint.status) ?? 0,
          reason: String(endpoint.reason ?? "Unavailable"),
        };
      })
    : [];

  const annotations = Array.isArray(report.annotations)
    ? report.annotations.flatMap((item) => {
        const annotation = asRecord(item);
        const sourceKey = annotation.sourceKey;
        if (
          sourceKey !== "balances" &&
          sourceKey !== "trades" &&
          sourceKey !== "transfers" &&
          sourceKey !== "pnl"
        ) return [];
        return [{
          id: String(annotation.id ?? ""),
          title: String(annotation.title ?? "Observed sample note"),
          detail: String(annotation.detail ?? ""),
          sourceKey: sourceKey as "balances" | "trades" | "transfers" | "pnl",
        }];
      })
    : [];

  return {
    investigationId: String(investigation.id ?? ""),
    status: investigation.status === "failed" ? "failed" : "partial",
    annotations,
    wallet: {
      address: String(wallet.address ?? subject.address ?? ""),
      tradedTokens: Array.isArray(wallet.tradedTokens) ? wallet.tradedTokens.map((item) => {
        const token = asRecord(item);
        return {
          address: String(token.address ?? ""),
          tradeCount: asNumber(token.tradeCount) ?? 0,
          buyCount: asNumber(token.buyCount) ?? 0,
          sellCount: asNumber(token.sellCount) ?? 0,
          volumeUsd: asNumber(token.volumeUsd),
          firstSeen: asString(token.firstSeen),
          lastSeen: asString(token.lastSeen),
        };
      }).filter((item) => item.address) : [],
      balanceAssetCount: asNumber(wallet.balanceAssetCount) ?? 0,
      observedTradeCount: asNumber(wallet.observedTradeCount) ?? 0,
      observedTransferCount: asNumber(wallet.observedTransferCount) ?? 0,
      realizedPnlUsd: asNumber(wallet.realizedPnlUsd),
      unrealizedPnlUsd: asNumber(wallet.unrealizedPnlUsd),      pnlTokenCount: asNumber(wallet.pnlTokenCount),
    },    behavior: {
      buyCount: asNumber(behavior.buyCount) ?? 0,
      sellCount: asNumber(behavior.sellCount) ?? 0,
      buyVolumeUsd: asNumber(behavior.buyVolumeUsd),
      sellVolumeUsd: asNumber(behavior.sellVolumeUsd),
      buyVolumePricedCount: asNumber(behavior.buyVolumePricedCount),
      sellVolumePricedCount: asNumber(behavior.sellVolumePricedCount),
      buyVolumeCoverage: asNumber(behavior.buyVolumeCoverage),
      sellVolumeCoverage: asNumber(behavior.sellVolumeCoverage),
      pricedTradeCount: asNumber(behavior.pricedTradeCount),      pricedTradeCoverage: asNumber(behavior.pricedTradeCoverage),
      netSellVolumeUsd: asNumber(behavior.netSellVolumeUsd),      sellToBuyVolumeRatio: asNumber(behavior.sellToBuyVolumeRatio),
      largestSellUsd: asNumber(behavior.largestSellUsd),      averageTradeUsd: asNumber(behavior.averageTradeUsd),
      activeTradeDays: asNumber(behavior.activeTradeDays) ?? 0,
      uniquePools: asNumber(behavior.uniquePools) ?? 0,
      uniqueTradedTokens: asNumber(behavior.uniqueTradedTokens) ?? 0,
      incomingTransferCount: asNumber(behavior.incomingTransferCount) ?? 0,
      outgoingTransferCount: asNumber(behavior.outgoingTransferCount) ?? 0,
      uniqueTransferCounterparties: asNumber(behavior.uniqueTransferCounterparties) ?? 0,
      uniqueTransferTokens: asNumber(behavior.uniqueTransferTokens) ?? 0,
      profitablePnlTokenCount: asNumber(behavior.profitablePnlTokenCount) ?? 0,
      losingPnlTokenCount: asNumber(behavior.losingPnlTokenCount) ?? 0,
    },
    behavioralDna: {
      activityStyle: String(behavioralDnaRecord.activityStyle ?? "unknown"),
      tradeIntensityPerActiveDay: asNumber(behavioralDnaRecord.tradeIntensityPerActiveDay),
      sellVolumeShare: asNumber(behavioralDnaRecord.sellVolumeShare),
      largestSellShare: asNumber(behavioralDnaRecord.largestSellShare),
      poolDiversity: asNumber(behavioralDnaRecord.poolDiversity),
      tokenBreadth: asNumber(behavioralDnaRecord.tokenBreadth) ?? 0,
      transferCounterpartyDiversity: asNumber(behavioralDnaRecord.transferCounterpartyDiversity),
      pnlWinRate: asNumber(behavioralDnaRecord.pnlWinRate),
      pricedTradeCoverage: asNumber(behavioralDnaRecord.pricedTradeCoverage) ?? asNumber(behavior.pricedTradeCoverage),
      sample: {
        tradeCount: asNumber(dnaSample.tradeCount) ?? asNumber(wallet.observedTradeCount) ?? 0,
        transferCount: asNumber(dnaSample.transferCount) ?? asNumber(wallet.observedTransferCount) ?? 0,
        activeTradeDays: asNumber(dnaSample.activeTradeDays) ?? asNumber(behavior.activeTradeDays) ?? 0,
        requestedWindowDays: asNumber(dnaSample.requestedWindowDays) ?? asNumber(provider.activityWindowDays) ?? 30,
        paginationComplete: dnaSample.paginationComplete === true || provider.paginationComplete === true,
      },
      interpretation: String(behavioralDnaRecord.interpretation ?? "Behavioural fingerprint was not captured in this historical case; no identity or intent inference is available."),
    },
    walletIntelligence: report.walletIntelligence && typeof report.walletIntelligence === "object"
      ? report.walletIntelligence as unknown as WalletInvestigation["walletIntelligence"]
      : {
          classification: "insufficient_history",
          classificationReason: "This saved case predates the evidence-gated wallet classification. No clean or adverse conclusion can be inferred.",
          status: "insufficient_history",
          label: "Historical intelligence unavailable for this saved case",
          signals: [],
          observedTokenAddresses: [],
          registryMatches: [],
          sanctionsMatches: [],
          sanctionsEvaluated: false,
          sanctionsSnapshotDate: "",
          sanctionsSourceUrl: "",
          sources: [],
          coverage: {
            activityWindowDays: asNumber(provider.activityWindowDays) ?? 30,
            activityPaginationComplete: provider.paginationComplete === true,
            pricedTradeCoverage: asNumber(behavior.pricedTradeCoverage) ?? 0,
            observedTrades: asNumber(wallet.observedTradeCount) ?? 0,
            observedTokens: asNumber(behavior.uniqueTradedTokens) ?? 0,
            fullChainHistory: false,
            registryCoverage: "partial",
          },
          interpretation: "This saved case predates the historical intelligence layer. No clean-wallet conclusion can be inferred.",
        },
    assessment: {
      verdict: String(assessment.verdict ?? "INSUFFICIENT DATA"),
      confidence: String(assessment.confidence ?? "insufficient"),
      coverage: asNumber(assessment.coverage) ?? 0,
    },
    provider: {
      successfulEndpoints: Array.isArray(provider.successfulEndpoints) ? provider.successfulEndpoints.map(String) : [],
      unavailableEndpoints,
      coverage: asNumber(provider.coverage) ?? 0,
      historyCompleteness: String(provider.historyCompleteness ?? "unknown"),
      paginationComplete: provider.paginationComplete === true,
      activityWindowDays: asNumber(provider.activityWindowDays) ?? 0,
      activityWindowStart: String(provider.activityWindowStart ?? ""),
      activityWindowEnd: String(provider.activityWindowEnd ?? ""),
      tradePages: asNumber(provider.tradePages) ?? 0,
      transferPages: asNumber(provider.transferPages) ?? 0,
      tradeCursorCycleDetected: provider.tradeCursorCycleDetected === true,
      transferCursorCycleDetected: provider.transferCursorCycleDetected === true,
      activityRecordsTruncated: provider.activityRecordsTruncated === true,
      balancePages: asNumber(provider.balancePages) ?? 0,
      balanceRecords: asNumber(provider.balanceRecords) ?? asNumber(wallet.balanceAssetCount) ?? 0,
      balancePaginationComplete: provider.balancePaginationComplete === true,
      balanceRecordsTruncated: provider.balanceRecordsTruncated === true,
      pnlPages: asNumber(provider.pnlPages) ?? 0,
      pnlRecords: asNumber(provider.pnlRecords) ?? 0,
      pnlTotalRecords: asNumber(provider.pnlTotalRecords),
      pnlPaginationComplete: provider.pnlPaginationComplete === true,
      pnlRecordsTruncated: provider.pnlRecordsTruncated === true,
    },
  };
}

function money(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: value < 1 ? 6 : 2, notation: value >= 1_000_000 ? "compact" : "standard" }).format(value);
}
function shorten(value: string) { return value.length > 16 ? value.slice(0, 8) + "…" + value.slice(-6) : value; }
function riskScoreTone(value: number | null) {
  if (value === null) return "neutral";
  if (value <= 30) return "positive";
  if (value <= 60) return "neutral";
  return "danger";
}
function concentrationTone(value: number | null, watch: number) {
  if (value === null) return "neutral";
  return value >= watch ? "danger" : "positive";
}
function sellPressureTone(value: number | null, watch: number, high: number) {
  if (value === null) return "neutral";
  return value >= watch || value >= high ? "danger" : "positive";
}
function walletBehaviorProfile(wallet: WalletInvestigation) {
  const classification = wallet.walletIntelligence.classification ?? "insufficient_history";
  const labels = {
    dubious: { label: "DUBIOUS", tone: "danger" },
    neutral: { label: "NEUTRAL · REVIEW CONTEXT", tone: "neutral" },
    clean: { label: "CLEAN IN CHECKED SAMPLE", tone: "positive" },
    insufficient_history: { label: "INSUFFICIENT HISTORY", tone: "neutral" },
  } as const;
  const selected = labels[classification] ?? labels.insufficient_history;
  return {
    ...selected,
    detail: (wallet.walletIntelligence.classificationReason ?? "This saved report predates the evidence-gated wallet classification; no three-way conclusion can be inferred.")
      + " Sell/buy ratios and trading style are descriptive activity metrics, not standalone evidence of wrongdoing.",
  };
}
function formatUnixSeconds(value: string) {
  const timestamp = Number(value);
  return Number.isFinite(timestamp) && timestamp > 0 ? new Date(timestamp * 1000).toISOString() : "—";
}

export default function InvestigationConsole({ initialMint = "" }: { initialMint?: string }) {
  const [mint, setMint] = useState(initialMint);
  const [resumeMint, setResumeMint] = useState<string | null>(null);
  const [resumeCaseId, setResumeCaseId] = useState<string | null>(null);
  const [resuming, setResuming] = useState(false);
  const resumeStarted = useRef(false);
  const chartRange = "30D" as const;
  const [activeTab, setActiveTab] = useState<"token" | "wallet" | "cases">("token");
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState(0);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Investigation | null>(null);
  const [holderSelection, setHolderSelection] = useState<{ investigationId: string | null; index: number }>({ investigationId: null, index: 0 });
  const selectedHolderIndex = holderSelection.investigationId === result?.investigationId ? holderSelection.index : 0;
  const setSelectedHolderIndex = (next: number | ((current: number) => number)) => {
    setHolderSelection((current) => {
      const currentIndex = current.investigationId === result?.investigationId ? current.index : 0;
      return { investigationId: result?.investigationId ?? null, index: typeof next === "function" ? next(currentIndex) : next };
    });
  };
  const holderTouchStart = useRef<number | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [walletAddress, setWalletAddress] = useState("");
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState("");
  const [walletResult, setWalletResult] = useState<WalletInvestigation | null>(null);
  const [solrpdsMatches, setSolrpdsMatches] = useState<SolrpdsMatch[]>([]);
  const [solrpdsLoading, setSolrpdsLoading] = useState(false);
  const [solrpdsError, setSolrpdsError] = useState("");
  const [pumpFunHistory, setPumpFunHistory] = useState<PumpFunHistoryResult | null>(null);
  const [pumpFunHistoryLoading, setPumpFunHistoryLoading] = useState(false);
  const [pumpFunHistoryError, setPumpFunHistoryError] = useState("");
  const [walletGraph, setWalletGraph] = useState<WalletGraph | null>(null);
  const [walletGraphLoading, setWalletGraphLoading] = useState(false);
  const [walletGraphError, setWalletGraphError] = useState("");
  const tabScrollPositions = useRef<Record<string, number>>({});
  const switchTab = useCallback((nextTab: "token" | "wallet" | "cases") => {
    tabScrollPositions.current[activeTab] = window.scrollY;
    setActiveTab(nextTab);
  }, [activeTab]);
  const [secondaryMarket, setSecondaryMarket] = useState<DexScreenerMarketSnapshot | null>(null);
  const [secondaryMarketLoading, setSecondaryMarketLoading] = useState(false);
  const [secondaryMarketError, setSecondaryMarketError] = useState("");
  const [secondaryMarketChecked, setSecondaryMarketChecked] = useState(false);
  const [tokenHistory, setTokenHistory] = useState<TokenHistory | null>(null);
  const [tokenHistoryLoading, setTokenHistoryLoading] = useState(false);
  const [exportingCaseId, setExportingCaseId] = useState<string | null>(null);
  const [exportError, setExportError] = useState("");
  const [exportingReportId, setExportingReportId] = useState<string | null>(null);
  const [reportExportError, setReportExportError] = useState("");
  const [v2Available, setV2Available] = useState(false);
  const [coinGeckoReady, setCoinGeckoReady] = useState(false);
  const [coinGeckoKeylessReady, setCoinGeckoKeylessReady] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [healthChecked, setHealthChecked] = useState(false);
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    const savePosition = () => { tabScrollPositions.current[activeTab] = window.scrollY; };
    window.addEventListener("scroll", savePosition, { passive: true });
    return () => window.removeEventListener("scroll", savePosition);
  }, [activeTab]);

  useLayoutEffect(() => {
    window.scrollTo(0, tabScrollPositions.current[activeTab] ?? 0);
  }, [activeTab]);

  useEffect(() => {
    const addresses = walletResult?.walletIntelligence.observedTokenAddresses ?? [];
    if (!walletResult || addresses.length === 0) return;
    let cancelled = false;
    const uniqueAddresses = [...new Set(addresses)];
    const shardIds = [...new Set(uniqueAddresses.map(solrpdsShardForMint))];
    Promise.resolve().then(() => {
      if (cancelled) return [];
      setSolrpdsLoading(true);
      setSolrpdsError("");
      return Promise.all(shardIds.map(async (shardId) => {
        const response = await fetch(`/data/solrpds/${String(shardId).padStart(2, "0")}.json`, { cache: "force-cache" });
        if (!response.ok) throw new Error(`Historical dataset shard ${shardId} returned HTTP ${response.status}.`);
        return await response.json() as SolrpdsShard;
      }));
    }).then((shards) => {
      if (cancelled) return;
      const records = new Map<string, SolrpdsTokenRecord>();
      for (const shard of shards) {
        for (const [mint, record] of Object.entries(shard.tokens ?? {})) records.set(mint, record);
      }
      const matches = uniqueAddresses.flatMap((mint) => {
        const record = records.get(mint);
        return record ? [{ mint, record }] : [];
      }).sort((a, b) =>
        (b.record.inactivityShare ?? 0) - (a.record.inactivityShare ?? 0) ||
        b.record.inactivePoolCount - a.record.inactivePoolCount
      );
      setSolrpdsMatches(matches);
    }).catch((error) => {
      if (!cancelled) {
        setSolrpdsMatches([]);
        setSolrpdsError(error instanceof Error ? error.message : "Historical token index could not be loaded.");
      }
    }).finally(() => {
      if (!cancelled) setSolrpdsLoading(false);
    });
    return () => { cancelled = true; };
  }, [walletResult]);

  const tokenDataReady = coinGeckoReady || coinGeckoKeylessReady;
  const hasObservedTokens = (walletResult?.walletIntelligence.observedTokenAddresses.length ?? 0) > 0;
  const visibleSolrpdsMatches = solrpdsMatches.filter(({ mint }) =>
    walletResult?.walletIntelligence.observedTokenAddresses.includes(mint) ?? false,
  );
  const walletEvidenceTimeline = [
    ...(walletResult?.walletIntelligence.signals ?? []).flatMap((signal) => signal.evidence.flatMap((entry) => {
      const tokenLabel = shorten(entry.tokenAddress);
      const sampleCounts = entry.buys + " buys / " + entry.sells + " sells";
      return [
        ...(entry.firstBuyAt ? [{ at: entry.firstBuyAt, kind: "First observed buy", title: signal.label + " · " + tokenLabel, detail: sampleCounts + " in the returned sample." }] : []),
        ...(entry.firstSellAt ? [{ at: entry.firstSellAt, kind: "First observed sell after buy", title: signal.label + " · " + tokenLabel, detail: "First observed buy-to-sell interval " + (entry.firstBuyToSellMinutes == null ? "unknown" : entry.firstBuyToSellMinutes + " minutes") + "; not a lot-matched holding period." }] : []),
      ];
    })),
    ...(walletResult?.walletIntelligence.registryMatches ?? []).map((match) => ({ at: match.observedAt, kind: "Public-record match", title: match.sourceName, detail: match.pattern })),
    ...(walletResult?.walletIntelligence.sanctionsMatches ?? []).map((match) => ({ at: walletResult?.walletIntelligence.sanctionsSnapshotDate ?? "", kind: "Dated sanctions-list check", title: match.entityName, detail: match.sanctionsProgram + " · separate compliance warning" })),
    ...visibleSolrpdsMatches.flatMap(({ mint, record }) => record.evidence.lastPoolActivityAt ? [{ at: record.evidence.lastPoolActivityAt, kind: "Past trading-pool activity", title: shorten(mint), detail: record.inactivePoolCount + " of " + record.observedPoolCount + " observed pools inactive in the historical dataset" }] : []),
  ].filter((item) => item.at && !Number.isNaN(Date.parse(item.at))).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const tokenEvidenceTimeline = (result?.evidence ?? []).filter((item) => item.sourceObservedAt && !Number.isNaN(Date.parse(item.sourceObservedAt))).sort((a, b) => Date.parse(a.sourceObservedAt!) - Date.parse(b.sourceObservedAt!));
  const tradeEndpointUnavailable = result?.provider?.unavailableEndpoints.find((item) => item.endpoint.includes("/trades")) ?? null;
  const chartCandles = useMemo(() => {
    const candles = result?.marketHistory?.candles ?? [];
    // CoinGecko OHLCV timestamps are Unix seconds, not milliseconds.
    const latestTimestamp = candles[candles.length - 1]?.timestamp ?? 0;
    const cutoff = latestTimestamp - 30 * 86_400;
    return candles.filter((candle) => candle.timestamp >= cutoff);
  }, [result]);
  const chartDirection = chartCandles.length > 1 && chartCandles[chartCandles.length - 1].close >= chartCandles[0].close ? "up" : "down";
  const tokenRelatedWallets = useMemo(() => {
    const addresses = new Map<string, { risk: boolean; positive: boolean; neutral: boolean }>();
    for (const item of result?.evidence ?? []) {
      const address = item.relatedEntityAddress;
      if (!address || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) continue;
      const current = addresses.get(address) ?? { risk: false, positive: false, neutral: false };
      const eligible = item.evidenceClass === "observed" || item.evidenceClass === "derived";
      const sampleAnnotation = item.evidenceClass === "annotation";
      if ((eligible || sampleAnnotation) && item.polarity === "risk") current.risk = true;
      if ((eligible || sampleAnnotation) && item.polarity === "reassuring") current.positive = true;
      if ((eligible || sampleAnnotation) && item.polarity === "neutral") current.neutral = true;
      addresses.set(address, current);
    }
    return Array.from(addresses, ([address, evidence]) => ({
      address,
      classification: evidence.risk ? "questionable" as const : evidence.positive ? "positive" as const : evidence.neutral ? "neutral" as const : "unknown" as const,
      status: evidence.risk ? "RISK-RELATED EVIDENCE" : evidence.positive ? "REASSURING EVIDENCE" : evidence.neutral ? "CONTEXT ONLY" : "NO CLASSIFICATION",
      statusClass: evidence.risk ? "danger" : evidence.positive ? "positive" : evidence.neutral ? "neutral" : "warning",
    }));
  }, [result]);
  const linkedWalletSummary = useMemo(() => summarizeLinkedWallets(tokenRelatedWallets), [tokenRelatedWallets]);
  const topHolderRecords = useMemo(() => sortTokenHolders(result?.top_holders ?? []), [result?.top_holders]);
  const selectedHolder = topHolderRecords[Math.min(selectedHolderIndex, Math.max(0, topHolderRecords.length - 1))];
  const walletProfile = walletResult ? walletBehaviorProfile(walletResult) : null;
  const chartPath = useMemo(() => {
    if (chartCandles.length < 2) return "";
    const values = chartCandles.map((candle) => candle.close);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    return values.map((value, index) => {
      const x = 18 + (index / (values.length - 1)) * 684;
      const y = 188 - ((value - min) / span) * 164;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");
  }, [chartCandles]);

  const request = useCallback(async (path: string, init: RequestInit = {}) => {
    const response = await fetch(path, {
      ...init,
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...init.headers },
      cache: "no-store",
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = typeof payload.error === "string" ? payload.error : payload.error?.message;
      throw new Error(message ?? "The investigation request failed.");
    }
    return payload;
  }, []);

  const loadTokenHistory = useCallback(async (address: string) => {
    if (!v2Available) {
      setTokenHistory(null);
      return;
    }
    setTokenHistoryLoading(true);
    try {
      const data = await request(`/api/v2/history/token/${encodeURIComponent(address)}`);
      setTokenHistory(data.result as TokenHistory);
    } catch {
      setTokenHistory(null);
    } finally {
      setTokenHistoryLoading(false);
    }
  }, [v2Available, request]);

  const loadHistory = useCallback(async () => {
    if (!sessionReady || !healthChecked) return;
    setHistoryLoading(true);
    try {
      const data = await request(v2Available ? "/api/v2/history" : "/api/history");
      setHistory(normalizeHistory(data, v2Available));
    } catch { setHistory([]); }
    finally { setHistoryLoading(false); }
  }, [request, v2Available, sessionReady, healthChecked]);

  useEffect(() => {
    let active = true;
    request("/api/v2/session", { method: "POST" })
      .then(() => { if (active) setSessionReady(true); })
      .catch((error: unknown) => {
        if (active) {
          setSessionError(error instanceof Error && error.message
            ? error.message
            : "A secure browser session could not be established. Refresh the page or try again later.");
          setHistoryLoading(false);
        }
      });
    return () => { active = false; };
  }, [request]);

  useEffect(() => {
    if (!sessionReady) return;
    let active = true;
    request("/api/v2/health")
      .then((data) => {
        if (active) {
          setV2Available(data.databaseReachable === true);
          setCoinGeckoReady(data.coinGeckoConfigured === true);
          setCoinGeckoKeylessReady(data.coinGeckoKeylessAvailable === true && data.coinGeckoMode === "keyless");
          setHealthChecked(true);
        }
      })
      .catch(() => { if (active) { setV2Available(false); setHealthChecked(true); } });
    return () => { active = false; };
  }, [request, sessionReady]);

  useEffect(() => {
    if (!sessionReady || !healthChecked) return;
    let active = true;
    request(v2Available ? "/api/v2/history" : "/api/history")
      .then((data) => { if (active) setHistory(normalizeHistory(data, v2Available)); })
      .catch(() => { if (active) setHistory([]); })
      .finally(() => { if (active) setHistoryLoading(false); });
    return () => { active = false; };
  }, [request, v2Available, sessionReady, healthChecked]);

  const loadSecondaryMarket = useCallback(async (tokenAddress: string) => {
    setSecondaryMarket(null);
    setSecondaryMarketError("");
    setSecondaryMarketChecked(false);
    setSecondaryMarketLoading(true);
    try {
      const data = await request(`/api/v2/market-snapshot/${encodeURIComponent(tokenAddress)}`);
      setSecondaryMarket(data.result as DexScreenerMarketSnapshot | null);
    } catch (cause) {
      setSecondaryMarketError(cause instanceof Error ? cause.message : "Additional market information could not be loaded.");
    } finally {
      setSecondaryMarketLoading(false);
      setSecondaryMarketChecked(true);
    }
  }, [request]);

  const runTokenInvestigation = useCallback(async (addressInput: string) => {
    const address = addressInput.trim();
    switchTab("token");
    setMint(address);
    setError("");
    setResult(null);
    setWalletResult(null);
    setTokenHistory(null);
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) {
      setError("Enter a valid Solana token address (32–44 base58 characters).");
      return;
    }
    try {
      window.localStorage.setItem("rogue-police.pending-token-investigation", JSON.stringify({ mint: address, startedAt: Date.now() }));
    } catch {
      // Investigation can still proceed when browser storage is unavailable.
    }
    setLoadingStage(0);
    setLoading(true);
    try {
      setLoadingStage(1);
      const data = await request(
        v2Available ? "/api/v2/investigations/token" : "/api/scan",
        {
          method: "POST",
          body: JSON.stringify(v2Available ? { mint: address } : { token_address: address }),
        },
      );
      setLoadingStage(2);
      const tokenResult = data.result as V2TokenResult;
      if (v2Available && tokenResult.investigationId) {
        try {
          const pending = JSON.parse(window.localStorage.getItem("rogue-police.pending-token-investigation") ?? "null") as Record<string, unknown> | null;
          if (pending?.mint === address) window.localStorage.setItem("rogue-police.pending-token-investigation", JSON.stringify({ ...pending, investigationId: tokenResult.investigationId }));
        } catch {
          // The response still contains the saved investigation if storage is unavailable.
        }
      }
      setResult(v2Available ? v2Display(tokenResult) : data.result);
      if (v2Available) {
        void loadSecondaryMarket(address);
        if (tokenResult.investigationId) {
          setLoadingStage(3);
          try {
            const saved = await request("/api/v2/investigations/" + encodeURIComponent(tokenResult.investigationId));
            const caseFile = saved.result as V2Case;
            if (caseFile.subject.entity_type === "token") {
              setResult(v2CaseDisplay(caseFile));
            }
          } catch {
            // Keep the immediate investigation summary if saved-case details cannot be reopened.
          }
        }
        setLoadingStage(3);
        await loadTokenHistory(address);
      }
      await loadHistory();
      setLoadingStage(4);
      try {
        const pending = JSON.parse(window.localStorage.getItem("rogue-police.pending-token-investigation") ?? "null") as { mint?: string } | null;
        if (pending?.mint === address) window.localStorage.removeItem("rogue-police.pending-token-investigation");
      } catch {
        // Ignore unavailable or malformed browser storage.
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Investigation failed.");
    } finally { setLoading(false); setLoadingStage(0); setResuming(false); }
  }, [switchTab, request, v2Available, loadHistory, loadSecondaryMarket, loadTokenHistory]);

  async function investigate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runTokenInvestigation(mint);
  }

  useEffect(() => {
    try {
      const pending = JSON.parse(window.localStorage.getItem("rogue-police.pending-token-investigation") ?? "null") as { mint?: string; startedAt?: number; investigationId?: string } | null;
      if (pending?.mint && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(pending.mint) &&
          typeof pending.startedAt === "number" && Date.now() - pending.startedAt < 30 * 60 * 1000) {
        queueMicrotask(() => {
          setMint(pending.mint!);
          setResumeMint(pending.mint!);
          setResumeCaseId(typeof pending.investigationId === "string" ? pending.investigationId : null);
        });
      } else if (pending) {
        window.localStorage.removeItem("rogue-police.pending-token-investigation");
      }
    } catch {
      // Storage can be disabled in privacy or low-data browser modes.
    }
  }, []);

  useEffect(() => {
    if (!resumeMint || !sessionReady || !healthChecked || loading || resumeStarted.current) return;
    resumeStarted.current = true;
    queueMicrotask(() => {
      setResuming(true);
      setResumeMint(null);
      if (resumeCaseId && v2Available) {
        void (async () => {
          setLoading(true);
          try {
            const saved = await request("/api/v2/investigations/" + encodeURIComponent(resumeCaseId));
            const caseFile = saved.result as V2Case;
            if (caseFile.subject.entity_type === "token") {
              setResult(v2CaseDisplay(caseFile));
              setMint(resumeMint);
              switchTab("token");
              void loadSecondaryMarket(resumeMint);
              await loadTokenHistory(resumeMint);
              await loadHistory();
              window.localStorage.removeItem("rogue-police.pending-token-investigation");
              setLoading(false);
              setResuming(false);
              return;
            }
          } catch {
            // If the saved case cannot be reopened, rerun the mint below.
          }
          await runTokenInvestigation(resumeMint);
        })();
      } else {
        void runTokenInvestigation(resumeMint);
      }
    });
  }, [resumeMint, resumeCaseId, sessionReady, healthChecked, loading, runTokenInvestigation, v2Available, request, switchTab, loadSecondaryMarket, loadTokenHistory, loadHistory]);

  const loadWallet = useCallback(async (addressInput: string) => {
    setActiveTab("wallet");
    const address = addressInput.trim();
    setWalletAddress(address);
    setWalletError("");
    setWalletResult(null);
    setPumpFunHistory(null);
    setPumpFunHistoryError("");
    setPumpFunHistoryLoading(false);
    setWalletGraph(null);
    setWalletGraphError("");
    setWalletGraphLoading(false);
    setTokenHistory(null);
    setResult(null);
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) {
      setWalletError("Enter a valid Solana wallet address (32–44 base58 characters).");
      return;
    }
    setWalletLoading(true);
    // Add the independent Pump.fun creator/funding-history source to every
    // wallet trace; failure here must not block the primary wallet report.
    setPumpFunHistoryLoading(true);
    void request("/api/v2/wallet-history/pumpfun", {
      method: "POST",
      body: JSON.stringify({ address }),
    }).then((data) => {
      setPumpFunHistory(data.result as PumpFunHistoryResult);
    }).catch((cause) => {
      setPumpFunHistoryError(cause instanceof Error ? cause.message : "Pump.fun history lookup failed.");
    }).finally(() => {
      setPumpFunHistoryLoading(false);
    });
    setWalletGraphLoading(true);
    void request(`/api/v2/graph/wallet/${encodeURIComponent(address)}`)
      .then((data) => setWalletGraph(data.result as WalletGraph))
      .catch((cause) => setWalletGraphError(cause instanceof Error ? cause.message : "On-chain transfer history could not be loaded."))
      .finally(() => setWalletGraphLoading(false));
    try {
      const data = await request(v2Available ? "/api/v2/investigations/wallet" : "/api/wallet-investigation", {
        method: "POST",
        body: JSON.stringify({ address }),
      });
      setWalletResult(data.result);
    } catch (cause) {
      setWalletError(cause instanceof Error ? cause.message : "Wallet investigation failed.");
    } finally {
      setWalletLoading(false);
    }
  }, [request, v2Available]);

  const checkPumpFunHistory = useCallback(async (addressInput?: string) => {
    const address = (addressInput ?? walletResult?.wallet.address ?? walletAddress).trim();
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) {
      setPumpFunHistoryError("Enter a valid Solana wallet address (32–44 base58 characters).");
      return;
    }
    setPumpFunHistoryLoading(true);
    setPumpFunHistoryError("");
    setPumpFunHistory(null);
    try {
      const data = await request("/api/v2/wallet-history/pumpfun", {
        method: "POST",
        body: JSON.stringify({ address }),
      });
      setPumpFunHistory(data.result as PumpFunHistoryResult);
    } catch (cause) {
      setPumpFunHistoryError(cause instanceof Error ? cause.message : "Pump.fun history lookup failed.");
    } finally {
      setPumpFunHistoryLoading(false);
    }
  }, [walletResult, walletAddress, request]);

  async function investigateWallet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await loadWallet(walletAddress);
  }

  const traceWallet = useCallback((address: string) => {
    void loadWallet(address);
  }, [loadWallet]);

  async function openHistory(id: string) {
    setError("");
    setLoading(true);
    try {
      if (v2Available) {
        const data = await request("/api/v2/investigations/" + encodeURIComponent(id));
        const caseFile = data.result as V2Case;
        if (caseFile.subject.entity_type === "wallet") {
          const mapped = v2WalletCaseDisplay(caseFile);
          setWalletResult(mapped);
          setPumpFunHistory(null);
          setPumpFunHistoryError("");
          setWalletGraph(null);
          setWalletGraphError("");
          setWalletGraphLoading(false);
          setPumpFunHistoryLoading(false);
          setWalletAddress(mapped.wallet.address);
          setActiveTab("wallet");
          setResult(null);
          setTokenHistory(null);
        } else {
          const mapped = v2CaseDisplay(caseFile);
          setResult(mapped);
          setMint(mapped.token.address);
          setActiveTab("token");
          void loadSecondaryMarket(mapped.token.address);
          setWalletResult(null);
          await loadTokenHistory(mapped.token.address);
        }
      } else {
        const data = await request("/api/scan/" + encodeURIComponent(id));
        setResult(data.result);
        setActiveTab("token");
        setWalletResult(null);
        setTokenHistory(null);
        setMint(data.result.token.address);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load that investigation.");
    } finally { setLoading(false); }
  }

  async function exportCase(investigationId: string) {
    setExportError("");
    setExportingCaseId(investigationId);
    try {
      const response = await request("/api/v2/investigations/" + encodeURIComponent(investigationId));
      const caseFile = response.result as V2Case;
      const sparseTradeAnnotation = deriveSparseTradeAnnotation(caseFile);
      const exportEvidence = Array.isArray(caseFile.evidence) ? caseFile.evidence : [];
      const exportCase = sparseTradeAnnotation
        ? { ...caseFile, evidence: [...exportEvidence, sparseTradeAnnotation] }
        : caseFile;
      const payload = {
        schema: "rogue-police.case-export.v1",
        exportedAt: new Date().toISOString(),
        case: exportCase,
      };
      const canonical = JSON.stringify(payload);
      const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical));
      const sha256 = Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
      const exportDocument = {
        ...payload,
        integrity: {
          algorithm: "SHA-256",
          digest: sha256,
          scope: "SHA-256 covers the schema, exportedAt and case fields before the integrity object is added.",
        },
      };
      const blob = new Blob([JSON.stringify(exportDocument, null, 2)], { type: "application/json" });
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = `tokencasebook-case-${investigationId}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (cause) {
      setExportError(cause instanceof Error ? cause.message : "The investigation data file could not be prepared for download.");
    } finally {
      setExportingCaseId(null);
    }
  }

  async function exportEvidenceReport(investigationId: string) {
    setReportExportError("");
    setExportingReportId(investigationId);
    try {
      const response = await request("/api/v2/investigations/" + encodeURIComponent(investigationId));
      const caseFile = response.result as V2Case;
      const supplemental = {
        ...(walletResult?.investigationId === investigationId ? {
          wallet: walletResult.wallet,
          walletBehavioralDna: walletResult.behavioralDna,
          walletIntelligence: walletResult.walletIntelligence,
          historicalPoolMatches: visibleSolrpdsMatches,
          pumpFunHistory,
        } : {}),
        ...(result?.investigationId === investigationId ? {
          token: {
            activity: result.activity,
            marketHistory: result.marketHistory,
            walletCohortIntelligence: result.walletCohortIntelligence,
          },
          secondaryMarket,
        } : {}),
      };
      const report = buildEvidenceReportMarkdown({ ...caseFile, supplemental });
      const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(report));
      const sha256 = Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
      const document = report + "\n---\nIntegrity: SHA-256\nDigest: " + sha256 + "\nScope: digest covers the report content above this integrity footer.\n";
      const blob = new Blob([document], { type: "text/markdown;charset=utf-8" });
      const objectUrl = URL.createObjectURL(blob);
      const anchor = window.document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = "tokencasebook-evidence-report-" + investigationId + ".md";
      window.document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (cause) {
      setReportExportError(cause instanceof Error ? cause.message : "The report could not be prepared for download.");
    } finally {
      setExportingReportId(null);
    }
  }

  const verdictClass = useMemo(() => {
    if (!result) return "";
    if (result.verdict === "AVOID" || result.verdict === "HIGH RISK") return "danger";
    if (result.verdict === "CAUTION") return "danger";
    if (result.verdict === "LOWER RISK" || result.verdict === "HEALTHY") return "positive";
    return "neutral";
  }, [result]);
  return (
    <main className="console">
      <header className="topbar">        <Link className="wordmark" href="/">TOKEN<span>CASEBOOK</span></Link>
        <div className="top-meta"><span className="live-dot" /> SOLANA TOKEN & WALLET RESEARCH <span className="version">BETA</span></div>
      </header>

      {activeTab === "token" && !result && <section className="hero">
        <p className="eyebrow">CHECK A TOKEN. REVIEW THE ACTIVITY.</p>
        <h1>Look beyond the token.<br /><span>Follow the behaviour.</span></h1>
        <p className="intro">Check Solana tokens using market activity, the largest holders and wallet history. Every result explains what was found, how reliable it is and what information is missing.</p>
        <p className="attribution">Market and on-chain data powered by <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">CoinGecko API</a>.</p>
        {sessionError && <div className="error-banner" role="alert">{sessionError}</div>}
        {v2Available && coinGeckoKeylessReady && !coinGeckoReady && <div className="error-banner" role="status">Limited CoinGecko access is active. You can check basic token details, leading trading pools, recent trades and price history. You can run one check per minute. Checking the largest holders, a full 30-day trade history, changes in pool funds and full wallet history requires a CoinGecko access key. Missing information will be shown as unavailable, and results may be incomplete.</div>}
        {v2Available && !coinGeckoReady && !coinGeckoKeylessReady && <div className="error-banner" role="status">CoinGecko data is not available right now. Token checks cannot run until the data connection is restored.</div>}
        <form className="search-panel" onSubmit={investigate}>
          <label htmlFor="mint">TOKEN ADDRESS</label>
          <div className="search-row">
            <input id="mint" autoComplete="off" spellCheck={false} value={mint} onChange={(event) => setMint(event.target.value)} placeholder="Paste token address…" />
            <button type="submit" disabled={loading || !sessionReady || !healthChecked || (v2Available && !tokenDataReady)}>{loading ? "Checking…" : !sessionReady || !healthChecked ? "Connecting…" : "Check token"}</button>
          </div>
          <div className="form-foot"><span>CoinGecko primary market data</span><span>You do not need to connect a wallet</span><span>Review only — no wallet connection or transactions</span></div>
        </form>
        {error && <div className="error-banner" role="alert">{error}</div>}
      </section>}

      {activeTab === "wallet" && <section className="hero wallet-hero">
        {v2Available && <form className="search-panel wallet-search-panel" onSubmit={coinGeckoReady ? investigateWallet : (event) => { event.preventDefault(); void checkPumpFunHistory(walletAddress); }}>
          <label htmlFor="wallet-address">{coinGeckoReady ? "WALLET ACTIVITY" : "PUBLIC WALLET HISTORY"}</label>
          <div className="search-row">
            <input id="wallet-address" autoComplete="off" spellCheck={false} value={walletAddress} onChange={(event) => setWalletAddress(event.target.value)} placeholder="Paste any Solana wallet address…" />
            <button type="submit" disabled={coinGeckoReady ? walletLoading : pumpFunHistoryLoading || !sessionReady || !healthChecked}>{coinGeckoReady ? walletLoading ? "Checking…" : "Check wallet" : pumpFunHistoryLoading ? "CHECKING…" : "Check Pump.fun history"}</button>
          </div>
          {coinGeckoReady
            ? <div className="form-foot"><span>Balances · buys and sells · transfers · profit and loss</span><span>Main data source: CoinGecko</span><span>Checked separately from token activity</span></div>
            : <p className="muted">A CoinGecko access key is needed to see full wallet balances, transfers and trading history. Without it, you can still check public Pump.fun profiles, tokens launched by a wallet and the first wallet that sent SOL to it.</p>}
        </form>}
        {walletError && <div className="error-banner" role="alert">{walletError}</div>}
        {!coinGeckoReady && pumpFunHistoryError && <div className="error-banner" role="alert">{pumpFunHistoryError}</div>}
        {!coinGeckoReady && pumpFunHistoryLoading && <div className="loading-line"><span /> Checking public Pump.fun wallet and launch history…</div>}
        {!coinGeckoReady && pumpFunHistory && <article className="panel evidence-dossier">
          <div className="panel-heading"><h3>Public Pump.fun wallet history</h3><span>Data from the source · not proof of fraud</span></div>
          <div className="detail-row"><span>Wallet</span><b>{shorten(pumpFunHistory.walletProfile.address)}</b></div>
          <div className="detail-row"><span>Wallet profile status</span><b>{pumpFunHistory.walletProfile.status.replaceAll("_", " ")}</b></div>
          {pumpFunHistory.walletProfile.status === "available" && <div className="metric-grid two">
            <article className="metric-card"><p className="micro-label">ACTIVITY PATTERN</p><strong>{pumpFunHistory.walletProfile.walletClass ?? "Unclassified"}</strong><p>{pumpFunHistory.walletProfile.why ?? "The data source did not explain this label."}</p></article>
            <article className="metric-card"><p className="micro-label">NET SOL PROFIT / LOSS</p><strong>{pumpFunHistory.walletProfile.pnlSol == null ? "—" : pumpFunHistory.walletProfile.pnlSol.toFixed(2) + " SOL"}</strong><p>{pumpFunHistory.walletProfile.putInSol == null || pumpFunHistory.walletProfile.tookOutSol == null ? "Flow totals unavailable." : "In " + pumpFunHistory.walletProfile.putInSol.toFixed(2) + " SOL · out " + pumpFunHistory.walletProfile.tookOutSol.toFixed(2) + " SOL"}</p></article>
            <article className="metric-card"><p className="micro-label">TOKENS TRADED</p><strong>{pumpFunHistory.walletProfile.coins ?? "—"}</strong><p>{pumpFunHistory.walletProfile.firstSeen ? "First seen " + new Date(pumpFunHistory.walletProfile.firstSeen).toLocaleDateString() : "First-seen date unavailable."}</p></article>
            <article className="metric-card"><p className="micro-label">RECENT ACTIVITY</p><strong>{pumpFunHistory.walletProfile.recent?.tradesPerDay == null ? "—" : pumpFunHistory.walletProfile.recent.tradesPerDay.toFixed(1) + " / day"}</strong><p>{pumpFunHistory.walletProfile.recent ? "Typical time a token was held: " + (pumpFunHistory.walletProfile.recent.medianHoldSeconds == null ? "unavailable" : Math.round(pumpFunHistory.walletProfile.recent.medianHoldSeconds) + " sec") : "Recent activity sample unavailable."}</p></article>
          </div>}
          {pumpFunHistory.walletProfile.message && <p className="muted">{pumpFunHistory.walletProfile.message}</p>}
          <div className="detail-row"><span>Tokens launched by this wallet</span><b>{pumpFunHistory.deployerHistory.status.replaceAll("_", " ")}</b></div>
          {pumpFunHistory.deployerHistory.record && <div className="metric-grid two">
            <article className="metric-card"><p className="micro-label">LAUNCHES</p><strong>{pumpFunHistory.deployerHistory.record.launches}</strong><p>Total tokens launched, according to public Pump.fun data.</p></article>
            <article className="metric-card"><p className="micro-label">TOKENS MOVED TO A TRADING POOL</p><strong>{pumpFunHistory.deployerHistory.record.graduations}</strong><p>{pumpFunHistory.deployerHistory.record.graduationRate == null ? "This rate is unavailable." : (pumpFunHistory.deployerHistory.record.graduationRate * 100).toFixed(1) + "% reported by Pump.fun"}</p></article>
          </div>}
          <div className="detail-row"><span>First SOL funding trail</span><b>{pumpFunHistory.fundingWalk.status.replaceAll("_", " ")}</b></div>
          {pumpFunHistory.fundingWalk.answer && <p className="muted">{pumpFunHistory.fundingWalk.answer}</p>}
          {pumpFunHistory.fundingWalk.hops.length > 0 && <p className="muted">{pumpFunHistory.fundingWalk.hops.length} funding step(s) found. Shared-funder and signature details are retained in the full case view when available.</p>}
          <p className="muted">Source: <a href="https://pumpdata.fun/pump-fun-api" target="_blank" rel="noreferrer">pumpdata.fun public Pump.fun API</a>. These labels describe recorded activity. They do not show intent or prove that a wallet took part in a scam. Some data may be missing.</p>
        </article>}
        {walletLoading && <div className="loading-line"><span /> Capturing CoinGecko wallet observations…</div>}
      </section>}

      {activeTab === "wallet" && result?.api_version === "v2" && <section className="results linked-wallet-results" aria-live="polite">
        <div className="section-heading"><div><p className="eyebrow">TOKEN LINKS / {shorten(result.token.address)}</p><h2>Linked wallet addresses</h2></div><span className="coverage-tag">{tokenRelatedWallets.length} addresses found</span></div>
        <article className={"panel linked-wallet-summary " + linkedWalletSummary.tone}>
          <div><p className="micro-label">LINKED WALLET OVERVIEW</p><h3>{linkedWalletSummary.tone === "danger" ? "Most classified addresses carry risk-related evidence" : linkedWalletSummary.tone === "positive" ? "Most classified addresses carry reassuring evidence" : "No clear majority among classified addresses"}</h3><p className="muted">This summary reflects evidence attached to linked addresses. It does not prove common ownership, intent or wrongdoing. Unclassified addresses are shown separately.</p></div>
          <div className="linked-wallet-counts">
            <div><strong>{linkedWalletSummary.questionable}</strong><span>Risk-related evidence</span><small>{linkedWalletSummary.total ? Math.round(linkedWalletSummary.questionable / linkedWalletSummary.total * 100) : 0}% of all</small></div>
            <div><strong>{linkedWalletSummary.neutral}</strong><span>Neutral</span><small>{linkedWalletSummary.total ? Math.round(linkedWalletSummary.neutral / linkedWalletSummary.total * 100) : 0}% of all</small></div>
            <div><strong>{linkedWalletSummary.positive}</strong><span>Reassuring evidence</span><small>{linkedWalletSummary.total ? Math.round(linkedWalletSummary.positive / linkedWalletSummary.total * 100) : 0}% of all</small></div>
            <div><strong>{linkedWalletSummary.unknown}</strong><span>Unclassified</span><small>{linkedWalletSummary.total ? Math.round(linkedWalletSummary.unknown / linkedWalletSummary.total * 100) : 0}% of all</small></div>
          </div>
          <p className="muted linked-wallet-rule">Colour summarises the polarity of evidence attached to these addresses in this token case. It is not an independent wallet-history verdict. Each address must be investigated separately in Trace before drawing a wallet-level conclusion.</p>
        </article>
        <article className="panel evidence-panel"><div className="panel-heading"><h3>Addresses linked by the available evidence</h3><span>{tokenRelatedWallets.length} found</span></div>
          {tokenRelatedWallets.length ? tokenRelatedWallets.map((wallet, index) => <div className="wallet-item" key={wallet.address}><div className="wallet-address-row"><div className="wallet-address-meta"><small>ADDRESS {String(index + 1).padStart(2, "0")}</small><code>{wallet.address}</code></div><span className={"wallet-status " + wallet.statusClass}>{wallet.status}</span><button type="button" className="refresh-button trace-wallet-button" onClick={() => { setWalletAddress(wallet.address); setWalletError(""); void traceWallet(wallet.address); }} disabled={walletLoading}>Check wallet</button></div></div>) : <p className="muted">No linked wallet addresses were found in the available token evidence.</p>}
        </article>
      </section>}

      {loading && activeTab === "token" && <section className="investigation-loading" role="status" aria-live="polite">
        <div className="loading-brand">TOKEN<span>CASEBOOK</span></div>
        <p className="eyebrow">CHECKING TOKEN DATA</p><h2>Reviewing token activity</h2>
        <div className="loading-sweep" aria-hidden="true"><span /></div><p className="loading-subtitle">Collecting and checking available information for this token.</p>
        {resuming && <p className="loading-subtitle">Resuming the saved token check after the browser was interrupted.</p>}
        <ol className="loading-steps">
          {["Check the token address and connect securely to the data service","Collect market prices, liquidity, holder and trading data","Review the findings, missing data and possible risks","Save the investigation and prepare the report"].map((label, index) => <li key={label} aria-current={loadingStage === index ? "step" : undefined} className={loadingStage > index ? "complete" : loadingStage === index ? "current" : "pending"}><span className="step-mark">{loadingStage > index ? "✓" : String(index + 1).padStart(2, "0")}</span><span>{label}</span></li>)}
        </ol>
      </section>}

      {activeTab === "wallet" && walletResult && <section className="results" aria-live="polite">
        <div className="section-heading"><div><p className="eyebrow">WALLET REPORT / {walletResult.investigationId}</p><h2>Wallet activity</h2></div><div className="header-actions"><span className="coverage-tag">{walletResult.provider.successfulEndpoints.length}/4 data checks responded</span><button type="button" className="refresh-button" disabled={exportingCaseId === walletResult.investigationId} onClick={() => void exportCase(walletResult.investigationId)}>{exportingCaseId === walletResult.investigationId ? "Preparing download…" : "Download data file"}</button><button type="button" className="refresh-button" disabled={exportingReportId === walletResult.investigationId} onClick={() => void exportEvidenceReport(walletResult.investigationId)}>{exportingReportId === walletResult.investigationId ? "Preparing report…" : "Download report"}</button></div></div>
        {exportError && <p className="error-banner">{exportError}</p>}
        {reportExportError && <p className="error-banner" role="alert">{reportExportError}</p>}
        <article className="asset-card">
          <div><p className="micro-label">WALLET BEING CHECKED</p><h3>Solana wallet</h3><p className="address">{walletResult.wallet.address}</p></div>
          <div className="asset-price"><strong className={walletProfile?.tone ?? "neutral"}>{walletProfile?.label ?? "NOT ENOUGH DATA"}</strong><span>{walletProfile?.detail ?? "No wallet activity data was available."} This is a summary of the activity we found. It does not prove the wallet is safe or unsafe.</span></div>
        </article>
        <article className="panel evidence-dossier">
          <div className="panel-heading"><h3>Investigation report</h3><span>Observed facts, separate from possible explanations</span></div>
          <div className="dossier-summary-grid">
            <div className="dossier-summary-item"><span>Observed sample</span><strong>{walletResult.wallet.observedTradeCount} trades · {walletResult.wallet.observedTransferCount} transfers</strong><small>Requested {walletResult.provider.activityWindowDays}-day period</small></div>
            <div className="dossier-summary-item"><span>Patterns to review</span><strong>{walletResult.walletIntelligence.signals.length}</strong><small>Rule-based patterns; not a fraud verdict</small></div>
            <div className="dossier-summary-item"><span>Other records found</span><strong>{walletResult.walletIntelligence.registryMatches.length + walletResult.walletIntelligence.sanctionsMatches.length + visibleSolrpdsMatches.length}</strong><small>Public records, dated sanctions-list checks and past trading-pool records</small></div>
          </div>
          <div className="dossier-columns">
            <div><h4>What the data shows</h4><p>{walletResult.wallet.balanceAssetCount} balance assets; {walletResult.behavioralDna.sample.tradeCount} returned trades; {walletResult.behavioralDna.sample.transferCount} returned transfers. Trades with price information: {walletResult.behavioralDna.pricedTradeCoverage == null ? "not recorded" : Math.round(walletResult.behavioralDna.pricedTradeCoverage * 100) + "%"}. Were all result pages retrieved? {walletResult.behavioralDna.sample.paginationComplete ? "complete within returned responses" : "partial or unknown"}.</p></div>
            <div><h4>What may need a closer look</h4>{walletResult.walletIntelligence.signals.length ? walletResult.walletIntelligence.signals.map((signal) => <p key={signal.id}><b>{signal.label}:</b> {signal.summary}</p>) : <p>No preset wallet pattern crossed its review threshold in the records checked. This does not prove the wallet is safe.</p>}</div>
          </div>
          <div className="dossier-timeline-block">
            <h4>Timeline of recorded activity</h4>
            {walletEvidenceTimeline.length ? <ol className="dossier-timeline">{walletEvidenceTimeline.map((item, index) => <li key={item.kind + item.at + index}><time>{new Date(item.at).toLocaleString(undefined, { timeZone: "UTC" })} UTC</time><strong>{item.title}</strong><span>{item.kind}</span><p>{item.detail}</p></li>)}</ol> : <p className="muted">No dated public-record, sanctions-list, activity-pattern or past trading-pool records were found for this wallet in the records checked. This is not a full transaction history.</p>}
          </div>
          <p className="dossier-footnote">Details about data sources and missing information appear below and in the downloaded report. Chronology includes first recorded dates for qualifying behaviour signals, not complete chain history or time each individual purchase was held. Historical token exposure does not attribute responsibility to the wallet; sanctions evidence is a separate dated compliance signal.</p>
        </article>
        {walletResult.wallet.tradedTokens.length > 0 && <article className="panel evidence-panel traded-token-panel">
          <div className="panel-heading"><h3>Tokens traded in this sample</h3><span>{walletResult.wallet.tradedTokens.length} distinct tokens · {walletResult.provider.activityWindowDays}-day window</span></div>
          <p className="muted">Token addresses and trade counts returned by CoinGecko. Values are shown only where the provider supplied USD pricing; this is not a complete lifetime trading history.</p>
          {walletResult.wallet.tradedTokens.map((token, index) => <div className="wallet-item traded-token-row" key={token.address}>
            <div className="wallet-address-meta"><small>TOKEN {String(index + 1).padStart(2, "0")}</small><a href={`https://solscan.io/token/${token.address}`} target="_blank" rel="noreferrer"><code>{token.address}</code></a><small>{token.tradeCount} trades · {token.buyCount} buys · {token.sellCount} sells · {token.volumeUsd == null ? "USD value unavailable" : money(token.volumeUsd)} · last seen {token.lastSeen ? new Date(token.lastSeen).toLocaleDateString() : "date unavailable"}</small></div>
          </div>)}
        </article>}
        <div className="metric-grid">
          <article className="metric-card"><p className="micro-label">TOKENS HELD</p><strong>{walletResult.wallet.balanceAssetCount}</strong><p>Tokens listed in the latest wallet balance check.</p></article>
          <article className="metric-card"><p className="micro-label">TRADES FOUND</p><strong>{walletResult.wallet.observedTradeCount}</strong><p>Trades found in the requested {walletResult.provider.activityWindowDays}-day window.</p></article>
          <article className="metric-card"><p className="micro-label">TRANSFERS FOUND</p><strong>{walletResult.wallet.observedTransferCount}</strong><p>Transfers found in the requested {walletResult.provider.activityWindowDays}-day window.</p></article>
        </div>
        <div className="section-heading"><span>ACTIVITY FOUND IN THE LAST 30 DAYS</span><span>ACTIVITY SUMMARY ONLY</span></div>
        <div className="metric-grid">
          <article className="metric-card"><p className="micro-label">BUY VALUE WITH PRICE DATA</p><strong>{money(walletResult.behavior.buyVolumeUsd)}</strong><p>{walletResult.behavior.buyVolumePricedCount == null ? "Price data was not returned for this case." : `${walletResult.behavior.buyVolumePricedCount} of ${walletResult.behavior.buyCount} buys had price information · ${Math.round((walletResult.behavior.buyVolumeCoverage ?? 0) * 100)}% of buys.`}</p></article>
          <article className="metric-card"><p className="micro-label">SELL VALUE WITH PRICE DATA</p><strong>{money(walletResult.behavior.sellVolumeUsd)}</strong><p>{walletResult.behavior.sellVolumePricedCount == null ? "Price data was not returned for this case." : `${walletResult.behavior.sellVolumePricedCount} of ${walletResult.behavior.sellCount} sales had price information · ${Math.round((walletResult.behavior.sellVolumeCoverage ?? 0) * 100)}% of sales.`}</p></article>
          <article className="metric-card"><p className="micro-label">NET VALUE SOLD</p><strong className={walletResult.behavior.netSellVolumeUsd == null ? "neutral" : walletResult.behavior.netSellVolumeUsd > 0 ? "danger" : walletResult.behavior.netSellVolumeUsd < 0 ? "positive" : "neutral"}>{money(walletResult.behavior.netSellVolumeUsd)}</strong><p>{walletResult.behavior.netSellVolumeUsd == null ? "Not calculated: complete buy and sell values with prices are unavailable." : walletResult.behavior.netSellVolumeUsd > 0 ? "More value with price information was sold than bought in the records checked." : walletResult.behavior.netSellVolumeUsd < 0 ? "More value with price information was bought than sold in the records checked." : "Buying and selling were balanced in the records that had price information."}</p></article>
          <article className="metric-card"><p className="micro-label">SELLING COMPARED WITH BUYING</p><strong className={sellPressureTone(walletResult.behavior.sellToBuyVolumeRatio, 1, 1.5)}>{walletResult.behavior.sellToBuyVolumeRatio == null ? "—" : walletResult.behavior.sellToBuyVolumeRatio.toFixed(2) + "×"}</strong><p>{walletResult.behavior.sellToBuyVolumeRatio == null ? "Unavailable when no priced buy volume was observed." : walletResult.behavior.sellToBuyVolumeRatio >= 1.5 ? "Selling is at least 1.5 times the value of buying in the records checked." : walletResult.behavior.sellToBuyVolumeRatio >= 1 ? "The value sold is at least as high as the value bought in the records checked." : "The value bought is higher than the value sold in the records checked."}</p></article>
        </div>
        <div className="metric-grid two">
          <article className="metric-card"><p className="micro-label">LARGEST SALE FOUND</p><strong>{money(walletResult.behavior.largestSellUsd)}</strong><p>Largest single sell in the retrieved window.</p></article>
          <article className="metric-card"><p className="micro-label">DAYS WITH TRADES</p><strong>{walletResult.behavior.activeTradeDays}</strong><p>Different days with trades in the records checked.</p></article>
          <article className="metric-card"><p className="micro-label">OTHER WALLETS IN TRANSFERS</p><strong>{walletResult.behavior.uniqueTransferCounterparties}</strong><p>Different wallet addresses involved in incoming or outgoing transfers. This does not prove common ownership.</p></article>
          <article className="metric-card"><p className="micro-label">TOKENS / TRADING POOLS</p><strong>{walletResult.behavior.uniqueTradedTokens} / {walletResult.behavior.uniquePools}</strong><p>Distinct target tokens and pools in returned trades.</p></article>
        </div>
        <div className="section-heading"><span>WALLET ACTIVITY PATTERNS</span><span>ACTIVITY PATTERNS · NOT PROOF OF WRONGDOING</span></div>
        <div className="metric-grid">
          <article className="metric-card"><p className="micro-label">TRADING PATTERN</p><strong>{walletResult.behavioralDna.activityStyle}</strong><p>Based on the number of buys and sells found.</p></article>
          <article className="metric-card"><p className="micro-label">AVERAGE TRADES PER ACTIVE DAY</p><strong>{walletResult.behavioralDna.tradeIntensityPerActiveDay ?? "—"}</strong><p>{walletResult.behavioralDna.sample.activeTradeDays} days with trading activity.</p></article>
          <article className="metric-card"><p className="micro-label">SHARE OF TRADING VALUE FROM SALES</p><strong className={sellPressureTone(walletResult.behavioralDna.sellVolumeShare, 0.45, 0.65)}>{walletResult.behavioralDna.sellVolumeShare == null ? "—" : Math.round(walletResult.behavioralDna.sellVolumeShare * 100) + "%"}</strong><p>{walletResult.behavioralDna.sellVolumeShare == null ? "Not calculated: price information for buys and sells is unavailable." : walletResult.behavioralDna.sellVolumeShare >= 0.65 ? "More selling than buying by value in the trades with price information." : walletResult.behavioralDna.sellVolumeShare >= 0.45 ? "A mix of buying and selling in the records checked." : "More buying than selling by value in the trades with price information."}</p></article>
          <article className="metric-card"><p className="micro-label">SHARE FROM THE LARGEST SALE</p><strong className={sellPressureTone(walletResult.behavioralDna.largestSellShare, 0.25, 0.5)}>{walletResult.behavioralDna.largestSellShare == null ? "—" : Math.round(walletResult.behavioralDna.largestSellShare * 100) + "%"}</strong><p>{walletResult.behavioralDna.largestSellShare == null ? "Not assessed: priced sell volume unavailable." : walletResult.behavioralDna.largestSellShare >= 0.5 ? "One sell accounts for at least half of priced selling." : walletResult.behavioralDna.largestSellShare >= 0.25 ? "One sell accounts for a notable share of priced selling." : "Selling is spread across multiple observed trades."}</p></article>
          <article className="metric-card"><p className="micro-label">POOL DIVERSITY</p><strong>{walletResult.behavioralDna.poolDiversity == null ? "—" : Math.round(walletResult.behavioralDna.poolDiversity * 100) + "%"}</strong><p>Unique pools relative to observed trades.</p></article>
          <article className="metric-card"><p className="micro-label">TOKEN BREADTH</p><strong>{walletResult.behavioralDna.tokenBreadth}</strong><p>Distinct traded token addresses.</p></article>
          <article className="metric-card"><p className="micro-label">SHARE OF TRANSFERS INVOLVING DIFFERENT WALLETS</p><strong>{walletResult.behavioralDna.transferCounterpartyDiversity == null ? "—" : Math.round(walletResult.behavioralDna.transferCounterpartyDiversity * 100) + "%"}</strong><p>Share of recorded transfers involving different wallet addresses.</p></article>
          <article className="metric-card"><p className="micro-label">TOKENS WITH REPORTED PROFIT</p><strong className={walletResult.behavioralDna.pnlWinRate == null || walletResult.provider.pnlRecords < 5 ? "neutral" : walletResult.behavioralDna.pnlWinRate >= 0.65 ? "positive" : walletResult.behavioralDna.pnlWinRate <= 0.35 ? "danger" : "neutral"}>{walletResult.behavioralDna.pnlWinRate == null ? "—" : Math.round(walletResult.behavioralDna.pnlWinRate * 100) + "%"}</strong><p>{walletResult.provider.pnlRecords} of {walletResult.provider.pnlTotalRecords ?? "unknown"} token records from the data source were checked. This is not a lifetime success rate or a standalone risk verdict.</p></article>
          <article className="metric-card"><p className="micro-label">TRADES WITH PRICE DATA</p><strong>{walletResult.behavioralDna.pricedTradeCoverage == null ? "—" : Math.round(walletResult.behavioralDna.pricedTradeCoverage * 100) + "%"}</strong><p>{walletResult.behavioralDna.pricedTradeCoverage == null ? "The amount of trade information returned was not saved for this older report." : walletResult.behavioralDna.pricedTradeCoverage === 1 ? "All observed directional trades priced." : "Some trade USD values are missing."}</p></article>
        </div>
        <p className="muted">{walletResult.behavioralDna.interpretation} Records checked: {walletResult.behavioralDna.sample.tradeCount} trades, {walletResult.behavioralDna.sample.transferCount} transfers, {walletResult.behavioralDna.sample.requestedWindowDays}-day requested period; result retrieval {walletResult.behavioralDna.sample.paginationComplete ? "complete for returned responses" : "partial or unknown"}.</p>
        <p className="muted">These are descriptive aggregates from CoinGecko-observed activity. They do not establish intent, common ownership, manipulation, causation or price impact.</p>
        <article className="panel evidence-panel wallet-intelligence-panel">
          <div className="panel-heading"><h3>Past wallet activity checks</h3><span>{walletProfile?.label ?? "INSUFFICIENT HISTORY"}</span></div>
          <div className="detail-row"><span>Saved public-record list</span><b>{walletResult.walletIntelligence.registryMatches.length} matching record(s)</b></div>
          <div className="detail-row"><span>SolRPDS historical pool check</span><b>{hasObservedTokens && solrpdsLoading ? "checking observed tokens…" : `${visibleSolrpdsMatches.length} / ${walletResult.walletIntelligence.observedTokenAddresses.length} observed tokens matched`}</b></div>
          {visibleSolrpdsMatches.map(({ mint, record }) => <div className="detail-row" key={mint}>
            <span><a href={`https://solscan.io/token/${mint}`} target="_blank" rel="noreferrer">{shorten(mint)}</a></span>
            <b>{record.inactivePoolCount}/{record.observedPoolCount} historical pools inactive · {record.inactivityShare == null ? "share unavailable" : Math.round(record.inactivityShare * 100) + "%"} · {record.evidence.lastPoolActivityAt ?? "date unavailable"} · <a href={`https://solscan.io/account/${record.evidence.poolAddress}`} target="_blank" rel="noreferrer">pool evidence</a></b>
          </div>)}
          {hasObservedTokens && solrpdsError && <p className="muted">Historical token dataset unavailable: {solrpdsError}</p>}
          {hasObservedTokens && !solrpdsLoading && !solrpdsError && visibleSolrpdsMatches.length === 0 && <p className="muted">No observed token matched an inactive-pool record in this 2021–November 2024 dataset. This is not evidence that the wallet or its tokens are clean.</p>}
          <p className="muted">SolRPDS records historical pool inactivity, not a definitive rug classification or wallet attribution. A match means this wallet traded the token in the current CoinGecko sample; it does not establish that the wallet caused, coordinated, or profited from the pool&apos;s inactivity.</p>
          <div className="detail-row"><span>Configured source catalogue</span><b>{walletResult.walletIntelligence.sources.length} sources tracked · {walletResult.walletIntelligence.sources.filter((source) => source.status.includes("available")).length} available/research sources</b></div>
          {walletResult.walletIntelligence.sources.map((source) => <div className="detail-row" key={source.id}>
            <span><a href={source.url} target="_blank" rel="noreferrer">{source.name}</a></span>
            <b>{source.status.replaceAll("-", " ")}</b>
          </div>)}
          {walletResult.walletIntelligence.registryMatches.map((match) => <div className="detail-row" key={match.sourceId + match.observedAt}>
            <span>{match.sourceName} · {match.sourceStatus}</span>
            <b>{match.pattern} · {new Date(match.observedAt).toLocaleString()} · <a href={match.evidenceUrl} target="_blank" rel="noreferrer">evidence</a></b>
          </div>)}
          <div className="detail-row"><span>Dated sanctions-list check · {walletResult.walletIntelligence.sanctionsEvaluated ? walletResult.walletIntelligence.sanctionsSnapshotDate : "not checked in this saved investigation"}</span><b>{walletResult.walletIntelligence.sanctionsEvaluated ? `${walletResult.walletIntelligence.sanctionsMatches.length} Solana address match(es)` : "Not evaluated"}</b></div>
          {walletResult.walletIntelligence.sanctionsMatches.map((match) => <div className="detail-row" key={match.sdnEntry}>
            <span>{match.entityName} · SDN {match.sdnEntry}</span>
            <b>{match.sanctionsProgram} · <a href={match.sourceUrl} target="_blank" rel="noreferrer">official source</a></b>
          </div>)}
          <p className="muted">A sanctions-list match is a separate compliance warning. It does not label a wallet as a scam. This check uses a dated {walletResult.walletIntelligence.sanctionsSnapshotDate} list snapshot. No match does not mean the wallet is currently cleared. Check the official list again before relying on this result.</p>
          {walletResult.provider.unavailableEndpoints.length > 0 && <div className="limitations"><p className="micro-label">DATA SOURCES THAT FAILED</p>{walletResult.provider.unavailableEndpoints.map((item) => <p key={item.endpoint}>{item.endpoint}: {item.reason} (status {item.status || "unavailable"}). This check was not completed.</p>)}</div>}
          {(walletResult.provider.activityRecordsTruncated || walletResult.provider.pnlRecordsTruncated || walletResult.provider.balanceRecordsTruncated) && <div className="limitations"><p className="micro-label">DATA THAT WAS CUT OFF</p>{walletResult.provider.activityRecordsTruncated && <p>Trade or transfer history reached the 10-page limit or encountered a pagination issue. The requested 30-day activity window is incomplete.</p>}{walletResult.provider.pnlRecordsTruncated && <p>Per-token PnL reached the 1,500-row limit; {walletResult.provider.pnlTotalRecords ?? "an unknown number of"} total rows were reported by the provider.</p>}{walletResult.provider.balanceRecordsTruncated && <p>Balance history reached the 5-page limit; more balance rows may exist.</p>}</div>}
          {walletResult.walletIntelligence.signals.length > 0 ? walletResult.walletIntelligence.signals.map((signal) => <div className="metric-card" key={signal.id}>
            <p className="micro-label">{signal.severity === "review" ? "REVIEW SIGNAL" : "OBSERVATION"}</p>
            <strong>{signal.label}</strong>
            <p>{signal.summary}</p>
            <p className="muted">Rule: {signal.threshold}</p>
            {signal.evidence.map((item) => <div className="detail-row" key={item.tokenAddress}>
              <span>{shorten(item.tokenAddress)}</span>
              <b>{item.buys} buys / {item.sells} sells · {item.firstBuyToSellMinutes == null ? "first buy-to-sell interval unknown" : item.firstBuyToSellMinutes + " min first observed buy-to-sell interval"}</b>
            </div>)}
          </div>) : <p className="muted">No configured pattern crossed its review threshold in this sample. This is not a clean-wallet determination.</p>}
          <div className="detail-row"><span>Observed tokens / trades</span><b>{walletResult.walletIntelligence.coverage.observedTokens} / {walletResult.walletIntelligence.coverage.observedTrades}</b></div>
          <div className="detail-row"><span>Date range / retrieved records / data coverage</span><b>{walletResult.walletIntelligence.coverage.activityWindowDays} days · {walletResult.walletIntelligence.coverage.activityPaginationComplete ? "all records returned by the data source were retrieved" : "partial or unknown"} · priced {Math.round(walletResult.walletIntelligence.coverage.pricedTradeCoverage * 100)}% · token {Math.round((walletResult.walletIntelligence.coverage.tokenAddressCoverage ?? 0) * 100)}% · timestamp {Math.round((walletResult.walletIntelligence.coverage.timestampCoverage ?? 0) * 100)}%</b></div>
          <div className="limitations"><p className="micro-label">CLASSIFICATION BASIS</p><p><strong>{walletProfile?.label ?? "INSUFFICIENT HISTORY"}:</strong> {walletResult.walletIntelligence.classificationReason}</p><p>{walletResult.walletIntelligence.interpretation} This list does not cover every Solana transaction or wallet. It contains only records that have been found and checked.</p></div>
        </article>
        {walletGraphLoading && <div className="loading-line"><span /> Checking Helius on-chain transfer history…</div>}
        {walletGraphError && <p className="error-banner" role="alert">{walletGraphError}</p>}
        {walletGraph && <article className="panel evidence-panel">
          <div className="panel-heading"><h3>On-chain transfer history</h3><span>{walletGraph.source === "helius" ? "Helius transfer index" : "Saved-case records only"}</span></div>
          {walletGraph.source === "helius" ? <>
            <div className="metric-grid three">
              <article className="metric-card"><p className="micro-label">TRANSFERS OBSERVED</p><strong>{walletGraph.transferCount.toLocaleString()}</strong><p>Parsed token-transfer records returned by Helius.</p></article>
              <article className="metric-card"><p className="micro-label">COUNTERPARTY WALLETS</p><strong>{walletGraph.connectionCount.toLocaleString()}</strong><p>Unique transfer counterparties in this sample.</p></article>
              <article className="metric-card"><p className="micro-label">PAGES RETRIEVED</p><strong>{walletGraph.pageCount} / 5</strong><p>{walletGraph.paginationComplete ? "Provider reported no more pages." : "More history may exist beyond the page limit or pagination issue."}</p></article>
            </div>
            {walletGraph.paginationIssue && <p className="muted">Pagination note: {walletGraph.paginationIssue.replaceAll("_", " ")}.</p>}
            {walletGraph.edges.length > 0 ? <div className="wallet-graph-edges">
              <div className="panel-heading"><h4>Most frequent transfer counterparties</h4><span>Top 20 shown</span></div>
              {walletGraph.edges.slice(0, 20).map((edge, index) => <div className="wallet-item" key={edge.counterparty}>
                <div className="wallet-address-row">
                  <div className="wallet-address-meta"><small>COUNTERPARTY {String(index + 1).padStart(2, "0")}</small><code>{edge.counterparty}</code><small>{edge.transferCount} transfers · {edge.incomingCount} in · {edge.outgoingCount} out · {edge.symbols.slice(0, 3).join(", ") || "token symbols unavailable"} · last seen {edge.lastSeen ? new Date(edge.lastSeen * 1000).toLocaleDateString() : "unknown"}</small></div>
                  <button type="button" className="refresh-button trace-wallet-button" onClick={() => traceWallet(edge.counterparty)} disabled={walletLoading}>Investigate wallet</button>
                </div>
              </div>)}
            </div> : <p className="muted">No transfer counterparties were returned in this Helius sample. This does not prove the wallet has no on-chain activity.</p>}
          </> : <p className="muted">Helius is not configured for this API environment. The endpoint returned saved-case relationships only; no independent on-chain transfer history was available for this address.</p>}
          <div className="limitations"><p className="micro-label">HOW TO READ THIS GRAPH</p><p>{walletGraph.interpretation ?? "Saved-case relationships are derived from prior investigations, not from a live on-chain transfer query."} Helius checks up to five pages of 100 transfers (500 records). When pagination is incomplete, additional transfers may exist. Transfer relationships are not proof of common ownership, intent, coordination or wrongdoing, and this graph is context rather than a standalone verdict.</p></div>
        </article>}
        {walletResult.annotations.length > 0 && <>
          <div className="section-heading"><span>OBSERVED SAMPLE NOTES</span><span>PROVENANCE-LINKED · NOT SCORED</span></div>
          <div className="metric-grid two">
            {walletResult.annotations.map((annotation) => (
              <article className="metric-card" key={annotation.id}>
                <p className="micro-label">{annotation.sourceKey.toUpperCase()} OBSERVATION</p>
                <strong>{annotation.title}</strong>
                <p>{annotation.detail}</p>
              </article>
            ))}
          </div>
        </>}
        <div className="metric-grid two">
          <article className="metric-card"><p className="micro-label">REPORTED PROFIT / LOSS</p><strong>{money(walletResult.wallet.realizedPnlUsd)}</strong><p>Profit and loss reported for supported decentralized-exchange tokens. Native SOL and transaction fees are not included.</p></article>
          <article className="metric-card"><p className="micro-label">UNREPORTED PROFIT / LOSS</p><strong>{money(walletResult.wallet.unrealizedPnlUsd)}</strong><p>Estimated value for the Solana tokens supported by this data source. This is not a complete wallet balance.</p></article>
        </div>
        <article className="panel evidence-panel">
          <div className="panel-heading"><h3>Data sources and missing information</h3><span>{walletResult.provider.successfulEndpoints.length}/4 data sources responded</span></div>
          <div className="detail-row"><span>Activity window</span><b>{walletResult.provider.activityWindowDays > 0 ? `Requested ${walletResult.provider.activityWindowDays}-day period` : "Unknown range"}; not lifetime history</b></div>
          <div className="detail-row"><span>Exact UTC range</span><b>{formatUnixSeconds(walletResult.provider.activityWindowStart)} — {formatUnixSeconds(walletResult.provider.activityWindowEnd)}</b></div>
          <div className="detail-row"><span>Wallet balance check</span><b>{walletResult.provider.balanceRecords} assets across {walletResult.provider.balancePages} pages · {walletResult.provider.balancePaginationComplete ? "all records reported by the data source retrieved" : walletResult.provider.balanceRecordsTruncated ? "page limit reached; more holdings remain" : "partial or unverified"}</b></div>
          <div className="detail-row"><span>History completeness</span><b>{walletResult.provider.historyCompleteness.replaceAll("_", " ")}</b></div>
          <div className="detail-row"><span>How much activity history was retrieved</span><b>{walletResult.provider.paginationComplete ? "Complete within the 30-day range" : walletResult.provider.tradeCursorCycleDetected || walletResult.provider.transferCursorCycleDetected ? "The data source repeated a page marker, so some records may be missing" : walletResult.provider.activityRecordsTruncated ? "The page limit was reached; more records may exist" : "Incomplete or unverified"}</b></div>
          <div className="detail-row"><span>Pages retrieved</span><b>{walletResult.provider.tradePages} trades · {walletResult.provider.transferPages} transfers</b></div>
          <div className="detail-row"><span>PnL token statistics</span><b>{walletResult.provider.pnlRecords} of {walletResult.provider.pnlTotalRecords ?? "unknown"} provider rows across {walletResult.provider.pnlPages} pages · {walletResult.provider.pnlRecordsTruncated ? "limited records; more may exist" : walletResult.provider.pnlPaginationComplete ? "complete" : "partial / unknown"}</b></div>
          <div className="detail-row"><span>Tokens with reported profit / loss</span><b>{walletResult.behavior.profitablePnlTokenCount} / {walletResult.behavior.losingPnlTokenCount} returned token records</b></div>
          <div className="detail-row"><span>Observed behaviour readout</span><b>{walletProfile?.label ?? "NOT ENOUGH DATA"} — {walletProfile?.detail ?? "Not enough trades with price information were found."}</b></div>
          {walletResult.provider.unavailableEndpoints.map((item, index) => <div className="detail-row" key={index}><span>{shorten(item.endpoint)}</span><b>HTTP {item.status}: {item.reason}</b></div>)}
          <div className="limitations"><p className="micro-label">INTERPRETATION RULE</p><p>Wallet PnL, activity counts and transfers are observations, not proof of manipulation. Shared counterparties or timing patterns require corroboration before any coordination claim.</p></div>
        </article>
        <article className="panel evidence-panel pumpfun-history-panel">
          <div className="panel-heading"><h3>Pump.fun wallet history</h3><button type="button" className="refresh-button" disabled={pumpFunHistoryLoading} onClick={() => void checkPumpFunHistory()}>{pumpFunHistoryLoading ? "CHECKING…" : pumpFunHistory ? "Reload PUMPFUN HISTORY" : "Check Pump.fun history"}</button></div>
          <p className="muted">Optional lookup. Clicking sends this public wallet address to pumpdata.fun for its Pump.fun profile, deployer record, up to two recent token checks and first-SOL funding walk. Free endpoints only; no API key, payment or paid fallback.</p>
          {pumpFunHistoryError && <p className="error-banner" role="alert">{pumpFunHistoryError}</p>}
          {pumpFunHistoryLoading && <p className="muted">Retrieving Pump.fun wallet, creator-launch and funding history…</p>}
          {pumpFunHistory && <>
            <div className="detail-row"><span>Provider</span><b><a href="https://pumpdata.fun/pump-fun-api" target="_blank" rel="noreferrer">pumpdata.fun · Pump.fun history</a></b></div>
            {pumpFunHistory.walletProfile.dataAsOf && <div className="detail-row"><span>Wallet data as of</span><b>{pumpFunHistory.walletProfile.dataAsOf}</b></div>}
            {pumpFunHistory.deployerHistory.dataAsOf && <div className="detail-row"><span>Deployer data as of</span><b>{pumpFunHistory.deployerHistory.dataAsOf}</b></div>}
            <div className="section-heading"><span>PUMPFUN WALLET PROFILE</span><span>ALL-TIME PROVIDER RECORD</span></div>
            {pumpFunHistory.walletProfile.status === "available" && <>
              <div className="metric-grid two">
                <article className="metric-card"><p className="micro-label">PROVIDER ACTIVITY PATTERN</p><strong>{pumpFunHistory.walletProfile.walletClass ?? "Unclassified"}</strong><p>{pumpFunHistory.walletProfile.why ?? "Pump.fun did not explain this activity label."}</p></article>
                <article className="metric-card"><p className="micro-label">NET SOL PROFIT / LOSS</p><strong>{pumpFunHistory.walletProfile.pnlSol == null ? "—" : `${pumpFunHistory.walletProfile.pnlSol.toFixed(2)} SOL`}</strong><p>{pumpFunHistory.walletProfile.putInSol == null ? "SOL in unavailable" : `${pumpFunHistory.walletProfile.putInSol.toFixed(2)} SOL put in`} · {pumpFunHistory.walletProfile.tookOutSol == null ? "SOL out unavailable" : `${pumpFunHistory.walletProfile.tookOutSol.toFixed(2)} SOL taken out`}</p></article>
                <article className="metric-card"><p className="micro-label">TOKENS TRADED</p><strong>{pumpFunHistory.walletProfile.coins ?? "—"}</strong><p>{pumpFunHistory.walletProfile.firstSeen ? `First seen ${new Date(pumpFunHistory.walletProfile.firstSeen).toLocaleDateString()}.` : "First-seen date unavailable."}</p></article>
                <article className="metric-card"><p className="micro-label">RECENT ACTIVITY</p><strong>{pumpFunHistory.walletProfile.recent?.tradesPerDay == null ? "—" : pumpFunHistory.walletProfile.recent.tradesPerDay.toFixed(1) + " / day"}</strong><p>{pumpFunHistory.walletProfile.recent ? `${pumpFunHistory.walletProfile.recent.daysActive ?? "—"} active days in Pump.fun's recent period; typical holding time ${pumpFunHistory.walletProfile.recent.medianHoldSeconds == null ? "—" : Math.round(pumpFunHistory.walletProfile.recent.medianHoldSeconds) + " seconds"}.` : "No recent-window activity record."}</p></article>
              </div>
              {pumpFunHistory.walletProfile.summary && <p className="muted">{pumpFunHistory.walletProfile.summary}</p>}
            </>}
            {pumpFunHistory.walletProfile.status === "no_record" && <p className="muted">{pumpFunHistory.walletProfile.message ?? "No Pump.fun wallet record was returned."}</p>}
            {pumpFunHistory.walletProfile.status === "rate_limited" && <p className="muted">{pumpFunHistory.walletProfile.message ?? "Free wallet-profile limit reached; no paid fallback was attempted."}</p>}
            {pumpFunHistory.walletProfile.status === "unavailable" && <p className="muted">{pumpFunHistory.walletProfile.message ?? "Pump.fun wallet profile is unavailable."}</p>}
            <div className="section-heading"><span>PUMPFUN DEPLOYER HISTORY</span><span>CREATOR RECORD</span></div>
            {pumpFunHistory.deployerHistory.status === "available" && pumpFunHistory.deployerHistory.record && <>
              <div className="metric-grid two">
                <article className="metric-card"><p className="micro-label">PUMPFUN LAUNCHES</p><strong>{pumpFunHistory.deployerHistory.record.launches}</strong><p>All-time launches in this data-source record.</p></article>
                <article className="metric-card"><p className="micro-label">TOKENS MOVED TO A TRADING POOL</p><strong>{pumpFunHistory.deployerHistory.record.graduations}</strong><p>{pumpFunHistory.deployerHistory.record.graduationRate == null ? "This rate is unavailable." : `${Math.round(pumpFunHistory.deployerHistory.record.graduationRate * 100)}% of recorded launches.`}</p></article>
                <article className="metric-card"><p className="micro-label">BEST FIRST-DAY PEAK</p><strong>{money(pumpFunHistory.deployerHistory.record.bestPeakUsd)}</strong><p>Highest recorded first-day peak for this deployer.</p></article>
                <article className="metric-card"><p className="micro-label">LAUNCHES IN LAST DAY</p><strong>{pumpFunHistory.deployerHistory.record.launchesLastDay ?? "—"}</strong><p>Recent launch activity in the data-source record.</p></article>
              </div>
              {pumpFunHistory.deployerHistory.last90Days && <div className="metric-grid two">
                <article className="metric-card"><p className="micro-label">90-DAY LAUNCHES MEASURED</p><strong>{pumpFunHistory.deployerHistory.last90Days.launchesMeasured}</strong><p>Launches with a completed minute-five observation.</p></article>
                <article className="metric-card"><p className="micro-label">PROVIDER DEAD NEXT DAY</p><strong>{pumpFunHistory.deployerHistory.last90Days.deadNextDay} / {pumpFunHistory.deployerHistory.last90Days.launchesMeasured}</strong><p>{pumpFunHistory.deployerHistory.last90Days.deadShare == null ? "Share unavailable." : `${Math.round(pumpFunHistory.deployerHistory.last90Days.deadShare * 100)}% were marked inactive the next day by Pump.fun.`}</p></article>
              </div>}
              {pumpFunHistory.deployerHistory.recentLaunches.length > 0 && <>
                <div className="section-heading"><span>RECENT PUMPFUN LAUNCHES</span><span>PROVIDER-REPORTED OUTCOMES</span></div>
                {pumpFunHistory.deployerHistory.recentLaunches.slice(0, 5).map((launch) => <div className="detail-row" key={launch.mint}><span>{shorten(launch.mint)}</span><b>{launch.created ? new Date(launch.created).toLocaleDateString() : "Date unavailable"} · {launch.graduated === true ? "Graduated" : launch.graduated === false ? "Not graduated" : "Graduation unknown"} · {launch.deadNextDay === true ? "Pump.fun marked this token inactive the next day" : launch.deadNextDay === false ? "Pump.fun did not mark this token inactive the next day" : "Next-day activity is unknown"} · Peak {launch.peakMult24h == null ? "—" : `${launch.peakMult24h.toFixed(2)}×`}</b></div>)}
              </>}
            </>}
            {pumpFunHistory.deployerHistory.status === "no_launches" && <p className="muted">{pumpFunHistory.deployerHistory.message ?? "No Pump.fun token launches appear in this data-source record."}</p>}
            {pumpFunHistory.deployerHistory.status === "rate_limited" && <p className="muted">{pumpFunHistory.deployerHistory.message ?? "Free deployer-history limit reached; no paid fallback was attempted."}</p>}
            {pumpFunHistory.deployerHistory.status === "unavailable" && <p className="muted">{pumpFunHistory.deployerHistory.message ?? "Pump.fun launch history is unavailable."}</p>}
            <div className="section-heading"><span>CREATOR&apos;S RECENT LAUNCH CHECKS</span><span>UP TO TWO TOKEN CHECKS</span></div>
            <p className="muted">These are provider-generated token-level checks for the latest launches returned under this wallet&apos;s deployer record. The wallet is the recorded creator; each flag describes the token&apos;s observed launch pattern, not proof of a rug or a wallet-wide verdict.</p>
            {pumpFunHistory.launchChecks.map((check) => <div className="launch-check" key={check.mint}>
              <div className="detail-row"><span><a href={`https://solscan.io/token/${encodeURIComponent(check.mint)}`} target="_blank" rel="noreferrer">{shorten(check.mint)}</a></span><b>{check.checkedAt ? `Checked ${new Date(check.checkedAt).toLocaleString()}` : check.status.toUpperCase()}</b></div>
              {check.status === "available" && <>
                {check.dataAsOf && <div className="detail-row"><span>Data as of</span><b>{check.dataAsOf}</b></div>}
                {check.flags.length > 0 ? check.flags.map((flag, index) => <div className="detail-row" key={`${flag.flag}-${index}`}><span>{flag.flag}</span><b>{flag.says}</b></div>) : <p className="muted">{check.rulesSay ?? "No warning labels were returned for this token check."}</p>}
                {check.answer.map((line, index) => <p className="muted" key={index}>{line}</p>)}
              </>}
              {check.status !== "available" && <p className="muted">{check.message ?? (check.status === "no_record" ? "No stored token check was returned." : check.status === "rate_limited" ? "Free token-check limit reached; no paid fallback was attempted." : "Token check unavailable.")}</p>}
            </div>)}
            {pumpFunHistory.launchChecks.length === 0 && <p className="muted">No recent Pump.fun creator launches were returned for event-level checks.</p>}
            <div className="section-heading"><span>FIRST-SOL FUNDING PATH</span><span>UP TO FIVE HOPS</span></div>
            {pumpFunHistory.fundingWalk.status === "available" && <>
              {pumpFunHistory.fundingWalk.walkedAt && <div className="detail-row"><span>Walk completed</span><b>{new Date(pumpFunHistory.fundingWalk.walkedAt).toLocaleString()}</b></div>}
              {pumpFunHistory.fundingWalk.answer && <p className="muted">{pumpFunHistory.fundingWalk.answer}</p>}
              {pumpFunHistory.fundingWalk.hops.length > 0 ? pumpFunHistory.fundingWalk.hops.map((hop, index) => <div className="detail-row" key={hop.signature ?? `${hop.wallet}-${index}`}>
                <span>HOP {index + 1} · {shorten(hop.wallet)}</span>
                <b>Funded by <a href={`https://solscan.io/account/${encodeURIComponent(hop.funder)}`} target="_blank" rel="noreferrer">{shorten(hop.funder)}</a> · {hop.amountSol == null ? "Amount unknown" : `${hop.amountSol.toFixed(4)} SOL`} · {hop.method === "fee_payer" ? "Fee payer only (weaker attribution)" : hop.method} · {hop.at ? new Date(hop.at).toLocaleString() : "Time unknown"}{hop.signature ? <> · <a href={`https://solscan.io/tx/${encodeURIComponent(hop.signature)}`} target="_blank" rel="noreferrer">transaction</a></> : null}</b>
              </div>) : <p className="muted">No funding hops were returned for this wallet.</p>}
              {pumpFunHistory.fundingWalk.sharedFunders.map((item) => <div className="detail-row" key={item.funder}>
                <span>SHARED FIRST FUNDER · {shorten(item.funder)}</span>
                <b>{item.alsoFundedFirst.length} other wallet(s) share this first funder{item.sample.length ? ` · sample: ${item.sample.slice(0, 3).map(shorten).join(", ")}` : ""}</b>
              </div>)}
              {pumpFunHistory.fundingWalk.stopReason && <div className="detail-row"><span>Walk stopped</span><b>{pumpFunHistory.fundingWalk.stopReason}{pumpFunHistory.fundingWalk.stopWhy ? ` · ${pumpFunHistory.fundingWalk.stopWhy}` : ""}</b></div>}
            </>}
            {pumpFunHistory.fundingWalk.status !== "available" && <p className="muted">{pumpFunHistory.fundingWalk.message ?? "Funding path is not available."}</p>}
            <div className="limitations"><p className="micro-label">COVERAGE AND INTERPRETATION</p><p>Provider classes such as bot, supply_seller, winner and net_loser are rule-based Pump.fun activity descriptions, not intent or rug-participant verdicts. “Dead next day” is a provider-defined outcome; the public methodology does not fully specify its exact threshold. Funding paths follow the first SOL received only, stop after at most five hops or at high-activity wallets, and do not prove common ownership or coordination. A fee_payer hop identifies only the transaction fee payer. Wallet SOL in/out and PnL cover only Pump.fun bonding-curve trades and PumpSwap pools quoted in SOL; cross-DEX arbitrage may appear negative when its other-venue sell leg is excluded. Other launchpads/DEXs and some older post-graduation Raydium trading are excluded. Source data may be incomplete or unavailable.</p></div>
          </>}
        </article>
      </section>}
      {activeTab === "token" && result && <div className="result-search-sticky">
        <form className="search-panel compact-search-panel" onSubmit={investigate}>
          <label htmlFor="mint">NEW TOKEN INVESTIGATION</label>
          <div className="search-row">
            <input id="mint" autoComplete="off" spellCheck={false} value={mint} onChange={(event) => setMint(event.target.value)} placeholder="Paste another Solana token address…" />
            <button type="submit" disabled={loading || !sessionReady || !healthChecked || (v2Available && !coinGeckoReady)}>{loading ? "Checking…" : "Check token"}</button>
          </div>
        </form>
      </div>}
      {activeTab === "token" && result && <section className="results" aria-live="polite">
        <div className="section-heading"><div><p className="eyebrow">CASE FILE / {new Date(result.scanned_at).toLocaleString()}</p><h2>Investigation results</h2></div><div className="header-actions"><span className="coverage-tag">{result.confidence} confidence{result.provider_coverage == null ? "" : ` · ${Math.round(result.provider_coverage * 100)}% of requested data returned`}</span>{result.investigationId && <><button type="button" className="refresh-button" disabled={exportingCaseId === result.investigationId} onClick={() => void exportCase(result.investigationId!)}>{exportingCaseId === result.investigationId ? "Preparing download…" : "EXPORT JSON"}</button><button type="button" className="refresh-button" disabled={exportingReportId === result.investigationId} onClick={() => void exportEvidenceReport(result.investigationId!)}>{exportingReportId === result.investigationId ? "Preparing report…" : "Download report"}</button></>}</div></div>
        {exportError && <p className="error-banner">{exportError}</p>}
        {reportExportError && <p className="error-banner" role="alert">{reportExportError}</p>}


        <div className="metric-grid">
          <article className="metric-card verdict-card"><p className="micro-label">OVERALL ASSESSMENT</p><strong className={verdictClass}>{result.verdict === "INSUFFICIENT DATA" ? "LIMITED EVIDENCE" : result.verdict}</strong><p className="assessment-copy">{result.verdict === "INSUFFICIENT DATA" ? "The available sources did not return enough evidence to assess this token. This is a limitation of the retrieved data, not a clean bill of health." : result.verdict_reason}</p></article>
          <article className="metric-card"><p className="micro-label">WALLET SAMPLE SCREENING</p><strong className={result.activity?.windowVerified ? "positive" : "neutral"}>{result.activity?.windowVerified ? "REQUESTED DATA CHECKED" : "INCOMPLETE DATA"}</strong><p>Per-address CoinGecko anomaly flags from this token&apos;s returned trades. Historical rug-participant matching is not connected; no flag in this sample is not proof of safety.</p></article>
        </div>
        <div className="asset-card">
          <div className="asset-identity">
             {result.token.image_url && /^https:\/\//i.test(result.token.image_url)
               ? <Image className="asset-logo" src={result.token.image_url} alt={`${result.token.name} logo`} width={52} height={52} unoptimized />
               : <div className="asset-logo asset-logo-fallback" aria-hidden="true">{result.token.symbol.slice(0, 2).toUpperCase()}</div>}
             <div><p className="micro-label">ASSET UNDER INVESTIGATION</p><h3>{result.token.name} <span>{result.token.symbol}</span></h3><p className="address">{result.token.address}</p></div>
           </div>
          <div className="asset-price"><strong>{money(result.token.price_usd)}</strong><span>Current observed price</span></div>
        </div>
        {result.api_version === "v2" && topHolderRecords.length > 0 && selectedHolder && <article className="panel holder-viewer" onTouchStart={(event) => { holderTouchStart.current = event.changedTouches[0]?.clientX ?? null; }} onTouchEnd={(event) => { const start = holderTouchStart.current; holderTouchStart.current = null; const end = event.changedTouches[0]?.clientX; if (start == null || end == null || Math.abs(end - start) < 40) return; setSelectedHolderIndex((current) => Math.max(0, Math.min(topHolderRecords.length - 1, current + (end < start ? 1 : -1)))); }}>
          <div className="panel-heading"><div><p className="micro-label">LARGEST TOKEN HOLDERS</p><h3>Holder {selectedHolder.rank} of {topHolderRecords.length}</h3></div><span>{result.provider?.holderSampleComplete ? "Top-40 sample retrieved" : "Top-holder sample incomplete"}</span></div>
          <div className="holder-controls"><button type="button" className="refresh-button" onClick={() => setSelectedHolderIndex((current) => Math.max(0, current - 1))} disabled={selectedHolderIndex <= 0}>Previous</button><strong>{selectedHolder.rank} / {topHolderRecords.length}</strong><button type="button" className="refresh-button" onClick={() => setSelectedHolderIndex((current) => Math.min(topHolderRecords.length - 1, current + 1))} disabled={selectedHolderIndex >= topHolderRecords.length - 1}>Next</button></div>
          <input className="holder-range" type="range" min={0} max={topHolderRecords.length - 1} value={Math.min(selectedHolderIndex, topHolderRecords.length - 1)} onChange={(event) => setSelectedHolderIndex(Number(event.target.value))} aria-label="Select holder rank" />
          <div className="holder-record"><span className="micro-label">HOLDER ADDRESS</span><code>{selectedHolder.address}</code><button type="button" className="refresh-button holder-investigate-button" onClick={() => { setWalletAddress(selectedHolder.address); setWalletError(""); setActiveTab("wallet"); void traceWallet(selectedHolder.address); }} disabled={walletLoading}>Investigate wallet</button><div className="holder-metrics"><div><small>TOKEN AMOUNT</small><strong>{selectedHolder.amount}</strong></div><div><small>SHARE OF SUPPLY</small><strong>{selectedHolder.percentage == null ? "Not returned" : selectedHolder.percentage + "%"}</strong></div>{selectedHolder.value != null && <div><small>REPORTED VALUE</small><strong>{money(Number(selectedHolder.value))}</strong></div>}</div>{selectedHolder.label && <p className="muted">{selectedHolder.label}</p>}</div>
          <p className="muted">Swipe left or right, use Previous / Next, or move the slider to inspect each returned holder. Amounts are shown as returned by the data source. The source returns up to 40 holders, so this may not include every token holder.</p>
        </article>}
        <div className="metric-grid two report-support-metrics">
          <article className="metric-card"><p className="micro-label">OVERALL RISK SCORE</p><strong className={riskScoreTone(result.composite_risk_score)}>{result.composite_risk_score == null ? "Not scored" : result.composite_risk_score + "/100"}</strong><div className="meter"><span style={{ width: (result.composite_risk_score ?? 0) + "%" }} /></div><p>{result.composite_risk_score == null ? "There is not enough supporting information to calculate a reliable score." : "Combined score based on findings with enough data to assess. Check how much information was available and what is missing below."}</p></article>
          <article className="metric-card related-wallet-metric"><p className="micro-label">{result.api_version === "v2" ? "RELATED WALLET LINKS" : "WALLETS EXAMINED"}</p><strong>{result.wallets_examined}</strong><p>{result.api_version === "v2" ? "Observed linked wallet entities; not independent wallet verdicts." : `${result.collapse_candidates} target-token drawdown candidates`}</p></article>
        </div>
        <article className="panel evidence-dossier">
          <div className="panel-heading"><h3>Investigation report</h3><span>{result.evidence.length} evidence items · {result.limitations.length} limitations</span></div>
          <p className="muted">Each item is labelled by its evidentiary class and polarity. Observations are distinct from derived interpretations; neither a risk signal nor the absence of one proves intent or safety.</p>
          <div className="dossier-summary-grid">
            <div className="dossier-summary-item"><span>Risk / review items</span><strong>{result.evidence.filter((item) => item.polarity === "risk").length}</strong><small>Findings to examine, not verdicts</small></div>
            <div className="dossier-summary-item"><span>Reassuring observations</span><strong>{result.evidence.filter((item) => item.polarity === "reassuring").length}</strong><small>Do not cancel unrelated risk evidence</small></div>
            <div className="dossier-summary-item"><span>Neutral / contextual items</span><strong>{result.evidence.filter((item) => !item.polarity || item.polarity === "neutral").length}</strong><small>Coverage, context and annotations</small></div>
          </div>
          <div className="dossier-timeline-block">
            <h4>Evidence chronology</h4>
            {tokenEvidenceTimeline.length ? <ol className="dossier-timeline">{tokenEvidenceTimeline.map((item, index) => <li key={(item.id ?? item.label) + index}><time>{new Date(item.sourceObservedAt!).toLocaleString(undefined, { timeZone: "UTC" })} UTC</time><strong>{item.title ?? item.label}</strong><span>{item.sourceTimeType ?? "Source timestamp"} · {item.sourceProvider ?? "data source not recorded"} · {item.sourceCompleteness ?? "completeness unknown"}</span><p>{item.detail}</p></li>)}</ol> : <p className="muted">No item-level source timestamps are linked to the current evidence sample. Retrieval timestamps and data-source coverage remain available in the full source record.</p>}
          </div>
          <div className="dossier-evidence-list">
            {result.evidence.length ? result.evidence.map((item, index) => (
              <section className="dossier-evidence-item" key={item.id ?? item.label + "-" + index}>
                <div className="dossier-item-meta"><span className={"evidence-pill " + (item.polarity ?? "neutral")}>{item.polarity ?? "unclassified"}</span><span className="evidence-class">{item.evidenceClass ?? "legacy / unclassified"}</span><span className="evidence-domain">{item.domain ?? "Type of finding not recorded"}</span></div>
                <h4>{item.title ?? item.label}</h4>
                <p>{item.detail}</p>
                <div className="dossier-item-foot">{item.confidence == null ? "Confidence not separately recorded" : "Confidence in this finding " + Math.round(item.confidence * 100) + "%"}{item.severity == null ? "" : " · severity " + item.severity}{item.sourceEndpoint ? " · Source: " + (item.sourceProvider ?? "data source not recorded") + " " + item.sourceEndpoint + " (" + (item.sourceCompleteness ?? "completeness unknown") + ")" : " · Item-level source observation not linked"}{item.sourceObservedAt ? " · " + (item.sourceTimeType ?? "Source timestamp") + ": " + new Date(item.sourceObservedAt).toLocaleString() : ""}{item.relatedEntityAddress ? <> · Related {item.relatedEntityType ?? "entity"}: <a href={item.relatedEntityType === "token" ? "https://solscan.io/token/" + encodeURIComponent(item.relatedEntityAddress) : "https://solscan.io/account/" + encodeURIComponent(item.relatedEntityAddress)} target="_blank" rel="noreferrer">{shorten(item.relatedEntityAddress)}</a></> : ""}</div>
              </section>
            )) : <p className="muted">No evidence items were attached to this investigation. The correct result is insufficient evidence, not a clean bill of health.</p>}
          </div>
          <p className="dossier-footnote">Source endpoint paths, pagination metadata, linked entities and raw provider observations are preserved in the downloadable JSON case record. Where a finding does not carry an item-level source reference, the dossier does not invent one.</p>
        </article>
        {result.marketHistory?.candles && result.marketHistory.candles.length > 1 && <article className="panel market-chart-panel">
          <div className="panel-heading"><h3>Price history</h3><span className={chartDirection === "up" ? "chart-change up" : "chart-change down"}>{chartRange} · {chartCandles.length > 1 ? `${chartDirection === "up" ? "+" : ""}${(((chartCandles[chartCandles.length - 1].close / chartCandles[0].close) - 1) * 100).toFixed(2)}%` : "—"} · {chartCandles.length} points</span></div>
          {chartCandles.length > 1 ? <svg className="market-chart" viewBox="0 0 720 210" role="img" aria-label={`Daily closing price from ${chartCandles[0].date} to ${chartCandles[chartCandles.length - 1].date}`}>
            <line x1="18" y1="24" x2="702" y2="24" />
            <line x1="18" y1="106" x2="702" y2="106" />
            <line x1="18" y1="188" x2="702" y2="188" />
            <polyline className={`chart-line ${chartDirection}`} points={chartPath} />
          </svg> : <p className="muted">No candles are available in this time window.</p>}
          <div className="chart-foot"><span>{chartCandles[0]?.date.slice(0, 10) ?? "—"} → {chartCandles[chartCandles.length - 1]?.date.slice(0, 10) ?? "—"}</span><span>{result.marketHistory.pageCount ?? 0} pages · {result.marketHistory.historyTruncated ? ((result.marketHistory.pageCount ?? 0) >= 12 ? "12-page cap reached; older history may exist" : "pagination incomplete; older history may exist") : result.marketHistory.complete ? "provider history exhausted" : "history completeness unknown"}</span></div>
        </article>}
        {result.api_version === "v2" && (result.provider?.unavailableEndpoints.length ?? 0) > 0 && <article className="panel data-gap-panel">
          <div className="panel-heading"><h3>Data retrieval gaps</h3><span>{result.provider?.unavailableEndpoints.length} endpoint failures</span></div>
          <p className="muted">These are missing-data problems, not proof that trading, holders or liquidity are at zero. We leave affected results blank rather than guessing.</p>
          {result.provider?.unavailableEndpoints.map((item, index) => <div className="detail-row" key={index}>
            <span>{shorten(item.endpoint)}</span><b>HTTP {item.status || "unknown"} · {item.reason}</b>
          </div>)}
        </article>}
        {(secondaryMarketLoading || secondaryMarketError || secondaryMarket || secondaryMarketChecked) && <article className="panel secondary-market-panel">
          <div className="panel-heading"><h3>Cross-source market check</h3><span>DEX Screener · secondary source</span></div>
          {secondaryMarketLoading && <p className="muted">Checking a secondary Solana market-data source…</p>}
          {secondaryMarketError && <p className="muted">Secondary provider unavailable: {secondaryMarketError}. CoinGecko observations remain available above; this case has no independent secondary confirmation for the affected fields.</p>}
          {secondaryMarket && <>
            <p className="muted">A separate market-data check to compare with CoinGecko. If the sources disagree, both values are shown separately; they are not averaged or used to change the result.</p>
            <div className="metric-grid">
              <article className="metric-card"><p className="micro-label">PRICE (USD)</p><strong>{secondaryMarket.priceUsd == null ? "—" : `${secondaryMarket.priceUsd.toPrecision(6)}`}</strong><p>{secondaryMarket.tokenSymbol ?? result.token.symbol} / {secondaryMarket.quoteSymbol ?? "quote asset"}</p></article>
              <article className="metric-card"><p className="micro-label">POOL LIQUIDITY</p><strong>{money(secondaryMarket.liquidityUsd)}</strong><p>{secondaryMarket.dexId ?? "DEX"} · {secondaryMarket.returnedPairCount} eligible base-token pairs returned</p></article>
              <article className="metric-card"><p className="micro-label">24H VOLUME</p><strong>{money(secondaryMarket.volume24hUsd)}</strong><p>{secondaryMarket.buys24h ?? "—"} buys · {secondaryMarket.sells24h ?? "—"} sells</p></article>
              <article className="metric-card"><p className="micro-label">24H PRICE CHANGE</p><strong>{secondaryMarket.priceChange24hPct == null ? "—" : `${secondaryMarket.priceChange24hPct > 0 ? "+" : ""}${secondaryMarket.priceChange24hPct.toFixed(2)}%`}</strong><p>Current pair snapshot only; not a verified historical candle series.</p></article>
            </div>
            <div className="detail-grid">
              {result.token.price_usd != null && result.token.price_usd > 0 && secondaryMarket.priceUsd != null && <div className="detail-row"><span>Price variance vs CoinGecko</span><b>{(((secondaryMarket.priceUsd / result.token.price_usd) - 1) * 100) > 0 ? "+" : ""}{(((secondaryMarket.priceUsd / result.token.price_usd) - 1) * 100).toFixed(2)}%</b></div>}
              <div className="detail-row"><span>Secondary pair</span><b>{secondaryMarket.pairAddress ? shorten(secondaryMarket.pairAddress)  : "—"} · {secondaryMarket.pairUrl ? <a href={secondaryMarket.pairUrl} target="_blank" rel="noreferrer">View pair</a> : "No pair URL"}</b></div>
              <div className="detail-row"><span>Pool created</span><b>{secondaryMarket.poolCreatedAt ? new Date(secondaryMarket.poolCreatedAt).toLocaleString()  : "—"} · pool timestamp, not mint creation</b></div>
              <div className="detail-row"><span>Retrieved</span><b>{new Date(secondaryMarket.retrievedAt).toLocaleString()}</b></div>
            </div>
            <p className="muted">{secondaryMarket.limitations.join(" ")}</p>
          </>}
          {!secondaryMarketLoading && !secondaryMarketError && !secondaryMarket && <p className="muted">No eligible Solana pair with the investigated mint as the base token was returned by this source.</p>}
        </article>}
        
        {result.api_version === "v2" && result.activity && (
          <>
            <div className="section-heading"><span>{result.activity.requestedWindowDays}-DAY REQUESTED TOKEN TRADE ACTIVITY</span><span>ACTIVITY SUMMARY ONLY · COINGECKO</span></div>
            <div className="metric-grid two">
              <article className="metric-card"><p className="micro-label">BUY VOLUME (PRICED)</p><strong className="positive">{money(result.activity.buyVolumeUsd)}</strong><p>{tradeEndpointUnavailable ? "Not assessed: no trade records were returned." : `${result.activity.buyVolumePricedCount}/${result.activity.buyCount} buys priced · ${Math.round(result.activity.buyVolumeCoverage * 100)}% coverage`}</p></article>
              <article className="metric-card"><p className="micro-label">SELL VOLUME (PRICED)</p><strong className="danger">{money(result.activity.sellVolumeUsd)}</strong><p>{tradeEndpointUnavailable ? "Not assessed: no trade records were returned." : `${result.activity.sellVolumePricedCount}/${result.activity.sellCount} sells priced · ${Math.round(result.activity.sellVolumeCoverage * 100)}% coverage`}</p></article>
            </div>
            <div className="section-heading"><span>SHARE OF TRADING BY THE LARGEST WALLETS</span><span>SHARE OF TRADES FOUND · DOES NOT PROVE OWNERSHIP</span></div>
            <div className="metric-grid">
              <article className="metric-card"><p className="micro-label">TOP SELLER SHARE</p><strong className={tradeEndpointUnavailable ? "neutral" : concentrationTone(result.activity.topSellerShare, 0.25)}>{tradeEndpointUnavailable ? "—" : result.activity.topSellerShare == null ? "—" : Math.round(result.activity.topSellerShare * 100) + "%"}</strong><p>{tradeEndpointUnavailable ? "Not assessed: trade data unavailable." : result.activity.topSellerShare == null ? "No priced seller volume in the returned sample." : result.activity.topSellerShare >= 0.5 ? "High concentration: one observed sender accounts for at least half of priced selling." : result.activity.topSellerShare >= 0.25 ? "Elevated concentration: one sender accounts for a notable share of priced selling." : "Lower concentration in the observed priced sell sample."}</p></article>
              <article className="metric-card"><p className="micro-label">TOP FIVE SELLERS SHARE</p><strong className={tradeEndpointUnavailable ? "neutral" : concentrationTone(result.activity.topFiveSellerShare, 0.6)}>{tradeEndpointUnavailable ? "—" : result.activity.topFiveSellerShare == null ? "—" : Math.round(result.activity.topFiveSellerShare * 100) + "%"}</strong><p>{tradeEndpointUnavailable ? "Not assessed: trade data unavailable." : result.activity.topFiveSellerShare == null ? "No priced seller volume in the returned sample." : result.activity.topFiveSellerShare >= 0.8 ? `High concentration: the five largest observed sellers account for ${Math.round(result.activity.topFiveSellerShare * 100)}% of priced selling.` : result.activity.topFiveSellerShare >= 0.6 ? "Elevated concentration: a small group accounts for most priced selling." : "Lower concentration across the five largest observed sellers."}</p></article>
              <article className="metric-card"><p className="micro-label">TOP FIVE BUYERS SHARE</p><strong className={tradeEndpointUnavailable ? "neutral" : concentrationTone(result.activity.topFiveBuyerShare, 0.6)}>{tradeEndpointUnavailable ? "—" : result.activity.topFiveBuyerShare == null ? "—" : Math.round(result.activity.topFiveBuyerShare * 100) + "%"}</strong><p>{tradeEndpointUnavailable ? "Not assessed: trade data unavailable." : result.activity.topFiveBuyerShare == null ? "No priced buyer volume in the returned sample." : result.activity.topFiveBuyerShare >= 0.8 ? "High concentration: five observed buyers account for most priced buying." : result.activity.topFiveBuyerShare >= 0.6 ? "Elevated concentration among the five largest observed buyers." : "Lower concentration across the five largest observed buyers."}</p></article>
              <article className="metric-card"><p className="micro-label">SENDER COVERAGE</p><strong className={tradeEndpointUnavailable ? "neutral" : result.activity.senderConcentrationSampleComplete && result.activity.senderCoverage >= 0.8 ? "positive" : "neutral"}>{tradeEndpointUnavailable ? "—" : `${Math.round(result.activity.senderCoverage * 100)}%`}</strong><p>{tradeEndpointUnavailable ? "No trade records were returned, so the share of trades from each wallet cannot be checked." : result.activity.senderConcentrationSampleComplete ? "All pages for the requested period were retrieved." : "Some trade records may be missing, so these percentages may change."}</p></article>
            </div>
            <p className="muted">These warning levels are early review guides, not proven scam thresholds. A wallet that sends a transaction is not necessarily the owner. A high share of trades by a few wallets does not prove that they are controlled by one person or working together.</p>
            <div className="metric-grid two">
              <article className="metric-card"><p className="micro-label">LARGEST SALE FOUND</p><strong className="neutral">{money(result.activity.largestSellUsd)}</strong><p>Largest priced sell in the returned sample; {result.provider?.tradeWindowVerified ? "30-day query coverage verified" : "full 30-day coverage not verified"}. Size alone does not establish market impact.</p></article>
              <article className="metric-card"><p className="micro-label">PROVIDER-FLAGGED ANOMALIES</p><strong className={tradeEndpointUnavailable ? "neutral" : result.activity.providerFlaggedAnomalousTrades > 0 ? "danger" : "positive"}>{tradeEndpointUnavailable ? "—" : result.activity.providerFlaggedAnomalousTrades}</strong><p>{tradeEndpointUnavailable ? "No trade records were returned to evaluate." : result.activity.providerFlaggedAnomalousTrades > 0 ? `CoinGecko marked ${result.activity.providerFlaggedAnomalousTrades} trades as unusual in the records checked. The data returned does not include CoinGecko's reasons, so we cannot say exactly what was unusual.` : "CoinGecko did not flag any unusual trades in the records checked. This does not prove that no suspicious trades occurred."}</p></article>
            </div>
            <p className="muted">{tradeEndpointUnavailable ? `CoinGecko trade request unavailable (HTTP ${tradeEndpointUnavailable.status}); trade activity, sender concentration and pagination cannot be assessed. Zero retrieved records do not mean zero market activity.` : <>Trade aggregates are descriptive. They do not establish price impact, manipulation, wash trading, intent or common ownership. How much trade history was retrieved: {result.activity.paginationComplete ? "all pages returned by the data source were retrieved" : result.activity.recordsTruncated ? "the page limit was reached; more trades may exist" : "incomplete or not returned"}. The {result.activity.requestedWindowDays}-day period uses {result.provider?.tradeSamplingMode === "time_stratified_range" ? `${result.provider?.tradeSampleWindowCount ?? 0} separate time periods` : "older page-by-page retrieval"}; {result.provider?.tradeSamplingMode === "time_stratified_range" ? "CoinGecko exact-range access is available" : "exact-range access is not available and the legacy fallback is in use"}; {result.provider?.tradeWindowVerified ? "all ten query windows completed; observed trade count remains descriptive." : "the full date range has not been checked because some requested periods or result pages are missing."}</>}</p>
          </>
        )}
        {result.api_version === "v2" && result.walletCohortIntelligence && (
          <article className="panel evidence-panel">
            <div className="panel-heading"><h3>Patterns across wallets</h3><span>{result.walletCohortIntelligence.status.replaceAll("_", " ")}</span></div>
            <div className="detail-row"><span>Trades included in this check</span><b>{result.walletCohortIntelligence.coverage.observedTrades} trades · {result.walletCohortIntelligence.coverage.observedSenders} transaction senders</b></div>
            <div className="detail-row"><span>Wallet addresses / dates recorded</span><b>{Math.round(result.walletCohortIntelligence.coverage.senderCoverage * 100)}% / {Math.round((result.walletCohortIntelligence.coverage.timestampCoverage ?? 0) * 100)}% · {result.walletCohortIntelligence.coverage.paginationComplete ? "all result pages for the requested period were retrieved" : "some records may be missing"}</b></div>
            {result.walletCohortIntelligence.signals.length > 0 ? result.walletCohortIntelligence.signals.map((signal) => (
              <div className="metric-card" key={signal.id}>
                <p className="micro-label">REVIEW SIGNAL · NOT A VERDICT</p>
                <strong>{signal.label}</strong>
                <p>{signal.summary}</p>
                <p className="muted">Rule: {signal.threshold}</p>
                {signal.evidence.map((item) => (
                  <div className="detail-row" key={signal.id + item.sender}>
                    <span><a href={`https://solscan.io/account/${item.sender}`} target="_blank" rel="noreferrer">{shorten(item.sender)}</a></span>
                    <b>{item.buys} buys / {item.sells} sells · {item.firstBuyToSellMinutes == null ? "buy-to-sell interval unavailable" : `${item.firstBuyToSellMinutes} min first observed interval`}</b>
                  </div>
                ))}
              </div>
            )) : <p className="muted">{result.walletCohortIntelligence.status === "no_pattern_detected_in_sample" ? "No preset pattern across wallets was found in the records checked. This does not prove the token or its traders are safe." : "Not enough wallet addresses or trade history to check these patterns."}</p>}
            <p className="muted">{result.walletCohortIntelligence.interpretation}</p>
          </article>
        )}
        {result.api_version === "v2" ? (
          <div className="metric-grid two">
            <article className="metric-card"><p className="micro-label">HOW MUCH DATA WAS AVAILABLE</p><strong>{Math.round((result.evidence_coverage ?? 0) * 100)}%</strong><p>Coverage of eligible, independent evidence groups.</p></article>
            <article className="metric-card"><p className="micro-label">SEPARATE TYPES OF SUPPORTING DATA</p><strong>{result.independent_domains ?? 0}</strong><p>Different types of findings with enough data to assess. Context-only links are not counted.</p></article>
          </div>
        ) : (
          <div className="metric-grid two">
            <article className="metric-card"><p className="micro-label">TOKEN RISK</p><strong>{result.token_risk_score == null ? "Not scored" : result.token_risk_score + "/100"}</strong><p>Liquidity, FDV/market-cap, authority and holder signals.</p></article>
            <article className="metric-card"><p className="micro-label">NETWORK RISK</p><strong>{result.network_risk_score == null ? "Not scored" : result.network_risk_score + "/100"}</strong><p>Wallet PnL history and sampled drawdown associations.</p></article>
          </div>
        )}
        {result.api_version === "v2" && (
          <article className="panel evidence-panel">
            <div className="panel-heading"><h3>Compare saved investigations</h3><span>{tokenHistoryLoading ? "Loading saved cases…" : `${tokenHistory?.entryCount ?? 0} ${(tokenHistory?.entryCount ?? 0) === 1 ? "saved report" : "saved reports"}`}</span></div>
            {tokenHistory ? (
              <>
                <p className="muted">{tokenHistory.entries.length > 1 ? tokenHistory.interpretation : "Check this token again in the same browser session to compare saved reports. Changes are shown only when both reports used the same calculation method."}</p>
                {tokenHistory.entries.length > 1 && <p className="micro-label">COMPARISON BASIS: {tokenHistory.change.methodologyComparable === null ? "NOT ENOUGH PAST DATA" : tokenHistory.change.methodologyComparable ? "SAME CALCULATION METHOD" : "CALCULATION METHOD CHANGED · VALUES NOT COMPARED"}</p>}
                {tokenHistory.entries.length > 1 && (
                  <div className="metric-grid three">
                    <article className="metric-card"><p className="micro-label">DID THE RESULT CHANGE?</p><strong>{tokenHistory.change.verdictChanged === null ? "—" : tokenHistory.change.verdictChanged ? "YES" : "NO"}</strong><p>Latest case versus previous saved case.</p></article>
                    <article className="metric-card"><p className="micro-label">CHANGE IN RISK SCORE</p><strong>{tokenHistory.change.riskScoreDelta == null ? "—" : `${tokenHistory.change.riskScoreDelta > 0 ? "+" : ""}${tokenHistory.change.riskScoreDelta} pts`}</strong><p>Latest report minus the previous report. This does not predict future prices.</p></article>
                    <article className="metric-card"><p className="micro-label">CHANGE IN HOW MUCH DATA WAS AVAILABLE</p><strong>{tokenHistory.change.coverageDelta == null ? "—" : `${tokenHistory.change.coverageDelta > 0 ? "+" : ""}${Math.round(tokenHistory.change.coverageDelta * 100)} percentage points`}</strong><p>Change in eligible evidence coverage.</p></article>
                  </div>
                )}
                {tokenHistory.entries.length > 1 && (
                  <>
                    <div className="section-heading"><span>OBSERVED MARKET / ACTIVITY CHANGES</span><span>LATEST MINUS PREVIOUS SNAPSHOT</span></div>
                    <div className="metric-grid">
                      <article className="metric-card"><p className="micro-label">OBSERVED PRICE CHANGE</p><strong>{tokenHistory.change.metrics.priceChangePct == null ? "—" : `${tokenHistory.change.metrics.priceChangePct > 0 ? "+" : ""}${tokenHistory.change.metrics.priceChangePct}%`}</strong><p>Between saved investigation snapshots.</p></article>
                      <article className="metric-card"><p className="micro-label">CHANGE IN LIQUIDITY</p><strong>{tokenHistory.change.metrics.liquidityDeltaUsd == null ? "—" : `${tokenHistory.change.metrics.liquidityDeltaUsd > 0 ? "+" : ""}${money(tokenHistory.change.metrics.liquidityDeltaUsd)}`}</strong><p>Reported pooled liquidity field.</p></article>
                      <article className="metric-card"><p className="micro-label">CHANGE IN MARKET VALUE</p><strong>{tokenHistory.change.metrics.marketCapDeltaUsd == null ? "—" : `${tokenHistory.change.metrics.marketCapDeltaUsd > 0 ? "+" : ""}${money(tokenHistory.change.metrics.marketCapDeltaUsd)}`}</strong><p>Reported market-cap field.</p></article>
                      <article className="metric-card"><p className="micro-label">CHANGE IN 24-HOUR TRADING</p><strong>{tokenHistory.change.metrics.volume24hDeltaUsd == null ? "—" : `${tokenHistory.change.metrics.volume24hDeltaUsd > 0 ? "+" : ""}${money(tokenHistory.change.metrics.volume24hDeltaUsd)}`}</strong><p>Reported 24-hour volume field.</p></article>
                      <article className="metric-card"><p className="micro-label">TRADES FOUND DELTA</p><strong>{tokenHistory.change.metrics.tradeCountDelta == null ? "—" : (tokenHistory.change.metrics.tradeCountDelta > 0 ? "+" : "") + tokenHistory.change.metrics.tradeCountDelta}</strong><p>Returned trade sample count.</p></article>
                      <article className="metric-card"><p className="micro-label">CHANGE IN TRADERS FOUND</p><strong>{tokenHistory.change.metrics.uniqueTradersDelta == null ? "—" : (tokenHistory.change.metrics.uniqueTradersDelta > 0 ? "+" : "") + tokenHistory.change.metrics.uniqueTradersDelta}</strong><p>Distinct transaction senders in returned trades.</p></article>
                      <article className="metric-card"><p className="micro-label">CHANGE IN POOLS FOUND</p><strong>{tokenHistory.change.metrics.uniquePoolsDelta == null ? "—" : (tokenHistory.change.metrics.uniquePoolsDelta > 0 ? "+" : "") + tokenHistory.change.metrics.uniquePoolsDelta}</strong><p>Different trading pools in the records checked.</p></article>
                      <article className="metric-card"><p className="micro-label">CHANGE IN DATA-SOURCE WARNINGS</p><strong>{tokenHistory.change.metrics.anomalyFlagDelta == null ? "—" : (tokenHistory.change.metrics.anomalyFlagDelta > 0 ? "+" : "") + tokenHistory.change.metrics.anomalyFlagDelta}</strong><p>CoinGecko flags, not independent proof of manipulation.</p></article>
                      <article className="metric-card"><p className="micro-label">CHANGE IN LINKED WALLETS</p><strong>{tokenHistory.change.metrics.relatedWalletsDelta == null ? "—" : (tokenHistory.change.metrics.relatedWalletsDelta > 0 ? "+" : "") + tokenHistory.change.metrics.relatedWalletsDelta}</strong><p>Different wallets linked in the saved report.</p></article>
                      <article className="metric-card"><p className="micro-label">CHANGE IN TOP 10 HOLDER SHARE</p><strong>{tokenHistory.change.metrics.top10HolderConcentrationDeltaPct == null ? "—" : (tokenHistory.change.metrics.top10HolderConcentrationDeltaPct > 0 ? "+" : "") + tokenHistory.change.metrics.top10HolderConcentrationDeltaPct + " percentage points"}</strong><p>Share held by the 10 largest wallets. Shown only when percentage data is available for all 10.</p></article>
                    </div>
                    <p className="muted">These are observed field differences, not causal explanations or predictions. Missing values are left uncomputed.</p>
                  </>
                )}
                {tokenHistory.entries.map((entry) => (
                  <div className="detail-row" key={entry.investigationId}>
                    <span>{new Date(entry.createdAt).toLocaleString()} · {entry.methodologyVersion}</span>
                    <b>{entry.verdict ?? "NO CONCLUSION"} · {entry.riskScore == null ? "—" : entry.riskScore + "/100"} · {Math.round((entry.coverage ?? 0) * 100)}% of requested data returned</b>
                    <button type="button" className="refresh-button" onClick={() => void openHistory(entry.investigationId)}>VIEW REPORT</button>
                  </div>
                ))}
              </>
            ) : <p className="muted">{tokenHistoryLoading ? "Loading saved token investigations…" : "No earlier token investigations were found in this browser session."}</p>}
          </article>
        )}
        {result.api_version === "v2" && (
          <div className="detail-grid">
            <div className="detail-row"><span>Share held by the 10 largest wallets</span><b>{result.token.top10_holder_concentration_pct == null ? "Not returned" : `${result.token.top10_holder_concentration_pct.toFixed(2)}% · ${result.token.top_holders_sampled ?? 0} wallet records checked`}</b></div>
            <div className="detail-row"><span>Information available for the largest wallets</span><b>{result.provider?.holderSampleCount ?? result.token.top_holders_sampled ?? 0} / {result.provider?.holderTotalCount ?? "unknown"} total holders · {result.provider?.holderSampleComplete ? "requested top-40 sample retrieved" : "top-holder sample incomplete or unknown"} · {result.provider?.holderLedgerComplete ? "full holder ledger retrieved" : "bounded sample; not the full holder ledger"}</b></div>
            <div className="detail-row"><span>Trading-pool information</span><b>{(result.provider?.poolPages ?? 0) === 0 ? "Not retrieved" : `${result.provider?.poolRecords ?? 0} ${(result.provider?.poolRecords ?? 0) === 1 ? "pool" : "pools"} across ${result.provider?.poolPages ?? 0} ${(result.provider?.poolPages ?? 0) === 1 ? "page" : "pages"} · ${result.provider?.poolPaginationComplete ? "complete" : "partial / bounded"}`}</b></div>
            <div className="detail-row"><span>30-day change in holder count (early version; not included in the score)</span><b>{(result.holderTrend?.points ?? 0) === 0 ? (result.provider?.unavailableEndpoints.some((item) => item.endpoint.includes("/holders_chart")) ? "Unavailable — the data source did not provide holder history" : "No holder history was returned") : `${result.holderTrend?.change == null ? "Not enough past data" : `${result.holderTrend.change > 0 ? "+" : ""}${result.holderTrend.change} ${Math.abs(result.holderTrend.change) === 1 ? "holder" : "holders"} (${result.holderTrend.changePct == null ? "—" : `${result.holderTrend.changePct > 0 ? "+" : ""}${result.holderTrend.changePct.toFixed(2)}%`})`} · ${result.holderTrend?.points ?? 0} of 30 daily records · ${result.holderTrend?.latestCountMatchesCurrentInfo === true ? "latest point matches current count" : result.holderTrend?.latestCountMatchesCurrentInfo === false ? "latest point differs from current count" : "current count not comparable"} · ${result.holderTrend?.complete ? "complete" : "partial / unverified"}`}</b></div>
            <div className="detail-row"><span>Token trade sample</span><b>{tradeEndpointUnavailable ? `No trade records were returned (service status ${tradeEndpointUnavailable.status}) · no records does not mean there was no activity · date range unknown` : `${result.provider?.tradeRecords ?? 0} records · ${result.provider?.tradeSamplingMode === "time_stratified_range" ? `${result.provider?.tradeSampleWindowCount ?? 0} separate periods of ${result.provider?.tradeSampleWindowDays ?? 0} days` : `${result.provider?.tradePages ?? 0} older result pages`} · covering ${result.provider?.tradeSampleSpanSeconds ?? "an unknown number of"} seconds · ${result.provider?.tradeSampleWindowsWithMore ?? 0} periods with more records available · ${result.provider?.tradePayloadSizeLimitReached ? "maximum data limit reached" : result.provider?.tradePaginationComplete ? "all available result pages were retrieved" : "incomplete sample"} · ${result.provider?.tradeWindowVerified ? "full 30-day period checked" : "full 30-day period not confirmed"}`}</b></div>
            <div className="detail-row"><span>Available price history</span><b>{result.marketHistory?.totalVolumeUsd == null ? "Volume not returned" : `${result.marketHistory.totalVolumeUsd.toLocaleString()}`} total trading value across the available history · {result.marketHistory?.priceChangePct == null ? "30-day price change not returned" : `30-day ${result.marketHistory.priceChangePct > 0 ? "+" : ""}${result.marketHistory.priceChangePct.toFixed(2)}%`} · {result.marketHistory?.points ?? 0} daily price records · {result.marketHistory?.source === "pool_fallback" ? "price history from a leading trading pool" : result.marketHistory?.source === "token_ohlcv" ? "token price history" : "unavailable"} · {result.marketHistory?.complete ? "provider history exhausted" : "partial / truncated"}</b></div>
            <div className="detail-row"><span>Liquidity added to or removed from supported pools (not included in the score)</span><b>{result.provider?.liquidityEvents?.poolAddress ? `${result.provider?.liquidityEvents?.eventCount} ${result.provider?.liquidityEvents?.eventCount === 1 ? "event" : "events"} · ${result.provider?.liquidityEvents?.addCount} ${result.provider?.liquidityEvents?.addCount === 1 ? "add" : "adds"} / ${result.provider?.liquidityEvents?.removeCount} ${result.provider?.liquidityEvents?.removeCount === 1 ? "removal" : "removals"} · ${money(result.provider?.liquidityEvents?.totalVolumeUsd)} total value of all changes · ${result.provider?.liquidityEvents?.dex} · ${result.provider?.liquidityEvents?.poolAgeDays ?? "unknown"}d trading-pool age · ${result.provider?.liquidityEvents?.pageCount} ${result.provider?.liquidityEvents?.pageCount === 1 ? "result page" : "result pages"} · ${result.provider?.liquidityEvents?.complete ? "all available result pages were retrieved" : "incomplete sample"} · records available since ${result.provider?.liquidityEvents?.historyAvailableFrom}` : "No active supported trading pool was found in the limited pool sample"}{result.provider?.liquidityEvents?.largestRemoveUsd == null ? "" : ` · largest sampled removal ${money(result.provider?.liquidityEvents?.largestRemoveUsd)}`}</b></div>
          </div>
        )}
        <div className="detail-grid">
          <article className="panel"><div className="panel-heading"><h3>{result.api_version === "v2" ? "Types of findings" : "Token findings"}</h3><span>{result.token_signals.length} types of findings</span></div>{result.token_signals.length ? result.token_signals.map((item, index) => <div className="detail-row" key={index}><span>{item.label}</span><b>{item.detail}</b></div>) : <p className="muted">No notable findings were returned from the available data.</p>}<div className="detail-row"><span>Money available to trade in a pool</span><b>{money(result.token.liquidity_usd)}</b></div><div className="detail-row"><span>Market value</span><b>{money(result.token.market_cap_usd)}</b></div><div className="detail-row"><span>Estimated token value if all tokens were in circulation</span><b>{money(result.token.fdv_usd)}</b></div></article>

        </div>
        <details className="panel evidence-panel detail-disclosure"><summary><span>What we checked and what is missing</span><small>{result.evidence.length} evidence groups · {result.limitations.length} caveats</small></summary>
                    <article className="panel evidence-panel"><div className="panel-heading"><h3>Data coverage</h3><span>Source retrieval</span></div>{result.evidence.map((item, index) => <div className="detail-row" key={index}><span>{item.label}</span><b>{item.detail}</b></div>)}<div className="limitations"><p className="micro-label">What this report cannot confirm</p>{result.limitations.map((item, index) => <p key={index}>— {item}</p>)}</div></article>
        </details>
      </section>}

      {activeTab === "cases" && <section className="history-section">
        <div className="section-heading"><div><p className="eyebrow">PERSISTENT CASE MEMORY</p><h2>Recent investigations</h2></div><button className="refresh-button" onClick={() => void loadHistory()} type="button">Reload</button></div>
        <div className="history-panel">{historyLoading ? <p className="muted">Loading investigation history…</p> : history.length ? history.map((item) => <button type="button" className="history-item" key={item.id} onClick={() => void openHistory(item.id)}><span><b>{item.token_name || item.token_symbol || "Unknown token"}</b><code>{shorten(item.token_address)}</code></span><span className="history-right"><b>{item.verdict}</b><small>{new Date(item.created_at).toLocaleString()}</small></span></button>) : <p className="muted">You have no saved investigations in this browser session yet.</p>}</div>
      </section>}
      <nav className="bottom-tabs" aria-label="Main navigation">
        <button type="button" className={activeTab === "token" ? "active" : ""} onClick={() => switchTab("token")}>TOKEN</button>
        <button type="button" className={activeTab === "wallet" ? "active" : ""} onClick={() => setActiveTab("wallet")}>TRACE</button>
        <button type="button" className={activeTab === "cases" ? "active" : ""} onClick={() => switchTab("cases")}>CASES</button>
      </nav>
      <footer className="footer">TOKENCASEBOOK <span>·</span> SOLANA DATA <span>·</span> CHECK THE FACTS BEFORE YOU DECIDE</footer>
    </main>
  );
}