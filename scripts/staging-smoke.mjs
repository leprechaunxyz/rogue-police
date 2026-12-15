const smokeVersion = "2026-12-12.33";
const webOrigin = (process.env.RP_STAGING_WEB_ORIGIN ?? "https://rogue-police-web-staging.leprechaunxyz.workers.dev").replace(/\/$/, "");
const tokenMint = "So11111111111111111111111111111111111111112";
const observedWallet = "BfZJDayNmQVrKn6uB8djVrTdhofUeSeNj9x4XCBsxg55";

async function readJson(response) {
  return response.json().catch(() => ({}));
}

async function createSession() {
  const bootstrap = () => fetch(webOrigin + "/api/v2/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  let response = await bootstrap();
  if (response.status === 429) {
    const retryAfterSeconds = Number(response.headers.get("retry-after"));
    if (!Number.isFinite(retryAfterSeconds) || retryAfterSeconds < 1 || retryAfterSeconds > 120) {
      throw new Error("Initial session bootstrap was rate limited without a valid bounded Retry-After.");
    }
    await new Promise((resolve) => setTimeout(resolve, (retryAfterSeconds + 1) * 1000));
    response = await bootstrap();
  }
  const body = await readJson(response);
  if (!response.ok || body.ok !== true) {
    throw new Error("Session bootstrap failed with HTTP " + response.status);
  }
  const setCookie = response.headers.get("set-cookie") ?? "";
  const cookie = setCookie.split(";").map((part) => part.trim()).find((part) => part.startsWith("rp_session="));
  if (!cookie) throw new Error("Session bootstrap did not return the HttpOnly session cookie.");
  return cookie;
}

async function apiRequest(path, cookie, init = {}) {
  const response = await fetch(webOrigin + path, {
    ...init,
    headers: { Cookie: cookie, ...(init.headers ?? {}) },
    cache: "no-store",
    signal: AbortSignal.timeout(90_000),
  });
  const body = await readJson(response);
  if (!response.ok) return { __httpStatus: response.status, __error: body?.error ?? { code: "API_ERROR" } };
  return body;
}

async function assertSessionBootstrapQuota() {
  let secondCookie = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const response = await fetch(webOrigin + "/api/v2/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const body = await readJson(response);
    if (attempt < 4) {
      if (!response.ok || body.ok !== true) {
        throw new Error("Session bootstrap quota exhausted before the configured limit (HTTP " + response.status + ").");
      }
      const setCookie = response.headers.get("set-cookie") ?? "";
      const cookie = setCookie.split(";").map((part) => part.trim()).find((part) => part.startsWith("rp_session="));
      if (!cookie) throw new Error("An allowed session bootstrap did not return its HttpOnly cookie.");
      if (attempt === 0) secondCookie = cookie;
      continue;
    }
    if (
      response.status !== 429 ||
      !response.headers.get("retry-after") ||
      body?.error?.code !== "SESSION_RATE_LIMITED"
    ) {
      throw new Error("The sixth session bootstrap did not return the expected 429 quota response (HTTP " + response.status + ", code " + (body?.error?.code ?? "none") + ", Retry-After " + (response.headers.get("retry-after") ?? "missing") + ").");
    }
  }
  if (!secondCookie) throw new Error("Could not capture a second isolated browser session.");
  return secondCookie;
}

const webResponse = await fetch(webOrigin + "/", { cache: "no-store", signal: AbortSignal.timeout(20_000) });
const html = await webResponse.text();
if (!webResponse.ok || !html.toLowerCase().includes("rogue police")) {
  throw new Error("Staging web application did not return the Rogue Police page (HTTP " + webResponse.status + ").");
}

const healthResponse = await fetch(webOrigin + "/api/v2/health", {
  cache: "no-store",
  signal: AbortSignal.timeout(20_000),
});
const health = await readJson(healthResponse);
if (!healthResponse.ok || health.databaseReachable !== true || health.coinGeckoConfigured !== true) {
  throw new Error("Staging health/provider configuration check failed.");
}

const cookie = await createSession();
const secondCookie = await assertSessionBootstrapQuota();
const tokenPayload = await apiRequest("/api/v2/investigations/token", cookie, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ mint: tokenMint }),
});
const token = tokenPayload.result ?? null;

