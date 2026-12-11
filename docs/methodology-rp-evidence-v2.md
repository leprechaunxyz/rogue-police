# Rogue Police token methodology — rp-evidence-v2

**Status:** Provisional implementation. Thresholds must be backtested and calibrated before a public production risk-rating claim.  
**Chain:** Solana only.  
**External data provider:** CoinGecko only.

## Inputs and provenance

The first token investigation collects four CoinGecko Onchain resources:

1. Token market data: price, market capitalisation, FDV, total reserve and volume.
2. Token metadata: holder distribution, mint authority, freeze authority and provider honeypot flag.
3. Token pools: pool reserve data.
4. Top holders: up to 40 holder records, including optional PnL detail when the key is entitled.

Every request is stored as a CoinGecko observation with endpoint, retrieval timestamp, event timestamp when available, completeness state, raw payload and pagination metadata. Failed requests are stored as unavailable observations with status and a sanitized error message. No provider key is stored in observations.

The current collector fetches the first pool page and up to 40 top holders, but has not yet verified cursor/page exhaustion. Those two observations are therefore marked partial even when the request succeeds. Their distribution and liquidity findings carry reduced coverage, and the initial implementation cannot produce a HEALTHY verdict from this incomplete collection alone.

## Implemented signals

| Domain | Signal | Provisional treatment |
|---|---|---|
| Distribution | Top 10% of supply controls at least 60% | Risk severity 70 |
| Distribution | Top 10% of supply controls at most 20% | Reassuring severity 60 |
| Authority | Mint authority is a concrete non-sentinel address string | Risk severity 65 |
| Authority | Mint authority is explicitly null or CoinGecko's `no` / no-authority sentinel | Reassuring severity 60 |
| Authority | Freeze authority is a concrete non-sentinel address string | Risk severity 70 |
| Authority | Freeze authority is explicitly null or CoinGecko's `no` / no-authority sentinel | Reassuring severity 60 |
| Token security | CoinGecko provider flag says honeypot=true | Risk severity 90 |
| Token security | Provider flag says honeypot=false | Reassuring severity 55 |
| Liquidity | Total reserve / market cap below 1% | Risk severity 65 |
| Liquidity | Total reserve / market cap at least 10% | Reassuring severity 60 |

The 20–60% top-holder range and 1–10% liquidity ratio are not forced into a risk category by this first methodology. Missing or unknown values create no reassuring signal.

## Critical interpretation constraints

- CoinGecko holder distribution is beta. The distribution includes exchange and treasury wallets. Concentration is a distribution fact, not proof of common ownership, coordination, insider status or manipulation.
- An active mint or freeze authority is an administrative control risk, not proof that the authority has been abused.
- CoinGecko returns the literal string `no` as well as `null` for absent/revoked authorities. `no`, `none`, `null`, `false` and `0` are provider sentinel values, not addresses. Missing, empty or `unknown` values are unresolved. Only a concrete non-sentinel address string is treated as active.
- CoinGecko's honeypot flag is preserved as a provider observation. A false flag does not establish safety or guarantee sellability.
- Liquidity-to-market-cap is a coarse depth indicator. It is not an exit simulation and cannot guarantee execution at a given size.
- Top-holder wallet addresses are stored as observed token-to-wallet graph relationships. A holder relationship alone is neutral and does not add risk.
- No unsupported endpoint or missing field is silently replaced with a different provider or a guessed value.

## Aggregation and verdict gates

- Evidence is grouped by domain and dependency key; dependent signals contribute only their strongest supported signal.
- Risk is averaged across risk-bearing dependency groups only. Unrelated reassuring indicators cannot numerically dilute a serious risk signal.
- Counter-evidence can reduce a signal only within its same dependency group.
- Hypotheses and annotations are retained in the case record but cannot independently create a standard verdict.
- Neutral observations, including top-holder graph edges, are retained but excluded from risk scoring and evidence coverage.
- `HEALTHY` requires affirmative reassuring evidence, at least 75% scored evidence coverage and supported evidence across at least three independent domains.
- `CAUTION` applies to material risk evidence that does not meet the high-risk gate, including low numerical risk without affirmative reassuring evidence.
- `HIGH RISK` applies when risk score reaches 65 or a sufficiently supported critical finding is present.
- `INSUFFICIENT DATA` applies when coverage is weak or no eligible observed/derived evidence supports a standard assessment.
- Confidence is gated by evidence coverage, number of independent dependency groups and spread across domains.

## Calibration and validation still required

1. Build a labelled historical Solana token set with independently reviewed outcomes.
2. Measure false-positive and false-negative rates for each signal and combined verdict.
3. Calibrate severity, confidence and coverage against observed completeness and endpoint failure modes.
4. Test market-wide drawdowns, liquidity regime changes, exchange/treasury holder effects, bonding-curve tokens and thinly traded pools.
5. Version every methodology change and retain prior snapshots so verdict changes remain reproducible.

Do not present these provisional thresholds as empirically validated probabilities or as proof that a token is safe.
