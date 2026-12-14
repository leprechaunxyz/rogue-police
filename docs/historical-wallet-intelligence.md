# Historical Wallet Intelligence — first implementation

## Purpose

Add an explainable, low-cost wallet-behaviour triage layer without making the product dependent on a third-party blacklist API or a new always-on indexer.

## Implemented in this branch

- A versioned static registry at `apps/api/src/data/wallet-risk-registry.json`. It records source metadata, access constraints, attribution/display rules, and a strict evidence schema. It intentionally contains **zero pre-labelled wallet addresses** until a source record can be imported with provenance and terms review.
- A deterministic pattern engine at `apps/api/src/wallet-intelligence.ts`, run as part of the existing wallet investigation:
  - repeated buy-then-sell round trips within 60 minutes across at least three tokens and at least ten observed trades;
  - repeated sell-through where priced sell volume is at least 2x priced buy volume on at least three tokens, with at least 80% priced-trade coverage.
- Added token-trader cohort detection at `apps/api/src/token-cohort-intelligence.ts`, using the token trade sample already collected by CoinGecko (no additional provider calls):
  - multiple observed transaction senders each show a first buy followed by a sell within 60 minutes;
  - at least three observed senders make at least five sells inside a 10-minute interval.
- Each signal includes its threshold and sender/token evidence. Signals are review leads, not fraud/rug verdicts, proof of coordination or automatic blacklists. Complete samples with no configured pattern are distinguished from insufficient samples; neither means safe/clean.
- Wallet investigations now persist and return the derived intelligence object; the UI renders signals, source matches, and coverage caveats.
- Older saved cases without the new object render as unavailable/insufficient history rather than being backfilled with invented results.
- Tests cover signal thresholds, sparse samples, missing evidence and exact source-status preservation.

## Sources and constraints

