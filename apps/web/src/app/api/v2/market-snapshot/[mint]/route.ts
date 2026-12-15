import { proxyWorker } from "@/lib/worker-proxy";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ mint: string }> },
) {
  const { mint } = await context.params;
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(mint)) {
    return Response.json(
      { error: { code: "INVALID_MINT", message: "Enter a valid Solana mint address." } },
      { status: 400 },
    );
  }
  return proxyWorker(
    request,
    "/api/v2/market-snapshot/" + encodeURIComponent(mint),
    { requiresSession: true },
  );
}
