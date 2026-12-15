const origin = "https://coinbundlecap-staging-integration-rogue-police-web-staging.leprechaunxyz.workers.dev";
const mint = "So11111111111111111111111111111111111111112";

const sessionResponse = await fetch(`${origin}/api/v2/session`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: "{}",
  signal: AbortSignal.timeout(30_000),
});
const sessionBody = await sessionResponse.json();
if (sessionResponse.status !== 200 || sessionBody.ok !== true) {
  throw new Error(`Preview session bootstrap failed: HTTP ${sessionResponse.status} ${JSON.stringify(sessionBody)}`);
}
const cookie = (sessionResponse.headers.get("set-cookie") ?? "").split(";")[0];
if (!/^rp_session=[A-Za-z0-9_-]{40,50}$/.test(cookie)) {
  throw new Error("Preview session response did not return the expected secure session cookie.");
}

const scanResponse = await fetch(`${origin}/api/v2/investigations/token`, {
  method: "POST",
  headers: { "content-type": "application/json", cookie },
  body: JSON.stringify({ mint }),
  signal: AbortSignal.timeout(120_000),
});
const scanBody = await scanResponse.json();
const investigationId = scanBody.result?.investigationId;
if (scanResponse.status !== 200 || typeof investigationId !== "string") {
  throw new Error(`Preview token investigation failed: HTTP ${scanResponse.status} ${JSON.stringify(scanBody)}`);
}

const reopenResponse = await fetch(`${origin}/api/v2/investigations/${encodeURIComponent(investigationId)}`, {
  headers: { cookie },
  signal: AbortSignal.timeout(30_000),
});
const reopened = await reopenResponse.json();
const investigation = reopened.result?.investigation;
const subject = reopened.result?.subject;
const observations = reopened.result?.observations ?? [];
const evidence = reopened.result?.evidence ?? [];
if (
  reopenResponse.status !== 200 ||
  investigation?.id !== investigationId ||
  subject?.address !== mint ||
  investigation.status !== "partial" ||
  investigation.verdict !== "INSUFFICIENT DATA" ||
  observations.length === 0 ||
  evidence.length === 0
) {
  throw new Error(`Preview saved-case reopen failed validation: HTTP ${reopenResponse.status} ${JSON.stringify({
    investigationId,
    reopenedId: investigation?.id,
    mint: subject?.address,
    status: investigation?.status,
    verdict: investigation?.verdict,
    observationCount: observations.length,
    evidenceCount: evidence.length,
  })}`);
}

console.log("Public TokenCasebook Preview proxy acceptance passed.", {
  sessionStatus: sessionResponse.status,
  scanStatus: scanResponse.status,
  reopenStatus: reopenResponse.status,
  investigationId,
  mint,
  status: investigation.status,
  verdict: investigation.verdict,
  coverage: investigation.coverage,
  observationCount: observations.length,
  evidenceCount: evidence.length,
});
