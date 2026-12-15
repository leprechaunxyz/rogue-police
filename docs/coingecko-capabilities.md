# CoinGecko capability audit

**Policy:** CoinGecko is the only external data provider. These are documented capabilities, not confirmation that the production API key can access every endpoint. Live entitlement, Solana coverage, returned fields and historical completeness must be tested with the deployed key before enabling an analysis.

## Token holder endpoint constraints

CoinGecko's Solana top-holder endpoint accepts a `holders` query parameter up to 40 (the default is 10) and an optional `include_pnl_details=true` flag. Top-holder data is described as beta; PnL fields can be null. The client caps requests at 40 and does not treat missing holder or PnL values as zero-risk evidence.

## Holder data constraints

- The Solana token-info response includes holder count and `holders.distribution_percentage` fields: `top_10`, `11_20`, `21_40`, and `rest`. CoinGecko marks holder data as beta; it includes exchange and treasury wallets, so concentration is not proof of common control.
- The top-holder endpoint is a paid Onchain endpoint and supports up to 40 records. The implementation requests holder records without optional PnL details while actual plan entitlement is unknown. Optional per-holder PnL detail remains disabled until the production key's plan is verified.
- The implementation stores top-holder wallet addresses as neutral, provenance-linked graph relationships. The mere fact that an address is a top holder does not increase the risk score.

## Documented wallet endpoints

The CoinGecko wallet API documents these four endpoint families:

- `GET /onchain/wallets/{address}/balances?networks=solana`
- `GET /onchain/networks/solana/wallets/{address}/trades`
- `GET /onchain/networks/solana/wallets/{address}/transfers`
- `GET /onchain/wallets/{address}/pnl?networks=solana`

CoinGecko's December 9, 2026 notice says Solana support was added for wallet balances and transfers and confirms PnL and trades already supported Solana. The wallet endpoint family is documented as Analyst plan and above. **Production key entitlement has not yet been verified.**

## Important PnL interpretation limits

CoinGecko's wallet PnL methodology describes realized and unrealized PnL per token and network. It excludes native SOL from the token PnL coverage described in its methodology, excludes gas fees, and may report null unrealized PnL when the token cannot be priced or liquidity is too low. The current token balance in PnL can differ from actual onchain balance. Therefore:

- PnL is a supporting performance signal, not a complete wallet ledger.
- Positive realized PnL does not prove a wallet sold before a price decline.
- PnL must not be used to infer manipulation, control, or timing without trade-level evidence.
- Transfers and cost-basis uncertainty must be represented as coverage limitations.

## Implementation status

| Capability | Published documentation | Production key tested | Product status |
|---|---|---|---|
| Solana token and token info | Documented | No | Pending live audit |
| Token pools and pool activity | Documented | No | Pending live audit |
| Token top holders | Documented | No | Pending live audit |
| Wallet balances | Analyst+; Solana announced Dec 9 | No | Pending live audit |
| Wallet trades | Analyst+; Solana supported | No | Pending live audit |
| Wallet transfers | Analyst+; Solana announced Dec 9 | No | Pending live audit |
| Wallet PnL | Analyst+; Solana supported | No | Pending live audit |

## Required live audit record

For each endpoint, store a redacted request definition and response evidence covering: HTTP status, plan entitlement, response shape, required and nullable fields, cursor/page behaviour, maximum page size, historical lookback, timestamp precision, data gaps, rate-limit headers, retry behaviour and sample coverage. Never store or log the API key.

Do not enable an investigation method until its source fields and coverage are verified. Mark unsupported methods unavailable, reduce investigation coverage and prevent missing data from being treated as a reassuring signal.

## References

- CoinGecko wallet API overview: https://www.coingecko.com/en/api/wallet
- CoinGecko Solana wallet support notice (December 9, 2026): https://status.coingecko.com/info_notices/416086
- CoinGecko wallet PnL methodology: https://support.coingecko.com/articles/5738866888-methodology-for-wallet-pnl


## Staging runtime verification — December 11, 2026

The staging Worker has now completed real requests using the provisioned staging `COINGECKO_API_KEY`. A persisted staging investigation produced successful response payloads for all five configured token resources:

