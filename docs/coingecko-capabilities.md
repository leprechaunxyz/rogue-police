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

This confirms that the staging credential is accepted for these token endpoint calls. It does **not** establish production-key entitlement, full cursor/page coverage, historical depth, or wallet endpoint entitlement. The four wallet endpoint families below still require their own live staging tests before wallet completeness can be claimed.

The successful requests followed a code correction to bind the Worker global `fetch` receiver correctly. The pre-fix failed case remains in staging as diagnostic history; later successful cases are separately persisted. No production Worker or production D1 data was changed.


## Storage-aware collection bounds

High-activity Solana assets can return raw trade and transfer pages large enough to exceed D1's per-observation JSON safety bound. The collector now uses bounded page sizes to keep evidence payloads within the persisted-observation envelope:

- Token trades: 25 records per page, at most 5 cursor pages.
- Wallet trades and transfers: 25 records per page, at most 5 cursor pages each.
- Wallet PnL: 50 token-stat records per page, at most 5 pages.
- Raw observation payload guard: 1 MiB per observation. The guard fails closed rather than silently truncating source evidence.

These are collection ceilings, not claims of complete history. Cursor exhaustion, returned record counts, effective time windows and endpoint completeness remain explicitly recorded. A bounded sample must not be presented as the full token or wallet history.
