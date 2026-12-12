# Long Tail Hackathon submission — Rogue Police

## Project

**Rogue Police — Evidence Before Verdict**

**Track:** Analytics, Data & Media

**Hackathon listing:** https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data

**Live demo:** https://rogue-police-web-staging.leprechaunxyz.workers.dev/?mint=8VLwJvZyp8pXQtHazQXXYx4U6doBpz3hrvTi9FHDTki5

**Public source:** https://github.com/leprechaunxyz/rogue-police

**Demo video:** Pending final public upload (maximum three minutes). Use [docs/demo-script.md](demo-script.md) as the recording guide.

## Short description

Rogue Police is a Solana token and wallet forensics console built for the long tail of crypto assets. It turns CoinGecko Onchain observations into evidence-linked investigations, showing observed risk, reassuring signals, evidence coverage, confidence and unavailable data separately. Instead of declaring a rug pull from a price collapse or hiding risk behind “not enough data,” it explains what the provider actually returned and what remains unknown.

## Problem

Long-tail tokens often have thin trading histories, incomplete holder data and rapidly changing liquidity. A dashboard can show a sharp price move without explaining who holds the supply, whether liquidity events were observed, or whether the available evidence is complete. Sparse data also creates a dangerous temptation: either overstate a rug verdict or return a generic insufficient-data message that hides useful warning signs.

## Solution

A user enters a native Solana mint or wallet address. Rogue Police calls CoinGecko's Solana Onchain API server-side, stores source observations and builds a reproducible case. Optional secondary providers are separately labelled: DEX Screener supplies a current Solana pair snapshot, while Helius can supply parsed wallet transfers and counterparty edges. Neither secondary source replaces CoinGecko market evidence or affects the CoinGecko-derived risk score. Findings are labelled as observed, derived, hypothesis or neutral annotation; risk and reassuring evidence remain distinct. The assessment exposes provider-response coverage, eligible evidence coverage, confidence and source limitations. Users can follow observed holder/sender relationships into independent wallet investigations, reopen saved cases and export evidence JSON.

## Hackathon-specific feature

The distinct feature set built during the 1–15 December 2026 window is the Solana forensic-investigation workflow and its evidence-led case system. The December 12 sparse-market enhancement is central: a material or severe CoinGecko OHLCV decline is surfaced as a market-risk finding even when the trade sample is small or unavailable. A trade timeout is labelled unavailable—not misreported as zero market activity. Low activity is descriptive, not proof of fraud. A price collapse alone cannot trigger a rug-pull verdict.

## CoinGecko API integration

CoinGecko is the primary market/token data provider. The API uses CoinGecko Onchain endpoints for token information, pools, top holders, trades, OHLCV, holder history, supported-pool liquidity events, and wallet balances, trades, transfers and PnL. The CoinGecko API key is kept server-side in Cloudflare Worker secrets. Findings are linked to stored provider observations; missing data is not silently substituted with another provider. DEX Screener is a separately attributed current-pair snapshot only (no historical OHLCV in its public API reference) and is not scored. Helius Wallet API is a separately attributed optional transfer graph source; its Worker secret must be configured before live wallet transfer edges are available. The app visibly attributes CoinGecko market/token data.

## Solana integration

Solana is the target network, not a cosmetic label. The product validates native Solana mint and wallet addresses and queries the CoinGecko Onchain solana network for token pools, holders, trades and wallet activity. Helius Wallet API can optionally enrich wallet history with parsed transfers and counterparties. It is read-only: no wallet signature, custody or transaction execution is required.

## Verified staging example (12 December 2026)

The public staging workflow has successfully investigated and persisted the supplied Solana mint 8VLwJvZyp8pXQtHazQXXYx4U6doBpz3hrvTi9FHDTki5. The verified browser report included a -65.32% close-to-close change across two daily OHLCV candles, 99.99% of supply across the ten highest-ranked holder records in an eleven-record sample, a supported-pool liquidity-removal observation, and CoinGecko-reported revoked mint and freeze authorities. The CoinGecko trade request timed out with HTTP 408, so the UI marks trade activity and sender concentration unavailable. The verdict remained INSUFFICIENT DATA; observed risk findings remained visible. Two candles are not a verified 30-day history, holder concentration is not proof of collusion, and a liquidity event does not establish intent.

## Run it

Open the [live judge demo](https://rogue-police-web-staging.leprechaunxyz.workers.dev/?mint=8VLwJvZyp8pXQtHazQXXYx4U6doBpz3hrvTi9FHDTki5), click **Investigate**, inspect the evidence and limitations, then reopen the saved case and export the evidence JSON. See [README setup instructions](../README.md) for local development.

## Submission checklist

- [x] Public live app
- [x] Public GitHub repository
- [x] README describes CoinGecko API use, Solana use and the hackathon-specific feature
- [x] .env.example with no committed secrets
- [x] Visible CoinGecko API attribution
- [x] 2:45-minute demo script
- [x] Two app visuals in README (full-page live screenshot and a wallet-form detail crop)
- [ ] Verify a live authenticated Helius transfer-graph request in staging (the correctly named Worker secret binding is present; runtime authentication is not yet verified)
- [ ] Public demo video link (maximum three minutes)