const walletPayload = await apiRequest("/api/v2/investigations/wallet", cookie, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ address: observedWallet }),
});
const wallet = walletPayload.result ?? null;
let walletCasePayload = null;
if (wallet?.investigationId) {
  walletCasePayload = await apiRequest("/api/v2/investigations/" + encodeURIComponent(wallet.investigationId), cookie);
  if (!walletCasePayload.result?.investigation || !Array.isArray(walletCasePayload.result.observations)) {
    throw new Error("The originating session could not reopen its wallet investigation.");
  }
}

const walletObservations = walletCasePayload?.result?.observations ?? [];
const walletSnapshot = walletCasePayload?.result?.snapshots?.at(-1);
const walletSnapshotPayload = walletSnapshot?.payload ?? {};
const persistedWalletAnnotations = Array.isArray(walletSnapshotPayload.report?.annotations)
  ? walletSnapshotPayload.report.annotations
  : [];
const walletAnnotationEvidence = (walletCasePayload?.result?.evidence ?? [])
  .filter((item) => item.evidence_class === "annotation");

const primaryCaseId = token?.investigationId ?? wallet?.investigationId ?? null;
let casePayload = null;
let historyPayload = null;
if (primaryCaseId) {
  casePayload = await apiRequest("/api/v2/investigations/" + encodeURIComponent(primaryCaseId), cookie);
  if (!casePayload.result?.investigation || !Array.isArray(casePayload.result.observations)) {
    throw new Error("The originating session could not reopen its saved case.");
  }
  historyPayload = await apiRequest("/api/v2/history", cookie);
  if (!Array.isArray(historyPayload.items) || !historyPayload.items.some((item) => item.id === primaryCaseId)) {
    throw new Error("The originating session could not read its own investigation history.");
  }
} else {
  historyPayload = await apiRequest("/api/v2/history", cookie);
  if (!Array.isArray(historyPayload.items)) throw new Error("History endpoint returned an invalid response.");
}

let tokenHistoryPayload = null;
let graphPayload = null;
if (token?.investigationId) {
  tokenHistoryPayload = await apiRequest("/api/v2/history/token/" + encodeURIComponent(tokenMint), cookie);
  if (!Array.isArray(tokenHistoryPayload.result?.entries) || !tokenHistoryPayload.result.entries.some((item) => item.investigationId === token.investigationId)) {
    throw new Error("Token history did not include the current session's saved case.");
  }
  graphPayload = await apiRequest("/api/v2/graph/wallet/" + encodeURIComponent(observedWallet), cookie);
  if (!Array.isArray(graphPayload.result?.connections)) {
    throw new Error("Wallet graph endpoint returned an invalid response.");
  }
}

const tokenTraderEvidence = (casePayload?.result?.evidence ?? [])
  .filter((item) => String(item.title ?? "").startsWith("Observed token trader #"));
const tokenAuditEvent = (casePayload?.result?.auditEvents ?? [])
  .find((item) => item.action === "investigation.persisted");
const tokenSubjectEntityId = casePayload?.result?.investigation?.subject_entity_id;
if (
  !tokenAuditEvent ||
  tokenAuditEvent.payload?.subjectEntityId !== tokenSubjectEntityId
) {
  throw new Error("Atomic audit event did not retain the persisted subject entity reference.");
}
const tradeSamplingMode = token.provider?.tradeSamplingMode;
const tradeSampleWindowCount = Number(token.provider?.tradeSampleWindowCount ?? 0);
const tradeSampleSpanSeconds = token.provider?.tradeSampleSpanSeconds;
const expectedTradeWindowVerified =
  tradeSamplingMode === "time_stratified_range" &&
  tradeSampleWindowCount === 10 &&
  token.provider?.tradePaginationComplete === true &&
  token.provider?.tradePayloadSizeLimitReached !== true &&
  typeof tradeSampleSpanSeconds === "number" &&
  tradeSampleSpanSeconds >= 29 * 24 * 60 * 60;
