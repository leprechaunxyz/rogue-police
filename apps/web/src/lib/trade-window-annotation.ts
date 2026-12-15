import { isTradeWindowCoverageVerified } from "@rogue-police/forensics";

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

export function deriveSparseTradeAnnotation(caseValue: unknown): Record<string, unknown> | null {
  const caseFile = record(caseValue);
  const observations = Array.isArray(caseFile.observations) ? caseFile.observations : [];
  const tradeObservation = observations.find((value) =>
    String(record(value).endpoint ?? "").includes("/trades/range"),
  );
  if (!isTradeWindowCoverageVerified(record(tradeObservation).pagination)) return null;

  const snapshots = Array.isArray(caseFile.snapshots) ? caseFile.snapshots : [];
  const snapshotPayload = record(record(snapshots[0]).payload);
  const report = record(snapshotPayload.report);
  const activity = record(report.activity);
  const tradeCount = number(activity.tradeCount);
  if (tradeCount === null || tradeCount > 5) return null;

  const evidence = Array.isArray(caseFile.evidence) ? caseFile.evidence : [];
  if (evidence.some((value) => record(value).id === "sparse-observed-trading")) return null;

  return {
    id: "sparse-observed-trading",
    domain: "market_activity",
    title: "Very few trades observed",
    detail: "CoinGecko returned " + tradeCount + " trades in the verified 30-day query window. Low trade count is descriptive only; it is not independently evidence of fraud or a rug pull.",
    polarity: "neutral",
    severity: 0,
    confidence: 0.95,
    evidence_class: "annotation",
    derived_from_observation: true,
  };
}
