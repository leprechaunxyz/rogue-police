export type Verdict = "HEALTHY" | "CAUTION" | "HIGH RISK" | "INSUFFICIENT DATA";
export type EvidencePolarity = "risk" | "reassuring" | "neutral";
export type EvidenceStatus = "supported" | "contradicted" | "unresolved";
export type EvidenceClass = "observed" | "derived" | "hypothesis" | "annotation";

export interface Finding {
  id: string;
  domain: string;
  dependencyKey: string;
  severity: number;
  confidence: number;
  coverage: number;
  recency: number;
  polarity: EvidencePolarity;
  status: EvidenceStatus;
  evidenceClass: EvidenceClass;
  critical?: boolean;
}

export interface DomainAssessment {
  domain: string;
  riskScore: number | null;
  evidenceCount: number;
  effectiveEvidenceCount: number;
  scorableEvidenceCount: number;
  coverage: number;
}

export interface Assessment {
  verdict: Verdict;
  riskScore: number | null;
  confidence: "high" | "medium" | "low" | "insufficient";
  coverage: number;
  domains: DomainAssessment[];
  criticalFindings: string[];
  limitations: string[];
  methodologyVersion: string;
}
