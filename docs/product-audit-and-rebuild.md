# Historical Product Audit & Rebuild Plan (Superseded)

> **Archive notice — superseded.** This is a historical proposal written before the permanent brand decision. Its proposed RugDossier name and related branding direction were rejected. The product is **TokenCasebook**; this document is retained only as an audit record and must not be used as the current product, brand, or release specification. The current source of truth is [brand-identity.md](brand-identity.md) and [TOKENCASEBOOK-BRAND-LOCK.md](decisions/TOKENCASEBOOK-BRAND-LOCK.md).

**Working brand:** RugDossier (single-word brand; confirm domain and trademark availability before public launch).  
**Product:** Solana token and wallet forensic intelligence.  
**Primary action:** Paste a Solana mint address → investigate → inspect findings → open related wallets/relationships → save or export the case.  
**Visual reference:** CoinMarketCap asset-detail information architecture, adapted to RugDossier's existing dark palette, accent colour, branding and copy. No copied CMC assets or branding.

## Product requirements

1. Accept any valid Solana mint address, including newly created and older tokens.
2. Return all available provider observations for that asset, with explicit source, retrieval time, earliest/latest event time, requested range, returned record count and pagination completeness.
3. Distinguish token creation, pool creation, first provider observation and first available historical candle.
4. Present a concise verdict, risk score where justified, confidence and coverage before deeper evidence.
5. Keep observed facts, derived measurements, hypotheses, counter-evidence and investigator notes separate.
6. Permit users to inspect wallet addresses and their evidence; wallet investigations remain independent of token sampling.
7. Render wallet relationships as a clean SVG vector scope (not a hub-and-spoke line diagram), with a complete accessible address/transfer list below.
8. Preserve saved cases, case history and JSON export.
9. Read-only: no wallet connection, signature request, custody or transaction execution.
10. Keep the UI focused: one clear mint input, one primary action, concise labels, compact metrics and progressive disclosure. Preserve existing colours, brand tone and useful copy.

## Current implementation audit

### Present in source
- CoinGecko token info, pools, top holders, trades, daily OHLCV, holder-count chart and supported-pool liquidity events.
- Evidence-linked findings, verdict logic, confidence, coverage, limitations and persisted investigation cases.
- Independent CoinGecko wallet balances, trades, transfers and PnL.
- DEX Screener current-pair snapshot, separately attributed and excluded from token risk scoring.
- Optional Helius parsed transfer/counterparty graph, separately attributed and excluded from token risk scoring.
- Historical wallet rug-participation screening remains unavailable: no validated address-level registry of prior rug-event participants is active. The previous Raiden Terminal adapter, endpoint and secret configuration were removed after the user approved bypassing an inaccessible Raiden account. CoinGecko wallet balances, trades, transfers and PnL remain available for independent wallet investigations, but their behavioural indicators are descriptive and no calibrated safe/suspicious verdict is inferred. Helius remains a transfer-counterparty graph source only; it is not a rug-history label database.
- An opt-in Pump.fun wallet-history panel calls only pumpdata.fun's free wallet-profile and deployer-history endpoints after the user explicitly requests the lookup. It is source-attributed, requires no API key/account/payment, and never falls back to a paid endpoint. It reports the provider's rule-based wallet activity class, SOL in/out and venue-limited PnL, recent activity, plus creator launch/graduation history and provider-defined outcomes. These are descriptive, excluded from the composite risk score, and do not prove historical rug participation. Coverage is Pump.fun-only; cross-DEX arbitrage may appear negative when off-venue sells are excluded. Token-linked address rows also surface CoinGecko anomaly flags from the investigated token's own verified trade sample as non-scoring annotations; this is not historical rug-participant screening.
- Session-scoped case history and JSON export.
- Demo mint shortcut removed from the application form.
- First UI pass on this branch: RugDossier wordmark/metadata, tighter dashboard spacing and reduced explanatory clutter.
- Wallet spoke diagram replaced with an SVG vector scope; address list remains the precise inspection surface.
- Session bootstrap catch now emits bounded diagnostic metadata without returning database internals to the browser; health reports whether Helius is configured (configuration is not proof of successful retrieval).