| Endpoint family | Staging result | Completeness interpretation |
|---|---|---|
| Token market data | Successful response | Complete |
| Token info / metadata | Successful response | Complete |
| Token pools | Successful response | Partial: first page only; page exhaustion not established |
| Top holders | Successful response | Partial: bounded top-holder sample; full holder universe is not claimed |
| Token trades | Successful response | Partial: one cursor page returned a continuation cursor; 30-day effective window remains unverified |

The returned trade records included transaction senders, pool addresses, trade kinds, timestamps, USD price/volume fields and CoinGecko anomaly flags. The collector records the requested 30-day period separately from the unverified effective lookback and does not treat provider anomaly flags as proof of manipulation.

This confirms that the staging credential is accepted for these token endpoint calls. It does **not** establish production-key entitlement, full cursor/page coverage, historical depth, or wallet endpoint entitlement. The four wallet endpoint families have now returned successful staging responses; the returned samples remain bounded and partial as described below.

The successful requests followed a code correction to bind the Worker global `fetch` receiver correctly. A subsequent end-to-end smoke through the Next.js proxy also verified all four wallet source families: balances, trades, transfers and PnL. The sampled wallet returned 125 trades, 125 transfers and 250 PnL token records while the provider reported 6,895 PnL records; all paginated sources therefore remain partial. The balances response had unknown completeness metadata. These results confirm staging endpoint access, not full history coverage. The pre-fix failed case remains as diagnostic history; later successful cases are separately persisted. No production Worker or production D1 data was changed.


## Storage-aware collection bounds

High-activity Solana assets can return raw trade and transfer pages large enough to exceed D1's per-observation JSON safety bound. The collector now uses bounded page sizes to keep evidence payloads within the persisted-observation envelope:

- Token trades: 25 records per page, at most 5 cursor pages.
- Wallet trades and transfers: 25 records per page, at most 5 cursor pages each.
- Wallet PnL: 50 token-stat records per page, at most 5 pages.
- Raw observation payload guard: 1 MiB per observation. The guard fails closed rather than silently truncating source evidence.

These are collection ceilings, not claims of complete history. Cursor exhaustion, returned record counts, effective time windows and endpoint completeness remain explicitly recorded. A bounded sample must not be presented as the full token or wallet history.


## Live staging wallet endpoint audit — December 11, 2026

The deployed Next.js-to-Worker smoke now confirms that all four CoinGecko Solana wallet endpoint families return successfully for a real staging investigation: balances, trades, transfers and PnL. This verifies staging credential acceptance and basic response/persistence integration, not full history entitlement or completeness.

The persisted sample demonstrates why the wallet case remains `INSUFFICIENT DATA`:
- Trade collection reached the configured five-page ceiling (125 records) with a continuation cursor still present.
- Transfer collection reached the five-page ceiling (125 records) with a continuation cursor still present.
- PnL collection reached the five-page ceiling (250 records) against a provider-declared total of 6,895 token records.
- Balance response completeness is currently recorded as unknown; its payload schema and coverage semantics need a dedicated audit.

The API reports 4/4 successful endpoint calls, but this is endpoint availability, not complete data coverage. The investigation remains partial and no wallet behavioural-risk verdict is inferred from the descriptive metrics alone. Next: validate the balances response shape, pagination behaviour and timestamp variants from sanitized persisted payloads; then determine whether the account plan and API permit larger or more efficient page sizes without exceeding the 1 MiB observation limit. Do not silently raise page sizes or claim full 30-day history until verified.


## Wallet balance pagination hardening — December 11, 2026

The wallet collector now requests the balances endpoint with explicit page/per-page parameters and follows the provider-declared `total_holdings` count within a bounded five-page collection (25 holdings per page). The response's `data.attributes.balances[]` records are aggregated across retrieved pages. The case persists page count, returned record count, declared total and completeness/truncation metadata.

This is a bounded snapshot collector, not historical balance reconstruction. If the provider-declared total is not reached before the page ceiling, the case remains partial. The collector must not present the first page as the wallet's full portfolio. A live page-2 request and persistence check remain pending after CI and staging deployment.