if (
  !["time_stratified_range", "legacy_cursor"].includes(tradeSamplingMode) ||
  token.provider?.tradeWindowVerified !== expectedTradeWindowVerified ||
  (tradeSamplingMode === "time_stratified_range" && tradeSampleWindowCount !== 10)
) {
  throw new Error("Token trade sample verification does not match its range, pagination, and observed timestamp coverage.");
}
if (
  tokenTraderEvidence.length > 0 &&
  tokenTraderEvidence.some((item) =>
    item.detail?.includes("retrieved 30-day sample") ||
    (expectedTradeWindowVerified
      ? !item.detail?.includes("all windows are complete")
      : !item.detail?.includes("not verified"))
  )
) {
  throw new Error("Token trader graph evidence overstates the sampled 30-day trade range.");
}

const traderEvidenceIds = new Set(tokenTraderEvidence.map((item) => item.id));
const linkedTraderEvidenceIds = new Set(
  (casePayload?.result?.evidenceLinks ?? [])
    .filter((link) =>
      traderEvidenceIds.has(link.evidence_id) &&
      link.related_entity_type === "wallet" &&
      typeof link.related_entity_address === "string" &&
      link.related_entity_address.length > 0
    )
    .map((link) => link.evidence_id),
);
const linkedTraderEvidenceCount = linkedTraderEvidenceIds.size;
const recurringSellerEvidence = tokenTraderEvidence.filter(
  (item) => item.title?.includes("recurring seller (sample)"),
);
if (linkedTraderEvidenceCount !== tokenTraderEvidence.length) {
  throw new Error("A token trader evidence item is missing its wallet graph address link.");
}
if (
  recurringSellerEvidence.some((item) =>
    tradeSamplingMode !== "time_stratified_range" ||
    !item.detail?.includes("this meets the descriptive recurring-seller threshold") ||
    !item.detail?.includes("does not establish beneficial ownership") ||
    !item.detail?.includes("price impact")
  )
) {
  throw new Error("Recurring-seller evidence is missing its time-window basis or neutral attribution disclaimers.");
}

const tradeCoverageReason = token.provider?.incompleteEndpoints?.find(
  (item) => item.endpoint?.includes("/trades/range"),
)?.reason;
const ohlcvCoverageReason = token.provider?.incompleteEndpoints?.find(
  (item) => item.endpoint?.includes("/ohlcv"),
)?.reason;
if (
  token.provider?.tradeWindowVerified === true
    ? tradeCoverageReason || token.provider.tradePaginationComplete !== true || token.provider.tradeRecordsTruncated !== false
    : !tradeCoverageReason ||
      !/^Retrieved \d+ trades across (?:10|[1-9] of 10) time-stratified 3-day windows; \d+ windows? (?:has|have) additional cursor pages(?:; \d+ windows? were not sampled because the payload budget was reached)?; observed span (\d+|unknown) seconds; full 30-day coverage is not verified\.$/.test(tradeCoverageReason)
) {
  throw new Error("Trade pagination and temporal-coverage diagnostics do not explain the live bounded sample: " + (tradeCoverageReason ?? "missing"));
}
if (token.provider?.ohlcvComplete === true) {
  if (ohlcvCoverageReason || token.provider.ohlcvPoints < 30) {
    throw new Error("OHLCV is marked complete without at least 30 candles or while an incomplete-endpoint diagnostic remains.");
  }
} else if (
  !ohlcvCoverageReason ||
  !/^Returned \d+ OHLCV candles for a 30-day request; full 30-day price history is not verified\.$/.test(ohlcvCoverageReason)
) {
  throw new Error("OHLCV incomplete-endpoint diagnostics do not explain the live candle limit: " + (ohlcvCoverageReason ?? "missing"));
}

