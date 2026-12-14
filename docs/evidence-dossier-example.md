# Evidence Dossier — real staging case example

This is a point-in-time, read-only example from an existing TokenCasebook staging investigation. It demonstrates how the product separates observed facts, derived signals and missing data. It is not a current token recommendation or a definitive rug-pull classification.

## Case snapshot

- Retrieved: 2026-12-14 14:29:35 UTC
- Subject: Solana mint `8VLwJvZyp8pXQtHazQXXYx4U6doBpz3hrvTi9FHDTki5`
- Assessment: **INSUFFICIENT DATA**
- Confidence: medium
- Eligible evidence coverage: 78.3%
- Saved evidence items: 12
- Source observations: 7

## What the evidence says

| Evidentiary class | Polarity | Count | Interpretation |
|---|---|---:|---|
| Observed authority state | Reassuring | 2 | CoinGecko reported mint authority and freeze authority as revoked. |
| Derived market behaviour | Risk | 1 | Two available daily OHLCV candles showed a 65.32% close-to-close decline from 10–11 December. |
| Observed holder relationships | Neutral | 9 | Nine returned top-holder relationships; these do not prove common ownership or wrongdoing. |

The 65.32% decline is a material market-risk observation, but the source returned only two daily candles. The case therefore does not infer a full 30-day price history or attribute the move to a rug pull.

## Coverage and source limitations

| Source observation | Completeness | What was actually returned |
|---|---|---|
| Token overview | Complete | Token-level market attributes. |
| Token information | Complete | Token metadata and authority indicators. |
| Pool list | Complete | One pool record in the returned page. |
| Top holders | Complete | Nine holders returned; sample marked complete for the provider's reported holder count. |
| Holder chart | Partial | Four points returned for a requested 30-day series. |
| Trade range | Unavailable | Zero records; none of the ten requested sample windows was queried successfully. |
| Daily OHLCV | Partial | Two candles returned for a requested 30-day history. |

## Why the verdict remains insufficient data

A strong negative price move does not establish intent, a liquidity pull or a developer's role. The trade-range endpoint was unavailable, and the market-history series covered only two days. The two revoked authority observations are relevant but do not cancel the independent market-risk signal. The nine holder relationships are descriptive; they do not establish common control.

The defensible conclusion is therefore **INSUFFICIENT DATA**, with one derived market-risk signal and explicit coverage gaps—not “safe” and not “confirmed rug”.

## How to present this case

1. Open the saved case if it is still available in the staging Cases view.
2. Show the two authority observations as reassuring evidence, the two-candle price decline as a derived risk signal, and the nine holder observations as neutral relationships.
3. Expand the source coverage details and point out the partial holder chart, unavailable trade range and partial OHLCV history.
4. Export the readable Markdown report and the structured JSON. The JSON remains the canonical case record.

This case was inspected using read-only D1 queries. The query results reported zero rows written and no database change. The example is historical and should be refreshed before recording if the underlying saved case or provider data has changed.
