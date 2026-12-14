import { describe, expect, it } from "vitest";
import { extractOhlcvCandles } from "../../web/src/lib/ohlcv-candles";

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
