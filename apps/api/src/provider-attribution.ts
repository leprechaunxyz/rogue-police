const COINBUNDLECAP_REFERRAL = "https://coinbundlecap.com/?ref=rugdossier";

const PLACEMENT_PATTERN = /^[a-z0-9][a-z0-9_-]{0,39}$/;

/** Build the required provider attribution URL with a stable placement label. */
export function coinBundleCapAttributionUrl(placement: string): string {
  if (!PLACEMENT_PATTERN.test(placement)) {
    throw new Error("Invalid CoinBundleCap attribution placement.");
  }
  const url = new URL(COINBUNDLECAP_REFERRAL);
  url.searchParams.set("src", placement);
  return url.toString();
}

export const COINBUNDLECAP_ATTRIBUTION_LABEL = "Data: CoinBundleCap";
