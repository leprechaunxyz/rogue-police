import { proxyWorker } from "@/lib/worker-proxy";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return proxyWorker(request, "/api/v2/health");
}
