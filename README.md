# TokenCasebook

TokenCasebook is an evidence-led Solana token and wallet forensic intelligence console. It collects CoinGecko observations, derives transparent measurements, connects observed entities, stores reproducible investigation cases, and reports a verdict only when evidence quality and coverage justify one.

**Public Vercel app link:** https://tokencasebook.vercel.app  
**Brand deployment status (15 December 2026):** The TokenCasebook source rebrand is committed and CI #1122 passed. The Vercel project and branch-scoped alias are renamed/verified, and the former Rogue Police alias redirects here. Vercel's Hobby daily deployment API limit returned HTTP 402, so this alias still resolves to the previous READY build until the next deployment is allowed; that build predates the new wordmark. Do not describe the rebranded UI as live until a fresh deployment is READY.  
**Canonical staging app:** https://rogue-police-web-staging.leprechaunxyz.workers.dev  
**Backend:** The public Vercel alias currently targets PR #8's READY Preview deployment on commit `e383290069a1348255a2752ca01f21840fd8621a`. Its branch-scoped API origin is configured for the isolated PR #8 API Preview and disposable D1. The deployment predates the final small runtime follow-up `70f0a93`; its server-rendered landing page returned HTTP 200. A read-only `/api/v2/health` check returned HTTP 200 and confirmed D1 reachable, but `coinGeckoConfigured` and `heliusConfigured` were false on the Preview API, so live investigations are not yet usable. Interactive browser acceptance is still outstanding. Canonical Cloudflare staging remains the review environment for merged PR #6 features.  
**Hackathon track:** Long Tail — Analytics, Data & Media  
**Source repository:** https://github.com/leprechaunxyz/rogue-police (legacy GitHub slug; product brand is TokenCasebook)  
**Submission brief:** [Long Tail project description and checklist](docs/hackathon-submission.md)  
**Brand identity:** [TokenCasebook naming, voice and visual direction](docs/brand-identity.md)  
**Evidence dossier:** [Presentation semantics and readable report export](docs/evidence-dossier.md)  
**Evidence case study:** [Dated real staging example with explicit coverage limits](docs/evidence-dossier-example.md)  
**Demo video script:** [2:50-minute product walkthrough](docs/demo-script.md). A public video URL still needs to be added before final submission.

## Long Tail hackathon feature (built during 1–15 December 2026)

This repository contains an earlier project baseline. The submission is the distinct Solana forensic-intelligence feature set developed during the Long Tail build window: CoinGecko-backed token and wallet investigations, reproducible evidence-linked case files, transparent endpoint/sample coverage, wallet-to-token relationship exploration, and evidence-led verdicts. The December 12 sparse-market reporting addition specifically ensures that severe observed market deterioration remains visible even when the trade sample is tiny, while low activity stays neutral and cannot independently imply fraud.

