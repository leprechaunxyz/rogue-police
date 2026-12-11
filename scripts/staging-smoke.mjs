const smokeVersion = "2026-12-11.4";
const apiOrigin = (process.env.RP_STAGING_API_ORIGIN ?? "https://rogue-police-api-staging.leprechaunxyz.workers.dev").replace(/\/$/, "");
const tokenMint = "So11111111111111111111111111111111111111112";
const observedWallet = "BfZJDayNmQVrKn6uB8djVrTdhofUeSeNj9x4XCBsxg55";

async function readJson(response) {
  return response.json().catch(() => ({}));
}

async function createSession() {
  const response = await fetch(apiOrigin + "/api/v2/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
    signal: AbortSignal.timeout(20_000),
  });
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
  const response = await fetch(apiOrigin + path, {
    ...init,
    headers: { Cookie: cookie, ...(init.headers ?? {}) },
    cache: "no-store",
    signal: AbortSignal.timeout(90_000),
  });
  const body = await readJson(response);
  if (!response.ok) return { __httpStatus: response.status, __error: body?.error ?? { code: "API_ERROR" } };
  return body;
}

const healthResponse = await fetch(apiOrigin + "/api/v2/health", {
  cache: "no-store",
  signal: AbortSignal.timeout(20_000),
});
const health = await readJson(healthResponse);
if (!healthResponse.ok || health.databaseReachable !== true || health.coinGeckoConfigured !== true) {
  throw new Error("Staging health/provider configuration check failed.");
}

const cookie = await createSession();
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

const secondCookie = await createSession();
const isolatedHistory = await apiRequest("/api/v2/history", secondCookie);
if (!Array.isArray(isolatedHistory.items) || (primaryCaseId && isolatedHistory.items.some((item) => item.id === primaryCaseId))) {
  throw new Error("Session isolation failed: a second browser session could see the first session's case.");
}

const summary = {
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
    persistedObservations: token?.investigationId ? (casePayload?.result?.observations?.length ?? 0) : 0,
  },
  wallet: {
    httpStatus: walletPayload.__httpStatus ?? 200,
    errorCode: walletPayload.__error?.code ?? null,
    status: wallet?.status ?? "not-persisted",
    coverage: wallet?.provider?.coverage ?? null,
    successfulEndpoints: wallet?.provider?.successfulEndpoints?.length ?? 0,
    unavailableEndpoints: wallet?.provider?.unavailableEndpoints?.length ?? 0,
  },
  sessionIsolation: "passed",
};
console.log("STAGING_RUNTIME_SMOKE " + JSON.stringify({ version: smokeVersion, ...summary }));
if (wallet?.status === "failed" || (wallet?.provider?.successfulEndpoints?.length ?? 0) === 0) {
  console.warn("::warning::CoinGecko wallet endpoints returned no successful source observations. Review Analyst entitlement and endpoint response diagnostics before declaring wallet investigations operational.");
}
if (!token || !["complete", "partial"].includes(token.status)) {
  throw new Error("Token investigation did not produce a persisted partial/complete case (HTTP " + (tokenPayload.__httpStatus ?? 200) + ", " + (tokenPayload.__error?.code ?? "NO_RESULT") + ").");
}
