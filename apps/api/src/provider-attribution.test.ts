import { describe, expect, it } from "vitest";
import {
  coinBundleCapAttributionUrl,
  COINBUNDLECAP_ATTRIBUTION_LABEL,
} from "./provider-attribution";

describe("CoinBundleCap attribution", () => {
  it("uses the required referral and placement query parameter", () => {
    expect(coinBundleCapAttributionUrl("bundle_table")).toBe(
      "https://coinbundlecap.com/?ref=rugdossier&src=bundle_table",
    );
    expect(COINBUNDLECAP_ATTRIBUTION_LABEL).toBe("Data: CoinBundleCap");
  });

  it("rejects arbitrary or unsafe placement values", () => {
    expect(() => coinBundleCapAttributionUrl("bundle table")).toThrow();
    expect(() => coinBundleCapAttributionUrl("bundle_table&ref=other")).toThrow();
    expect(() => coinBundleCapAttributionUrl("")).toThrow();
  });
});
