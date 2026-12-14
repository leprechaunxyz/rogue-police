# Historical Wallet Intelligence — first implementation

## Purpose

Add an explainable, low-cost wallet-behaviour triage layer without making the product dependent on a third-party blacklist API or a new always-on indexer.

## Implemented in this branch

- A versioned static registry at `apps/api/src/data/wallet-risk-registry.json`. It records source metadata, access constraints, attribution/display rules, and a strict evidence schema. It intentionally contains **zero pre-labelled wallet addresses** until a source record can be imported with provenance and terms review.
- A deterministic pattern engine at `apps/api/src/wallet-intelligence.ts`, run as part of the existing wallet investigation:
  - repeated buy-then-sell round trips within 60 minutes across at least three tokens and at least ten observed trades;
  - repeated sell-through where priced sell volume is at least 2x priced buy volume on at least three tokens, with at least 80% priced-trade coverage.
- Each signal contains its threshold and per-token observations. Signals are review leads, not fraud/rug verdicts and not automatic blacklists.
- Wallet investigations now persist and return the derived intelligence object; the UI renders signals, source matches, and coverage caveats.
- Older saved cases without the new object render as unavailable/insufficient history rather than being backfilled with invented results.
- Tests cover signal thresholds, sparse samples, missing evidence and exact source-status preservation.

## Sources and constraints

| Source | Role | Current state |
|---|---|---|
| CoinGecko Onchain API | Wallet trades/transfers/PnL observations | Existing integration; trade/transfer window is 30 days and bounded to ten pages |
| PumpData | Pump.fun wallet profile, creator history and first-SOL funding path | Existing opt-in free endpoints; Pump.fun-specific and not a wallet-wide rug registry |
| RugPullRadar | Repeat-deployer pattern records | Provider accepted the display model and promised a free one-month key; key not present at last verified checkpoint. No scraping workaround is permitted by its terms |
| Community-maintained public lists | Supplementary source records | Not imported yet: each candidate must pass licence/terms, provenance, scope and update-cadence review before inclusion |

## Interpretation rules

- Preserve source labels exactly (confirmed, likely, reported, retracted) and never strengthen them.
- A missing registry record is not a clean-wallet finding.
- No pattern detected in the current sample is not a clean-wallet finding.
- Shared funders, transfer counterparties, timing similarity and behavioural similarity do not prove common ownership, control, coordination or intent.
- CoinGecko trade and transfer observations cover an explicit 30-day range, not lifetime Solana history. Provider PnL rows are bounded and supported-DEX scoped.
- No third-party list is scraped. No paid API fallback is attempted.
- The local registry is a static asset, not a continuously synchronized global blacklist.

## Remaining work before this can be called comprehensive

1. Receive and configure the RugPullRadar trial key as an authorized staging-only secret; preserve provider labels, daily refresh and retraction semantics. No deployment is authorized by key configuration.
2. Complete a licence/provenance audit for community lists and import only records whose scope and label semantics are defensible.
3. Add historical token-to-wallet cohort extraction and multi-wallet graph comparison so pattern analysis can be applied to the actual buyers/sellers of a token, not only a manually investigated wallet.
4. Extend history beyond the current 30-day CoinGecko activity window using an appropriate public archive/indexing strategy. Full-chain indexing is intentionally not attempted in this release.
5. Validate real runtime behaviour and provider responses. CI and bundle success alone are not runtime proof.

## Hosting strategy

The initial registry is bundled with the Worker and is read-only. No new Worker, D1 migration, scheduled indexer, R2 bucket, paid service or always-on process is required. This avoids adding deployment quotas or hosting dependencies while the methodology is validated. If the registry grows, the next step is versioned static JSON delivery; a dedicated lookup service is only justified after measuring size and query volume.