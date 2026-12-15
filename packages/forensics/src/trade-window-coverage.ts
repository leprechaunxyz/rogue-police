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

/**
 * Query coverage is verified by all ten explicit range windows completing pagination.
 * Returned trade timestamps describe observed activity; they do not prove query coverage.
 */
export function isTradeWindowCoverageVerified(pagination: unknown): boolean {
  const value = record(pagination);
  return value.samplingMode === "time_stratified_range" &&
    value.complete === true &&
    number(value.sampleWindowCount) === 10 &&
    number(value.sampleWindowsQueried) === 10 &&
    number(value.sampleWindowsUnqueried) === 0 &&
    number(value.sampleWindowsWithMore) === 0 &&
    value.sizeLimitReached !== true &&
    value.cursorCycleDetected !== true;
}
