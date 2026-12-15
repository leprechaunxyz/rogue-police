# Rogue Police architecture

## Locked constraints

- Solana only.
- CoinGecko is the primary market/token intelligence provider and remains the source of scored token-market evidence.
- DEX Screener is an optional, separately attributed current-pair snapshot only; it does not backfill CoinGecko history or contribute to the CoinGecko-derived risk score.
- Helius Wallet API is an optional, separately attributed parsed-transfer/counterparty source; it does not replace CoinGecko wallet/market observations or affect the token risk score.
- Historical wallet rug-participation screening remains unavailable: no validated address-level registry of wallets that participated in prior rug events is active. Linked-wallet relationships remain observational only; no wallet safety or suspicion classification is inferred.
- An opt-in Pump.fun wallet-history lookup uses only pumpdata.fun's free `/free/wallets` POST and `/free/deployer/{address}` endpoints. The user must click to send the public address; the source is attributed in the UI. It shows a rule-based Pump.fun wallet activity class, SOL in/out and venue-limited PnL, recent activity, and deployer launch/graduation history. These are descriptive observations, excluded from the risk score, and not proof of rug participation. No paid endpoint fallback is permitted; free-tier 402/429/unavailable states are surfaced explicitly.
- Pumpdata coverage is limited to Pump.fun bonding-curve trades and PumpSwap pools quoted in SOL; it excludes other launchpads/DEXs and some older post-graduation Raydium trading. Cross-DEX arbitrage can appear negative because off-venue sells are excluded. The public methodology does not fully specify the exact threshold for `dead_next_day`, so the UI preserves it as a provider-defined outcome only.
- Token-linked wallet rows may show CoinGecko trade-provider anomaly flags as non-scoring annotations: red `RISK FLAG` when a sender has a flagged trade, green `NO FLAG IN SAMPLE` only when the requested trade window is verified and no flag was returned, otherwise blue `NEUTRAL`. A no-flag sample is not proof of safety and these annotations do not contribute to the composite score.
- Independent wallet pages show a color-coded descriptive behavior readout from the observed priced sell/buy ratio, plus per-metric trade, transfer, PnL and diversity indicators. The wallet graph screen has been removed from the Preview UI. These behavior patterns are not a calibrated SAFE/SUSPICIOUS verdict or historical rug-participant match.
- Transaction-sender concentration has two evidence tiers. A verified finding requires complete 30-day query/pagination, at least 80% sender coverage, at least ten distinct sellers, and top-five seller share of at least 60%. When verification is incomplete, a separately titled preliminary finding may still contribute CAUTION only with at least five distinct sellers, ten priced sells, at least 60% sender coverage, and top-five seller share of at least 60%; its evidence coverage is capped at 0.6 and confidence is reduced. Neither tier proves beneficial ownership, coordination, manipulation or intent. Any positive residual supported risk signal remains CAUTION even when independent reassuring evidence is also present; HEALTHY still requires affirmative evidence across three domains and sufficient coverage. Thresholds are provisional and require historical backtesting.
- No raw RPC, Solscan, Birdeye or unlabelled provider substitution.
- API: Cloudflare Workers.
- Persistence: Cloudflare D1.
- Product UI: Next.js + React, deployed independently from the Worker.
- All risk conclusions must be traceable to evidence, methodology version, confidence, coverage and counter-evidence.

## Repository layout

- `apps/web`: Next.js + React product frontend.
- `apps/api`: Cloudflare Worker API (being separated from the legacy deployed script).
- `packages/contracts`: shared request/response contracts.
- `infra/baseline`: dated, read-only production source/schema snapshots.
- `infra/migrations`: forward-only D1 migrations.

## Production baseline and safety

The deployed Worker source and live D1 schema are preserved under `infra/baseline`. The baseline files are documentary snapshots, not migrations. Existing production D1 rows must remain intact. All schema changes must be additive and forward-only, tested against a non-production database before production application.

The current production Worker still contains a legacy frontend. Do not deploy a replacement until the standalone Next.js frontend, API compatibility, smoke tests and rollback procedure are ready. Cloudflare staging is the canonical live/demo environment. The linked Vercel project is being used only for an isolated Preview experiment pointed at the Cloudflare staging API; that Preview must not silently target production and is not considered usable until a fresh build and runtime smoke test are confirmed.

## Evidence model

Keep four categories separate:

1. Observed provider facts — raw CoinGecko response provenance, endpoint, event time, retrieval time, pagination and coverage.
2. Derived measurements — reproducible calculations with units, windows and methodology version.
3. Hypotheses — candidate explanations with supporting and contradicting evidence.
4. Investigator annotations — user-authored notes, never silently treated as observed facts.

Do not infer common ownership from a shared funder, causation from temporal correlation, or safety from missing data.