## Live verification after balance-pagination deployment — December 11, 2026

The updated API and Next.js frontend are both deployed to staging. The expanded end-to-end smoke passed after the API deployment. The live wallet test returned one balance page containing one holding against a provider-declared total of one; the persisted observation is marked complete, with one page, one record and no truncation. The wallet case itself remains `INSUFFICIENT DATA` because behavioural-risk rules are not calibrated.

The collector's two-page behaviour (including a 26-holding response split across pages) is verified by automated tests. The specific live wallet sampled in this smoke had only one provider-reported holding, so a live page-2 request was not exercised. Do not claim live multi-page balance retrieval until a wallet with more than 25 holdings is tested.


## Token pool pagination and top-holder sample boundaries — December 11, 2026

The token investigation now retrieves the CoinGecko top-pools endpoint page-by-page (20 rows per page, up to 10 pages). It stops on a short page; if the page ceiling is reached or a later page fails, the observation is retained as partial and the report exposes the retrieved count and page completeness. This avoids treating the first 20 pools as the entire available pool set.

Solana's CoinGecko top-holder endpoint is a bounded sample, not a full holder ledger: the provider caps the request at 40 holders. Rogue Police compares the returned sample count with the total holder count from CoinGecko token info. Only when the sample covers the provider-reported entire holder set is the holder observation marked complete; otherwise the case explicitly reports a bounded sample. Top-holder wallet links remain factual relationships and do not establish beneficial ownership or contribute a risk verdict.