const isolatedHistory = await apiRequest("/api/v2/history", secondCookie);
if (!Array.isArray(isolatedHistory.items) || (primaryCaseId && isolatedHistory.items.some((item) => item.id === primaryCaseId))) {
  throw new Error("Session isolation failed: a second browser session could see the first session's case.");
}

const summary = {
  web: { http: webResponse.status, pageTitlePresent: html.toLowerCase().includes("rogue police") },
  health: { http: healthResponse.status, databaseReachable: health.databaseReachable, coinGeckoConfigured: health.coinGeckoConfigured },
  token: {
    httpStatus: tokenPayload.__httpStatus ?? 200,
    errorCode: tokenPayload.__error?.code ?? null,
    status: token?.status ?? "not-persisted",
    verdict: token?.assessment?.verdict ?? null,
    coverage: token?.provider?.coverage ?? null,
    successfulEndpoints: token?.provider?.successfulEndpoints?.length ?? 0,
    incompleteEndpoints: token?.provider?.incompleteEndpoints?.length ?? 0,
    unavailableEndpoints: token?.provider?.unavailableEndpoints?.length ?? 0,
    poolPages: token?.provider?.poolPages ?? 0,
    poolRecords: token?.provider?.poolRecords ?? 0,
    poolPaginationComplete: token?.provider?.poolPaginationComplete ?? null,
    poolRecordsTruncated: token?.provider?.poolRecordsTruncated ?? null,
    holderSampleCount: token?.provider?.holderSampleCount ?? 0,
    holderTotalCount: token?.provider?.holderTotalCount ?? null,
    holderSampleComplete: token?.provider?.holderSampleComplete ?? null,
    holderHistoryPoints: token?.provider?.holderHistoryPoints ?? 0,
    holderHistoryComplete: token?.provider?.holderHistoryComplete ?? null,
    tradePages: token?.provider?.tradePages ?? 0,
    tradeRecords: token?.provider?.tradeRecords ?? 0,
    tradeSamplingMode: token?.provider?.tradeSamplingMode ?? "unknown",
    tradeSampleWindowCount: token?.provider?.tradeSampleWindowCount ?? 0,
    tradeSampleWindowDays: token?.provider?.tradeSampleWindowDays ?? 0,
    tradeSampleWindowPageLimit: token?.provider?.tradeSampleWindowPageLimit ?? 0,
    tradeSampleWindowsQueried: token?.provider?.tradeSampleWindowsQueried ?? 0,
    tradeSampleWindowsUnqueried: token?.provider?.tradeSampleWindowsUnqueried ?? 0,
    tradeSampleWindowsWithMore: token?.provider?.tradeSampleWindowsWithMore ?? 0,
    tradePaginationComplete: token?.provider?.tradePaginationComplete ?? null,
    tradeRecordsTruncated: token?.provider?.tradeRecordsTruncated ?? null,
    tradeSampleSpanSeconds: token?.provider?.tradeSampleSpanSeconds ?? null,
    tradePayloadBytes: token?.provider?.tradePayloadBytes ?? 0,
    tradePayloadSizeLimitReached: token?.provider?.tradePayloadSizeLimitReached ?? false,
    tradeWindowVerified: token?.provider?.tradeWindowVerified ?? null,
    incompleteEndpointDetails: token?.provider?.incompleteEndpoints ?? [],
    traderEvidenceCount: tokenTraderEvidence.length,
    linkedTraderEvidenceCount,
    recurringSellerEvidenceCount: recurringSellerEvidence.length,
    tradeCoverageReason,
    ohlcvCoverageReason,
    auditSubjectReferenceMatches: tokenAuditEvent?.payload?.subjectEntityId === tokenSubjectEntityId,
    ohlcvPoints: token?.provider?.ohlcvPoints ?? 0,
    ohlcvComplete: token?.provider?.ohlcvComplete ?? false,
    ohlcvSource: token?.provider?.ohlcvSource ?? "unavailable",
    ohlcvTotalVolumeUsd: token?.provider?.ohlcvTotalVolumeUsd ?? null,
    ohlcvPriceChangePct: token?.provider?.ohlcvPriceChangePct ?? null,
    holderTrendChange: token?.holderTrend?.change ?? null,
    holderTrendChangePct: token?.holderTrend?.changePct ?? null,
    holderTrendLatestMatchesInfo: token?.holderTrend?.latestCountMatchesCurrentInfo ?? null,
    persistedObservations: token?.investigationId ? (casePayload?.result?.observations?.length ?? 0) : 0,
    tokenHistoryEntries: tokenHistoryPayload?.result?.entryCount ?? 0,
    graphConnections: graphPayload?.result?.connectionCount ?? 0,
  },
  wallet: {
    httpStatus: walletPayload.__httpStatus ?? 200,
    errorCode: walletPayload.__error?.code ?? null,
    status: wallet?.status ?? "not-persisted",
    coverage: wallet?.provider?.coverage ?? null,
    successfulEndpoints: wallet?.provider?.successfulEndpoints?.length ?? 0,
    unavailableEndpoints: wallet?.provider?.unavailableEndpoints?.length ?? 0,
    balancePages: wallet?.provider?.balancePages ?? 0,
    balanceRecords: wallet?.provider?.balanceRecords ?? 0,
    balancePaginationComplete: wallet?.provider?.balancePaginationComplete ?? null,
    balanceRecordsTruncated: wallet?.provider?.balanceRecordsTruncated ?? null,
    tradePages: wallet?.provider?.tradePages ?? 0,
    transferPages: wallet?.provider?.transferPages ?? 0,
    observedTradeCount: wallet?.wallet?.observedTradeCount ?? 0,
    observedTransferCount: wallet?.wallet?.observedTransferCount ?? 0,
    pnlPages: wallet?.provider?.pnlPages ?? 0,
    pnlRecords: wallet?.provider?.pnlRecords ?? 0,
    pnlTotalRecords: wallet?.provider?.pnlTotalRecords ?? null,
    pnlPaginationComplete: wallet?.provider?.pnlPaginationComplete ?? null,
    pnlRecordsTruncated: wallet?.provider?.pnlRecordsTruncated ?? null,
    annotationCount: wallet?.annotations?.length ?? 0,
    persistedAnnotationCount: persistedWalletAnnotations.length,
    annotationEvidenceCount: walletAnnotationEvidence.length,
  },
  sessionBootstrapQuota: "passed",
  sessionIsolation: "passed",
};
console.log("STAGING_RUNTIME_SMOKE " + JSON.stringify({ version: smokeVersion, ...summary }));
if (!wallet || !wallet.investigationId || !["complete", "partial"].includes(wallet.status) || (wallet.provider?.successfulEndpoints?.length ?? 0) < 2) {
  throw new Error("Wallet investigation did not produce a persisted case with at least two successful CoinGecko sources (HTTP " + (walletPayload.__httpStatus ?? 200) + ", " + (walletPayload.__error?.code ?? wallet?.status ?? "NO_RESULT") + ").");
}
if (
  !Number.isInteger(wallet.provider?.balancePages) ||
  wallet.provider.balancePages < 1 ||
  wallet.provider.balanceRecords !== wallet.wallet?.balanceAssetCount ||
  typeof wallet.provider.balancePaginationComplete !== "boolean"
) {
  throw new Error("Wallet balance pagination metadata is missing or inconsistent with the persisted wallet balance count.");
}
if (!token || !["complete", "partial"].includes(token.status)) {
  throw new Error("Token investigation did not produce a persisted partial/complete case (HTTP " + (tokenPayload.__httpStatus ?? 200) + ", " + (tokenPayload.__error?.code ?? "NO_RESULT") + ").");
}

