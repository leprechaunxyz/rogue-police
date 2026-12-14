# Long Tail Hackathon submission — RugDossier

## Project

**RugDossier — Evidence Before Verdict**

**Track:** Analytics, Data & Media

**Hackathon listing:** https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data

**Existing baseline staging application (not the merged release candidate):** https://rogue-police-web-staging.leprechaunxyz.workers.dev

**Merged release source:** https://github.com/leprechaunxyz/rogue-police/commit/f9b3fcdfbf3f02bc9b094ee77d70eda79f289751

**Public source:** https://github.com/leprechaunxyz/rogue-police

**Product walkthrough video:** Pending final public upload (maximum three minutes). Use [docs/demo-script.md](demo-script.md) as the recording guide.

## Release candidate status — 14 December 2026

- PR #6 was squash-merged with user approval into `rug-dossier-release-2026-12-13` at commit [`f9b3fcdf`](https://github.com/leprechaunxyz/rogue-police/commit/f9b3fcdfbf3f02bc9b094ee77d70eda79f289751).
- GitHub Actions CI run [#946](https://github.com/leprechaunxyz/rogue-police/actions/runs/49348417087) passed on the exact pre-merge PR head `88f27429ce86b3c80e8191138e19fbbe1fdac50c`: unit tests, typecheck, API Worker bundle, lint and frontend production build succeeded. Staging-publication steps were skipped.
- This is a source merge and validated build artifact, not a deployment. Cloudflare staging Workers still run their prior versions. The latest READY Vercel Preview found during the release check is from earlier commit `614e40b06bfd043eebc49d58ae9093684978570c`, not the merge commit. No exact-commit live smoke test has been performed.
- PR #5 remains open and draft; default `main` does not yet contain the release branch. No hackathon submission has been made.
- The public demo video is still missing. Do not submit the existing baseline URLs as proof of the merged historical-wallet-intelligence feature.

## Short description

RugDossier is a Solana token and wallet forensics console built for the long tail of crypto assets. It turns CoinGecko Onchain observations into evidence-linked investigations, showing observed risk, reassuring signals, evidence coverage, confidence and unavailable data separately. Instead of declaring a rug pull from a price collapse or hiding risk behind “not enough data,” it explains what the provider actually returned and what remains unknown.

## Problem

Long-tail tokens often have thin trading histories, incomplete holder data and rapidly changing liquidity. A dashboard can show a sharp price move without explaining who holds the supply, whether liquidity events were observed, or whether the available evidence is complete. Sparse data also creates a dangerous temptation: either overstate a rug verdict or return a generic insufficient-data message that hides useful warning signs.

## Solution

A user enters a native Solana mint or wallet address. RugDossier calls CoinGecko's Solana Onchain API server-side, stores source observations and builds a reproducible case. Optional secondary providers are separately labelled: DEX Screener supplies a current Solana pair snapshot, while Helius can supply parsed wallet transfers and counterparty edges. Neither secondary source replaces CoinGecko market evidence or affects the CoinGecko-derived risk score. Findings are labelled as observed, derived, hypothesis or neutral annotation; risk and reassuring evidence remain distinct. The assessment exposes provider-response coverage, eligible evidence coverage, confidence and source limitations. Users can follow observed holder/sender relationships into independent wallet investigations, reopen saved cases and export evidence JSON.

## Hackathon-specific feature

The distinct feature set built during the 1–15 December 2026 window is the Solana forensic-investigation workflow and its evidence-led case system. The merged PR #6 release candidate extends this with historical wallet intelligence: repeat rapid buy-to-sell behaviour across tokens, multi-token sell-through review signals, token-level multi-sender rapid trading and concentrated sell bursts, and a versioned historical inactive-pool dataset. The December 12 sparse-market enhancement is central: a material or severe CoinGecko OHLCV decline is surfaced as a market-risk finding even when the trade sample is small or unavailable. A trade timeout is labelled unavailable—not misreported as zero market activity. Low activity is descriptive, not proof of fraud. A price collapse alone cannot trigger a rug-pull verdict. Historical wallet signals remain review-only, with explicit sample-coverage gates; sender similarity is not proof of common ownership or coordination. The SolRPDS index is historical token/pool context, not a wallet blacklist.

## CoinGecko API integration

CoinGecko is the primary market/token data provider. The API uses CoinGecko Onchain endpoints for token information, pools, top holders, trades, OHLCV, holder history, supported-pool liquidity events, and wallet balances, trades, transfers and PnL. The CoinGecko API key is kept server-side in Cloudflare Worker secrets. Findings are linked to stored provider observations; missing data is not silently substituted with another provider. DEX Screener is a separately attributed current-pair snapshot only (no historical OHLCV in its public API reference) and is not scored. Helius Wallet API is a separately attributed optional transfer graph source; its Worker secret must be configured before live wallet transfer edges are available. The app visibly attributes CoinGecko market/token data.

## Solana integration

Solana is the target network, not a cosmetic label. The product validates native Solana mint and wallet addresses and queries the CoinGecko Onchain solana network for token pools, holders, trades and wallet activity. Helius Wallet API can optionally enrich wallet history with parsed transfers and counterparties. It is read-only: no wallet signature, custody or transaction execution is required.

## Prior baseline staging example (12 December 2026 — not verification of the merged release)

The public staging workflow has successfully investigated and persisted the supplied Solana mint 8VLwJvZyp8pXQtHazQXXYx4U6doBpz3hrvTi9FHDTki5. The verified browser report included a -65.32% close-to-close change across two daily OHLCV candles, 99.99% of supply across the ten highest-ranked holder records in an eleven-record sample, a supported-pool liquidity-removal observation, and CoinGecko-reported revoked mint and freeze authorities. The CoinGecko trade request timed out with HTTP 408, so the UI marks trade activity and sender concentration unavailable. The verdict remained INSUFFICIENT DATA; observed risk findings remained visible. Two candles are not a verified 30-day history, holder concentration is not proof of collusion, and a liquidity event does not establish intent.

## Historical Vercel Preview acceptance — 14 December 2026 (prior build, not the merged release)

A previous interactive branch Preview was [RugDossier on Vercel](https://rogue-police-ljiul2zs2-leprechaunxyz-3113.vercel.app) (deployment `dpl_8rm7Tysy63fJN46fCtKbRaQaggMM`, source commit `f0518a746ddb4a52b0bdcd745161223f9dc08089`, READY). Vercel deployment protection is enabled; the submission/review link must include the temporary share token supplied separately.

Authenticated browser acceptance on this Preview confirmed:

- Session bootstrap returned HTTP 200 and set `rp_session` with `HttpOnly; Secure; SameSite=Lax`.
- The API health route returned HTTP 200 with the Cloudflare staging database reachable and CoinGecko configured.
- A fresh Wrapped SOL mint investigation returned live CoinGecko data, persisted a partial case, and correctly returned `INSUFFICIENT DATA` rather than inferring a healthy verdict from incomplete evidence. The bounded holder, pool, trade and OHLCV samples expose their coverage/truncation limits.
- The saved token case reopened in the UI. **Export Evidence JSON** downloaded a 4.37 MB `rogue-police.case-export.v1` document with a SHA-256 integrity record.
- A live wallet investigation returned CoinGecko balance, trade, transfer and PnL observations with explicit page-limit/partial-history caveats. The Helius graph route returned a real transfer and counterparty, and the UI rendered the SVG wallet graph with complete pagination for that returned sample.
- The Vercel same-origin market-snapshot route is now present. DEX Screener returned HTTP 429 during the live run; the UI reports the secondary snapshot as unavailable and does not substitute it into CoinGecko scoring.
- Mobile viewport testing at 390 px showed no horizontal overflow and no uncaught JavaScript errors.
- The chart compatibility fix reconstructs the close series from retained CoinGecko OHLCV observations when the older staging API report omits `marketHistory.candles`. The final Preview rendered 30 daily points; 30D, 90D, 1Y and ALL controls responded; reopening the saved case retained the chart; the false “0 daily candles” coverage warning is gone.
- Local validation: 21 forensics tests + 6 web proxy tests + 112 API tests passed; ESLint, workspace TypeScript checks, Next.js production build and full `pnpm audit` passed. Vercel now installs with `pnpm install --frozen-lockfile`; the build log confirms the lockfile passes supply-chain policies.

The Preview frontend proxies to the existing canonical Cloudflare staging API. The PR API source itself has not been deployed to canonical staging; no production deployment or promotion was performed. The current protected share link expires on 15 December 2026 at 1:35:37 AM (Vercel display time); regenerate it for a later review window.

## Previous Preview access record — 14 December 2026 (prior build, not the merged release)

The last recorded app-code Preview was [RugDossier on Vercel](https://rogue-police-ljiul2zs2-leprechaunxyz-3113.vercel.app) (deployment `dpl_CEADo9wBdoNFszuGAHa4Y9XdA3SR`, exact PR #5 head `512ecb2ed97b669a6a56479118482c00e1c43b54`, READY). Vercel SSO protection remains enabled. The separately shared temporary access-bypass URL is required for a browser that is not signed into the Vercel team; do not remove its query parameters. The bypass credential is temporary and is not committed to this repository.

- A clean-browser Playwright check confirmed the access URL bypasses the SSO login and loads the RugDossier app. The mint input and enabled INVESTIGATE control rendered with no failed requests or uncaught JavaScript errors.
- Mobile viewport 390×844 had no horizontal overflow. `/api/v2/health` and `/api/staging-health` both returned HTTP 200 with staging D1 reachable and CoinGecko configured.
- GitHub Actions CI run [#770](https://github.com/leprechaunxyz/rogue-police/actions/runs/49228567796) passed on the exact app-code head.
- This latest smoke check did not submit a session or investigation request and created no additional D1 records. Earlier authenticated token, wallet, chart, case-reopen and export acceptance is recorded above for the preceding app build.
- The Preview UI continues to proxy provider calls to canonical Cloudflare staging, which remains on the pre-PR API. The sparse-trade compatibility path is present in the Preview UI and evidence export; the API-side helper is committed and CI-tested but has not been deployed to canonical staging.

## Run it

The public staging and Vercel Preview URLs documented above are previous builds and have not been verified against merge commit `f9b3fcdf`. Do not use them as the live demo for historical wallet intelligence. A fresh exact-commit deployment and smoke test are required before publishing a judge-facing URL. See [README setup instructions](../README.md) for local development.

## Submission checklist

- [x] Public live app
- [x] Public GitHub repository
- [x] README describes CoinGecko API use, Solana use and the hackathon-specific feature
- [x] .env.example with no committed secrets
- [x] Visible CoinGecko API attribution
- [x] 2:45-minute product walkthrough script
- [x] Two app visuals in README (full-page live screenshot and a wallet-form detail crop)
- [x] Verify a live authenticated Helius transfer-graph request through Vercel Preview (one observed transfer and counterparty; completeness is limited to the returned provider sample)
- [x] Verify saved token case reopen and SHA-256-protected JSON evidence download in the interactive Preview
- [ ] Public demo video link (maximum three minutes)
- [x] PR #6 historical-wallet-intelligence branch passes GitHub Actions CI run [#943](https://github.com/leprechaunxyz/rogue-police/actions/runs/49347691417) on commit `c1d938dbb19d40cba0f4187cecb08ed29514fb56`: API 145/145, forensics 27/27, web 11/11, TypeScript, lint, API Worker bundle and frontend production build all pass.
- [x] Merge PR #6 into the `rug-dossier-release-2026-12-13` release branch (commit `f9b3fcdf`).
- [ ] Promote the release branch into default `main` after the remaining release review; PR #5 remains draft/open.
- [ ] Deploy and smoke-test the exact merged build on a public review URL; CI verifies bundles, not a live deployment.