The feature is a working investigation tool, not a static report or a restyled Builder Kit recipe. The [canonical Cloudflare staging app](https://rogue-police-web-staging.leprechaunxyz.workers.dev) contains the merged token/wallet investigation and historical-wallet-intelligence release. PR #8 adds the newer Evidence Dossier and Markdown report export. The public Vercel custom-domain alias [rogue-police.vercel.app](https://tokencasebook.vercel.app) now points to the READY Preview deployment built from commit `e383290069a1348255a2752ca01f21840fd8621a`. Read-only Vercel metadata confirms its branch-scoped `ROGUE_POLICE_API_URL` points to the isolated API Preview and disposable D1. The deployment predates the final small runtime follow-up `70f0a93`; its landing page returned HTTP 200. The proxied API health check also returned HTTP 200 with D1 reachable, but CoinGecko and Helius secrets are absent from the Preview runtime, so live investigation is blocked pending a Preview-only CoinGecko secret. Interactive browser acceptance has not been performed. The isolated Cloudflare API/Web Preview builds succeeded earlier, but Cloudflare is not the primary acceptance or recording route after the Vercel pivot. Application code defaults Vercel Preview to the isolated API Preview, and the branch-scoped Preview-only `ROGUE_POLICE_API_URL` also points this branch to that backend. CI #1101 passed on application/test head `52c24317e650e7cd0a5c7dad3c7ac08b9a7ac242`; CI #1104 passed on docs head `a3a3e12005997de96de0a84badff4e17c27c8d2d`; CI #1105 passed on demo-script docs commit `886bf8727dbd5cf3bab8aa06d364f5cfd90749bb`; CI #1114 passed on the latest runtime follow-up `70f0a93ffbb458094b73e7b026d9082732934088`. These runs passed unit tests, typecheck, API/staging Worker bundle, lint and frontend production build; staging publish/deploy and bundle-snapshot steps were skipped. Live browser acceptance remains outstanding: an exact-head deployment request returned HTTP 402 at the Hobby 100/day API cap, and SSO protection prevents our current browser path from opening the READY Preview without an approved access method. Do not use an older deployment for session/case writes. A single app-level `browser_sessions` row appeared at 2026-12-14 22:20 UTC, origin unknown; investigation/evidence tables remain empty.

## Judge quick start — canonical staging release

1. Open the [canonical Cloudflare staging app](https://rogue-police-web-staging.leprechaunxyz.workers.dev).
2. Paste a Solana mint address and click **Investigate** to run the scan.
3. Review observed findings separately from evidence coverage, confidence and unavailable sources.
4. Follow linked wallets into independent wallet investigations and inspect the historical-wallet-intelligence review leads.

**Evidence Dossier preview:** The in-console Dossier and Markdown report export are implemented on draft PR #8, but are not part of canonical staging. The public [Vercel app link](https://tokencasebook.vercel.app) points to the isolated PR #8 Preview on commit `e383290069a1348255a2752ca01f21840fd8621a`; the branch-scoped API origin targets the isolated API Preview. The deployment predates the final small runtime follow-up `70f0a93`. The landing page returned HTTP 200, but interactive browser acceptance is still outstanding. Do not present the Preview-only workflows as browser-verified or use the older Preview for session/case writes.

The mint is a reproducible demonstration input, not a pre-written verdict. CoinGecko responses can change between runs; any report must be read with its retrieval time and coverage limitations.

## Screenshots

These are genuine captures from the pre-rebrand application build, not mockups. Refresh them from the branded TokenCasebook deployment after the Vercel deployment quota resets and browser acceptance passes; until then, the screenshots may still show the previous wordmark.

![TokenCasebook live application](docs/assets/rogue-police-home.png)

![Wallet investigation entry panel detail crop from the live app](docs/assets/rogue-police-wallet-form-detail.svg)

## How CoinGecko API is used

CoinGecko is the primary market and token-intelligence data provider. The server-side API calls CoinGecko Onchain endpoints for Solana token market data and metadata, pools, top holders, trades, OHLCV, historical holder counts, liquidity events, and wallet balances, trades, transfers and PnL. Each response is retained as a provenance-bearing observation with endpoint, retrieval time, payload, pagination and completeness metadata. Derived measurements and findings are linked to those observations; unavailable data is labelled unavailable rather than silently substituted or fabricated.

The CoinGecko API key is stored only as a Cloudflare Worker secret. It is never shipped to the browser or committed to the repository. Visible market and on-chain data is attributed in the app as “Powered by CoinGecko API”.

For additional context when CoinGecko market fields are missing, the app can show a separate DEX Screener Solana pair snapshot (price, liquidity, 24-hour volume, buys/sells and price change). It is explicitly labelled as a secondary source, is not used to fill historical OHLCV or holder/authority evidence, and is excluded from risk scoring. Helius Wallet API separately powers optional transfer-counterparty graph data when `HELIUS_API_KEY` is configured as a Worker secret. The Wallet API is currently in beta, so the adapter bounds pagination and explicitly marks truncated or incomplete samples.

## How Solana is used

The product accepts native Solana token mint addresses and Solana wallet addresses. CoinGecko's Solana Onchain network endpoints (`solana`) supply token markets, pools, holder records, trade activity and the primary wallet profile/PnL observations. An optional Helius Wallet API integration supplements wallet history with parsed transfer counterparties and a transfer graph; Helius data is visibly labelled as a secondary source and is not used to fill CoinGecko market fields or affect CoinGecko-derived risk scoring. Wallet addresses discovered in token evidence can be opened as independent wallet investigations. The product is read-only: it does not request signatures, custody assets or execute trades.

## What was built in the hackathon window

- A Solana-specific token investigation workflow using CoinGecko Onchain data.
- Independent Solana wallet investigations and observed wallet-to-token relationship links.
- Persistent, session-isolated case files with raw source observations, evidence records, snapshots, audit events, history and JSON export.
- Explicit pagination, source completeness, sample-window and evidence-coverage reporting for bounded CoinGecko data.
- A provisional evidence aggregation model separating observed facts, derived measurements, hypotheses and neutral annotations.
- December 12 sparse-market reporting: severe CoinGecko OHLCV drawdowns are surfaced as market-risk evidence even when few trades are observed; low activity is a separate neutral annotation, not proof of fraud or a rug pull.

The merged historical-wallet-intelligence feature in [PR #6](https://github.com/leprechaunxyz/rogue-police/pull/6) adds a versioned SolRPDS historical inactive-pool index; separately labelled, dated OFAC snapshot matching; repeated rapid buy-to-sell and sell-through wallet review signals; and token-cohort rapid-trading / sell-burst signals. These are evidence leads, not fraud labels, automatic blacklists or proof of coordination. They use the existing bounded CoinGecko sample and do not claim lifetime chain coverage. The merged feature is deployed to canonical Cloudflare staging.
 
The risk methodology is provisional, not an empirically calibrated probability model. The app does not claim to prove a rug pull from a price collapse or a small trade sample.

## Demo walkthrough

The public demo video (maximum 3 minutes) must show the real application, a live Solana investigation, source attribution, evidence coverage and limitations, a saved case, and the Evidence Dossier exports. The recording is not yet complete; do not substitute a mock-up or concept video. Add the public video URL here before submission.

## Product boundaries

- **Chain:** Solana only.
- **Primary market/token provider:** CoinGecko. Its data remains central to token analysis and verdicts.
- **Optional market cross-check:** DEX Screener public Solana pair snapshot for current price/liquidity/24h activity only; labelled separately and excluded from scoring.
- **Optional wallet enrichment:** Helius Wallet API for parsed Solana transfers and counterparties only. It is attributed separately, never substituted for CoinGecko market data, and excluded from the CoinGecko risk score.
- **Frontend:** Next.js + React.
- **API:** Cloudflare Workers.
- **Persistence:** Cloudflare D1.
- **Source and engineering record:** GitHub and the existing Notion Project HQ.
- **Deployment:** Cloudflare Workers and D1 are the canonical staging/review platform. The PR #8 Cloudflare branch Preview is an isolated test environment and is not the current judge URL.

CoinGecko supplies the primary market/token observations required by this track. Helius and DEX Screener are optional, separately labelled enrichments; the investigation remains useful without them, and neither is substituted into CoinGecko-derived scoring. TokenCasebook owns the methodology, evidence model, derived metrics, persistence, investigation history and verdict logic. CoinBundleCap/RugPullRadar is not integrated, its unused staging credential has been removed, and no provider API contract is awaited.


### Current staging verification (14 December 2026)

- Canonical web and API Workers are deployed and serving 100% of traffic on their current release versions.
- Cloudflare request telemetry confirms HTTP 200 for the web root, the web-to-API health proxy and the API health endpoint; all returned Worker outcome `ok`.
- The API health endpoint's 200 response means its D1 reachability check succeeded. The deployed API settings include the D1 binding and server-side CoinGecko and Helius secret bindings; secret values are never read or exposed.
- Cloudflare reports no detected issues for either staging Worker. A fresh browser-driven token investigation and export should still be checked on the exact current release before the demo is recorded.
- CoinBundleCap/RugPullRadar is not integrated and is not a runtime dependency. Its unused staging-only secret was removed; no provider adapter, credential, email or external API contract is required by the product.

## Implemented investigation workflows

### Token investigation (v2)

- Token market data and metadata.
- Pool and top-holder collection.
- Mint and freeze authority interpretation.
- Holder concentration with provider-quality caveats.
- Liquidity-to-market-cap measurement when both values are available.
- Bounded token trade collection, buy/sell counts, priced-volume coverage, trader and pool counts, top seller/buyer sample concentration, and CoinGecko anomaly flags.
- Observed holder and transaction-sender relationships in the persistent wallet graph.
- Evidence-led verdict, confidence, coverage, methodology version, limitations, saved snapshots and case export.

### Independent wallet investigation (v2)

- Solana wallet balances, trades, transfers and PnL observations.
- Bounded pagination with explicit sample completeness.
- Descriptive trading behaviour and a behavioural fingerprint.
- Historical wallet intelligence adds review-only multi-token rapid-exit and sell-through signals, plus explicit priced-trade, token-address and timestamp coverage gates. PR #6 is merged and deployed to canonical staging.
- Persistent wallet-to-token relationships and case history.

Wallet relationships describe observed participation only. They do not prove beneficial ownership, control, coordination or wrongdoing.

### Persistent case intelligence

- Versioned methodology and reproducible investigation snapshots.
- Source observations with CoinGecko endpoint, payload, retrieval time and pagination metadata.
- Evidence records and findings with provenance links.
- Session-isolated saved case history and structured JSON export.

## Local development

Requirements: Node.js 20.9+ and pnpm 12.28+. Install dependencies with `pnpm install --frozen-lockfile`. Copy `.env.example` to `apps/web/.env.local` and set `ROGUE_POLICE_API_URL=http://127.0.0.1:8787`. Create `apps/api/.dev.vars` (never commit it) with `COINGECKO_API_KEY=your_key`. In one terminal, initialize local D1 and start the API Worker:

```bash
pnpm --filter @rogue-police/api exec wrangler d1 migrations apply rogue-police-staging-db --local
pnpm --filter @rogue-police/api dev
```

In a second terminal, start the web app:

```bash
pnpm dev
```

Open `http://localhost:3000`. The web app uses the configured API Worker origin. Keep credentials in local ignored files or Worker secrets; never put them in browser-exposed `NEXT_PUBLIC_*` variables.

## Validation

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
```

The CI pipeline also creates the staging API Worker bundle and validates the Next.js/OpenNext Cloudflare build.

## Staging environment

- Web: https://rogue-police-web-staging.leprechaunxyz.workers.dev
- API: https://rogue-police-api-staging.leprechaunxyz.workers.dev
- D1: `rogue-police-staging-db`

The API Worker requires the `COINGECKO_API_KEY` Cloudflare secret. Provision it with Wrangler/Cloudflare secrets management; never place the value in Git, `wrangler.toml`, browser code, Notion or logs. The frontend Worker must not receive the provider secret.

Useful API routes:

- `GET /api/v2/health`
- `POST /api/v2/session`
- `POST /api/v2/investigations/token` with `{ "mint": "<Solana mint>" }`
- `POST /api/v2/investigations/wallet` with `{ "address": "<Solana wallet>" }`
- `GET /api/v2/history`
- `GET /api/v2/history/token/:mint`
- `GET /api/v2/investigations/:id`
- `GET /api/v2/graph/wallet/:address`

Protected API calls require the server-issued `rp_session` cookie. The browser should use the Next.js same-origin proxy routes rather than call the API Worker directly.

## Data and plan limitations

CoinGecko endpoint access and depth depend on the account plan. The current trade collector requests a 30-day window and cursor pagination, but explicitly marks the effective window unverified until the account entitlement and returned data establish it. Pool and top-holder collection are bounded and can be marked partial. An HTTP 200 response is not proof that an investigation completed successfully; inspect the persisted case status, source observations and coverage.

Wallet and token analysis must never fabricate missing values or silently switch data providers. Unsupported or incomplete analyses remain unavailable/partial and lower confidence.

## Deployment safety

- Deploy and validate staging first.
- Staging D1 and production D1 are separate.
- No production Worker deployment or production D1 migration without an explicit production-readiness review, data-preservation check, and rollback plan.
- Use Cloudflare for the API and D1. The PR #8 API Preview binds its own disposable Preview D1, separate from canonical staging and production. The browser-acceptance route is the fresh READY Vercel Preview configured to target that API. It is SSO-protected and one small runtime follow-up behind the latest code; the older READY Vercel deployment remains unsafe for session/case writes.
- Vercel Preview routing now defaults to the isolated PR #8 API Preview, and this branch has a Preview-only `ROGUE_POLICE_API_URL` override. The existing READY Vercel deployment predates that setting and must not be used for session/case writes. A new exact-head deployment attempt remains blocked by the Hobby daily deployment API limit (HTTP 402); no paid workaround was used. The READY Preview on commit `e383290069a1348255a2752ca01f21840fd8621a` has verified branch-scoped API isolation but is not browser-accepted.
- Record every substantive implementation, test, build, deployment, defect and resolution in both `docs/GENERAL_LOG.md` and the existing Notion Project HQ.