### Material gaps and limits that prevent an all-time guarantee
- Token daily OHLCV now paginates backwards using before_timestamp in bounded six-month windows (up to 12 pages, approximately six years), deduplicates timestamps and records provider exhaustion versus truncation. CoinGecko Onchain history depends on pool tracking and plan entitlement; documented availability begins from September 2021 for supported tiers. This is not chain-genesis coverage.
- CoinGecko Onchain token OHLCV history depends on pool tracking availability; documented history starts from September 2021 for supported plan tiers. An empty response can mean no supported history, not no past activity.
- Token trades use a bounded time-stratified sample over a 30-day window; this is not a complete ledger.
- Holder distribution is a bounded sample (up to 40 records), not a complete holder list.
- Holder-count history is currently a 30-day request.
- Wallet activity defaults to 30 days; balances, activity and PnL are bounded by pagination caps and can remain partial.
- Raiden's documented rug-history dataset is indexed pump.fun coverage, not all Solana launches. The current integration reads one page of up to 500 records per wallet; if a next cursor remains and no positive match is present, the wallet stays INCONCLUSIVE. A no-match result is not a global safety verdict. Provider rows do not currently expose transaction signatures in the wallet dump-history response.
- Helius graph retrieval is capped at five pages of 100 records; completeness is exposed but live authenticated retrieval still needs verification.
- DEX Screener is a current-pair snapshot only; pool creation time is not mint creation time.
- Liquidity-event retrieval is limited to supported DEXes, a bounded number of pages and the documented history window.
- Session creation currently depends on D1 for rate-limit reservation and browser-session persistence. Staging D1 daily quota exhaustion caused HTTP 503 session bootstrap failures; no bypass should weaken the fail-closed rate limit.
- The current canonical staging app is not yet updated with this branch. This branch is not deployed or end-to-end verified.

## Required engineering work before calling the product complete

### A. Historical coverage
- Add a selectable chart range (1D, 7D, 30D, 90D, 1Y, ALL) over the retained historical candle set. ALL means all candles retrieved within provider and 12-page bounds, never a promise of chain-genesis history.
- Store raw observations in bounded chunks (never exceed the 1 MiB observation guard); aggregate only after validation.
- Derive the earliest available candle from provider data, not from mint or pool creation metadata. Distinguish provider-exhausted history from page-cap-truncated history.
- Add user-selectable chart windows: 1D, 7D, 30D, 90D, 1Y, ALL (ALL means all history returned by the provider and bounded implementation, not a promise of chain genesis).
- Make trades, holders, wallet activity and liquidity-event limits explicit in the report. Do not silently present a sample as complete.
- Add tests for empty history, pagination boundaries, cursor/timestamp overlap, provider errors, sparse/new tokens, long-lived tokens and truncated history.

### B. Provider verification
- Verify the deployed CoinGecko key's actual plan and live access to each required endpoint.
- Verify Helius authenticated transfer retrieval with a real wallet and confirm pagination metadata.
- Keep DEX Screener, Helius and CoinGecko provenance separate.
- Confirm provider rate limits and D1 write/read impact for large historical scans; avoid unbounded ingestion.

### C. Session and persistence
- After D1 reset, verify session bootstrap, rate-limit reservation, session cookie, authenticated API access, case persistence, reopen and export.
- If session still fails, use the new bounded Worker diagnostic log to identify the precise D1 operation.
- Do not bypass rate limits or move to a weaker fail-open mode.
- Review D1 read/write amplification for long-history ingestion before enabling broad scans.

### D. UI acceptance
- Mobile and desktop responsive review.
- First screen has one obvious mint input and one action; no demo mint or noisy explanation blocks.
- Token overview: identity, current price/market context, concise verdict, confidence and coverage.
- Deeper sections: market history, liquidity, holder distribution, activity, authorities, evidence and gaps.
- Wallet view: compact profile and key metrics.
- Graph: vector scope plus searchable/copyable full address list; direction, count and recency shown where available.
- Cases: reopen and export without losing source provenance.
- Keyboard focus, accessible SVG description, reduced-motion support and readable empty/loading/error states.

