import { describe, expect, it } from "vitest";
import { isTradeWindowCoverageVerified } from "./trade-window-coverage";

const completeWindows = {
  samplingMode: "time_stratified_range",
  complete: true,
  sampleWindowCount: 10,
  sampleWindowsQueried: 10,
  sampleWindowsUnqueried: 0,
  sampleWindowsWithMore: 0,
  sizeLimitReached: false,
  cursorCycleDetected: false,
};

describe("isTradeWindowCoverageVerified", () => {
  it("verifies all ten complete windows even when no trades were returned", () => {
    expect(isTradeWindowCoverageVerified(completeWindows)).toBe(true);
  });

  it("verifies sparse windows without requiring timestamps to span the month", () => {
    expect(isTradeWindowCoverageVerified({
      ...completeWindows,
      sampleSpanSeconds: null,
      returnedRecordCount: 2,
    })).toBe(true);
  });

  it("rejects a sample with additional cursor pages", () => {
    expect(isTradeWindowCoverageVerified({
      ...completeWindows,
      complete: false,
      sampleWindowsWithMore: 1,
    })).toBe(false);
  });

  it("rejects unqueried windows and payload-budget truncation", () => {
    expect(isTradeWindowCoverageVerified({
      ...completeWindows,
      sampleWindowsQueried: 9,
      sampleWindowsUnqueried: 1,
    })).toBe(false);
    expect(isTradeWindowCoverageVerified({
      ...completeWindows,
      sizeLimitReached: true,
    })).toBe(false);
  });

  it("does not treat legacy cursor samples as verified time-range coverage", () => {
    expect(isTradeWindowCoverageVerified({
      ...completeWindows,
      samplingMode: "legacy_cursor",
    })).toBe(false);
  });
});
