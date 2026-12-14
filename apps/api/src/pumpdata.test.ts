import { describe, expect, it, vi } from "vitest";
import { fetchPumpFunDeployerHistory, fetchPumpFunFundingWalk, fetchPumpFunLaunchCheck, fetchPumpFunWalletProfile } from "./pumpdata";

const ADDRESS = "11111111111111111111111111111111";

describe("fetchPumpFunDeployerHistory", () => {
  it("maps deployer history and labels provider outcomes descriptively", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({
      address: ADDRESS,
      record: {
        launches: 12,
        graduations: 3,
        graduation_rate: 0.25,
        best_peak_usd: 250000,
        launches_last_day: 1,
        last_launch: "2026-12-13T10:00:00Z",
      },
      last_90_days: {
        launches_measured: 5,
        doubled: 1,
        ten_x: 0,
        held_2x: 0,
        dead_next_day: 3,
        dead_share: 0.6,
        graduated_by_5m: 1,
      },
      recent_launches: [{
        mint: "TokenMint11111111111111111111111111111111",
        created: "2026-12-01T00:00:00Z",
        market_cap_usd_at_5m: 5000,
        buyers_first_10s: 8,
        peak_mult_24h: 1.4,
        close_mult_24h: 0.2,
        dead_next_day: true,
        graduated: false,
      }],
    }), {
      status: 200,
      headers: { "content-type": "application/json", "x-data-as-of": "2026-12-14T00:00:00Z" },
    }));

    const result = await fetchPumpFunDeployerHistory(ADDRESS, fetchImpl as unknown as typeof fetch);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(`https://pumpdata.fun/free/deployer/${ADDRESS}`);
    expect(result.status).toBe("available");
    expect(result.dataAsOf).toBe("2026-12-14T00:00:00Z");
    expect(result.record?.launches).toBe(12);
    expect(result.record?.graduationRate).toBe(0.25);
    expect(result.last90Days?.deadNextDay).toBe(3);
    expect(result.last90Days?.deadShare).toBe(0.6);
    expect(result.recentLaunches[0]?.deadNextDay).toBe(true);
    expect(result.recentLaunches[0]?.graduated).toBe(false);
  });

  it("reports an empty Pump.fun deployer record without implying no wallet history", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({
      address: ADDRESS,
      record: { launches: 0, graduations: 0, graduation_rate: null },
      last_90_days: null,
      recent_launches: [],
    }), { status: 200 }));

    const result = await fetchPumpFunDeployerHistory(ADDRESS, fetchImpl as unknown as typeof fetch);

    expect(result.status).toBe("no_launches");
    expect(result.record?.launches).toBe(0);
    expect(result.message).toContain("No Pump.fun launches");
  });

  it("never falls back to a paid endpoint when the free allowance is exhausted", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response("{}", { status: 402 }));

    const result = await fetchPumpFunDeployerHistory(ADDRESS, fetchImpl as unknown as typeof fetch);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(`https://pumpdata.fun/free/deployer/${ADDRESS}`);
    expect(result.status).toBe("rate_limited");
    expect(result.message).toContain("No paid fallback");
  });

  it("maps the all-time Pump.fun wallet class and activity profile", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(JSON.stringify({
      [ADDRESS]: {
        class: "supply_seller",
        pnl_sol: 20,
        put_in: 50,
        took_out: 70,
        coins: 15,
        first_seen: "2026-01-01T00:00:00Z",
        why: "Took out 1.5 times what it put in, above the provider SOL threshold.",
        summary: "Wallet record summary.",
        recent: {
          days_active: 5,
          trades_per_day: 2.4,
          median_hold_s: 30,
          fast_share: 0.2,
          snipe_share: 0.4,
          flip_share: 0.1,
        },
        freshness: { data_as_of: "2026-12-14T00:00:00Z" },
      },
    }), { status: 200 }));

    const result = await fetchPumpFunWalletProfile(ADDRESS, fetchImpl as unknown as typeof fetch);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0]?.[0]).toBe("https://pumpdata.fun/free/wallets");
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe("POST");
    expect(fetchImpl.mock.calls[0]?.[1]?.body).toBe(JSON.stringify({ addresses: [ADDRESS] }));
    expect(result.status).toBe("available");
    expect(result.walletClass).toBe("supply_seller");
    expect(result.pnlSol).toBe(20);
    expect(result.putInSol).toBe(50);
    expect(result.tookOutSol).toBe(70);
    expect(result.coins).toBe(15);
    expect(result.recent?.snipeShare).toBe(0.4);
    expect(result.dataAsOf).toBe("2026-12-14T00:00:00Z");
  });

  it("never falls back to a paid wallet-profile endpoint when the free allowance is exhausted", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => new Response("{}", { status: 402 }));

    const result = await fetchPumpFunWalletProfile(ADDRESS, fetchImpl as unknown as typeof fetch);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0]?.[0]).toBe("https://pumpdata.fun/free/wallets");
    expect(result.status).toBe("rate_limited");
    expect(result.message).toContain("No paid fallback");
  });

  it("maps a completed first-SOL funding walk and shared-funder observations", async () => {
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect(init?.method).toBe("POST");
      return new Response(JSON.stringify({
        address: ADDRESS,
        state: "done",
        answer: "First SOL came from a source wallet.",
        hops: [{
          wallet: ADDRESS,
          funder: "11111111111111111111111111111112",
          amount_sol: 1.25,
          method: "transfer",
          at: "2026-12-01T00:00:00Z",
          slot: 123,
          signature: "signature123",
        }],
        stop: { reason: "busy", why: "Reached a high-activity wallet." },
        shared_funders: [{
          funder: "11111111111111111111111111111112",
          also_funded_first: ["11111111111111111111111111111113"],
          sample: ["11111111111111111111111111111113"],
          walks_through: [],
        }],
        walked_at: "2026-12-14T00:00:00Z",
      }), { status: 200 });
    });
    const result = await fetchPumpFunFundingWalk(ADDRESS, fetchImpl as unknown as typeof fetch);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(`https://pumpdata.fun/wallet/${ADDRESS}/funding`);
    expect(result.status).toBe("available");
    expect(result.hops[0]?.method).toBe("transfer");
    expect(result.hops[0]?.amountSol).toBe(1.25);
    expect(result.sharedFunders[0]?.alsoFundedFirst).toHaveLength(1);
    expect(result.walkedAt).toBe("2026-12-14T00:00:00Z");
  });

  it("surfaces queued funding walks without inventing a completed chain", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({
      state: "running",
      position: 1,
    }), { status: 202 }));
    const result = await fetchPumpFunFundingWalk(ADDRESS, fetchImpl as unknown as typeof fetch);
    expect(result.status).toBe("queued");
    expect(result.hops).toEqual([]);
    expect(result.message).toContain("processing");
  });

  it("never attempts a paid funding lookup after a free-limit response", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 429 }));
    const result = await fetchPumpFunFundingWalk(ADDRESS, fetchImpl as unknown as typeof fetch);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(result.status).toBe("rate_limited");
    expect(result.message).toContain("no paid fallback");
  });

  it("preserves token-level launch flags verbatim for a wallet's recent creator history", async () => {
    const mint = "TokenMint11111111111111111111111111111111";
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL) => new Response(JSON.stringify({
      mint,
      checked_at: "2026-12-14T12:00:00Z",
      answer: ["The deployer sold quickly after launch."],
      rules_say: "skip",
      flags: [{ flag: "deployer_sells_fast", says: "The deployer sold a large share quickly." }],
    }), {
      status: 200,
      headers: { "x-data-as-of": "2026-12-14T12:00:00Z" },
    }));
    const result = await fetchPumpFunLaunchCheck(mint, fetchImpl as unknown as typeof fetch);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(`https://pumpdata.fun/check/${mint}.json`);
    expect(result.status).toBe("available");
    expect(result.flags).toEqual([{ flag: "deployer_sells_fast", says: "The deployer sold a large share quickly." }]);
    expect(result.answer[0]).toBe("The deployer sold quickly after launch.");
    expect(result.rulesSay).toBe("skip");
    expect(result.dataAsOf).toBe("2026-12-14T12:00:00Z");
  });

  it("surfaces key-required and rate-limited token checks without a paid fallback", async () => {
    const mint = "TokenMint11111111111111111111111111111111";
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 401 }));
    const result = await fetchPumpFunLaunchCheck(mint, fetchImpl as unknown as typeof fetch);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(result.status).toBe("rate_limited");
    expect(result.message).toContain("No paid fallback");
  });

  it("distinguishes an unknown launch from an unavailable token check", async () => {
    const mint = "TokenMint11111111111111111111111111111111";
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 404 }));
    const result = await fetchPumpFunLaunchCheck(mint, fetchImpl as unknown as typeof fetch);
    expect(result.status).toBe("no_record");
    expect(result.flags).toEqual([]);
  });

  it("reports temporary rate limits and provider failures without inventing a result", async () => {
    const limitedFetch = vi.fn(async () => new Response("{}", { status: 429 }));
    const failedFetch = vi.fn(async () => { throw new Error("network unavailable"); });

    const limited = await fetchPumpFunDeployerHistory(ADDRESS, limitedFetch as unknown as typeof fetch);
    const failed = await fetchPumpFunDeployerHistory(ADDRESS, failedFetch as unknown as typeof fetch);

    expect(limited.status).toBe("rate_limited");
    expect(failed.status).toBe("unavailable");
    expect(failed.record).toBeNull();
  });
});
