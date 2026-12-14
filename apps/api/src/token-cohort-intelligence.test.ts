import { describe, expect, it } from "vitest";
import { deriveTokenCohortIntelligence } from "./token-cohort-intelligence";

describe("token trader cohort intelligence", () => {
  it("flags rapid buy-to-sell activity across multiple observed senders", () => {
    const base = 1_700_000_000_000;
    const trades = ["A", "B", "C"].flatMap((sender, index) => [
      { sender, kind: "buy", timestamp: base + index * 30_000, volumeUsd: 100 },
      { sender, kind: "sell", timestamp: base + index * 30_000 + 300_000, volumeUsd: 110 },
    ]);
    trades.push(
      { sender: "D", kind: "buy", timestamp: base + 10_000, volumeUsd: 20 },
      { sender: "E", kind: "buy", timestamp: base + 20_000, volumeUsd: 20 },
      { sender: "F", kind: "buy", timestamp: base + 30_000, volumeUsd: 20 },
      { sender: "G", kind: "buy", timestamp: base + 40_000, volumeUsd: 20 },
    );
    const result = deriveTokenCohortIntelligence(trades, {
      requestedWindowDays: 30, paginationComplete: true, senderCoverage: 1,
    });
    expect(result.signals.map((signal) => signal.id)).toContain("rapid-buy-sell-cohort");
  });

  it("flags a concentrated multi-sender sell burst without claiming coordination", () => {
    const base = 1_700_000_000_000;
    const trades = [
      { sender: "A", kind: "buy", timestamp: base, volumeUsd: 100 },
      { sender: "B", kind: "buy", timestamp: base + 20_000, volumeUsd: 100 },
      { sender: "C", kind: "buy", timestamp: base + 40_000, volumeUsd: 100 },
      { sender: "A", kind: "sell", timestamp: base + 5 * 60_000, volumeUsd: 30 },
      { sender: "B", kind: "sell", timestamp: base + 6 * 60_000, volumeUsd: 30 },
      { sender: "C", kind: "sell", timestamp: base + 7 * 60_000, volumeUsd: 30 },
      { sender: "A", kind: "sell", timestamp: base + 8 * 60_000, volumeUsd: 30 },
      { sender: "B", kind: "sell", timestamp: base + 9 * 60_000, volumeUsd: 30 },
      { sender: "D", kind: "buy", timestamp: base + 30_000, volumeUsd: 20 },
      { sender: "E", kind: "buy", timestamp: base + 50_000, volumeUsd: 20 },
    ];
    const result = deriveTokenCohortIntelligence(trades, {
      requestedWindowDays: 30, paginationComplete: false, senderCoverage: 1,
    });
    const signal = result.signals.find((item) => item.id === "synchronized-sell-burst");
    expect(signal).toBeDefined();
    expect(signal?.summary).toContain("does not prove coordination");
    expect(result.coverage.fullChainHistory).toBe(false);
  });

  it("distinguishes a complete sample with no configured pattern from insufficient history", () => {
    const base = 1_700_000_000_000;
    const trades = ["A", "B", "C", "D", "E"].flatMap((sender, index) => [
      { sender, kind: "buy", timestamp: base + index * 30 * 60_000, volumeUsd: 100 },
      { sender, kind: "sell", timestamp: base + index * 30 * 60_000 + 2 * 60 * 60_000, volumeUsd: 90 },
    ]);
    const result = deriveTokenCohortIntelligence(trades, {
      requestedWindowDays: 30, paginationComplete: true, senderCoverage: 1,
    });
    expect(result.status).toBe("no_pattern_detected_in_sample");
    expect(result.signals).toHaveLength(0);
  });

  it("does not report a no-pattern result when sender coverage is below 80%", () => {
    const base = 1_700_000_000_000;
    const trades = ["A", "B", "C", "D", "E"].flatMap((sender, index) => [
      { sender, kind: "buy", timestamp: base + index * 30 * 60_000, volumeUsd: 100 },
      { sender, kind: "sell", timestamp: base + index * 30 * 60_000 + 2 * 60 * 60_000, volumeUsd: 90 },
    ]);
    const result = deriveTokenCohortIntelligence(trades, {
      requestedWindowDays: 30, paginationComplete: true, senderCoverage: 0.79,
    });
    expect(result.status).toBe("insufficient_history");
    expect(result.coverage.senderCoverageAdequate).toBe(false);
  });

  it("does not report no-pattern when timestamps are too sparse", () => {
    const base = 1_700_000_000_000;
    const trades = ["A", "B", "C", "D", "E"].flatMap((sender, index) => [
      { sender, kind: "buy", timestamp: null, volumeUsd: 100 },
      { sender, kind: "sell", timestamp: base + index * 60 * 60_000, volumeUsd: 90 },
    ]);
    const result = deriveTokenCohortIntelligence(trades, {
      requestedWindowDays: 30, paginationComplete: true, senderCoverage: 1,
    });
    expect(result.status).toBe("insufficient_history");
    expect(result.coverage.timestampCoverageAdequate).toBe(false);
  });

  it("does not infer safety from an empty or incomplete sample", () => {
    const result = deriveTokenCohortIntelligence([], {
      requestedWindowDays: 30, paginationComplete: false, senderCoverage: 0,
    });
    expect(result.status).toBe("insufficient_history");
  });
});
