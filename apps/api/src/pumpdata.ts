export type PumpFunDeployerHistoryStatus = "available" | "no_launches" | "rate_limited" | "unavailable";

export interface PumpFunRecentLaunch {
  mint: string;
  created: string | null;
  marketCapUsdAt5m: number | null;
  buyersFirst10s: number | null;
  peakMult24h: number | null;
  closeMult24h: number | null;
  deadNextDay: boolean | null;
  graduated: boolean | null;
}

export interface PumpFunDeployerHistory {
  status: PumpFunDeployerHistoryStatus;
  address: string;
  dataAsOf: string | null;
  message: string | null;
  record: {
    launches: number;
    graduations: number;
    graduationRate: number | null;
    bestPeakUsd: number | null;
    launchesLastDay: number | null;
    lastLaunch: string | null;
  } | null;
  last90Days: {
    launchesMeasured: number;
    doubled: number;
    tenX: number;
    held2x: number;
    deadNextDay: number;
    deadShare: number | null;
    graduatedBy5m: number | null;
  } | null;
  recentLaunches: PumpFunRecentLaunch[];
}

type JsonRecord = Record<string, unknown>;

function record(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function numberOrNull(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function stringOrNull(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function booleanOrNull(value: unknown): boolean | null {
  return typeof value === "boolean" ? value : null;
}

function emptyResult(
  address: string,
  status: PumpFunDeployerHistoryStatus,
  dataAsOf: string | null,
  message: string | null,
): PumpFunDeployerHistory {
  return {
    status,
    address,
    dataAsOf,
    message,
    record: null,
    last90Days: null,
    recentLaunches: [],
  };
}

/**
 * Opt-in, free-tier-only Pump.fun deployer history lookup.
 * Never retries against the paid endpoint if the free allowance is exhausted.
 */
export async function fetchPumpFunDeployerHistory(
  address: string,
  fetchImpl: typeof fetch = fetch,
): Promise<PumpFunDeployerHistory> {
  const url = `https://pumpdata.fun/free/deployer/${encodeURIComponent(address)}`;
  try {
    const response = await fetchImpl(url, {
      method: "GET",
      headers: { accept: "application/json" },
      cache: "no-store",
    });
    const dataAsOf = response.headers.get("x-data-as-of") ?? response.headers.get("x-live-as-of");

    if (response.status === 402) {
      return emptyResult(address, "rate_limited", dataAsOf, "Free allowance exhausted. No paid fallback was attempted.");
    }
    if (response.status === 429) {
      return emptyResult(address, "rate_limited", dataAsOf, "Free provider rate limit reached. Try again later; no paid fallback was attempted.");
    }
    if (response.status === 404) {
      return emptyResult(address, "no_launches", dataAsOf, "No Pump.fun deployer record was returned for this address.");
    }
    if (!response.ok) {
      return emptyResult(address, "unavailable", dataAsOf, `pumpdata.fun returned HTTP ${response.status}.`);
    }

    const payload = record(await response.json());
    const recordData = record(payload.record);
    const launches = numberOrNull(recordData.launches);
    if (launches == null) {
      return emptyResult(address, "unavailable", dataAsOf, "The provider response did not contain a usable deployer record.");
    }

    const last90 = payload.last_90_days == null ? null : record(payload.last_90_days);
    const recentLaunches = Array.isArray(payload.recent_launches)
      ? payload.recent_launches.map((value): PumpFunRecentLaunch => {
          const item = record(value);
          return {
            mint: stringOrNull(item.mint) ?? "",
            created: stringOrNull(item.created),
            marketCapUsdAt5m: numberOrNull(item.market_cap_usd_at_5m),
            buyersFirst10s: numberOrNull(item.buyers_first_10s),
            peakMult24h: numberOrNull(item.peak_mult_24h),
            closeMult24h: numberOrNull(item.close_mult_24h),
            deadNextDay: booleanOrNull(item.dead_next_day),
            graduated: booleanOrNull(item.graduated),
          };
        }).filter((item) => item.mint.length > 0)
      : [];

    return {
      status: launches > 0 ? "available" : "no_launches",
      address,
      dataAsOf,
      message: launches > 0 ? null : "No Pump.fun launches appear in this provider record.",
      record: {
        launches,
        graduations: numberOrNull(recordData.graduations) ?? 0,
        graduationRate: numberOrNull(recordData.graduation_rate),
        bestPeakUsd: numberOrNull(recordData.best_peak_usd),
        launchesLastDay: numberOrNull(recordData.launches_last_day),
        lastLaunch: stringOrNull(recordData.last_launch),
      },
      last90Days: last90 ? {
        launchesMeasured: numberOrNull(last90.launches_measured) ?? 0,
        doubled: numberOrNull(last90.doubled) ?? 0,
        tenX: numberOrNull(last90.ten_x) ?? 0,
        held2x: numberOrNull(last90.held_2x) ?? 0,
        deadNextDay: numberOrNull(last90.dead_next_day) ?? 0,
        deadShare: numberOrNull(last90.dead_share),
        graduatedBy5m: numberOrNull(last90.graduated_by_5m),
      } : null,
      recentLaunches,
    };
  } catch {
    return emptyResult(address, "unavailable", null, "pumpdata.fun could not be reached. No conclusion was produced.");
  }
}


export type PumpFunFundingWalkStatus = "available" | "queued" | "rate_limited" | "unavailable";

export interface PumpFunFundingHop {
  wallet: string;
  funder: string;
  amountSol: number | null;
  method: "transfer" | "create_account" | "outflow" | "fee_payer" | string;
  at: string | null;
  slot: number | null;
  signature: string | null;
}

export interface PumpFunSharedFunder {
  funder: string;
  alsoFundedFirst: string[];
  sample: string[];
  walksThrough: string[];
}

export interface PumpFunFundingWalk {
  status: PumpFunFundingWalkStatus;
  address: string;
  state: string | null;
  answer: string | null;
  hops: PumpFunFundingHop[];
  stopReason: string | null;
  stopWhy: string | null;
  sharedFunders: PumpFunSharedFunder[];
  walkedAt: string | null;
  message: string | null;
}

/**
 * Starts or reads pumpdata.fun's free first-SOL funding walk.
 * This is a funding-path observation, not common-ownership or coordination proof.
 * Never attempts a paid fallback.
 */
export async function fetchPumpFunFundingWalk(
  address: string,
  fetchImpl: typeof fetch = fetch,
): Promise<PumpFunFundingWalk> {
  const empty = (
    status: PumpFunFundingWalkStatus,
    state: string | null,
    message: string | null,
  ): PumpFunFundingWalk => ({
    status, address, state, answer: null, hops: [], stopReason: null,
    stopWhy: null, sharedFunders: [], walkedAt: null, message,
  });
  try {
    const response = await fetchImpl(
      `https://pumpdata.fun/wallet/${encodeURIComponent(address)}/funding`,
      { method: "POST", headers: { accept: "application/json" }, cache: "no-store" },
    );
    if (response.status === 429) {
      return empty("rate_limited", null, "The provider's free funding-walk limit was reached. Try again later; no paid fallback was attempted.");
    }
    if (response.status === 402) {
      return empty("rate_limited", null, "The provider did not return a free funding walk. No paid fallback was attempted.");
    }
    if (response.status === 202) {
      const payload = record(await response.json());
      const state = stringOrNull(payload.state) ?? "queued";
      return empty("queued", state, "Funding walk is still processing. Refresh this lookup in a few seconds.");
    }
    if (!response.ok) {
      return empty("unavailable", null, `pumpdata.fun funding walk returned HTTP ${response.status}.`);
    }
    const payload = record(await response.json());
    const state = stringOrNull(payload.state);
    if (state === "queued" || state === "running") {
      return empty("queued", state, "Funding walk is still processing. Refresh this lookup in a few seconds.");
    }
    if (state === "failed" || state === "not_walked") {
      return empty("unavailable", state, stringOrNull(payload.note) ?? stringOrNull(payload.would_answer) ?? "No completed funding walk was returned.");
    }
    const hops = Array.isArray(payload.hops) ? payload.hops.map((value): PumpFunFundingHop => {
      const item = record(value);
      return {
        wallet: stringOrNull(item.wallet) ?? "",
        funder: stringOrNull(item.funder) ?? "",
        amountSol: numberOrNull(item.amount_sol),
        method: stringOrNull(item.method) ?? "unknown",
        at: stringOrNull(item.at),
        slot: numberOrNull(item.slot),
        signature: stringOrNull(item.signature),
      };
    }).filter((hop) => hop.wallet && hop.funder) : [];
    const sharedFunders = Array.isArray(payload.shared_funders)
      ? payload.shared_funders.map((value): PumpFunSharedFunder => {
          const item = record(value);
          const strings = (input: unknown) => Array.isArray(input)
            ? input.filter((entry): entry is string => typeof entry === "string" && entry.length > 0)
            : [];
          return {
            funder: stringOrNull(item.funder) ?? "",
            alsoFundedFirst: strings(item.also_funded_first),
            sample: strings(item.sample),
            walksThrough: strings(item.walks_through),
          };
        }).filter((item) => item.funder)
      : [];
    const stop = record(payload.stop);
    return {
      status: "available",
      address,
      state: state ?? "done",
      answer: stringOrNull(payload.answer),
      hops,
      stopReason: stringOrNull(stop.reason),
      stopWhy: stringOrNull(stop.why),
      sharedFunders,
      walkedAt: stringOrNull(payload.walked_at),
      message: null,
    };
  } catch {
    return empty("unavailable", null, "pumpdata.fun funding history could not be reached. No conclusion was produced.");
  }
}

export interface PumpFunLaunchCheck {
  status: "available" | "no_record" | "rate_limited" | "unavailable";
  mint: string;
  checkedAt: string | null;
  dataAsOf: string | null;
  answer: string[];
  rulesSay: string | null;
  flags: Array<{ flag: string; says: string }>;
  message: string | null;
}

/**
 * Fetches the provider's free, token-level check for one of a wallet's own launches.
 * Flags are preserved verbatim and never promoted to a wallet/rug verdict.
 */
export async function fetchPumpFunLaunchCheck(
  mint: string,
  fetchImpl: typeof fetch = fetch,
): Promise<PumpFunLaunchCheck> {
  const empty = (
    status: PumpFunLaunchCheck["status"],
    dataAsOf: string | null,
    message: string | null,
  ): PumpFunLaunchCheck => ({
    status, mint, checkedAt: null, dataAsOf, answer: [], rulesSay: null, flags: [], message,
  });
  try {
    const response = await fetchImpl(
      `https://pumpdata.fun/check/${encodeURIComponent(mint)}.json`,
      { method: "GET", headers: { accept: "application/json" }, cache: "no-store" },
    );
    const dataAsOf = response.headers.get("x-data-as-of") ?? response.headers.get("x-live-as-of");
    if (response.status === 401 || response.status === 402 || response.status === 429) {
      return empty("rate_limited", dataAsOf, "The provider's free token-check allowance is unavailable or exhausted. No paid fallback was attempted.");
    }
    if (response.status === 404) {
      return empty("no_record", dataAsOf, "No Pump.fun token check was returned for this launch.");
    }
    if (!response.ok) {
      return empty("unavailable", dataAsOf, `pumpdata.fun token check returned HTTP ${response.status}.`);
    }
    const payload = record(await response.json());
    const flags = Array.isArray(payload.flags)
      ? payload.flags.map((value) => {
          const item = record(value);
          return {
            flag: stringOrNull(item.flag) ?? "",
            says: stringOrNull(item.says) ?? "",
          };
        }).filter((item) => item.flag || item.says)
      : [];
    const answer = Array.isArray(payload.answer)
      ? payload.answer.filter((value): value is string => typeof value === "string")
      : typeof payload.answer === "string" ? [payload.answer] : [];
    return {
      status: "available",
      mint,
      checkedAt: stringOrNull(payload.checked_at),
      dataAsOf,
      answer,
      rulesSay: stringOrNull(payload.rules_say),
      flags,
      message: null,
    };
  } catch {
    return empty("unavailable", null, "pumpdata.fun token check could not be reached. No conclusion was produced.");
  }
}

export interface PumpFunWalletProfile {
  status: "available" | "no_record" | "rate_limited" | "unavailable";
  address: string;
  dataAsOf: string | null;
  message: string | null;
  walletClass: string | null;
  pnlSol: number | null;
  putInSol: number | null;
  tookOutSol: number | null;
  coins: number | null;
  firstSeen: string | null;
  why: string | null;
  summary: string | null;
  recent: {
    daysActive: number | null;
    tradesPerDay: number | null;
    medianHoldSeconds: number | null;
    fastShare: number | null;
    snipeShare: number | null;
    flipShare: number | null;
  } | null;
}

/**
 * Opt-in, free-tier-only Pump.fun wallet profile lookup.
 * The provider's class is descriptive and is never mapped to a RugDossier risk verdict.
 */
export async function fetchPumpFunWalletProfile(
  address: string,
  fetchImpl: typeof fetch = fetch,
): Promise<PumpFunWalletProfile> {
  const url = "https://pumpdata.fun/free/wallets";
  try {
    const response = await fetchImpl(url, {
      method: "POST",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify({ addresses: [address] }),
      cache: "no-store",
    });
    const headerAsOf = response.headers.get("x-data-as-of") ?? response.headers.get("x-live-as-of");

    if (response.status === 402) {
      return {
        status: "rate_limited", address, dataAsOf: headerAsOf,
        message: "Free wallet lookup allowance exhausted. No paid fallback was attempted.",
        walletClass: null, pnlSol: null, putInSol: null, tookOutSol: null, coins: null,
        firstSeen: null, why: null, summary: null, recent: null,
      };
    }
    if (response.status === 429) {
      return {
        status: "rate_limited", address, dataAsOf: headerAsOf,
        message: "Free wallet lookup rate limit reached. Try again later; no paid fallback was attempted.",
        walletClass: null, pnlSol: null, putInSol: null, tookOutSol: null, coins: null,
        firstSeen: null, why: null, summary: null, recent: null,
      };
    }
    if (response.status === 404) {
      return {
        status: "no_record", address, dataAsOf: headerAsOf,
        message: "No Pump.fun wallet record was returned for this address.",
        walletClass: null, pnlSol: null, putInSol: null, tookOutSol: null, coins: null,
        firstSeen: null, why: null, summary: null, recent: null,
      };
    }
    if (!response.ok) {
      return {
        status: "unavailable", address, dataAsOf: headerAsOf,
        message: `pumpdata.fun returned HTTP ${response.status}.`,
        walletClass: null, pnlSol: null, putInSol: null, tookOutSol: null, coins: null,
        firstSeen: null, why: null, summary: null, recent: null,
      };
    }

    const payload = record(await response.json());
    const wallet = record(payload[address]);
    if (Object.keys(wallet).length === 0) {
      return {
        status: "no_record", address, dataAsOf: headerAsOf,
        message: "No Pump.fun wallet record was returned for this address.",
        walletClass: null, pnlSol: null, putInSol: null, tookOutSol: null, coins: null,
        firstSeen: null, why: null, summary: null, recent: null,
      };
    }

    const freshness = record(wallet.freshness);
    const recent = wallet.recent == null ? null : record(wallet.recent);
    return {
      status: "available",
      address,
      dataAsOf: headerAsOf ?? stringOrNull(freshness.data_as_of) ?? stringOrNull(freshness.live_as_of),
      message: null,
      walletClass: stringOrNull(wallet.class),
      pnlSol: numberOrNull(wallet.pnl_sol),
      putInSol: numberOrNull(wallet.put_in),
      tookOutSol: numberOrNull(wallet.took_out),
      coins: numberOrNull(wallet.coins),
      firstSeen: stringOrNull(wallet.first_seen),
      why: stringOrNull(wallet.why),
      summary: stringOrNull(wallet.summary),
      recent: recent ? {
        daysActive: numberOrNull(recent.days_active),
        tradesPerDay: numberOrNull(recent.trades_per_day),
        medianHoldSeconds: numberOrNull(recent.median_hold_s),
        fastShare: numberOrNull(recent.fast_share),
        snipeShare: numberOrNull(recent.snipe_share),
        flipShare: numberOrNull(recent.flip_share),
      } : null,
    };
  } catch {
    return {
      status: "unavailable", address, dataAsOf: null,
      message: "pumpdata.fun could not be reached. No conclusion was produced.",
      walletClass: null, pnlSol: null, putInSol: null, tookOutSol: null, coins: null,
      firstSeen: null, why: null, summary: null, recent: null,
    };
  }
}
