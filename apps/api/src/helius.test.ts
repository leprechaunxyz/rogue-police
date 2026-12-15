import { describe, expect, it, vi } from "vitest";
import { getHeliusWalletGraph, HeliusApiError } from "./helius";

const WALLET = "86xCnPeV69n6t3DnyGvkKobf9FdN2H9oiVDdaMpo2MMY";
const COUNTERPARTY = "HXsKP7wrBWaQ8T2Vtjry3Nj3oUgwYcqq9vrHDM12G664";
const OTHER = "2ojv9BAiHUrvsm9gxDe7fJSzbNZSJcxZvf8dqmWGHG8S";

describe("getHeliusWalletGraph", () => {
  it("aggregates incoming and outgoing counterparties and follows cursors", async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({
        data: [
          { direction: "in", counterparty: COUNTERPARTY, mint: "So11111111111111111111111111111111111111111", symbol: "SOL", timestamp: 100 },
          { direction: "out", counterparty: COUNTERPARTY, mint: "So11111111111111111111111111111111111111111", symbol: "SOL", timestamp: 200 },
        ],
        pagination: { hasMore: true, nextCursor: "next-page" },
      }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        data: [
          { direction: "out", counterparty: OTHER, mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", symbol: "USDC", timestamp: 300 },
        ],
        pagination: { hasMore: false, nextCursor: null },
      }), { status: 200 }));

    const result = await getHeliusWalletGraph(WALLET, "secret", fetchImpl);

    expect(result.source).toBe("helius");
    expect(result.transferCount).toBe(3);
    expect(result.connectionCount).toBe(2);
    expect(result.paginationComplete).toBe(true);
    expect(result.edges[0]).toMatchObject({
      counterparty: COUNTERPARTY,
      transferCount: 2,
      incomingCount: 1,
      outgoingCount: 1,
      mints: ["So11111111111111111111111111111111111111111"],
      lastSeen: 200,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(fetchImpl.mock.calls[0][1]?.headers).toMatchObject({ "X-Api-Key": "secret" });
  });

  it("marks the sample truncated when the page bound is reached", async () => {
    const fetchImpl = vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify({
      data: [],
      pagination: { hasMore: true, nextCursor: "next" },
    }), { status: 200 })));
    const result = await getHeliusWalletGraph(WALLET, "secret", fetchImpl);
    expect(result.pageCount).toBe(5);
    expect(result.paginationComplete).toBe(false);
    expect(result.recordsTruncated).toBe(true);
    expect(result.paginationIssue).toBe("page_limit");
  });

  it("keeps completeness unknown when the provider says more but omits its cursor", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      data: [],
      pagination: { hasMore: true, nextCursor: null },
    }), { status: 200 }));
    const result = await getHeliusWalletGraph(WALLET, "secret", fetchImpl);
    expect(result.paginationComplete).toBe(false);
    expect(result.recordsTruncated).toBe(true);
    expect(result.pageCount).toBe(1);
    expect(result.paginationIssue).toBe("missing_cursor");
  });

  it("keeps completeness unknown when pagination metadata is missing", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [] }), { status: 200 }));
    const result = await getHeliusWalletGraph(WALLET, "secret", fetchImpl);
    expect(result.paginationComplete).toBe(false);
    expect(result.recordsTruncated).toBe(true);
    expect(result.paginationIssue).toBe("missing_pagination");
  });

  it("keeps completeness unknown when transfer data is missing", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ pagination: { hasMore: false } }), { status: 200 }));
    const result = await getHeliusWalletGraph(WALLET, "secret", fetchImpl);
    expect(result.paginationComplete).toBe(false);
    expect(result.recordsTruncated).toBe(true);
    expect(result.paginationIssue).toBe("missing_data");
  });

  it("surfaces provider HTTP errors without pretending the graph is empty", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("{}", { status: 429 }));
    await expect(getHeliusWalletGraph(WALLET, "secret", fetchImpl))
      .rejects.toBeInstanceOf(HeliusApiError);
  });
});