References:
- [CoinGecko token holders guide](https://www.coingecko.com/learn/get-token-holders)
- [CoinGecko on-chain DEX data overview](https://www.coingecko.com/learn/api-onchain-dex-data)

CI is passing for the collector and UI changes. Staging deployment and live multi-page pool verification are pending.


## Historical token-holder trend endpoint integrated — December 11, 2026

The token investigation now requests CoinGecko's historical holder chart for `days=30`. It parses the `token_holders_list` date/count tuples and derives first/last counts, absolute and percentage change, date range and point count. At least 30 valid daily points are required to label the requested 30-day chart complete; shorter histories remain partial/unverified, and an empty valid series is unknown.

The chart is descriptive only. CoinGecko documents this endpoint as beta and its holder-data guide states that Analyst tier or above is required. Rogue Police does not use holder-count growth or decline as an independent risk finding or verdict score. It is shown alongside the capped top-holder sample and pool/trade coverage, with source limitations preserved.

Official references:
- [Historical Token Holders Chart by Token Address](https://docs.coingecko.com/reference/token-holders-chart-token-address)
- [How to Get Token Holder Data with CoinGecko API](https://www.coingecko.com/learn/get-token-holders)

CI run 377 passed. Staging deployment and live verification are pending.


## Live historical holder-trend verification and beta guard — December 11, 2026

The historical holder chart is live in staging and the UI explicitly labels it beta and not scored. The service compares the latest chart point with CoinGecko's current token-info holder count; it reports a match only within a 1% difference. This is a source-consistency check, not a confidence or risk score.

The live Solana smoke returned 27 valid daily points for a 30-day request. First-to-last holder count changed by `-5,045,100` (`-56.286%`), while the latest chart point matched the current token-info count within 1%. The chart remains partial because it returned fewer than 30 daily points. This movement is displayed descriptively and does not contribute to the verdict.

Staging smoke run 13 passed after the API deployment. The token case remained `INSUFFICIENT DATA`; the pool endpoint returned 200 pools over its ten-page cap, top holders returned 40 of 3,921,601, and trades remained paginated/incomplete. The wallet case's one-page balance snapshot was complete, but its risk verdict remained insufficient.

Official references:
- [Historical Token Holders Chart by Token Address](https://docs.coingecko.com/reference/token-holders-chart-token-address)
- [CoinGecko holder-data guide](https://www.coingecko.com/learn/get-token-holders)


## Token-trade sample window and payload budget — December 11, 2026

Rogue Police requests the CoinGecko 30-day token-trades period but now distinguishes that request from the actual retrieved sample window. The collector requests 75 records per page, up to 10 pages, and stops before a raw observation exceeds a 900,000-byte budget. A page that would breach the budget is not persisted; the cursor remains available and the observation stays partial.

The live Wrapped SOL smoke retrieved 750 records across 10 pages, spanning only 5 seconds. The persisted observation measured 783,842 bytes, below the 900,000-byte budget and D1's 1 MiB observation guard. The cursor remained, so this is a recent high-activity sample, not verified 30-day coverage. The UI exposes the actual sampled span and does not label it a full 30-day history.

CI run 395 passed 72 API tests and all build/type/lint checks. Staging smoke run 16 passed on its second attempt after deployment. Production remains untouched.


## Wallet PnL pagination and source semantics — December 11, 2026

- CoinGecko's wallet PnL endpoint returns per-token realized/unrealized PnL and a provider total token count. The current implementation requests the documented maximum of 300 token rows per page, bounded to five pages (1,500 rows); it preserves the provider-declared total and labels any remaining sample as partial.
- CoinGecko's PnL methodology says coverage is limited to tokens traded on supported GeckoTerminal DEXs; native SOL is not covered, gas fees are excluded, and provider current token balances can differ from actual onchain balances, particularly for transferred-in tokens.
- Wallet trades/transfers are explicitly bounded to a 30-day window and ten cursor pages per endpoint. A remaining cursor is a partial sample, not a complete history.
- References: [CoinGecko PnL methodology](https://support.coingecko.com/articles/5738866888-methodology-for-wallet-pnl) (updated December 7, 2026); [wallet PnL pagination reference](https://skmtc.dev/coingecko/apis/coingecko-api/docs/onchain/wallets/%3Aaddress/pnl/get) (per_page 1–300); [CoinGecko wallet endpoint availability notice](https://status.coingecko.com/info_notices/401614).


## Token daily OHLCV and wallet sample bounds — December 11, 2026

Token investigations now collect 30 daily OHLCV candles from CoinGecko's token OHLCV endpoint, with a fallback to the first returned token pool's OHLCV when the token endpoint is restricted. The report records source, candle count, date span, aggregate and average daily volume, maximum daily volume, zero-volume days, close-to-close price change and completeness. The series is descriptive; it is not independently treated as proof of manipulation or as a verdict input.

Wallet balances and PnL pagination now continue across short pages when the provider-declared total proves more rows remain. PnL requests 300 rows per page with a five-page cap. The full provider token total is preserved, while up to 1,500 per-token rows are sampled. Sample-level profitable/losing token counts and win rate must not be read as lifetime-complete if the provider total exceeds the sampled rows.


## Live staging verification — December 11, 2026

Staging smoke run 19 verified token and wallet investigation persistence, saved-case reopening, and session isolation. The Wrapped SOL token-level daily OHLCV endpoint returned only three candles for the requested 30-day window; this is displayed as partial. The next implementation compares that sample with the first returned pool's OHLCV and selects the more complete of the two when the token series is incomplete.

The live wallet smoke returned 250 trades and 250 transfers across ten pages each. PnL returned 1,500 token rows of a provider-declared 6,895; the report retains the total and labels the per-token sample partial. The one-page balance snapshot was complete. The wallet verdict remains insufficient data until behavioural risk rules are calibrated.


## OHLCV availability interpretation — December 11, 2026

CoinGecko documents that token-address OHLCV is sourced from the token's most-liquid pool. Historical availability depends on when that pool began tracking on GeckoTerminal; an older token does not guarantee that its currently most-liquid pool has a full 30-day series. In live staging, both the token endpoint and the first returned pool yielded the same three daily candles. Rogue Police therefore retains the token-level sample as partial and avoids a second pool request for non-empty partial data. Pool fallback is reserved for token endpoint errors or empty/invalid candle lists.

References: [CoinGecko token OHLCV](https://coingecko-api-v3.readme.io/reference/token-ohlcv-token-address); [CoinGecko top pools](https://coingecko-api-v3.readme.io/reference/top-pools-contract-address).
