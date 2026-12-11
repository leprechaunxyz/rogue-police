import { beforeEach, describe, expect, it, vi } from "vitest";

const { proxyWorker } = vi.hoisted(() => ({ proxyWorker: vi.fn() }));
vi.mock("@/lib/worker-proxy", () => ({ proxyWorker }));

import { GET } from "./route";

describe("wallet graph proxy route", () => {
  beforeEach(() => proxyWorker.mockReset());

  it("validates the wallet and forwards a bounded, session-scoped graph request", async () => {
    const request = new Request(
      "https://app.example.test/api/v2/graph/wallet/11111111111111111111111111111111?limit=999",
      { headers: { "X-RP-Client": "12345678-1234-1234-1234-123456789abc" } },
    );
    const upstream = Response.json({ result: { connectionCount: 0 } });
    proxyWorker.mockResolvedValue(upstream);

    const response = await GET(request, {
      params: Promise.resolve({ address: "11111111111111111111111111111111" }),
    });

    expect(response).toBe(upstream);
    expect(proxyWorker).toHaveBeenCalledWith(
      request,
      "/api/v2/graph/wallet/11111111111111111111111111111111?limit=200",
      { requiresClient: true },
    );
  });

  it("rejects malformed addresses before proxying", async () => {
    const request = new Request("https://app.example.test/api/v2/graph/wallet/not-a-wallet");
    const response = await GET(request, { params: Promise.resolve({ address: "not-a-wallet" }) });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: { code: "INVALID_WALLET", message: "Enter a valid Solana wallet address." },
    });
    expect(proxyWorker).not.toHaveBeenCalled();
  });
});
