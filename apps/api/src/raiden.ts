const ADDRESS_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const BASE_URL = "https://terminal.raiden.wtf/api";
const PAGE_SIZE = 500;
const MAX_BATCH_SIZE = 60;
const CONCURRENCY = 4;
const CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_LIMIT = 500;

export type WalletRiskScreeningStatus =
  | "SUSPICIOUS"
  | "WATCH"
  | "NO_KNOWN_RUG_HISTORY"
  | "INCONCLUSIVE";

export interface WalletDumpEvidence {
  mint: string;
  symbol: string | null;
  name: string | null;
  tokenCreatedAt: string | null;
  role: "operator" | "same_slot_co_dumper" | "sniper";
  sameSlot: boolean;
  solExtracted: number | null;
}

export interface WalletRiskScreeningResult {
  address: string;
  status: WalletRiskScreeningStatus;
  role: string | null;
  summary: string;
  dumpCount: number | null;
  sameSlotCount: number | null;
  asOf: string | null;
  historyComplete: boolean;
  matchedEvents: WalletDumpEvidence[];
  creditsCost: number;
  creditsRemaining: number | null;
  error: string | null;
  cached: boolean;
}

export interface WalletRiskScreeningBatch {
  source: "raiden_terminal_wallet_dump_history";
  scope: "indexed_pump_fun_rug_history";
  asOf: string | null;
  requestedCount: number;
  screenedCount: number;
  suspiciousCount: number;
  watchCount: number;
  noKnownRugHistoryCount: number;
  inconclusiveCount: number;
  suspiciousShare: number | null;
  screeningCoverage: number;
  creditsCost: number;
  creditsRemaining: number | null;
  results: WalletRiskScreeningResult[];
  limitations: string[];
}

interface RaidenDumpRow {
  mint?: unknown;
  symbol?: unknown;
  name?: unknown;
  token_created_at?: unknown;
  same_slot?: unknown;
  as_operator?: unknown;
  as_sniper?: unknown;
  sol_extracted?: unknown;
}

interface RaidenDumpResponse {
  as_of?: unknown;
  data?: unknown;
  next_cursor?: unknown;
  summary?: {
    total_dumps?: unknown;
    same_slot?: unknown;
    sol_extracted?: unknown;
  };
}

interface CachedResult {
  expiresAt: number;
  value: WalletRiskScreeningResult;
}

const screeningCache = new Map<string, CachedResult>();

export class RaidenApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "RaidenApiError";
  }
}

function isTrue(value: unknown): boolean {
  return value === true || value === 1 || value === "1" || value === "true";
}

function optionalText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function optionalNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function inconclusive(address: string, error: string, creditsCost = 0, creditsRemaining: number | null = null): WalletRiskScreeningResult {
  return {
    address,
    status: "INCONCLUSIVE",
    role: null,
    summary: error,
    dumpCount: null,
    sameSlotCount: null,
    asOf: null,
    historyComplete: false,
    matchedEvents: [],
    creditsCost,
    creditsRemaining,
    error,
    cached: false,
  };
}

function cacheResult(address: string, value: WalletRiskScreeningResult): void {
  const now = Date.now();
  for (const [key, entry] of screeningCache) {
    if (entry.expiresAt <= now) screeningCache.delete(key);
  }
  if (screeningCache.size >= CACHE_LIMIT) {
    const oldest = screeningCache.keys().next().value;
    if (oldest) screeningCache.delete(oldest);
  }
  screeningCache.set(address, { expiresAt: now + CACHE_TTL_MS, value });
}

function readCache(address: string): WalletRiskScreeningResult | null {
  const cached = screeningCache.get(address);
  if (!cached) return null;
  if (cached.expiresAt <= Date.now()) {
    screeningCache.delete(address);
    return null;
  }
  return { ...cached.value, creditsCost: 0, cached: true };
}

