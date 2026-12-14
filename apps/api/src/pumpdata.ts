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
