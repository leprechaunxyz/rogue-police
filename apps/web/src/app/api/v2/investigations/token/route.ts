import { proxyWorker } from "@/lib/worker-proxy";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  return proxyWorker(request, "/api/v2/investigations/token", {
    requiresSession: true,
    method: "POST",
  });
}
