const apiOrigin = "https://rogue-police-api-staging.leprechaunxyz.workers.dev";
const webOrigin = "https://rogue-police-web-staging.leprechaunxyz.workers.dev";
const timeout = 20_000;

async function get(url) {
  const response = await fetch(url, {
    method: "GET",
    cache: "no-store",
    signal: AbortSignal.timeout(timeout),
  });
  const text = await response.text();
  let body = null;
  try {
    body = JSON.parse(text);
  } catch {
    // HTML routes are validated by content type and size instead.
  }
  return { response, text, body };
}

function requireCheck(condition, message) {
  if (!condition) throw new Error(message);
}

const mode = process.argv[2];
if (mode === "api") {
  const { response, body } = await get(apiOrigin + "/api/v2/health");
  const result = {
    target: "api",
    http: response.status,
    ok: body?.ok === true,
    databaseReachable: body?.databaseReachable === true,
    coinGeckoConfigured: body?.coinGeckoConfigured === true,
    heliusConfigured: body?.heliusConfigured === true,
  };
  console.log("ROGUE_DOSSIER_READ_ONLY_HEALTH " + JSON.stringify(result));
  requireCheck(response.ok, "API health endpoint did not return HTTP success");
  requireCheck(result.ok, "API health endpoint reported unhealthy");
  requireCheck(result.databaseReachable, "API cannot read the staging D1 database");
  requireCheck(result.coinGeckoConfigured, "CoinGecko secret binding is not configured");
  requireCheck(result.heliusConfigured, "Helius secret binding is not configured");
} else if (mode === "web") {
  const page = await get(webOrigin + "/");
  const contentType = page.response.headers.get("content-type") || "";
  const pageOk = page.response.ok && contentType.includes("text/html") && page.text.length > 500;

  const proxy = await get(webOrigin + "/api/v2/health");
  const proxyOk =
    proxy.response.ok &&
    proxy.body?.ok === true &&
    proxy.body?.databaseReachable === true &&
    proxy.body?.coinGeckoConfigured === true;

  const result = {
    target: "web",
    pageHttp: page.response.status,
    htmlContentType: contentType.includes("text/html"),
    htmlBytes: page.text.length,
    pageOk,
    proxiedApiHttp: proxy.response.status,
    proxiedApiOk: proxyOk,
    databaseReachable: proxy.body?.databaseReachable === true,
    coinGeckoConfigured: proxy.body?.coinGeckoConfigured === true,
  };
  console.log("ROGUE_DOSSIER_READ_ONLY_HEALTH " + JSON.stringify(result));
  requireCheck(pageOk, "Web Worker did not serve the application HTML");
  requireCheck(proxyOk, "Web Worker API proxy health check failed");
} else {
  throw new Error("Usage: node apps/api/scripts/staging-health-check.mjs api|web");
}
