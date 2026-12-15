import { describe, expect, it } from "vitest";
import { assessFindings } from "./aggregate";
import type { Finding } from "./types";

const finding = (overrides: Partial<Finding> = {}): Finding => ({
  id: "f-1",
  domain: "wallet",
  dependencyKey: "wallet-1-sell-pattern",
  severity: 80,
  confidence: 0.95,
  coverage: 0.9,
  recency: 1,
  polarity: "risk",
  status: "supported",
  evidenceClass: "derived",
  ...overrides,
});

describe("assessFindings", () => {
  it("returns insufficient data when no evidence exists", () => {
    const result = assessFindings([]);
    expect(result.verdict).toBe("INSUFFICIENT DATA");
    expect(result.riskScore).toBeNull();
  });

  it("does not treat missing coverage as healthy", () => {
    const result = assessFindings([finding({ coverage: 0.2, severity: 0 })]);
    expect(result.verdict).toBe("INSUFFICIENT DATA");
    expect(result.riskScore).toBeNull();
  });

  it("deduplicates dependent signals instead of summing them", () => {
    const one = assessFindings([finding()]);
    const two = assessFindings([
      finding({ id: "f-1" }),
      finding({ id: "f-2", severity: 70 }),
      finding({ id: "f-3", severity: 60 }),
    ]);
    expect(two.riskScore).toBe(one.riskScore);
    expect(two.domains[0].effectiveEvidenceCount).toBe(1);
    expect(two.domains[0].evidenceCount).toBe(3);
  });

  it("allows a sufficiently supported critical finding to override reassuring evidence", () => {
    const result = assessFindings([
      finding({ id: "critical", critical: true }),
      finding({
        id: "reassuring",
        dependencyKey: "liquidity-depth",
        domain: "liquidity",
        severity: 90,
        polarity: "reassuring",
      }),
    ]);
    expect(result.verdict).toBe("HIGH RISK");
    expect(result.criticalFindings).toContain("critical");
  });

  it("does not treat zero-severity evidence as a scorable risk finding", () => {
    const result = assessFindings([
      finding({ severity: 0, coverage: 0.95, confidence: 1, recency: 1 }),
    ]);
    expect(result.verdict).toBe("INSUFFICIENT DATA");
    expect(result.riskScore).toBeNull();
    expect(result.coverage).toBe(0);
  });

  it("keeps a low-strength supported risk visible when reassuring evidence also exists", () => {
    const result = assessFindings([
      finding({ id: "minor-risk", severity: 20, dependencyKey: "seller-concentration" }),
      finding({
        id: "reassuring",
        domain: "authority",
        dependencyKey: "revoked-authority",
        polarity: "reassuring",
        severity: 90,
      }),
    ]);
    expect(result.verdict).toBe("CAUTION");
    expect(result.riskScore).toBeGreaterThan(0);
  });

  it("does not let unrelated reassuring domains dilute a serious risk signal", () => {
    const result = assessFindings([
      finding({ id: "serious-risk", severity: 90, coverage: 0.95 }),
      ...Array.from({ length: 8 }, (_, index) =>
        finding({
          id: "reassuring-" + index,
          domain: "domain-" + index,
          dependencyKey: "positive-" + index,
          polarity: "reassuring",
          severity: 90,
          coverage: 0.95,
        }),
      ),
    ]);
    expect(result.verdict).toBe("HIGH RISK");
    expect(result.riskScore).toBe(81);
  });

  it("requires supported reassuring evidence before returning healthy", () => {
    const result = assessFindings([
      finding({
        id: "healthy-signal",
        domain: "liquidity",
        dependencyKey: "adequate-depth",
        polarity: "reassuring",
        severity: 90,
        coverage: 0.95,
      }),
      finding({
        id: "healthy-signal-2",
        domain: "distribution",
        dependencyKey: "broad-distribution",
        polarity: "reassuring",
        severity: 85,
        coverage: 0.95,
      }),
      finding({
        id: "healthy-signal-3",
        domain: "activity",
        dependencyKey: "organic-activity",
        polarity: "reassuring",
        severity: 80,
        coverage: 0.95,
      }),
    ]);
    expect(result.verdict).toBe("HEALTHY");
    expect(result.riskScore).toBe(0);
    expect(result.confidence).toBe("medium");
  });

  it("does not call one reassuring domain healthy on its own", () => {
    const result = assessFindings([
      finding({
        id: "single-positive",
        polarity: "reassuring",
        severity: 95,
        coverage: 0.95,
      }),
    ]);
    expect(result.verdict).toBe("INSUFFICIENT DATA");
    expect(result.riskScore).toBeNull();
    expect(result.limitations).toContain("A healthy verdict requires affirmative evidence across at least three independent domains.");
  });

  it("keeps neutral observations out of scoring and evidence coverage", () => {
    const result = assessFindings([
      finding({
        id: "holder-observation",
        domain: "wallet_graph",
        dependencyKey: "top-holder-1",
        polarity: "neutral",
        severity: 0,
        coverage: 1,
      }),
    ]);
    expect(result.verdict).toBe("INSUFFICIENT DATA");
    expect(result.riskScore).toBeNull();
    expect(result.coverage).toBe(0);
  });

  it("keeps annotations out of the standard verdict", () => {
    const result = assessFindings([
      finding({ id: "note", evidenceClass: "annotation", severity: 100 }),
    ]);
    expect(result.verdict).toBe("INSUFFICIENT DATA");
  });

  it("does not let zero-confidence risk observations dilute supported risk", () => {
    const result = assessFindings([
      finding({ id: "supported-risk", severity: 85, confidence: 0.95, dependencyKey: "risk-a" }),
      finding({ id: "zero-confidence", severity: 100, confidence: 0, dependencyKey: "risk-b" }),
    ]);

    expect(result.verdict).toBe("HIGH RISK");
    expect(result.riskScore).toBe(73);
    expect(result.coverage).toBe(0.9);
  });

  it("does not let zero-confidence evidence inflate dependency coverage", () => {
    const result = assessFindings([
      finding({ id: "supported-risk", severity: 85, confidence: 0.95, coverage: 0.9, dependencyKey: "same-risk" }),
      finding({ id: "zero-confidence", severity: 100, confidence: 0, coverage: 1, dependencyKey: "same-risk" }),
    ]);

    expect(result.coverage).toBe(0.9);
    expect(result.riskScore).toBe(73);
  });

  it("returns insufficient data when all otherwise scorable evidence has zero strength", () => {
    const result = assessFindings([
      finding({ confidence: 0, severity: 100, coverage: 1 }),
    ]);

    expect(result.verdict).toBe("INSUFFICIENT DATA");
    expect(result.riskScore).toBeNull();
    expect(result.coverage).toBe(0);
  });

  it("does not let hypotheses alone create a high-risk verdict", () => {
    const result = assessFindings([
      finding({ evidenceClass: "hypothesis", severity: 100, critical: true }),
    ]);
    expect(result.verdict).toBe("INSUFFICIENT DATA");
    expect(result.riskScore).toBeNull();
  });
});
