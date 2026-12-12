const webOrigin = (process.env.RP_STAGING_WEB_ORIGIN ?? "https://rogue-police-web-staging.leprechaunxyz.workers.dev").replace(/\/$/, "");
const mint = process.env.RP_STAGING_TOKEN_MINT ?? "8VLwJvZyp8pXQtHazQXXYx4U6doBpz3hrvTi9FHDTki5";

async function json(response) {
  return response.json().catch(() => ({}));
}

const page = await fetch(webOrigin + "/", { cache: "no-store", signal: AbortSignal.timeout(20_000) });
const html = await page.text();
if (!page.ok || !html.toLowerCase().includes("rogue police")) {
  throw new Error("Staging web page failed: HTTP " + page.status);
}

const healthResponse = await fetch(webOrigin + "/api/v2/health", {
  cache: "no-store",
  signal: AbortSignal.timeout(20_000),
});
const health = await json(healthResponse);
if (!healthResponse.ok || health.databaseReachable !== true || health.coinGeckoConfigured !== true) {
  throw new Error("Staging API health or CoinGecko configuration failed: HTTP " + healthResponse.status);
}

const sessionResponse = await fetch(webOrigin + "/api/v2/session", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: "{}",
  cache: "no-store",
  signal: AbortSignal.timeout(20_000),
});
const session = await json(sessionResponse);
const cookie = (sessionResponse.headers.get("set-cookie") ?? "")
  .split(";")
  .map((part) => part.trim())
  .find((part) => part.startsWith("rp_session="));
if (!sessionResponse.ok || session.ok !== true || !cookie) {
  throw new Error("Staging browser session bootstrap failed: HTTP " + sessionResponse.status);
}

const investigationResponse = await fetch(webOrigin + "/api/v2/investigations/token", {
  method: "POST",
  headers: { "Content-Type": "application/json", Cookie: cookie },
  body: JSON.stringify({ mint }),
  cache: "no-store",
  signal: AbortSignal.timeout(120_000),
});
const investigationPayload = await json(investigationResponse);
const result = investigationPayload.result;
if (
  !investigationResponse.ok ||
  !result?.investigationId ||
  !["complete", "partial"].includes(result.status)
) {
  throw new Error("CoinGecko token investigation failed: HTTP " + investigationResponse.status +
    ", code " + (investigationPayload.error?.code ?? "unknown") +
    ", message " + (investigationPayload.error?.message ?? "no persisted case"));
}

const caseResponse = await fetch(webOrigin + "/api/v2/investigations/" + encodeURIComponent(result.investigationId), {
  headers: { Cookie: cookie },
  cache: "no-store",
  signal: AbortSignal.timeout(30_000),
});
const casePayload = await json(caseResponse);
const saved = casePayload.result;
if (
  !caseResponse.ok ||
  !saved?.investigation ||
  !Array.isArray(saved.observations) ||
  !Array.isArray(saved.evidence) ||
  !Array.isArray(saved.snapshots) ||
  saved.investigation.id !== result.investigationId
) {
  throw new Error("The investigation was not readable from its originating browser session.");
}

const assessment = result.assessment ?? {};
const marketHistory = result.marketHistory ?? {};
const activity = result.activity ?? {};
const riskFindings = (result.evidence ?? []).filter((item) => item.polarity === "risk");
const sparseAnnotations = (result.evidence ?? []).filter((item) =>
  item.evidenceClass === "annotation" || item.evidence_class === "annotation"
);
const report = {
  mint,
  token: result.token ?? null,
  status: result.status,
  investigationId: result.investigationId,
  verdict: assessment.verdict ?? null,
  confidence: assessment.confidence ?? null,
  evidenceCoverage: assessment.coverage ?? null,
  criticalFindings: assessment.criticalFindings ?? [],
  limitations: assessment.limitations ?? [],
  marketHistory: {
    points: marketHistory.points ?? 0,
    spanDays: marketHistory.spanDays ?? null,
    priceChangePct: marketHistory.priceChangePct ?? null,
    complete: marketHistory.complete ?? false,
    source: marketHistory.source ?? "unavailable",
  },
  activity: {
    tradeCount: activity.tradeCount ?? 0,
    buyCount: activity.buyCount ?? 0,
    sellCount: activity.sellCount ?? 0,
    windowVerified: activity.windowVerified ?? false,
  },
  evidenceCount: (result.evidence ?? []).length,
  riskFindings: riskFindings.map(({ domain, title, detail, severity, confidence }) => ({ domain, title, detail, severity, confidence })),
  sparseAnnotations: sparseAnnotations.map(({ title, detail, polarity, severity }) => ({ title, detail, polarity, severity })),
  provider: {
    coverage: result.provider?.coverage ?? null,
    successfulEndpoints: result.provider?.successfulEndpoints ?? [],
    incompleteEndpoints: result.provider?.incompleteEndpoints ?? [],
    unavailableEndpoints: result.provider?.unavailableEndpoints ?? [],
  },
  persisted: {
    observations: saved.observations.length,
    evidence: saved.evidence.length,
    snapshots: saved.snapshots.length,
    auditEvents: saved.auditEvents?.length ?? 0,
  },
};
console.log("ROGUE_POLICE_TARGET_MINT_SMOKE " + JSON.stringify(report));
