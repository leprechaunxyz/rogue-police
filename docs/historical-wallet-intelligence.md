# Historical Wallet Intelligence — first implementation

## Purpose

Add an explainable, low-cost wallet-behaviour triage layer without making the product dependent on a third-party blacklist API or a new always-on indexer.

## Current provider-mode constraint

The full wallet workflow uses CoinGecko Onchain wallet balances, trades, transfers and PnL endpoints, which are not part of the public keyless endpoint set. A CoinGecko Demo/Pro API key is required to run wallet investigations. Without a key, the UI disables wallet collection rather than returning a misleading empty wallet profile. The public keyless mode is limited to token/pool market observations and does not claim wallet-history coverage.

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
| Third-party rug/deployer registry feeds | Optional corroboration only; not required by the product | **Not integrated and not a runtime dependency.** No provider API calls, emails, access requests or contract waits are part of the implementation plan. The current wallet engine uses evidence already collected by TokenCasebook (bounded wallet trades/transfers), a provenance-reviewed static registry schema, the separately labelled OFAC snapshot and historical SolRPDS pool observations. Empty registry results remain unknown, never clean. Any future external dataset must be independently obtainable, license-reviewed and imported as a versioned snapshot with address-level provenance; the investigation engine must continue to work with it absent. |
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

[MELT's dataset card](https://huggingface.co/datasets/Zinteck/MELT) and [repository](https://github.com/git-disl/MELT) describe wallet-level Pump.fun traces and three coordination sources: co-purchase transaction signatures, common funding accounts, and Jito bundle identifiers. This is directly relevant to future wallet-cluster analysis. However, the dataset is CC BY-NC 4.0, so it is **not** ingested, redistributed, or used to train a commercial TokenCasebook component without separate permission. Its schema and published methodology may inform independently implemented features over appropriately licensed public chain data. Its scope is Pump.fun launches, not all Solana tokens or DEX activity.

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

## Remaining first-party work

1. Expand the local registry only with independently obtained, license-reviewed records. Every record must retain its immutable source, retrieval date, license, chain/address validation and evidence rationale. No source record means unknown, never clean.
2. Build bounded raw Solana transaction parsing around reproducible RPC responses. Preserve signatures, slots, block times, mint, direction, amount/decimals and parser version. RPC availability and transaction-history limits must be surfaced; do not imply full-chain coverage.
3. Extend historical context through targeted offline indexing of suitably licensed public archives such as SolArchive. The archive is large and is not a ready low-latency lookup service.
4. Expand cross-token multi-wallet cluster analysis only when the underlying transaction links are observable and provenance is preserved. Similarity and shared funders remain leads, not proof of common ownership or coordination.
5. Validate real runtime behaviour and browser workflows. CI and successful Worker builds are not runtime or browser acceptance.

No third-party provider documentation, account, access request or response is awaited for this work. CoinGecko remains the required primary market-data integration for this hackathon track; optional enrichments must never become hard dependencies.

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

- GitHub Actions CI run #1072 passed after provider-scaffolding removal; CI #1076 passed on the subsequent documentation-updated head. CI #1077 (`49402544622`) passed on code-complete commit `ea77a6a1d80f5b513d3a1fb0ed90d9a7d3b8de6d` after removal of the stale provider registry entry: unit tests, typecheck, API Worker bundle, lint and frontend production build. Subsequent PR head changes were documentation-only. Staging publish/bundle-snapshot steps were skipped.
- PR #8 Cloudflare API Preview build `9858930e-40a6-4713-90c9-6f64806d99e6` succeeded on cleanup commit `c81bcec81320028f5f65154cc6b181958b9ea8d8` and deployed to the existing Preview URL.
- PR #8 Web Preview build `fcdf4109-6a9d-4ea5-9e6a-3bff2f1b6680` succeeded on cleanup commit `c81bcec81320028f5f65154cc6b181958b9ea8d8`; the API Preview build `9858930e-40a6-4713-90c9-6f64806d99e6` also succeeded on that commit. The Web Preview points to the matching API Preview, not canonical staging.
- The API Preview binds the isolated `rogue-police-preview-db` database (`552ecff0-0fe1-4170-9185-dec4bbb135de`), separate from canonical staging and production D1.
- No Preview session or case write was made during build preparation. Browser acceptance of token/wallet dossiers, partial/empty/legacy cases and Markdown/JSON exports remains outstanding. The first browser load creates a session row in Preview D1, so that acceptance run is held until disposable Preview D1 writes are explicitly authorized.
- PR #8 remains open and draft. No merge, canonical staging promotion, production deployment or production D1 mutation occurred in this validation pass.

## Provider-independence decision and cleanup

Per project direction, no further provider emails, access requests or API-contract follow-ups are to be made. CoinBundleCap/RugPullRadar is not integrated and is not a runtime dependency.

- Removed the unused `COINBUNDLECAP_API_KEY` binding from the API Worker environment type and health response.
- Removed the unused generic provider HTTP helper, its tests, the CoinBundleCap attribution helper and its tests. No adapter or provider lookup was implemented.
- Deleted the unused `COINBUNDLECAP_API_KEY` secret from the canonical staging API Worker. A metadata-only read-back confirmed that the remaining staging API secrets are `COINGECKO_API_KEY` and `HELIUS_API_KEY`; no secret values were read or exposed.
- The first-party intelligence path uses the observations TokenCasebook already captures, the pinned SolRPDS dataset, the dated and separately labelled OFAC snapshot, and a locally versioned evidence registry. No provider contract or external registry is awaited.
- CoinGecko remains the primary data integration required by the hackathon track. Helius and DEX Screener are optional, separately labelled enrichments; neither may be required for the core token investigation.

## Independence policy and self-owned intelligence

TokenCasebook must remain useful without waiting for a private API, a provider response, a paid dataset or a third-party account. Do not send provider emails or make access requests as part of engineering work. Do not add an adapter that is required for an investigation to run.

The first-party intelligence path is:

1. Derive wallet behaviour from the trade and transfer observations already captured in the investigation. Keep the sample window, cursor completeness, pricing coverage and timestamp/sender coverage attached to every signal.
2. Derive token-cohort review signals from the token trade sample already fetched for the investigation; do not make extra calls just to manufacture a signal.
3. Use the pinned, license-reviewed SolRPDS historical pool dataset for historical inactivity context, and keep it explicitly separate from wallet identity or fraud labels.
4. Maintain a versioned, locally auditable evidence registry. Each imported address requires a source URL or immutable source snapshot, retrieval date, license/terms, chain/address validation and an evidence rationale. No record means unknown, not safe.
5. Where raw on-chain evidence is needed, prefer a bounded, reproducible parser over an opaque provider score. Preserve transaction signatures, slots/timestamps, token mint, direction, amount/decimals and parser version; never infer beneficial ownership from transfer proximity alone.

External sources may be imported later as optional, independently verified evidence, but no source is allowed to become a hard dependency or block release. Current implementation status is the shipped trade-based wallet and token-cohort engines plus the pinned historical pool dataset; raw transaction parsing and a provenance-reviewed address registry expansion remain future engineering work.
