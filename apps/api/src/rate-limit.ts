import type { D1Database } from "./storage";

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  limitedBy?: "client-minute" | "client-hour" | "ip-minute" | "provider-minute" | "session-ip-minute" | "session-ip-hour";
}

async function hash(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function reserve(
  db: D1Database,
  subjectHash: string,
  nowMs: number,
  windowMs: number,
  limit: number,
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const windowStartMs = Math.floor(nowMs / windowMs) * windowMs;
  const windowStart = new Date(windowStartMs).toISOString();
  const timestamp = new Date(nowMs).toISOString();
  const row = await db.prepare(
    `INSERT INTO api_rate_limits (subject_hash, window_start, request_count, updated_at)
     VALUES (?, ?, 1, ?)
     ON CONFLICT(subject_hash, window_start) DO UPDATE SET
       request_count = api_rate_limits.request_count + 1,
       updated_at = excluded.updated_at
     WHERE api_rate_limits.request_count < ?
     RETURNING request_count`,
  ).bind(subjectHash, windowStart, timestamp, limit).first<{ request_count: number }>();

  return row
    ? { allowed: true, retryAfterSeconds: 0 }
    : {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((windowStartMs + windowMs - nowMs) / 1000)),
      };
}

/**
 * Atomic per-browser and per-IP request reservations.
 * Raw IP addresses are never persisted; only a SHA-256 digest is stored.
 */
export async function enforceScanRateLimit(
  db: D1Database,
  clientId: string,
  ipAddress?: string | null,
  nowMs = Date.now(),
): Promise<RateLimitResult> {
  const clientSubject = "client:" + clientId;
  const clientMinute = await reserve(db, clientSubject, nowMs, 60_000, 3);
  if (!clientMinute.allowed) return { ...clientMinute, limitedBy: "client-minute" };

  const clientHour = await reserve(db, clientSubject, nowMs, 3_600_000, 20);
  if (!clientHour.allowed) return { ...clientHour, limitedBy: "client-hour" };

  if (ipAddress && ipAddress.trim()) {
    const ipSubject = "ip:" + await hash(ipAddress.trim());
    const ipMinute = await reserve(db, ipSubject, nowMs, 60_000, 10);
    if (!ipMinute.allowed) return { ...ipMinute, limitedBy: "ip-minute" };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Limits anonymous session creation by a one-way hash of Cloudflare's client IP.
 * Existing sessions are checked before this reservation, so normal page refreshes
 * do not consume the bootstrap quota.
 */
export async function enforceSessionCreationRateLimit(
  db: D1Database,
  ipAddress?: string | null,
  nowMs = Date.now(),
): Promise<RateLimitResult> {
  if (!ipAddress || !ipAddress.trim()) return { allowed: true, retryAfterSeconds: 0 };
  const subjectHash = "session-ip:" + await hash(ipAddress.trim());
  const minute = await reserve(db, subjectHash, nowMs, 60_000, 5);
  if (!minute.allowed) return { ...minute, limitedBy: "session-ip-minute" };
  const hour = await reserve(db, subjectHash, nowMs, 3_600_000, 30);
  if (!hour.allowed) return { ...hour, limitedBy: "session-ip-hour" };
  return { allowed: true, retryAfterSeconds: 0 };
}

export async function enforceKeylessScanRateLimit(
  db: D1Database,
  clientId: string,
  ipAddress?: string | null,
  nowMs = Date.now(),
): Promise<RateLimitResult> {
  const clientLimit = await enforceScanRateLimit(db, clientId, ipAddress, nowMs);
  if (!clientLimit.allowed) return clientLimit;

  // GeckoTerminal's keyless public endpoint pool is shared across all callers.
  // Keep this Worker to one token scan per minute to stay below its documented
  // unauthenticated request budget, even when many browser sessions are active.
  const providerLimit = await reserve(db, "coingecko-keyless-global", nowMs, 60_000, 1);
  if (!providerLimit.allowed) {
    return {
      allowed: false,
      retryAfterSeconds: providerLimit.retryAfterSeconds,
      limitedBy: "provider-minute",
    };
  }
  return clientLimit;
}
