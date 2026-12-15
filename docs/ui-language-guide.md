# TokenCasebook interface language guide

## Purpose
Make every screen understandable to a Solana user who is not a blockchain analyst. Use plain English without hiding uncertainty or changing what the underlying data means.

## Navigation
- Token — review a token and its market data.
- Trace — review a wallet's activity and related records.
- Saved cases — reopen earlier investigations.

## Writing rules
1. Lead with the user task: “Check token”, “Check wallet”, “View report”, “Download report”.
2. Prefer everyday words: “data source” instead of “provider endpoint”; “past data” instead of “historical observations”; “missing information” instead of “coverage gap”; “largest wallets” instead of “top-holder concentration”.
3. Explain unavoidable terms at first use. Examples: “Liquidity (funds available to trade in a pool)” and “Market value (market capitalisation)”.
4. Replace unexplained acronyms in visible copy. If an acronym is needed in a technical detail, spell it out nearby.
5. State what the app actually checked, the date range, and how much information was returned.
6. Separate what the data shows from possible explanations. Never present a pattern, score, registry match or sanctions-list match as proof of fraud, ownership, coordination or intent.
7. Say “not available”, “not checked” or “not enough data” when appropriate. Never turn missing data into a zero or a reassuring result.
8. Keep labels short; put explanations in helper text. Use sentence case for navigation and actions.
9. Keep provider names visible where attribution matters, but explain their role in ordinary language.
10. Preserve precise numbers, dates, source links and limitations when simplifying prose.

## Preferred wording

| Avoid | Prefer |
| --- | --- |
| Endpoint / provider endpoint | Data source |
| Pagination | How much data was retrieved |
| Provenance | Where the information came from |
| OHLCV | Price history (open, high, low and close) |
| FDV | Fully diluted value |
| PnL | Profit and loss |
| Counterparty | Other wallet / address involved |
| Cohort behaviour | Patterns across wallets |
| Heuristic | Review rule / early warning guide |
| Snapshot | Saved report / data check |
| Evidence coverage | How much supporting data was available |
| Independent domains | Separate types of evidence |
| Composite risk | Overall risk score |
| Registry match | Match in a saved public-record list |
| Sanctions snapshot | Dated sanctions-list check |

## Safety and accuracy
- “No match found” does not mean “safe”.
- “Not returned” does not mean “zero”.
- A wallet address involved in a transaction is not necessarily the wallet owner.
- A score is not a probability unless it has been calibrated as one.
- A data sample is not full-chain history unless that completeness is established.
- CoinGecko remains the primary market-data source. Secondary sources must remain clearly labelled and must not be silently blended into primary-source findings.

## Product-specific wording

- Navigation stays at three clear destinations: **Token**, **Trace**, and **Saved cases**. Trace means checking a wallet's activity; do not rename the underlying wallet investigation route.
- Use **token address** in the interface. Keep the Solana-specific technical field name in code and exported machine-readable data only.
- Explain **liquidity** as money available to trade in a pool the first time it appears.
- Explain **largest-wallet share** as the portion of tokens held by the largest wallets. Do not imply that an address is a verified person or beneficial owner.
- Use **price history** instead of OHLCV or candles; **profit and loss** instead of PnL; **result pages retrieved** instead of pagination; and **patterns across wallets** instead of cohort analysis.
- Describe Pump.fun's labels as labels supplied by Pump.fun, not as independent proof that a wallet or token is safe, unsafe, fraudulent or coordinated.
- Keep the report's source name, date range and missing-data caveats visible. Avoid unexplained status codes and abbreviations in normal user flows.
- Page metadata and the footer should describe the task in ordinary language, not use internal product or forensic terminology.
- The three navigation destinations must occupy three equal columns on desktop and mobile. Keep the Trace tab visible at every supported screen width.
