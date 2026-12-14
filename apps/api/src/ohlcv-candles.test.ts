import { describe, expect, it } from "vitest";
import { deriveRecentOhlcvWindow, extractOhlcvCandles } from "../../web/src/lib/ohlcv-candles";

describe("extractOhlcvCandles", () => {
  it("rebuilds and sorts daily closes from CoinGecko observations", () => {
    const candles = extractOhlcvCandles([{
      endpoint: "/pools/pool/ohlcv/day?limit=2",
      payload: { data: { attributes: { ohlcv_list: [
        [1_700_000_100, 1, 2, 0.5, 1.5, 100],
        [1_700_000_000, 1, 2, 0.5, 1.4, 100],
      ] } } },
    }]);
    expect(candles.map(({ timestamp, close }) => [timestamp, close])).toEqual([
      [1_700_000_000, 1.4], [1_700_000_100, 1.5],
    ]);
  });

  it("deduplicates inclusive page boundaries by timestamp", () => {
    const candles = extractOhlcvCandles([
      { endpoint: "/ohlcv/day?limit=2", payload: { data: { attributes: { ohlcv_list: [[1_700_000_000, 1, 2, 0.5, 1.4, 100]] } } } },
      { endpoint: "/ohlcv/day?before_timestamp=1700000000", payload: { data: { attributes: { ohlcv_list: [[1_700_000_000, 1, 2, 0.5, 1.45, 100]] } } } },
    ]);
    expect(candles).toHaveLength(1);
    expect(candles[0].close).toBe(1.45);
  });

  it("parses retained JSON payloads and ignores non-OHLCV observations", () => {
    const candles = extractOhlcvCandles([
      { endpoint: "/tokens/mint", payload: { data: { attributes: { ohlcv_list: [[1_700_000_000, 1, 2, 0.5, 1.4, 100]] } } } },
      { endpoint: "/pools/pool/ohlcv/day", payload: JSON.stringify({ data: { attributes: { ohlcv_list: [["1700000000", "1", "2", "0.5", "1.4", "100"]] } } }) },
    ]);
    expect(candles).toHaveLength(1);
    expect(candles[0].close).toBe(1.4);
  });

  it("skips malformed rows and invalid timestamps or closes", () => {
    const candles = extractOhlcvCandles([{
      endpoint: "/ohlcv/day",
      payload: { data: { attributes: { ohlcv_list: [
        null, [1, 1, 2, 0.5], [0, 1, 2, 0.5, 1], ["bad", 1, 2, 0.5, 1],
        [1_700_000_000, 1, 2, 0.5, "bad"], [1_700_000_100, 1, 2, 0.5, 1.6],
      ] } } },
    }]);
    expect(candles).toHaveLength(1);
    expect(candles[0].close).toBe(1.6);
  });
});

describe("deriveRecentOhlcvWindow", () => {
  it("derives exact point and day coverage for the latest requested window", () => {
    const candles = Array.from({ length: 30 }, (_, index) => ({
      timestamp: 1_700_000_000 + index * 86_400,
      date: new Date((1_700_000_000 + index * 86_400) * 1000).toISOString().slice(0, 10),
      close: 1 + index,
    }));
    expect(deriveRecentOhlcvWindow(candles, 30)).toEqual({ points: 30, days: 30 });
  });

  it("distinguishes sparse points across the full window from complete daily coverage", () => {
    const candles = [
      { timestamp: 1_700_000_000, date: "2023-11-14", close: 1 },
      { timestamp: 1_702_505_600, date: "2023-12-13", close: 2 },
    ];
    expect(deriveRecentOhlcvWindow(candles, 30)).toEqual({ points: 2, days: 30 });
  });

  it("returns an empty window when no candles exist", () => {
    expect(deriveRecentOhlcvWindow([], 30)).toEqual({ points: 0, days: 0 });
  });
});
