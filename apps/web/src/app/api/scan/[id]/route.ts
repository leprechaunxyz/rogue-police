import { proxyWorker } from "@/lib/worker-proxy";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!/^[a-zA-Z0-9-]{1,80}$/.test(id)) {
    return Response.json({ error: "Invalid investigation ID." }, { status: 400 });
  }
  return proxyWorker(request, "/api/scan/" + encodeURIComponent(id), { requiresSession: true });
}