## Verdict contract

- `HEALTHY`
- `CAUTION`
- `HIGH RISK`
- `INSUFFICIENT DATA`

The verdict is not an arithmetic average. Evidence dependencies must be deduplicated; critical findings may override reassuring low-severity indicators; contradictory evidence and alternative explanations must be visible. Insufficient coverage must not produce a reassuring verdict.

## Provider capability gate

Before enabling an analysis, verify the actual CoinGecko plan, endpoint access, response fields, nullability, pagination, historical depth, timestamp precision, rate limits and coverage on Solana. Unsupported analyses must be marked unavailable or partial and lower confidence accordingly.

## Deployment rule

No production Worker deployment or production D1 migration until code is committed, deterministic tests pass, API compatibility is reviewed, production data preservation is verified and rollback is documented. Preview work must remain isolated from production API origins and production aliases. As of 2026-12-14, GitHub CI run 842 on the release branch passed unit tests, typecheck, API Worker bundling, lint and frontend build. The staging-bundle publication steps were skipped, so the Cloudflare staging Worker was not deployed. The most recent Vercel build for this branch is an ERROR on intermediate commit `641209243b260d71071c866f9d8036bf440d9682`; the syntax issue was corrected in later source commits and CI now passes. The latest READY Vercel deployment remains the older Raiden-free Preview at `dpl_FpiEbpDrq9HU8jnf9S2SDdETMnqS` (source SHA `61f5104847d5f47295fdb8d614c2249e91d2a81c`), which is stale and must not be presented as the current UI. A fresh Preview deployment is still pending. No Cloudflare staging or production deployment, D1 change, or production promotion was performed.


## Staging deployment boundary

The v2 Worker bundle is built from the tested TypeScript source and may be released to the isolated `rogue-police-api-staging` Worker. The staging Worker is bound only to `rogue-police-staging-db`. Its CoinGecko credential is provisioned as a Cloudflare Worker secret and is never stored in the repository or Wrangler manifest. Production Worker and production D1 remain unchanged during staging validation.


Staging bundle publication is automated after the full CI suite passes; the generated bundle is stored as a public release asset and a reproducible repository snapshot.
## Request boundaries

- Token and independent wallet investigations reserve atomic D1 quotas: 3 requests per browser client per minute, 20 per client per hour, and 10 per Cloudflare-observed IP per minute.
- IP addresses are SHA-256 hashed before storage. Expired quota windows are removed by an hourly Worker cron.
- Browser isolation uses a server-issued 256-bit random session token in an `HttpOnly; Secure; SameSite=Lax` cookie. Only the SHA-256 token digest is stored in D1; the associated actor ID is generated by the API and never accepted from a caller-supplied header. The Next.js server proxy forwards the cookie to the API Worker. `X-RP-Client` is not trusted.
- These are anonymous browser sessions, not verified user accounts. They prevent trivial actor-ID spoofing and isolate browser case histories, but they do not provide account recovery, identity verification, or cross-device account ownership. Before a public customer SaaS launch, add account authentication/identity provider and bind sessions to authenticated principals.
- Rate-limit database failures fail closed; no CoinGecko request starts when quota cannot be verified.


Staging v2 API validation now includes independent wallet source capture, atomic request quotas, and scheduled quota retention cleanup.

The staging release target includes the v2 token and independent wallet investigation routes, evidence-led verdict logic, session-scoped case history, atomic request quotas, hourly retention cleanup, and secure browser-session bootstrap.

## Free Pump.fun first-SOL funding walk

The opt-in wallet-history request now also starts/reads pumpdata.fun's free `POST /wallet/{address}/funding` walk. It returns the first incoming SOL funding path for the wallet, up to five hops, including funder address, amount, timestamp, slot and transaction signature, plus other walked wallets sharing a first funder. The UI exposes the chain evidence and links the funder and transaction to Solscan. The request is user-triggered and sends the public wallet address to pumpdata.fun; no key, payment, D1 persistence, or paid fallback is used.

Interpretation is deliberately narrow: the walk follows only the first SOL received, may stop at high-activity wallets, and does not establish common ownership or coordination. A `fee_payer` edge means only that the address paid transaction fees and is weaker than a direct transfer attribution. Funding overlap is a relationship lead for manual corroboration, not a rug-participant label. Provider limits and queued/running states are surfaced without inventing a completed walk.


The same opt-in wallet-history request also runs the provider's free `GET /check/{mint}.json` against at most the two newest launches returned by that wallet's deployer record. It preserves the provider's exact token-level flag identifiers and explanations, checked time and data-as-of metadata. These checks are attributed to tokens the queried wallet created; they do not turn token-level pattern flags into a wallet-wide rug label. Key-required/rate-limited responses are shown as unavailable, with no paid fallback.
