import { describe, expect, it } from "vitest";
import { deriveSparseTradeAnnotation } from "./trade-window-annotation";

const verifiedCase = (tradeCount: number) => ({
  observations: [{
    endpoint: "/tokens/MINT/trades/range",
    pagination: {
      samplingMode: "time_stratified_range",
      complete: true,
      sampleWindowCount: 10,
      sampleWindowsQueried: 10,
      sampleWindowsUnqueried: 0,
      sampleWindowsWithMore: 0,
      sizeLimitReached: false,
      cursorCycleDetected: false,
    },
  }],
  snapshots: [{ payload: { report: { activity: { tradeCount } } } }],
  evidence: [] as Array<{ id: string }>,
});

describe("deriveSparseTradeAnnotation", () => {
  it("derives a neutral annotation for a zero-trade complete window", () => {
    const annotation = deriveSparseTradeAnnotation(verifiedCase(0));
    expect(annotation?.title).toBe("Very few trades observed");
    expect(annotation?.detail).toContain("returned 0 trades");
    expect(annotation?.polarity).toBe("neutral");
    expect(annotation?.evidence_class).toBe("annotation");
    expect(annotation?.derived_from_observation).toBe(true);
  });

  it("derives the same annotation for a sparse sample", () => {
    expect(deriveSparseTradeAnnotation(verifiedCase(2))?.detail).toContain("returned 2 trades");
  });

  it("does not derive an annotation when query pagination is incomplete", () => {
    const sample = verifiedCase(0);
    sample.observations[0].pagination.complete = false;
    sample.observations[0].pagination.sampleWindowsQueried = 9;
    sample.observations[0].pagination.sampleWindowsUnqueried = 1;
    expect(deriveSparseTradeAnnotation(sample)).toBeNull();
  });

  it("does not derive an annotation for more than five trades", () => {
    expect(deriveSparseTradeAnnotation(verifiedCase(6))).toBeNull();
  });

  it("does not duplicate an annotation already persisted by the API", () => {
    const sample = verifiedCase(0);
    sample.evidence.push({ id: "sparse-observed-trading" });
    expect(deriveSparseTradeAnnotation(sample)).toBeNull();
  });
});