if (
  !Array.isArray(wallet.annotations) ||
  wallet.annotations.length === 0 ||
  persistedWalletAnnotations.length !== wallet.annotations.length ||
  walletAnnotationEvidence.length !== wallet.annotations.length ||
  walletAnnotationEvidence.some((item) => Number(item.severity) !== 0 || item.polarity !== "neutral")
) {
  throw new Error("Wallet sample annotations are not consistently returned, persisted, and represented as neutral non-scoring evidence.");
}
const walletTradeObservation = walletObservations.find((item) => item.endpoint?.includes("/trades"));
const walletTransferObservation = walletObservations.find((item) => item.endpoint?.includes("/transfers"));
const walletPnlObservation = walletObservations.find((item) => item.endpoint?.includes("/pnl"));
const walletTradePagination = walletTradeObservation?.pagination ?? {};
const walletTransferPagination = walletTransferObservation?.pagination ?? {};
const walletPnlPagination = walletPnlObservation?.pagination ?? {};
if (
  !Number.isInteger(wallet.provider?.pnlPages) ||
  wallet.provider.pnlPages < 1 ||
  !Number.isInteger(wallet.provider?.pnlRecords) ||
  !(wallet.provider.pnlTotalRecords === null || Number.isInteger(wallet.provider.pnlTotalRecords)) ||
  walletTradePagination.pageCount !== wallet.provider.tradePages ||
  walletTradePagination.returnedRecordCount !== wallet.wallet?.observedTradeCount ||
  walletTransferPagination.pageCount !== wallet.provider.transferPages ||
  walletTransferPagination.returnedRecordCount !== wallet.wallet?.observedTransferCount ||
  walletPnlPagination.pageCount !== wallet.provider.pnlPages ||
  walletPnlPagination.returnedRecordCount !== wallet.provider.pnlRecords ||
  walletPnlPagination.totalRecords !== wallet.provider.pnlTotalRecords ||
  (walletPnlPagination.complete ?? false) !== wallet.provider.pnlPaginationComplete ||
  (walletPnlPagination.hasMore ?? false) !== wallet.provider.pnlRecordsTruncated
) {
  throw new Error("Wallet activity/PnL pagination metadata differs between the live response and persisted case observations.");
}

