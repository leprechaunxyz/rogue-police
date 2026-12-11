export const dynamic = "force-dynamic";

const STAGING_ORIGIN = "https://rogue-police-api-staging.leprechaunxyz.workers.dev";
const TEST_CLIENT = "12345678-1234-1234-1234-123456789abc";
const VALID_MINT = "So11111111111111111111111111111111111111112";

async function readJson(response: Response) {
  return response.json().catch(() => ({}));
}

export async function GET() {
  try {
    const healthResponse = await fetch(STAGING_ORIGIN + "/api/v2/health", {
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const health = await readJson(healthResponse);

    const invalidMintResponse = await fetch(STAGING_ORIGIN + "/api/v2/investigations/token", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-RP-Client": TEST_CLIENT },
      body: JSON.stringify({ mint: "not-a-solana-mint" }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const invalidMint = await readJson(invalidMintResponse);

    const providerGateResponse = await fetch(STAGING_ORIGIN + "/api/v2/investigations/token", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-RP-Client": TEST_CLIENT },
      body: JSON.stringify({ mint: VALID_MINT }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const providerGate = await readJson(providerGateResponse);

    const historyResponse = await fetch(STAGING_ORIGIN + "/api/v2/history", {
      headers: { "X-RP-Client": TEST_CLIENT },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const history = await readJson(historyResponse);

    const caseResponse = await fetch(STAGING_ORIGIN + "/api/v2/investigations/staging-smoke-nonexistent", {
      headers: { "X-RP-Client": TEST_CLIENT },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    const caseLookup = await readJson(caseResponse);

    const passed =
      healthResponse.status === 200 &&
      health.databaseReachable === true &&
      invalidMintResponse.status === 400 &&
      invalidMint?.error?.code === "INVALID_MINT" &&
      providerGateResponse.status === 503 &&
      providerGate?.error?.code === "PROVIDER_NOT_CONFIGURED" &&
      historyResponse.status === 200 &&
      Array.isArray(history.items) &&
      caseResponse.status === 404;

    return Response.json({
      passed,
      health: { status: healthResponse.status, databaseReachable: health.databaseReachable, coinGeckoConfigured: health.coinGeckoConfigured },
      invalidMint: { status: invalidMintResponse.status, code: invalidMint?.error?.code },
      providerGate: { status: providerGateResponse.status, code: providerGate?.error?.code },
      history: { status: historyResponse.status, itemCount: Array.isArray(history.items) ? history.items.length : null },
      caseOwnership: { status: caseResponse.status, code: caseLookup?.error?.code },
      productionTouched: false,
    }, {
      status: passed ? 200 : 503,
      headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return Response.json(
      { passed: false, error: "Staging API smoke check failed." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
