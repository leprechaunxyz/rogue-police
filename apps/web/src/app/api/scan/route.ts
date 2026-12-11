import { proxyWorker } from "@/lib/worker-proxy";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return proxyWorker(request, "/api/scan", { requiresSession: true, method: "POST" });
}