async function screenOne(
  address: string,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<WalletRiskScreeningResult> {
  const cached = readCache(address);
  if (cached) return cached;

  const query = new URLSearchParams({ limit: String(PAGE_SIZE) });
  let response: Response;
  try {
    response = await fetchImpl(
      `${BASE_URL}/wallets/${encodeURIComponent(address)}/dumps?${query.toString()}`,
      { method: "GET", headers: { accept: "application/json", "X-API-Key": apiKey } },
    );
  } catch {
    return inconclusive(address, "Raiden could not be reached. No wallet classification was produced.");
  }

  const creditsCost = optionalNumber(response.headers.get("X-Credits-Cost")) ?? 0;
  const creditsRemaining = optionalNumber(response.headers.get("X-Credits-Remaining"));
  if (!response.ok) {
    const message = response.status === 402
      ? "Raiden credits are exhausted. No wallet classification was produced; do not retry until credits renew or are replenished."
      : response.status === 403
        ? "Raiden rejected the API key or account. No wallet classification was produced."
        : response.status === 429
          ? "Raiden rate-limited the request. No wallet classification was produced."
          : `Raiden wallet history returned HTTP ${response.status}. No wallet classification was produced.`;
    return inconclusive(address, message, creditsCost, creditsRemaining);
  }

  let payload: RaidenDumpResponse;
  try {
    payload = await response.json() as RaidenDumpResponse;
  } catch {
    return inconclusive(address, "Raiden returned an unreadable response. No wallet classification was produced.", creditsCost, creditsRemaining);
  }
  if (!Array.isArray(payload.data)) {
    return inconclusive(address, "Raiden did not return a dump-history array. No wallet classification was produced.", creditsCost, creditsRemaining);
  }

  const rows = (payload.data as RaidenDumpRow[]).filter((row) =>
    typeof row.mint === "string" && ADDRESS_PATTERN.test(row.mint),
  );
  const operatorRows = rows.filter((row) => isTrue(row.as_operator));
  const sameSlotRows = rows.filter((row) => isTrue(row.same_slot) && !isTrue(row.as_operator));
  const sniperRows = rows.filter((row) => isTrue(row.as_sniper) && !isTrue(row.same_slot) && !isTrue(row.as_operator));
  const matchedRows = [...operatorRows, ...sameSlotRows, ...sniperRows];
  const nextCursor = optionalText(payload.next_cursor);
  const historyComplete = nextCursor === null;
  const evidence = matchedRows.slice(0, 10).map((row): WalletDumpEvidence => ({
    mint: String(row.mint),
    symbol: optionalText(row.symbol),
    name: optionalText(row.name),
    tokenCreatedAt: optionalText(row.token_created_at),
    role: isTrue(row.as_operator) ? "operator" : isTrue(row.same_slot) ? "same_slot_co_dumper" : "sniper",
    sameSlot: isTrue(row.same_slot),
    solExtracted: optionalNumber(row.sol_extracted),
  }));
  const dumpCount = optionalNumber(payload.summary?.total_dumps);
  const sameSlotCount = optionalNumber(payload.summary?.same_slot);

  let status: WalletRiskScreeningStatus;
  let role: string | null = null;
  let summary: string;
  if (operatorRows.length > 0 || sameSlotRows.length > 0) {
    status = "SUSPICIOUS";
    role = operatorRows.length > 0 ? "operator" : "same-slot co-dumper";
    summary = operatorRows.length > 0
      ? `Raiden's indexed rug history identifies this wallet as an operator on ${operatorRows.length} rugged-token record(s).`
      : `Raiden's indexed rug history identifies this wallet selling in the same slot as a developer dump on ${sameSlotRows.length} rugged-token record(s).`;
  } else if (sniperRows.length > 0) {
    status = "WATCH";
    role = "sniper";
    summary = `Raiden's indexed rug history records sniper participation on ${sniperRows.length} rugged-token record(s). This is not classified as operator involvement.`;
  } else if (!historyComplete) {
    status = "INCONCLUSIVE";
    summary = "No qualifying match appeared in the first 500 records, but Raiden reports more history. A clean result cannot be concluded from this page.";
  } else {
    status = "NO_KNOWN_RUG_HISTORY";
    summary = "No match was found in Raiden's returned indexed pump.fun rug history. This is not a global safety verdict.";
  }

  if (!historyComplete && (status === "SUSPICIOUS" || status === "WATCH")) {
    summary += " Additional dump-history records remain beyond the returned 500-record page.";
  }

  const result: WalletRiskScreeningResult = {
    address,
    status,
    role,
    summary,
    dumpCount,
    sameSlotCount,
    asOf: optionalText(payload.as_of),
    historyComplete,
    matchedEvents: evidence,
    creditsCost,
    creditsRemaining,
    error: null,
    cached: false,
  };
  cacheResult(address, result);
  return result;
}

export async function screenWalletRiskHistory(
  addresses: string[],
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<WalletRiskScreeningBatch> {
  if (!apiKey.trim()) throw new RaidenApiError("Raiden API key is not configured.", 0);
  if (!Array.isArray(addresses) || addresses.length === 0 || addresses.length > MAX_BATCH_SIZE) {
    throw new Error(`Provide between 1 and ${MAX_BATCH_SIZE} wallet addresses.`);
  }
  const unique = [...new Set(addresses)];
  if (unique.some((address) => !ADDRESS_PATTERN.test(address))) {
    throw new Error("Every wallet address must be a valid Solana base58 address.");
  }

  const results: WalletRiskScreeningResult[] = new Array(unique.length);
  let nextIndex = 0;
  const worker = async () => {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      if (index >= unique.length) return;
      results[index] = await screenOne(unique[index], apiKey, fetchImpl);
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, unique.length) }, () => worker()));

  const suspiciousCount = results.filter((item) => item.status === "SUSPICIOUS").length;
  const watchCount = results.filter((item) => item.status === "WATCH").length;
  const noKnownRugHistoryCount = results.filter((item) => item.status === "NO_KNOWN_RUG_HISTORY").length;
  const inconclusiveCount = results.filter((item) => item.status === "INCONCLUSIVE").length;
  const screenedCount = suspiciousCount + watchCount + noKnownRugHistoryCount;
  const costs = results.reduce((sum, item) => sum + item.creditsCost, 0);
  const remainingValues = results.map((item) => item.creditsRemaining).filter((value): value is number => value !== null);
  const dates = results.map((item) => item.asOf).filter((value): value is string => value !== null).sort();

  return {
    source: "raiden_terminal_wallet_dump_history",
    scope: "indexed_pump_fun_rug_history",
    asOf: dates.length ? dates[dates.length - 1] : null,
    requestedCount: unique.length,
    screenedCount,
    suspiciousCount,
    watchCount,
    noKnownRugHistoryCount,
    inconclusiveCount,
    suspiciousShare: screenedCount ? Number((suspiciousCount / screenedCount).toFixed(4)) : null,
    screeningCoverage: Number((screenedCount / unique.length).toFixed(4)),
    creditsCost: costs,
    creditsRemaining: remainingValues.length ? Math.min(...remainingValues) : null,
    results,
    limitations: [
      "Raiden's rug-history coverage is limited to its indexed pump.fun token dataset; it is not a complete registry of every Solana launch or every rug event.",
      "A suspicious label is a source-reported operator or same-slot co-dumper match. Sniper-only matches are shown separately as WATCH.",
      "NO_KNOWN_RUG_HISTORY means no match in the provider's complete returned indexed history, not that the wallet is safe or has never participated in other harmful activity.",
      "If more than 500 dump-history records remain, the result is INCONCLUSIVE unless a qualifying positive match was already found on the returned page.",
      "Provider data is separately attributed and does not alter CoinGecko token-risk scoring.",
      "The wallet dump-history response does not include transaction signatures; displayed evidence identifies the mint, provider-reported role and event timestamp, not a transaction-level proof link.",
      "A five-minute in-memory Worker cache reduces repeat calls within a warm isolate; it is best-effort and is not durable across isolate restarts.",
    ],
  };
}
