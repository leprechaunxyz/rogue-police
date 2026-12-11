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
 * Evidence-led aggregation.
 * - Dependency keys prevent correlated findings from being counted repeatedly.
 * - Risk is averaged only across risk-bearing dependencies; unrelated reassuring
 *   signals cannot numerically dilute a serious risk finding.
 * - Reassuring evidence is a prerequisite for HEALTHY, never inferred from silence.
 * - Hypotheses and annotations cannot establish the standard verdict.
 */
export function assessFindings(
  input: readonly Finding[],
  methodologyVersion = "rp-evidence-v2",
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
    const scorableItems = supported.filter(
      (item) =>
        (item.evidenceClass === "observed" || item.evidenceClass === "derived") &&
        (item.polarity === "risk" || item.polarity === "reassuring") &&
        strength(item) > 0,
    );
    const scorable = scorableItems.length > 0;
    return {
      domain: group[0].domain,
      risk: Math.max(0, strongestRisk - strongestReassuring * 0.5),
      hasRisk: risk.some((item) => (item.evidenceClass === "observed" || item.evidenceClass === "derived") && strength(item) > 0),
      hasReassuring: reassuring.some(
        (item) =>
          (item.evidenceClass === "observed" || item.evidenceClass === "derived") &&
          strength(item) > 0,
      ),
      scorable,
      coverage: Math.max(0, ...scorableItems.map((item) => clamp(item.coverage))),
      critical: Boolean(candidate?.critical && strongestRisk >= 55),
      criticalId: candidate?.id,
      count: group.length,
    };
  });

  const domainNames = [...new Set(effective.map((item) => item.domain))].sort();
  const domains: DomainAssessment[] = domainNames.map((domain) => {
    const rows = effective.filter((item) => item.domain === domain);
    const scorableRows = rows.filter((item) => item.scorable);
    const riskRows = scorableRows.filter((item) => item.hasRisk);
    const riskScore = riskRows.length
      ? Math.round(Math.min(100, riskRows.reduce((sum, item) => sum + item.risk, 0) / riskRows.length))
      : null;
    return {
      domain,
      riskScore,
      evidenceCount: rows.reduce((sum, item) => sum + item.count, 0),
      effectiveEvidenceCount: rows.length,
      scorableEvidenceCount: scorableRows.length,
      coverage: rows.length ? rows.reduce((sum, item) => sum + item.coverage, 0) / rows.length : 0,
    };
  });

  const scorable = effective.filter((item) => item.scorable);
  const totalCoverage = scorable.length
    ? scorable.reduce((sum, item) => sum + item.coverage, 0) / scorable.length
    : 0;
  const riskRows = scorable.filter((item) => item.hasRisk);
  const hasReassuringEvidence = scorable.some((item) => item.hasReassuring);
  const hasStandardEvidence = scorable.length > 0;
  const riskScore = riskRows.length
    ? Math.round(Math.min(100, riskRows.reduce((sum, item) => sum + item.risk, 0) / riskRows.length))
    : hasReassuringEvidence
      ? 0
      : null;
  const criticalFindings = effective
    .filter((item) => item.critical && item.criticalId)
    .map((item) => item.criticalId as string);
  const scorableDomains = new Set(scorable.map((item) => item.domain)).size;

  let verdict: Verdict = "INSUFFICIENT DATA";
  if (hasStandardEvidence && totalCoverage >= 0.4 && riskScore !== null) {
    if (criticalFindings.length > 0 || riskScore >= 65) verdict = "HIGH RISK";
    else if (riskScore >= 25 || (riskRows.length > 0 && !hasReassuringEvidence)) verdict = "CAUTION";
    else if (totalCoverage >= 0.75 && hasReassuringEvidence && scorableDomains >= 3) verdict = "HEALTHY";
    else verdict = "INSUFFICIENT DATA";
  }

  const confidence =
    !hasStandardEvidence || totalCoverage < 0.4
      ? "insufficient"
      : totalCoverage >= 0.85 && scorable.length >= 5 && scorableDomains >= 3
        ? "high"
        : totalCoverage >= 0.65 && scorable.length >= 3 && scorableDomains >= 2
          ? "medium"
          : "low";

  const limitations: string[] = [];
  if (!hasStandardEvidence) limitations.push("No supported observed or derived evidence is available for a standard assessment.");
  if (!hasReassuringEvidence) limitations.push("No affirmative reassuring evidence is available; a low risk score alone does not establish safety.");
  if (hasReassuringEvidence && scorableDomains < 3) limitations.push("A healthy verdict requires affirmative evidence across at least three independent domains.");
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
