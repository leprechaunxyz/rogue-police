const smokeVersion = "2026-12-11.2";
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
  if (!response.ok) {
    throw new Error(path + " returned HTTP " + response.status + " (" + (body?.error?.code ?? "API_ERROR") + ")");
  }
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
const token = tokenPayload.result;
if (!token?.investigationId || !["complete", "partial"].includes(token.status)) {
  throw new Error("Token investigation did not produce a persisted partial/complete case.");
}
if (!Array.isArray(token.provider?.successfulEndpoints) || token.provider.successfulEndpoints.length < 2) {
  throw new Error("Token investigation returned fewer than two successful CoinGecko endpoints.");
}

const walletPayload = await apiRequest("/api/v2/investigations/wallet", cookie, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ address: observedWallet }),
});
const wallet = walletPayload.result;
if (!wallet?.investigationId || !["complete", "partial", "failed"].includes(wallet.status)) {
  throw new Error("Wallet investigation response did not contain a persisted case.");
}

const casePayload = await apiRequest("/api/v2/investigations/" + encodeURIComponent(token.investigationId), cookie);
if (!casePayload.result?.investigation || !Array.isArray(casePayload.result.observations)) {
  throw new Error("The originating session could not reopen its saved token case.");
}
const historyPayload = await apiRequest("/api/v2/history", cookie);
if (!Array.isArray(historyPayload.items) || !historyPayload.items.some((item) => item.id === token.investigationId)) {
  throw new Error("The originating session could not read its own investigation history.");
}

const secondCookie = await createSession();
const isolatedHistory = await apiRequest("/api/v2/history", secondCookie);
if (!Array.isArray(isolatedHistory.items) || isolatedHistory.items.some((item) => item.id === token.investigationId)) {
  throw new Error("Session isolation failed: a second browser session could see the first session's case.");
}

const summary = {
  health: { http: healthResponse.status, databaseReachable: health.databaseReachable, coinGeckoConfigured: health.coinGeckoConfigured },
  token: {
    status: token.status,
    verdict: token.assessment?.verdict,
    coverage: token.provider?.coverage,
    successfulEndpoints: token.provider?.successfulEndpoints?.length ?? 0,
    incompleteEndpoints: token.provider?.incompleteEndpoints?.length ?? 0,
    unavailableEndpoints: token.provider?.unavailableEndpoints?.length ?? 0,
    persistedObservations: casePayload.result.observations.length,
  },
  wallet: {
    status: wallet.status,
    coverage: wallet.provider?.coverage ?? null,
    successfulEndpoints: wallet.provider?.successfulEndpoints?.length ?? 0,
    unavailableEndpoints: wallet.provider?.unavailableEndpoints?.length ?? 0,
  },
  sessionIsolation: "passed",
};
console.log("STAGING_RUNTIME_SMOKE " + JSON.stringify({ version: smokeVersion, ...summary }));
if (wallet.status === "failed" || (wallet.provider?.successfulEndpoints?.length ?? 0) === 0) {
  console.warn("::warning::CoinGecko wallet endpoints returned no successful source observations. Review Analyst entitlement and endpoint response diagnostics before declaring wallet investigations operational.");
}
