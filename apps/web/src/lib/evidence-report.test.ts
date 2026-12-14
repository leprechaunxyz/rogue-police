import { describe, expect, it } from "vitest";
import { buildEvidenceReportMarkdown } from "./evidence-report";

describe("buildEvidenceReportMarkdown", () => {
  it("separates evidence findings from source observations and limitations", () => {
    const report = buildEvidenceReportMarkdown({
      investigation: { id: "case-123", created_at: "2026-12-14T10:00:00Z" },
      subject: { entity_type: "token", address: "MintAddress", metadata: { name: "Example", symbol: "EX" } },
      snapshots: [{ payload: { assessment: { verdict: "INSUFFICIENT DATA", confidence: "low", coverage: 0.6, limitations: ["Only a partial sample was returned."] } } }],
      evidence: [{
        id: "e-1", title: "Liquidity removal observed", domain: "liquidity",
        evidence_class: "observed", polarity: "risk", severity: 2, confidence: 0.8,
        detail: "A provider observation recorded a removal.", observation_id: "obs-1",
      }],
      evidenceLinks: [{ evidence_id: "e-1", related_entity_type: "wallet", related_entity_address: "WalletAddress" }],
      observations: [{ id: "obs-1", provider: "coingecko", endpoint: "/tokens/MintAddress/pools", event_at: "2026-12-13T10:00:00Z", retrieved_at: "2026-12-14T10:00:00Z", completeness: "partial", pagination: { pageCount: 2, hasMore: true } }],
    }, "2026-12-14T11:00:00Z");

    expect(report).toContain("RugDossier Evidence Report");
    expect(report).toContain("INSUFFICIENT DATA");
    expect(report).toContain("Liquidity removal observed");
    expect(report).toContain("Classification: observed");
    expect(report).toContain("Related wallet: [WalletAddress](https://solscan.io/account/WalletAddress)");
    expect(report).toContain("Source observation: coingecko /tokens/MintAddress/pools (partial)");
    expect(report).toContain("Source timestamp: 2026-12-13T10:00:00Z (event time)");
    expect(report).toContain("/tokens/MintAddress/pools");
    expect(report).toContain("pageCount=2; hasMore=true");
    expect(report).toContain("Only a partial sample was returned.");
    expect(report).toContain("No match or no detected pattern does not establish");
  });

  it("makes missing evidence and limitations explicit rather than implying a clean result", () => {
    const report = buildEvidenceReportMarkdown({
      investigation: { id: "empty-case" },
      subject: { entity_type: "wallet", address: "WalletAddress" },
      snapshots: [{ payload: { assessment: { verdict: "INSUFFICIENT DATA", confidence: "insufficient", coverage: 0 } } }],
      evidence: [],
      observations: [],
    });

    expect(report).toContain("No evidence items were returned");
    expect(report).toContain("No endpoint observation records");
    expect(report).toContain("absence is not evidence of complete coverage");
    expect(report).toContain("https://solscan.io/account/WalletAddress");
  });

  it("escapes markdown table delimiters in endpoint metadata", () => {
    const report = buildEvidenceReportMarkdown({
      subject: { entity_type: "token", address: "Mint" },
      observations: [{ endpoint: "/a|b", completeness: "complete" }],
    });
    expect(report).toContain("/a\\|b");
  });
});