if (
  !Number.isInteger(token.provider?.poolPages) ||
  token.provider.poolPages < 1 ||
  !Number.isInteger(token.provider.poolRecords) ||
  typeof token.provider.poolPaginationComplete !== "boolean" ||
  typeof token.provider.poolRecordsTruncated !== "boolean" ||
  token.provider.poolPages > 15 ||
  (token.provider.poolPages === 15 &&
    (token.provider.poolPaginationComplete !== false || token.provider.poolRecordsTruncated !== true)) ||
  !Number.isInteger(token.provider.holderSampleCount) ||
  typeof token.provider.holderSampleComplete !== "boolean" ||
  !(token.provider.holderTotalCount === null || Number.isInteger(token.provider.holderTotalCount)) ||
  !Number.isInteger(token.provider.holderHistoryPoints) ||
  !(typeof token.provider.holderHistoryComplete === "boolean" ||
    (token.provider.holderHistoryComplete === null && token.provider.holderHistoryPoints === 0)) ||
  token.holderTrend?.requestedDays !== 30 ||
  !(token.holderTrend?.latestCountMatchesCurrentInfo === null || typeof token.holderTrend?.latestCountMatchesCurrentInfo === "boolean")
) {
  throw new Error("Token pool pagination or top-holder sample metadata is missing or malformed.");
}
const poolObservation = casePayload?.result?.observations?.find((item) => item.endpoint?.includes("/pools"));
const holderObservation = casePayload?.result?.observations?.find((item) => item.endpoint?.includes("/top_holders"));
const holderChartObservation = casePayload?.result?.observations?.find((item) => item.endpoint?.includes("/holders_chart"));
const tradeObservation = casePayload?.result?.observations?.find((item) => item.endpoint?.includes("/trades"));
const liquidityObservation = casePayload?.result?.observations?.find((item) => item.endpoint?.includes("/liquidity_events"));
const liquidityPagination = liquidityObservation?.pagination ?? {};
const liquidityEvents = token.provider?.liquidityEvents;
const ohlcvObservation = casePayload?.result?.observations?.find((item) => item.endpoint?.includes("/ohlcv/"));
const ohlcvPagination = ohlcvObservation?.pagination ?? {};
const poolPagination = poolObservation?.pagination ?? {};
const poolCoverageReason = token.provider?.incompleteEndpoints?.find((item) => item.endpoint?.includes("/pools"))?.reason;
const holderPagination = holderObservation?.pagination ?? {};
const holderChartPagination = holderChartObservation?.pagination ?? {};
const tradePagination = tradeObservation?.pagination ?? {};
if (
  !liquidityEvents ||
  !Number.isInteger(liquidityEvents.pageCount) ||
  liquidityEvents.pageCount < 0 ||
  liquidityEvents.pageCount > 3 ||
  !Number.isInteger(liquidityEvents.eventCount) ||
  liquidityEvents.eventCount < 0 ||
  liquidityEvents.eventCount > liquidityEvents.pageCount * 50 ||
  !Number.isInteger(liquidityEvents.addCount) ||
  !Number.isInteger(liquidityEvents.removeCount) ||
  liquidityEvents.eventCount !== liquidityEvents.addCount + liquidityEvents.removeCount ||
  typeof liquidityEvents.complete !== "boolean" ||
  liquidityEvents.historyAvailableFrom !== "2026-05"
) {
  throw new Error("Liquidity-event summary is missing or violates the bounded cursor contract.");
}
if (liquidityEvents.poolAddress) {
  if (
    !["pumpswap", "meteora-damm-v2"].includes(liquidityEvents.dex) ||
    !Number.isFinite(liquidityEvents.poolAgeDays) ||
    !["supported_pool_with_29d_age_and_observed_sells", "oldest_supported_pool_with_observed_sells_age_limited"].includes(liquidityEvents.poolSelection) ||
    !liquidityObservation ||
    liquidityPagination.poolAddress !== liquidityEvents.poolAddress ||
    liquidityPagination.pageCount !== liquidityEvents.pageCount ||
    liquidityPagination.returnedRecordCount !== liquidityEvents.eventCount ||
    (liquidityObservation.completeness === "complete" && !liquidityEvents.complete)
  ) {
    throw new Error("Liquidity-event pool selection or persisted observation differs from the live summary.");
  }
} else if (liquidityObservation || liquidityEvents.pageCount !== 0 || liquidityEvents.eventCount !== 0) {
  throw new Error("Liquidity events were persisted without an eligible supported pool.");
}
console.log("STAGING_LIQUIDITY_EVENTS " + JSON.stringify({
  poolAddress: liquidityEvents.poolAddress,
  dex: liquidityEvents.dex,
  poolAgeDays: liquidityEvents.poolAgeDays,
  poolSelection: liquidityEvents.poolSelection,
  pageCount: liquidityEvents.pageCount,
  eventCount: liquidityEvents.eventCount,
  addCount: liquidityEvents.addCount,
  removeCount: liquidityEvents.removeCount,
  totalVolumeUsd: liquidityEvents.totalVolumeUsd,
  largestRemoveUsd: liquidityEvents.largestRemoveUsd,
  complete: liquidityEvents.complete,
  unavailable: token.provider?.unavailableEndpoints?.find((item) => item.endpoint?.includes("/liquidity_events")) ?? null,
}));
console.log("STAGING_OHLCV_CANDIDATES " + JSON.stringify({
  source: ohlcvPagination.source ?? token.provider.ohlcvSource,
  returnedPoints: ohlcvPagination.returnedPoints ?? token.provider.ohlcvPoints,
  poolFallbackAttempt: ohlcvPagination.poolFallbackAttempt ?? null,
  tokenEndpointCandidate: ohlcvPagination.tokenEndpointCandidate ?? null,
  tokenEndpointError: ohlcvPagination.tokenEndpointError ?? null,
}));
const observedPoolRows = (poolObservation?.payload?.pages ?? [])
  .flatMap((page) => Array.isArray(page?.data) ? page.data : []);
