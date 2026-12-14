import { describe, expect, it } from "vitest";
import { deriveWalletIntelligence } from "./wallet-intelligence";

const WALLET = "11111111111111111111111111111111";

describe("wallet historical intelligence", () => {
  it("flags repeated rapid exits as review leads, not a blacklist verdict", () => {
    const trades = ["A","B","C","D","E"].flatMap((tokenAddress,index)=>[
      {kind:"buy",tokenAddress,timestamp:1_700_000_000_000+index*100_000,volumeUsd:100},
      {kind:"sell",tokenAddress,timestamp:1_700_000_600_000+index*100_000,volumeUsd:110}
    ]);
    const result=deriveWalletIntelligence(WALLET,trades,{requestedWindowDays:30,paginationComplete:true,pricedTradeCoverage:1});
    expect(result.status).toBe("patterns_require_review");
    expect(result.signals[0]?.id).toBe("repeated-rapid-round-trips");
    expect(result.label).not.toContain("blacklist");
    expect(result.coverage.fullChainHistory).toBe(false);
  });

  it("does not infer a clean wallet when no pattern is detected", () => {
    const result=deriveWalletIntelligence(WALLET,[],{requestedWindowDays:30,paginationComplete:true,pricedTradeCoverage:0});
    expect(result.status).toBe("insufficient_history");
    expect(result.label).toBe("Insufficient historical coverage");
  });

  it("keeps provider registry status and source provenance unchanged", () => {
    const result=deriveWalletIntelligence(WALLET,[],{requestedWindowDays:30,paginationComplete:false,pricedTradeCoverage:0},[
      {address:WALLET,sourceId:"test-source",sourceStatus:"likely",pattern:"repeat-deployer",evidenceUrl:"https://example.com/evidence",observedAt:"2026-12-14T00:00:00Z"}
    ]);
    expect(result.status).toBe("source_record_found");
    expect(result.registryMatches[0]).toMatchObject({sourceStatus:"likely",pattern:"repeat-deployer",evidenceUrl:"https://example.com/evidence"});
  });

  it("does not emit rapid-exit signals from one token or sparse trades", () => {
    const trades=[
      {kind:"buy",tokenAddress:"A",timestamp:1_700_000_000_000,volumeUsd:100},
      {kind:"sell",tokenAddress:"A",timestamp:1_700_000_600_000,volumeUsd:110}
    ];
    const result=deriveWalletIntelligence(WALLET,trades,{requestedWindowDays:30,paginationComplete:true,pricedTradeCoverage:1});
    expect(result.signals).toHaveLength(0);
  });
});