| Source | Role | Current state |
|---|---|---|
| CoinGecko Onchain API | Wallet trades/transfers/PnL observations | Existing integration; trade/transfer window is 30 days and bounded to ten pages |
| PumpData | Pump.fun wallet profile, creator history and first-SOL funding path | Existing opt-in free endpoints; Pump.fun-specific and not a wallet-wide rug registry |
| RugPullRadar / CoinBundleCap | Repeat-deployer histories, rug-event records, flagged-deployer list and statistics | Free API credential configured as a staging-only Worker secret. Public entry point: [RugPullRadar Developers](https://rugpullradar.online/developers); the [About page](https://rugpullradar.online/about) describes JSON API scope and `x-api-key` / Bearer authentication. The [Terms](https://rugpullradar.online/terms) characterize flags as automated estimates that may be wrong and describe correction/retraction/removal; preserve those caveats in UI and exports. Public Terms specify personal/research/journalistic API use with attribution; provider email separately confirms free product use with attribution and requires a separate commercial agreement for paid user features. Exact endpoint paths, response schemas, pagination fields and retraction/update fields still need to be captured from the authenticated developer portal before an adapter is implemented. No scraping workaround is used |
| SolRPDS | Historical Solana pool/token liquidity and inactivity behaviour | Public CC BY 4.0 dataset; research/validation only, not wallet-address labels |
| SolArchive | Historical Solana transactions, accounts and token snapshots in Parquet | Public CC BY 4.0 archive; large offline indexing source, not a low-latency API |
| SolRugDetector research | 2025 Solana rug-pull token labels and syndicate analysis | Paper reports 117 manually verified tokens, 76,469 candidates, 7,322 profitable addresses and 78 groups; dataset download/schema/terms not independently verified, so not ingested |
| MELT | Pump.fun wallet-level trades, labels and coordination traces (co-purchase, common funder, Jito bundle) | 41,470 launches and 221,984,351 rows; CC BY-NC 4.0, so research methodology only—no product ingestion or redistribution without commercial permission |
| OFAC SDN Solana subset | Official sanctions-designation addresses | Two Solana addresses in a CC0 re-export snapshot dated 2026-09-13; displayed as a separate sanctions signal, never as a rug/scam label; reverify against the official export before reliance |
| Silent Killer v1.3 | Pump.fun developer-wallet rug-event/control research | CC-BY-4.0 data; 27 operationally classified rug events, 26 unique developer wallets and 91 controls. Corrected study reports developer-wallet silence does not distinguish rug from non-rug wallets; event-level address provenance is not yet reviewed, so no addresses or silence heuristic are imported |
| Crime Wallets community list | Addresses associated with aged-wallet sale listings | 4,816-address community list identified; no repository LICENSE file found, so not imported or redistributed pending permission/licence clarification |
| AllenHark community list | Pump.fun scammer/launcher labels | Referenced as a daily public source by Wallet Sleuth methodology; original feed URL and licence not independently verified, so not imported |
| Other community-maintained lists | Supplementary source records | Each candidate must pass licence/terms, provenance, scope and update-cadence review before inclusion |



## Public-source audit

- [SolRPDS](https://github.com/DeFiLabX/SolRPDS) is licensed CC BY 4.0 and contains historical liquidity-pool/token observations (liquidity additions/removals, ratios, timestamps and inactivity status). It supports token-level rug-pattern research, not wallet-level blacklist matching.
- [ScytheRadar's public datasets](https://github.com/scytheradar/scythe-radar-datasets) are CC0. The OFAC export contains two Solana addresses and is imported as a dated sanctions-only snapshot. Its separate 19-contract dead-token archive is BSC-only and contains token contracts, not Solana wallet labels, so it is deliberately excluded from this Solana workflow.
- [Silent Killer v1.3](https://zenodo.org/records/22116163) is a CC-BY-4.0 corrected research release with 27 operationally classified rug events, 26 unique developer wallets and 91 controls. Its null result says developer-wallet silence does not distinguish rug from non-rug wallets. The release's event-level address provenance has not been reviewed, so it is catalogued but not ingested; the superseded v1.0 address file is not used.
- [SolArchive](https://solarchive.org/) publishes Solana transaction, account and token snapshots in Parquet under CC BY 4.0. It is a promising no-key source for an offline, targeted index, but the archive is very large and does not provide a lightweight wallet-history lookup API.
- [Crime Wallets](https://github.com/ashantilagos/crimewallets) describes 4,816 addresses found in aged-wallet sale listings. This may be a coordination-risk lead, not proof of rug participation. No LICENSE file was found, so the addresses are not copied or redistributed.
- [Wallet Sleuth's source methodology](https://walletsleuth.app/docs/methodology/sources) identifies an AllenHark daily Pump.fun scammer/launcher list, but the original feed URL and licence still require verification.
- No third-party list is treated as a clean/dirty truth set. Imported records must retain exact label semantics, source dates and evidence links.


## SolRPDS static index now included in the wallet investigation

- Pinned source: [DeFiLabX/SolRPDS](https://github.com/DeFiLabX/SolRPDS), commit `43416d75d2c82d09c6c6e9221ba730f5c8440211`, CC BY 4.0.
- Parsed all four published CSVs: 116,304 source rows and 33,358 distinct mint addresses. The compact index retains the 19,293 mints with at least one pool-pair row marked `Inactive`, covering 22,389 inactive pool-pair observations.
- Static output is split into 16 JSON shards under `apps/web/public/data/solrpds/`; the manifest records attribution, source commit, date window and deterministic FNV-1a shard mapping.
- Wallet investigations expose the token addresses in the observed CoinGecko trade sample. The browser loads only the required shards and matches those tokens against the SolRPDS index.
- The UI reports historical inactive-pool exposure with the token, pool, counts and source date. It does **not** classify the wallet as a rugger, blacklist the address, or claim the wallet caused/profited from the pool inactivity.
- Rebuild command: `node scripts/build-solrpds-token-index.mjs`. It downloads the pinned CC BY 4.0 CSV snapshots and regenerates all shards and the manifest. Regression tests run through `node --test scripts/build-solrpds-token-index.test.mjs` (also included in the root test script).
- The source window ends 2024-11-01. It is retrospective token/pool context, not a current live feed and not full wallet history.

### MELT: relevant methodology, restricted data

[MELT's dataset card](https://huggingface.co/datasets/Zinteck/MELT) and [repository](https://github.com/git-disl/MELT) describe wallet-level Pump.fun traces and three coordination sources: co-purchase transaction signatures, common funding accounts, and Jito bundle identifiers. This is directly relevant to future wallet-cluster analysis. However, the dataset is CC BY-NC 4.0, so it is **not** ingested, redistributed, or used to train a commercial RugDossier component without separate permission. Its schema and published methodology may inform independently implemented features over appropriately licensed public chain data. Its scope is Pump.fun launches, not all Solana tokens or DEX activity.

### SolRugDetector: token and syndicate research

[SolRugDetector](https://arxiv.org/html/2603.24625v1) reports 117 manually verified rug tokens, 76,469 token candidates from 100,063 H1 2025 launches, 7,322 profitable addresses and 78 large-scale groups. It describes creator/LP/profit-address relationships and star/cluster topologies. The paper says a dataset is released, but no independently verified direct machine-readable wallet-address download and reuse licence are available in this repository checkpoint. Treat the paper as methodology and research evidence only until the actual release and terms are checked.

## Interpretation rules

- Preserve source labels exactly (confirmed, likely, reported, retracted) and never strengthen them.
- A missing registry record is not a clean-wallet finding.
- No pattern detected in the current sample is not a clean-wallet finding.
- Shared funders, transfer counterparties, timing similarity and behavioural similarity do not prove common ownership, control, coordination or intent.
- CoinGecko trade and transfer observations cover an explicit 30-day range, not lifetime Solana history. Provider PnL rows are bounded and supported-DEX scoped.
- No third-party list is scraped. No paid API fallback is attempted.
- The local registry is a static asset, not a continuously synchronized global blacklist.

## Remaining work before this can be called comprehensive

1. The free CoinBundleCap credential is configured as the staging-only `COINBUNDLECAP_API_KEY` Worker secret. The API Worker now declares the binding and health reports only whether it is configured; it never returns the value. The exact endpoint contract has been requested from the provider; no endpoint path or response schema is guessed.
2. Complete a licence/provenance audit for community lists and import only records whose scope and label semantics are defensible.
3. Expand token-to-wallet cohort coverage beyond the bounded 30-day CoinGecko sample and add cross-token multi-wallet cluster analysis. Current cohort signals apply only to the observed transaction-sender sample and do not establish beneficial ownership.
4. Extend history beyond the current 30-day CoinGecko activity window using an appropriate public archive/indexing strategy. Full-chain indexing is intentionally not attempted in this release.
5. Validate real runtime behaviour and provider responses. CI and bundle success alone are not runtime proof.

## Hosting strategy

The initial registry is bundled with the Worker and is read-only. No new Worker, D1 migration, scheduled indexer, R2 bucket, paid service or always-on process is required. This avoids adding deployment quotas or hosting dependencies while the methodology is validated. If the registry grows, the next step is versioned static JSON delivery; a dedicated lookup service is only justified after measuring size and query volume.
## Supplementary sanctions screening (separate from rug intelligence)

- Added a pinned CC0 snapshot of the two Solana addresses in a public re-export of the US Treasury OFAC SDN list. The snapshot metadata preserves the official export URL, mirror commit, SDN entry number, sanctions program and snapshot date (2026-09-13).
- These matches are rendered in a separate sanctions section. They are not community reports, rug labels or a conclusion about the wallet's trading behaviour.
- The snapshot is historical, not a live compliance service. A no-match result is not sanctions clearance; users must re-check the current official OFAC export before relying on a designation.


## Coverage semantics refinement

- Wallet-level rapid-exit evidence is named as the **first observed buy-to-sell interval**, not a holding period. CoinGecko trade samples do not provide lot-level inventory matching, so the interval must not be presented as a true position holding duration.
- A wallet sample is only described as having no configured pattern when it contains at least 10 trades, pagination is complete, and priced-trade, token-address and timestamp coverage are each at least 80%. Otherwise the result remains insufficient for a negative conclusion.
- Token-cohort no-pattern results additionally require at least 80% sender coverage and at least 80% timestamp coverage, as well as complete pagination and at least 10 trades. Positive review signals can still be emitted from partial samples, but their coverage caveats remain visible.
- UI coverage rows expose priced, token-address, sender and timestamp coverage so an investigator can distinguish "no pattern crossed the threshold" from "the available sample could not support a meaningful negative result".


## Validation checkpoint — 2026-12-14

- GitHub Actions CI run #943 passed on current code head `6c1041b8e7bef88d5995d2fb163dec1475f099bf` (the current PR head has only documentation changes after that code commit): 145 API tests, 27 forensics tests, 11 web tests and 3 SolRPDS importer tests passed; TypeScript, API Worker bundle, lint and frontend production build passed.
- Cloudflare isolated web Preview build `0a330e2f-4efb-4770-ac9a-c46dc4abc1fb` succeeded on code commit `464bf827ac4056abff75fd99b4f425c7b3276f82`. It ran tests, lint, typecheck, OpenNext build and `wrangler preview`; the preview URL is `https://historical-wallet-intelligence-rogue-police-web-staging.leprechaunxyz.workers.dev`.
- The preview's `ROGUE_POLICE_API_URL` remains the canonical `rogue-police-api-staging` Worker. It validates the web/static-asset build only, not the new API runtime. Authenticated investigation flows must not be run there because they could write to staging D1.
- Vercel did not produce an exact-head Preview because the Hobby daily deployment quota remains a blocker.
- No isolated API Worker Preview with a disposable D1 database has been created. Live API/provider runtime verification remains outstanding; no canonical staging/production deployment or D1 mutation has occurred.


## CoinBundleCap / RugPullRadar integration terms and implementation boundary

- Credential: the free API key is stored only as the Cloudflare staging Worker secret `COINBUNDLECAP_API_KEY`; never put it in browser code, source control, or logs.
- Authentication: provider specifies `x-api-key` (or `Authorization: Bearer`) on every API call.
- Limits: 60 requests/minute and 10,000/day. Initial integration must be on-demand and bounded; no bulk historical import is planned.
- Attribution: show RugPullRadar as the evidence source and link each provider flag to its report when the API supplies a stable report URL. Also show `Data: CoinBundleCap` linked to `https://coinbundlecap.com/?ref=rugdossier&src=<placement>` wherever provider data appears.
- Semantics: preserve provider pattern and `confirmed` / `likely` status unchanged. The provider's assessments are automated and may be wrong; they remain separate from RugDossier's own verdict and score.
- Retractions: the provider removes retracted flags from API responses. If RugDossier later persists these records, refresh at least daily and remove/mark absent records as retracted. Current implementation does not persist provider flags in D1.
- Commercial boundary: free development/testing and free product use with attribution are covered. If provider data is later included in paid user features, terms and any revenue share must be agreed before those features launch. No paid terms have been accepted.
- The credential email describes a one-month trial; the provider separately states free parts remain free with attribution afterwards. Exact API endpoint paths and response schemas are pending the provider's developer reference.
