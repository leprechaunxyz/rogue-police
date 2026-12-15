export type OhlcvChartCandle = { timestamp: number; date: string; close: number };
type OhlcvObservation = { endpoint: string; payload: unknown };

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}
function number(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}
function parsedPayload(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try { return JSON.parse(value) as unknown; } catch { return null; }
}

/** Rebuild the lightweight chart series from retained CoinGecko OHLCV observations. */
export function extractOhlcvCandles(observations: OhlcvObservation[]): OhlcvChartCandle[] {
  const byTimestamp = new Map<number, OhlcvChartCandle>();
  for (const observation of observations) {
    if (!observation.endpoint.includes("/ohlcv/")) continue;
    const payload = record(parsedPayload(observation.payload));
    const attributes = record(record(payload.data).attributes);
    const rows = Array.isArray(attributes.ohlcv_list) ? attributes.ohlcv_list : [];
    for (const value of rows) {
      if (!Array.isArray(value) || value.length < 5) continue;
      const timestamp = number(value[0]);
      const close = number(value[4]);
      if (timestamp === null || timestamp <= 0 || close === null || close < 0) continue;
      const date = new Date(timestamp * 1000);
      if (!Number.isFinite(date.getTime())) continue;
      byTimestamp.set(timestamp, { timestamp, date: date.toISOString().slice(0, 10), close });
    }
  }
  return [...byTimestamp.values()].sort((a, b) => a.timestamp - b.timestamp);
}

export function deriveRecentOhlcvWindow(
  candles: readonly OhlcvChartCandle[],
  requestedDays = 30,
): { points: number; days: number } {
  if (!candles.length || !Number.isFinite(requestedDays) || requestedDays < 1) {
    return { points: 0, days: 0 };
  }
  const windowDays = Math.max(1, Math.floor(requestedDays));
  const latestTimestamp = candles[candles.length - 1].timestamp;
  const cutoff = latestTimestamp - (windowDays - 1) * 86_400;
  const recent = candles.filter((candle) => candle.timestamp >= cutoff);
  if (!recent.length) return { points: 0, days: 0 };
  const span = Math.ceil((recent[recent.length - 1].timestamp - recent[0].timestamp) / 86_400) + 1;
  return { points: recent.length, days: Math.min(windowDays, Math.max(1, span)) };
}