### E. Release and submission
- Run frozen-lockfile install, full unit tests, typechecks, lint, API bundle and frontend Cloudflare build.
- Run staging smoke tests with a newly generated browser session and a fresh arbitrary Solana mint.
- Verify wallet investigation, graph, cases, history and JSON export.
- Publish only to canonical staging after successful verification; no production deployment or D1 migration without separate explicit approval.
- Record a concise public product walkthrough (maximum three minutes) after the real workflow is verified.

## Naming note
**RugDossier** is the leading working name: one word, memorable, and directly communicates investigation/visibility into rug-risk behaviour. It avoids the odd "rogue police" reading while keeping the rug-pull focus. This is a working product name, not a legal or domain clearance.


## 2026-12-14 — Assessment and wallet UX refinement

- Linked-wallet rows now show only the full address, evidence-derived blue/green/red status, and a direct Trace Wallet action. Redundant graph navigation and the wallet graph screen were removed from the Preview UI.
- The wallet page now presents a plain-language behavior readout derived from the observed priced sell/buy ratio (high sell pressure, sell-heavy activity, buy-heavy activity, or inconclusive sample). Individual metrics use red for risk pressure, green for the lower-pressure direction, and blue for unavailable/inconclusive values. This remains descriptive, not a calibrated wallet safety verdict.
- Concentration indicators now use red at the watch threshold and green below it; incomplete sender coverage is blue rather than a positive or negative risk label.
- A high top-five seller share in an incomplete trade sample is no longer silently omitted from the assessment. A preliminary low-confidence finding is allowed only with at least five distinct sellers, ten priced sells, and at least 60% sender coverage. Its evidence coverage is capped and its detail explicitly says the 30-day query or pagination is unverified. Verified samples continue to use the stricter ten-seller/80%-sender-coverage gate.
- Any positive residual supported risk signal now yields CAUTION even when reassuring observations are also present; HEALTHY still requires affirmative evidence across at least three independent domains and adequate coverage. This avoids converting a real but lower-strength warning into INSUFFICIENT DATA.
- The token logo uses CoinGecko token-info image metadata where available, with a symbol fallback.
- CI run 842 passed all validation stages, including API tests, TypeScript, lint and frontend build. Staging bundle publication was skipped. The latest READY Vercel Preview is stale; a fresh Preview build is pending. No Cloudflare staging/production deployment or PR merge occurred.


## 2026-12-14 — Free first-SOL funding-path workaround

- Extended the opt-in pumpdata.fun wallet-history lookup to start/read the provider's free first-SOL funding walk, up to five hops, and show timestamps, amounts, transaction signatures, stop reasons and shared first-funder observations.
- The lookup remains user-triggered and server-side. It uses the provider's free endpoint only, sends the public wallet address to pumpdata.fun, does not persist the returned graph, and never falls back to a paid call.
- This adds a concrete wallet-clustering lead while the direct historical rug-deployer API request is pending. It is not a substitute for historical rug-participant matching: first-SOL-only paths can miss later funding, shared funders do not prove common ownership, and fee-payer attribution is weaker than a direct transfer.
- Added adapter regression tests for completed, queued and rate-limited walks. CI validation is pending on the updated PR head; no staging deployment or D1 mutation was performed.


## 2026-12-14 — Creator-specific historical token checks

- Extended the opt-in Pump.fun wallet-history lookup to run the free `/check/{mint}.json` endpoint against at most the two newest launches returned for the queried wallet's deployer record.
- The UI preserves exact provider flag identifiers, explanations, check timestamps and data-as-of metadata, and links each token mint to Solscan. It explicitly says the wallet is the recorded creator and that flags describe token-level launch patterns, not proof of a rug or a wallet-wide verdict.
- Key-required, rate-limited, unknown-mint and unavailable responses are represented without paid fallback. This bounds the free no-key check usage to two launches per explicit wallet-history click.
- Combined with the first-SOL funding path, this adds creator-specific historical event evidence and wallet-clustering leads while RugPullRadar's direct address-level API key request is pending. It still does not identify every historical rug participant or prove that a linked wallet controlled another wallet.
- New mock tests cover exact flag preservation, key-required/rate-limit handling and unknown mints. CI validation on the latest head is pending.
