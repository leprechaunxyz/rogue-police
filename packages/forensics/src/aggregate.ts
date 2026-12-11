import type { Assessment, DomainAssessment, Finding, Verdict } from "./types";

const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

const validFinding = (finding: Finding) =>
  finding.id.trim().length > 0 &&
  finding.domain.trim().length > 0 &&
  finding.dependencyKey.trim().length > 0 &&
  Number.isFinite(finding.severity) &&
  finding.severity >= 0 && finding.severity <= 100;

function strength(finding: Finding): number {
  if (finding.status !== "supported") return 0;
  if (finding.evidenceClass === "annotation") return 0;
  const classWeight = finding.evidenceClass === "hypothesis" ? 0.2 : 1;
  return (
    finding.severity *
    clamp(finding.confidence) *
    clamp(finding.coverage) *
    clamp(finding.recency) *
    classWeight
  );
}

/**
 * Evidence-led aggregation. Findings sharing a dependencyKey are treated as
 * dependent and contribute only their strongest supported signal.
 * Hypotheses are discounted and annotations never affect the standard verdict.
 */
export function assessFindings(
  input: readonly Finding[],
  methodologyVersion = "rp-evidence-v1",
): Assessment {
  const findings = input.filter(validFinding);
  const grouped = new Map<string, Finding[]>();

  for (const finding of findings) {
    const key = finding.domain + "::" + finding.dependencyKey;
    grouped.set(key, [...(grouped.get(key) ?? []), finding]);
  }

  const effective = [...grouped.values()].map((group) => {
    const supported = group.filter((item) => item.status === "supported");
    const risk = supported.filter((item) => item.polarity === "risk");
    const reassuring = supported.filter((item) => item.polarity === "reassuring");
    const strongestRisk = Math.max(0, ...risk.map(strength));
    const strongestReassuring = Math.max(0, ...reassuring.map(strength));
    const candidate = risk.sort((a, b) => strength(b) - strength(a))[0];
    return {
      domain: group[0].domain,
      risk: Math.max(0, strongestRisk - strongestReassuring * 0.5),
      coverage: Math.max(...group.map((item) => clamp(item.coverage))),
      critical: Boolean(candidate?.critical && strongestRisk >= 55),
      criticalId: candidate?.id,
      count: group.length,
    };
  });

  const domainNames = [...new Set(effective.map((item) => item.domain))].sort();
  const domains: DomainAssessment[] = domainNames.map((domain) => {
    const rows = effective.filter((item) => item.domain === domain);
    const maxRisk = Math.max(0, ...rows.map((item) => item.risk));
    const supporting = rows.filter((item) => item.risk > 0);
    const score = supporting.length
      ? Math.min(100, maxRisk * 0.7 + supporting.reduce((sum, item) => sum + item.risk, 0) / supporting.length * 0.3)
      : 0;
    return {
      domain,
      riskScore: Math.round(score),
      evidenceCount: rows.reduce((sum, item) => sum + item.count, 0),
      effectiveEvidenceCount: rows.length,
      coverage: rows.length ? rows.reduce((sum, item) => sum + item.coverage, 0) / rows.length : 0,
    };
  });

  const totalCoverage = effective.length
    ? effective.reduce((sum, item) => sum + item.coverage, 0) / effective.length
    : 0;
  const hasStandardEvidence = findings.some(
    (item) =>
      item.status === "supported" &&
      item.evidenceClass !== "hypothesis" &&
      item.evidenceClass !== "annotation",
  );
  const riskScore = effective.length
    ? Math.round(Math.min(100, effective.reduce((sum, item) => sum + item.risk, 0) / effective.length))
    : null;
  const criticalFindings = effective
    .filter((item) => item.critical && item.criticalId)
    .map((item) => item.criticalId as string);

  let verdict: Verdict = "INSUFFICIENT DATA";
  if (effective.length > 0 && hasStandardEvidence && totalCoverage >= 0.4) {
    if (criticalFindings.length > 0 || (riskScore ?? 0) >= 65) verdict = "HIGH RISK";
    else if ((riskScore ?? 0) >= 25) verdict = "CAUTION";
    else if (totalCoverage >= 0.75 && (riskScore ?? 0) < 25) verdict = "HEALTHY";
    else verdict = "INSUFFICIENT DATA";
  }

  const confidence =
    effective.length === 0 || !hasStandardEvidence || totalCoverage < 0.4
      ? "insufficient"
      : totalCoverage >= 0.85 && effective.length >= 5
        ? "high"
        : totalCoverage >= 0.65 && effective.length >= 3
          ? "medium"
          : "low";

  const limitations: string[] = [];
  if (effective.length === 0 || !hasStandardEvidence) limitations.push("No supported observed or derived evidence is available for a standard assessment.");
  if (totalCoverage < 0.75) limitations.push("Evidence coverage is incomplete; absence of a signal must not be interpreted as safety.");
  if (findings.some((item) => item.status === "unresolved")) limitations.push("One or more evidence items remain unresolved.");
  if (findings.some((item) => item.status === "contradicted")) limitations.push("Contradictory evidence is present and must be reviewed in the case record.");
  if (findings.some((item) => item.evidenceClass === "hypothesis")) limitations.push("Hypotheses are provisional and do not independently establish observed behaviour.");

  return {
    verdict,
    riskScore: verdict === "INSUFFICIENT DATA" ? null : riskScore,
    confidence,
    coverage: Number(totalCoverage.toFixed(3)),
    domains,
    criticalFindings,
    limitations,
    methodologyVersion,
  };
}