const baseSidePools = observedPoolRows.filter((pool) => {
  const baseTokenId = pool?.relationships?.base_token?.data?.id;
  return baseTokenId === `solana_${tokenMint}` || baseTokenId === tokenMint;
}).sort((a, b) =>
  Number(b?.attributes?.reserve_in_usd ?? 0) - Number(a?.attributes?.reserve_in_usd ?? 0)
);
if (ohlcvPagination.source === "pool_fallback") {
  const selectedPoolAddress = ohlcvObservation?.endpoint?.match(/\/pools\/([^/]+)\/ohlcv\//)?.[1];
  const selectedPool = baseSidePools.find((pool) => pool?.attributes?.address === selectedPoolAddress);
  if (
    !selectedPoolAddress ||
    !selectedPool ||
    baseSidePools[0]?.attributes?.address !== selectedPoolAddress
  ) {
    throw new Error("Pool OHLCV fallback did not use the highest-liquidity observed pool with the investigated mint as its base token.");
  }
}
if (
  ohlcvPagination.source === "token_ohlcv" &&
  token.provider.ohlcvPoints > 0 &&
  token.provider.ohlcvPoints < 30 &&
  ohlcvPagination.poolFallbackAttempt?.selected === true
) {
  throw new Error("A pool fallback marked as selected was not reflected in the persisted OHLCV source.");
}
if (
  (token.provider.poolPages === 15 && !poolCoverageReason?.includes("15-page collection limit was reached")) ||
  poolPagination.pageCount !== token.provider.poolPages ||
  poolPagination.returnedRecordCount !== token.provider.poolRecords ||
  (holderPagination.sampledHolders ?? 0) !== token.provider.holderSampleCount ||
  (holderPagination.sampleComplete ?? false) !== token.provider.holderSampleComplete ||
  (holderChartPagination.returnedPoints ?? 0) !== token.provider.holderHistoryPoints ||
  (typeof token.provider.holderHistoryComplete === "boolean" &&
    (holderChartPagination.complete ?? false) !== token.provider.holderHistoryComplete) ||
  (token.provider.holderHistoryComplete === null && holderChartObservation?.completeness !== "unavailable") ||
  (tradePagination.pageCount ?? 0) !== token.provider.tradePages ||
  (tradePagination.returnedRecordCount ?? 0) !== token.provider.tradeRecords ||
  (tradePagination.complete ?? false) !== token.provider.tradePaginationComplete ||
  (tradePagination.windowVerified ?? false) !== token.provider.tradeWindowVerified ||
  (tradePagination.pageLimitPerWindow ?? 1) !== token.provider.tradeSampleWindowPageLimit ||
  (tradePagination.sampleWindowsQueried ?? 0) !== token.provider.tradeSampleWindowsQueried ||
  (tradePagination.sampleWindowsUnqueried ?? 0) !== token.provider.tradeSampleWindowsUnqueried ||
  (tradePagination.sampleWindowsWithMore ?? 0) !== token.provider.tradeSampleWindowsWithMore ||
  (tradePagination.cursorCycleDetected ?? false) !== token.provider.tradeCursorCycleDetected ||
  (tradePagination.sampleSpanSeconds ?? null) !== token.provider.tradeSampleSpanSeconds ||
  (tradePagination.payloadBytes ?? 0) !== token.provider.tradePayloadBytes ||
  (tradePagination.sizeLimitReached ?? false) !== token.provider.tradePayloadSizeLimitReached ||
  (ohlcvPagination.returnedPoints ?? 0) !== token.provider.ohlcvPoints ||
  (ohlcvPagination.complete ?? false) !== token.provider.ohlcvComplete ||
  (ohlcvPagination.source ?? "unavailable") !== token.provider.ohlcvSource
) {
  throw new Error("Token pagination/sample metadata differs between the live response and persisted case observations.");
}
