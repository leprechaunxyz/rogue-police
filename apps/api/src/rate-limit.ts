import type { D1Database } from "./storage";

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  limitedBy?: "client-minute" | "client-hour" | "ip-minute";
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
