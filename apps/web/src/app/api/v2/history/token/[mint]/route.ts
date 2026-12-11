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
  const url = new URL(request.url);
  const requestedLimit = Number(url.searchParams.get("limit") ?? 20);
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(100, Math.max(1, Math.floor(requestedLimit)))
    : 20;
  return proxyWorker(
    request,
    "/api/v2/history/token/" + encodeURIComponent(mint) + "?limit=" + limit,
    { requiresSession: true },
  );
}
