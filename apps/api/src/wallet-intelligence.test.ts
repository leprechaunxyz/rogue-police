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
    expect(result.signals[0]?.evidence[0]).toMatchObject({
      firstBuyToSellMinutes: 10,
    });
  });

  it("does not infer a clean wallet when no pattern is detected", () => {
    const result=deriveWalletIntelligence(WALLET,[],{requestedWindowDays:30,paginationComplete:true,pricedTradeCoverage:0});
    expect(result.status).toBe("insufficient_history");
    expect(result.label).toBe("Insufficient historical coverage");
  });

  it("distinguishes a complete sample with no configured pattern from insufficient history", () => {
    const trades = ["A", "B", "C", "D", "E"].flatMap((tokenAddress, index) => [
      { kind: "buy", tokenAddress, timestamp: 1_700_000_000_000 + index * 100_000, volumeUsd: 100 },
      { kind: "sell", tokenAddress, timestamp: 1_700_000_000_000 + index * 100_000 + 7_200_000, volumeUsd: 90 },
    ]);
    const result = deriveWalletIntelligence(WALLET, trades, {
      requestedWindowDays: 30,
      paginationComplete: true,
      pricedTradeCoverage: 1,
    });
    expect(result.status).toBe("no_pattern_detected_in_sample");
    expect(result.label).toContain("No configured pattern");
    expect(result.interpretation).toContain("does not mean lifetime history is clean");
  });

  it("does not report no-pattern when sell-through evidence lacks priced coverage", () => {
    const trades = ["A", "B", "C", "D", "E"].flatMap((tokenAddress, index) => [
      { kind: "buy", tokenAddress, timestamp: 1_700_000_000_000 + index * 100_000, volumeUsd: null },
      { kind: "sell", tokenAddress, timestamp: 1_700_000_000_000 + index * 100_000 + 7_200_000, volumeUsd: null },
    ]);
    const result = deriveWalletIntelligence(WALLET, trades, {
      requestedWindowDays: 30,
      paginationComplete: true,
      pricedTradeCoverage: 0,
    });
    expect(result.status).toBe("insufficient_history");
    expect(result.coverage.pricedCoverageAdequate).toBe(false);
  });

  it("does not report no-pattern when timestamps are too sparse", () => {
    const trades = ["A", "B", "C", "D", "E"].flatMap((tokenAddress, index) => [
      { kind: "buy", tokenAddress, timestamp: null, volumeUsd: 100 },
      { kind: "sell", tokenAddress, timestamp: 1_700_000_000_000 + index * 100_000, volumeUsd: 90 },
    ]);
    const result = deriveWalletIntelligence(WALLET, trades, {
      requestedWindowDays: 30,
      paginationComplete: true,
      pricedTradeCoverage: 1,
    });
    expect(result.status).toBe("insufficient_history");
    expect(result.coverage.timestampCoverageAdequate).toBe(false);
  });

  it("does not report no-pattern when token addresses are missing", () => {
    const trades = Array.from({ length: 10 }, (_, index) => ({
      kind: index % 2 ? "sell" : "buy",
      tokenAddress: index < 3 ? null : "A",
      timestamp: 1_700_000_000_000 + index * 100_000,
      volumeUsd: 100,
    }));
    const result = deriveWalletIntelligence(WALLET, trades, {
      requestedWindowDays: 30,
      paginationComplete: true,
      pricedTradeCoverage: 1,
    });
    expect(result.status).toBe("insufficient_history");
    expect(result.coverage.tokenAddressCoverageAdequate).toBe(false);
  });

  it("keeps provider registry status and source provenance unchanged", () => {
    const result=deriveWalletIntelligence(WALLET,[],{requestedWindowDays:30,paginationComplete:false,pricedTradeCoverage:0},[
      {address:WALLET,sourceId:"test-source",sourceStatus:"likely",pattern:"repeat-deployer",evidenceUrl:"https://example.com/evidence",observedAt:"2026-12-14T00:00:00Z"}
    ]);
    expect(result.status).toBe("source_record_found");
    expect(result.registryMatches[0]).toMatchObject({sourceStatus:"likely",pattern:"repeat-deployer",evidenceUrl:"https://example.com/evidence"});
  });

  it("returns sanctions matches separately from rug/community source labels", () => {
    const result = deriveWalletIntelligence(
      "6wjqwwra8ombzaw6vhrg5xpq972jcyf6bbhifcbwmr4u",
      [],
      { requestedWindowDays: 30, paginationComplete: false, pricedTradeCoverage: 0 },
    );
    expect(result.sanctionsEvaluated).toBe(true);
    expect(result.sanctionsMatches).toHaveLength(1);
    expect(result.sanctionsMatches[0]).toMatchObject({
      sanctionsProgram: "SDGT",
      sdnEntry: "58287",
      snapshotDate: "2026-09-13",
      reverifyBeforeReliance: true,
    });
    expect(result.registryMatches).toHaveLength(0);
  });

  it("does not emit rapid-exit signals from one token or sparse trades", () => {
    const trades=[
      {kind:"buy",tokenAddress:"A",timestamp:1_700_000_000_000,volumeUsd:100},
      {kind:"sell",tokenAddress:"A",timestamp:1_700_000_600_000,volumeUsd:110}
    ];
    const result=deriveWalletIntelligence(WALLET,trades,{requestedWindowDays:30,paginationComplete:true,pricedTradeCoverage:1});
    expect(result.signals).toHaveLength(0);
  });
  it("flags repeated priced sell-through only when coverage is adequate", () => {
    const trades = ["A", "B", "C"].flatMap((tokenAddress, index) => [
      { kind: "buy", tokenAddress, timestamp: 1_700_000_000_000 + index * 100_000, volumeUsd: 100 },
      { kind: "sell", tokenAddress, timestamp: 1_700_000_600_000 + index * 100_000, volumeUsd: 250 },
    ]);
    const result = deriveWalletIntelligence(WALLET, trades, {
      requestedWindowDays: 30,
      paginationComplete: false,
      pricedTradeCoverage: 0.9,
    });
    expect(result.signals.map((signal) => signal.id)).toContain("multi-token-sell-through");
    expect(result.signals.find((signal) => signal.id === "multi-token-sell-through")?.severity).toBe("review");

    const sparse = deriveWalletIntelligence(WALLET, trades, {
      requestedWindowDays: 30,
      paginationComplete: false,
      pricedTradeCoverage: 0.79,
    });
    expect(sparse.signals.map((signal) => signal.id)).not.toContain("multi-token-sell-through");
  });

  it("does not count sells that occurred before the first observed buy as round trips", () => {
    const trades = ["A", "B", "C"].flatMap((tokenAddress, index) => [
      { kind: "sell", tokenAddress, timestamp: 1_700_000_000_000 + index * 100_000, volumeUsd: 100 },
      { kind: "buy", tokenAddress, timestamp: 1_700_000_600_000 + index * 100_000, volumeUsd: 100 },
      { kind: "sell", tokenAddress, timestamp: 1_700_000_500_000 + index * 100_000, volumeUsd: 100 },
      { kind: "buy", tokenAddress, timestamp: 1_700_000_700_000 + index * 100_000, volumeUsd: 100 },
    ]);
    const result = deriveWalletIntelligence(WALLET, trades, {
      requestedWindowDays: 30,
      paginationComplete: true,
      pricedTradeCoverage: 1,
    });
    expect(result.signals.map((signal) => signal.id)).not.toContain("repeated-rapid-round-trips");
  });

  it("requires adequate priced coverage within each token before sell-through is signalled", () => {
    const trades = ["A", "B", "C"].flatMap((tokenAddress, index) => [
      { kind: "buy", tokenAddress, timestamp: 1_700_000_000_000 + index * 100_000, volumeUsd: 100 },
      { kind: "sell", tokenAddress, timestamp: 1_700_000_600_000 + index * 100_000, volumeUsd: 250 },
      { kind: "sell", tokenAddress, timestamp: 1_700_000_700_000 + index * 100_000, volumeUsd: null },
    ]);
    trades.push(...Array.from({ length: 10 }, (_, index) => ({
      kind: "buy",
      tokenAddress: "D",
      timestamp: 1_700_001_000_000 + index * 100_000,
      volumeUsd: 10,
    })));
    const result = deriveWalletIntelligence(WALLET, trades, {
      requestedWindowDays: 30,
      paginationComplete: false,
      pricedTradeCoverage: 0.84,
    });
    expect(result.coverage.pricedCoverageAdequate).toBe(true);
    expect(result.signals.map((signal) => signal.id)).not.toContain("multi-token-sell-through");
  });

  it("labels a sufficiently covered 30-day sample clean only within that sample", () => {
    const trades = ["A", "B", "C", "D", "E"].flatMap((tokenAddress, index) => [
      { kind: "buy", tokenAddress, timestamp: 1_700_000_000_000 + index * 100_000, volumeUsd: 100 },
      { kind: "sell", tokenAddress, timestamp: 1_700_007_200_000 + index * 100_000, volumeUsd: 90 },
    ]);
    const result = deriveWalletIntelligence(WALLET, trades, {
      requestedWindowDays: 30, paginationComplete: true, pricedTradeCoverage: 1,
    });
    expect(result.classification).toBe("clean");
    expect(result.classificationReason).toContain("complete, sufficiently covered 30-day sample");
    expect(result.coverage.fullChainHistory).toBe(false);
  });

  it("keeps behavioural review patterns neutral rather than calling them fraud", () => {
    const trades = ["A", "B", "C", "D", "E"].flatMap((tokenAddress, index) => [
      { kind: "buy", tokenAddress, timestamp: 1_700_000_000_000 + index * 100_000, volumeUsd: 100 },
      { kind: "sell", tokenAddress, timestamp: 1_700_000_600_000 + index * 100_000, volumeUsd: 110 },
    ]);
    const result = deriveWalletIntelligence(WALLET, trades, {
      requestedWindowDays: 30, paginationComplete: true, pricedTradeCoverage: 1,
    });
    expect(result.classification).toBe("neutral");
    expect(result.classificationReason).toContain("do not establish wrongdoing");
  });

  it("does not promote likely or reported registry leads to a dubious verdict", () => {
    const trades = ["A", "B", "C", "D", "E"].flatMap((tokenAddress, index) => [
      { kind: "buy", tokenAddress, timestamp: 1_700_000_000_000 + index * 100_000, volumeUsd: 100 },
      { kind: "sell", tokenAddress, timestamp: 1_700_007_200_000 + index * 100_000, volumeUsd: 90 },
    ]);
    const result = deriveWalletIntelligence(WALLET, trades, {
      requestedWindowDays: 30, paginationComplete: true, pricedTradeCoverage: 1,
    }, [{
      address: WALLET, sourceId: "test-source", sourceStatus: "reported",
      pattern: "unverified-lead", evidenceUrl: "https://example.com/evidence",
      observedAt: "2026-12-14T00:00:00Z",
    }]);
    expect(result.classification).toBe("neutral");
  });

  it("reserves dubious for a dated sanctions match even when wallet history is incomplete", () => {
    const result = deriveWalletIntelligence(
      "6wjqwwra8ombzaw6vhrg5xpq972jcyf6bbhifcbwmr4u",
      [],
      { requestedWindowDays: 30, paginationComplete: false, pricedTradeCoverage: 0 },
    );
    expect(result.classification).toBe("dubious");
    expect(result.classificationReason).toContain("separate compliance signal");
  });

  it("reserves dubious for a registry record explicitly marked confirmed", () => {
    const result = deriveWalletIntelligence(WALLET, [], {
      requestedWindowDays: 30, paginationComplete: false, pricedTradeCoverage: 0,
    }, [{
      address: WALLET, sourceId: "test-source", sourceStatus: "confirmed",
      pattern: "confirmed-source-record", evidenceUrl: "https://example.com/evidence",
      observedAt: "2026-12-14T00:00:00Z",
    }]);
    expect(result.classification).toBe("dubious");
    expect(result.classificationReason).toContain("marked confirmed");
  });

  it("returns insufficient history rather than clean when pagination or coverage is incomplete", () => {
    const trades = ["A", "B", "C", "D", "E"].flatMap((tokenAddress, index) => [
      { kind: "buy", tokenAddress, timestamp: 1_700_000_000_000 + index * 100_000, volumeUsd: 100 },
      { kind: "sell", tokenAddress, timestamp: 1_700_007_200_000 + index * 100_000, volumeUsd: 90 },
    ]);
    const result = deriveWalletIntelligence(WALLET, trades, {
      requestedWindowDays: 30, paginationComplete: false, pricedTradeCoverage: 1,
    });
    expect(result.classification).toBe("insufficient_history");
  });
});
