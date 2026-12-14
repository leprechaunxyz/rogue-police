import { proxyWorker } from "@/lib/worker-proxy";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  return proxyWorker(request, "/api/v2/screening/wallets", {
    requiresSession: true,
    method: "POST",
  });
}
