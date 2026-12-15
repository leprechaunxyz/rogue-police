const origin = "https://coinbundlecap-staging-integration-rogue-police-web-staging.leprechaunxyz.workers.dev";

const landing = await fetch(origin, {
  redirect: "manual",
  headers: { "cache-control": "no-cache" },
});
if (landing.status !== 200) {
  throw new Error(`TokenCasebook Preview landing returned HTTP ${landing.status}.`);
}
const contentType = landing.headers.get("content-type") ?? "";
if (!contentType.includes("text/html")) {
  throw new Error(`TokenCasebook Preview landing returned unexpected content type: ${contentType}.`);
}
const html = await landing.text();
if (!/TokenCasebook/i.test(html) || /RugDossier|Rogossier|Rogue Dossier/i.test(html)) {
  throw new Error("Preview HTML does not carry the locked TokenCasebook brand.");
}

const response = await fetch(`${origin}/api/v2/health`, {
  redirect: "manual",
  cache: "no-store",
});
if (response.status !== 200) {
  throw new Error(`TokenCasebook Preview proxied API health returned HTTP ${response.status}.`);
}
const health = await response.json();
if (
  health.service !== "tokencasebook-api" ||
  health.databaseReachable !== true ||
  health.coinGeckoMode !== "keyed" ||
  health.coinGeckoConfigured !== true
) {
  throw new Error(`Preview API is not healthy/keyed/isolated: ${JSON.stringify(health)}`);
}

console.log("Public TokenCasebook Preview smoke check passed.", {
  origin,
  landingStatus: landing.status,
  contentType,
  apiHealth: health,
});
