import { proxyWorker } from "@/lib/worker-proxy";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ address: string }> },
) {
  const { address } = await context.params;
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) {
    return Response.json(
      { error: { code: "INVALID_WALLET", message: "Enter a valid Solana wallet address." } },
      { status: 400 },
    );
  }
  const url = new URL(request.url);
  const requestedLimit = Number(url.searchParams.get("limit") ?? 50);
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(200, Math.max(1, Math.floor(requestedLimit)))
    : 50;
  return proxyWorker(
    request,
    "/api/v2/graph/wallet/" + encodeURIComponent(address) + "?limit=" + limit,
    { requiresSession: true },
  );
}
