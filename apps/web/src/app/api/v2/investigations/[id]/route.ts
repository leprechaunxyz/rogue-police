import { proxyWorker } from "@/lib/worker-proxy";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!/^[a-zA-Z0-9-]{1,80}$/.test(id)) {
    return Response.json({ error: { code: "INVALID_ID", message: "Invalid investigation ID." } }, { status: 400 });
  }
  return proxyWorker(request, "/api/v2/investigations/" + encodeURIComponent(id), { requiresSession: true });
}
