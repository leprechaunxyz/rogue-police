# TokenCasebook

TokenCasebook is an evidence-led Solana token and wallet forensic intelligence console. It collects CoinGecko observations, derives transparent measurements, connects observed entities, stores reproducible investigation cases, and reports a verdict only when evidence quality and coverage justify one.

**Public Preview candidate:** https://coinbundlecap-staging-integration-rogue-police-web-staging.leprechaunxyz.workers.dev  
**Cloudflare Preview status (15 December 2026):** Latest clean branch Preview build `7eb1221d-d2dc-4c11-a519-eb57ce8fd870` succeeded on application commit `0b60d2e7b3f15b0ab61f02a26cc46ec6ee693ccb` and generated https://24b19cf4-rogue-police-web-staging.leprechaunxyz.workers.dev (stable alias above). It passed 204 tests, lint, typecheck, Next.js/OpenNext build, asset upload and Wrangler Preview deploy. CI #1224 and #1229 verified the public landing and proxied keyed API health (HTTP 200, TokenCasebook branding, keyed CoinGecko and reachable disposable Preview D1). A separate public web-proxy acceptance passed session bootstrap, wrapped-SOL investigation and saved-case reopen (all HTTP 200): partial, `INSUFFICIENT DATA`, 78.3% coverage, 8 observations and 63 evidence records. CI #1220, #1223 and #1228 passed real Chromium browser acceptance of the investigation, Evidence Dossier, Markdown/JSON downloads and saved-case reopen, with zero browser runtime errors. CI #1229 published the real 80.76-second captioned MP4 and four browser screenshots under `docs/assets/`. The canonical Vercel URL https://tokencasebook.vercel.app remains READY but anonymous requests redirect to Vercel SSO; no SSO setting was changed. No canonical staging or production D1 writes/migrations were made.

**Backend:** The Cloudflare web Preview config routes to isolated API Worker #70 at `https://3a4bb6c2-rogue-police-api-staging.leprechaunxyz.workers.dev`. Its health endpoint returns HTTP 200, reports `coinGeckoMode: keyed`, confirms D1 reachable, and session bootstrap succeeds. Version #70 inherits the existing CoinGecko secret binding without exposing or copying the secret and binds only disposable D1 `rogue-police-preview-db` (`552ecff0-0fe1-4170-9185-dec4bbb135de`). CI #1196 passed a keyed investigation and saved-case reopen for wrapped SOL: partial status, `INSUFFICIENT DATA`, 78.3% coverage, 8 source observations and 63 evidence records. The earlier keyless Preview #20 scan returned 429. CI #1214 passed the public landing and proxied API health checks (HTTP 200, TokenCasebook brand, keyed CoinGecko and isolated D1). A separate public web-proxy acceptance build then passed session bootstrap, wrapped-SOL investigation and saved-case reopen (all HTTP 200): partial, `INSUFFICIENT DATA`, 78.3% coverage, 8 observations and 63 evidence records. CI #1220 and #1223 passed full Chromium browser acceptance of the Evidence Dossier, Markdown/JSON exports and saved-case reopen, with zero browser runtime errors. No canonical staging or production D1 is used.
**Source repository:** https://github.com/leprechaunxyz/rogue-police (legacy GitHub slug; product brand is TokenCasebook)  
**Current submission code:** [TokenCasebook integration branch](https://github.com/leprechaunxyz/rogue-police/tree/coinbundlecap-staging-integration) · [Release review PR #9](https://github.com/leprechaunxyz/rogue-police/pull/9) (not merged).  
**Submission brief:** [Long Tail project description and checklist](docs/hackathon-submission.md)  
**Brand identity:** [TokenCasebook naming, voice and visual direction](docs/brand-identity.md)  
**Evidence dossier:** [Presentation semantics and readable report export](docs/evidence-dossier.md)  
**Evidence case study:** [Dated real staging example with explicit coverage limits](docs/evidence-dossier-example.md)  
**Demo video:** [Watch the 80.76-second captioned live browser demo](docs/assets/token-casebook-demo.mp4). Four real browser screenshots are included below. The track specifically asks for a YouTube, Loom or X link; the public repository MP4 is ready, but that external-platform link remains a final submission gate. [Product walkthrough script](docs/demo-script.md).

## Long Tail hackathon feature (built during 1–15 December 2026)

This repository contains an earlier project baseline. The submission is the distinct Solana forensic-intelligence feature set developed during the Long Tail build window: CoinGecko-backed token and wallet investigations, reproducible evidence-linked case files, transparent endpoint/sample coverage, wallet-to-token relationship exploration, and evidence-led verdicts. The December 12 sparse-market reporting addition specifically ensures that severe observed market deterioration remains visible even when the trade sample is tiny, while low activity stays neutral and cannot independently imply fraud.

The feature is a working investigation tool, not a static report or a restyled Builder Kit recipe. The legacy Cloudflare staging Worker is publicly reachable but serves an older build with rejected pre-lock branding and no Evidence Dossier; do not use it as the TokenCasebook submission link. The public candidate is the isolated Cloudflare branch Preview linked above. Its latest clean Workers Build passed all 204 tests, lint, typecheck and OpenNext deployment. CI #1214 verified the public landing and keyed API health. CI #1220 and #1223 passed full Chromium browser acceptance of session, wrapped-SOL investigation, Evidence Dossier, Markdown/JSON exports and saved-case reopen, with zero browser runtime errors. The merged PR #6 release remains the baseline for token/wallet investigations and historical-wallet intelligence. PR #9 is the ready-for-review release candidate for the Evidence Dossier, Markdown/JSON exports and current integration branch; it is not merged. PR #8 remains closed and unmerged. The canonical Vercel alias is READY on deployment `dpl_DXEWC95jcmaJ1L6acoQK1yEDpubp`, built after the API environment update, but anonymous access remains blocked by Vercel SSO. Keyed API Worker #70 passed CI #1196 end-to-end acceptance: wrapped-SOL investigation saved and reopened with partial status, 78.3% coverage, 8 observations, 63 evidence records and `INSUFFICIENT DATA`.

## Judge quick start — public TokenCasebook Preview candidate

1. Open the [isolated Cloudflare TokenCasebook Preview](https://coinbundlecap-staging-integration-rogue-police-web-staging.leprechaunxyz.workers.dev).
2. Paste a Solana mint address and click **Investigate** to run the scan.
3. Review observed findings separately from evidence coverage, confidence and unavailable sources.
4. Follow linked wallets into independent wallet investigations and inspect the historical-wallet-intelligence review leads.

**Evidence Dossier preview:** The in-console Dossier and Markdown/JSON report exports are included in ready-for-review PR #9; PR #8 remains closed and unmerged. The public Cloudflare branch Preview candidate is https://coinbundlecap-staging-integration-rogue-police-web-staging.leprechaunxyz.workers.dev (latest clean build `7eb1221d-d2dc-4c11-a519-eb57ce8fd870`, unique URL https://24b19cf4-rogue-police-web-staging.leprechaunxyz.workers.dev; 204 tests passed). CI #1214 verified the candidate landing page and proxied keyed API health (both HTTP 200). A subsequent web-proxy acceptance run passed session, wrapped-SOL investigation and saved-case reopen with 78.3% coverage, 8 observations, 63 evidence records and `INSUFFICIENT DATA`. CI #1220 passed full Chromium browser acceptance of the Dossier, Markdown/JSON exports and saved-case reopen, with zero browser runtime errors. The canonical Vercel alias is READY on `dpl_DXEWC95jcmaJ1L6acoQK1yEDpubp` but anonymous access is SSO-protected. Keyed API Worker #70 passed CI #1196 session, wrapped-SOL investigation and saved-case reopen; the case remains partial (`INSUFFICIENT DATA`, 78.3% coverage, 8 observations, 63 evidence records).

The mint is a reproducible demonstration input, not a pre-written verdict. CoinGecko responses can change between runs; any report must be read with its retrieval time and coverage limitations.

## Screenshots

These are real captures from the branded live TokenCasebook Preview after Chromium acceptance. No mockups are used.

![TokenCasebook landing page](docs/assets/token-casebook-landing.png)

![Live Solana investigation and Evidence Dossier](docs/assets/token-casebook-investigation.png)

![Evidence Dossier details](docs/assets/token-casebook-evidence-dossier.png)

![Reopened saved investigation](docs/assets/token-casebook-reopened-case.png)

## How CoinGecko API is used

CoinGecko remains the primary market and token-intelligence source. When a Demo/Pro key is present, the server uses CoinGecko Onchain endpoints for token metadata, pools, top holders, full trade windows, OHLCV, holder history, liquidity events and wallet balances/trades/transfers/PnL. Without a key, TokenCasebook uses CoinGecko's official public keyless GeckoTerminal endpoints for token data, included top pools, a recent pool-trade sample and pool OHLCV. Keyless mode is globally limited to one scan per minute. It does not provide top holders, full 30-day trade windows, holder charts, liquidity events or wallet history; those sources remain explicitly unavailable and the resulting dossier can correctly report insufficient evidence. Each returned response is retained as a provenance-bearing observation with endpoint, retrieval time, payload, pagination and completeness metadata.

A CoinGecko Demo/Pro API key is optional and, when supplied, is stored only as a Cloudflare Worker secret. It is never shipped to the browser or committed to the repository. Public keyless mode remains available for limited token investigations. Visible market and on-chain data is attributed in the app as “Powered by CoinGecko API”.

For additional context when CoinGecko market fields are missing, the app can show a separate DEX Screener Solana pair snapshot (price, liquidity, 24-hour volume, buys/sells and price change). It is explicitly labelled as a secondary source, is not used to fill historical OHLCV or holder/authority evidence, and is excluded from risk scoring. Helius Wallet API separately powers optional transfer-counterparty graph data when `HELIUS_API_KEY` is configured as a Worker secret. The Wallet API is currently in beta, so the adapter bounds pagination and explicitly marks truncated or incomplete samples.

## How Solana is used

The product accepts native Solana token mint addresses and Solana wallet addresses. CoinGecko's Solana Onchain network endpoints (`solana`) supply token markets, pools, holder records, trade activity and—when a Demo/Pro key is configured—full wallet profile/PnL observations. Public keyless mode supports limited token/pool observations. A no-key Pump.fun wallet-history fallback is also available in the current PR #9 release UI, with public profile, creator-launch and first-SOL funding-path observations clearly attributed to pumpdata.fun. An optional Helius Wallet API integration supplements wallet history with parsed transfer counterparties and a transfer graph; Helius data is visibly labelled as a secondary source and is not used to fill CoinGecko market fields or affect CoinGecko-derived risk scoring. Wallet addresses discovered in token evidence can be opened as independent wallet investigations. The product is read-only: it does not request signatures, custody assets or execute trades.

## What was built in the hackathon window

- A Solana-specific token investigation workflow using CoinGecko Onchain data.
- Independent Solana wallet investigations and observed wallet-to-token relationship links; public Pump.fun profile/deployer/funding history is available without a CoinGecko key, while full CoinGecko wallet balances/trades/PnL require a Demo/Pro key.
- Persistent, session-isolated case files with raw source observations, evidence records, snapshots, audit events, history and JSON export.
- Explicit pagination, source completeness, sample-window and evidence-coverage reporting for bounded CoinGecko data.
- A provisional evidence aggregation model separating observed facts, derived measurements, hypotheses and neutral annotations.
- December 12 sparse-market reporting: severe CoinGecko OHLCV drawdowns are surfaced as market-risk evidence even when few trades are observed; low activity is a separate neutral annotation, not proof of fraud or a rug pull.

The merged historical-wallet-intelligence feature in [PR #6](https://github.com/leprechaunxyz/rogue-police/pull/6) adds a versioned SolRPDS historical inactive-pool index; separately labelled, dated OFAC snapshot matching; repeated rapid buy-to-sell and sell-through wallet review signals; and token-cohort rapid-trading / sell-burst signals. These are evidence leads, not fraud labels, automatic blacklists or proof of coordination. They use the existing bounded CoinGecko sample and do not claim lifetime chain coverage. The merged feature is deployed to canonical Cloudflare staging.
 
The risk methodology is provisional, not an empirically calibrated probability model. The app does not claim to prove a rug pull from a price collapse or a small trade sample.

## Demo walkthrough

The public demo video (maximum 3 minutes) must show the real application, a live Solana investigation, source attribution, evidence coverage and limitations, a saved case, and the Evidence Dossier exports. The real application walkthrough is published at [token-casebook-demo.mp4](docs/assets/token-casebook-demo.mp4) (80.76 seconds, 1920×1080, on-screen captions). It was captured by Chromium against the public Cloudflare Preview and committed with the real screenshots; no mockup or concept video was used.

## Product boundaries

- **Chain:** Solana only.
- **Primary market/token provider:** CoinGecko. Its data remains central to token analysis and verdicts.
- **Optional market cross-check:** DEX Screener public Solana pair snapshot for current price/liquidity/24h activity only; labelled separately and excluded from scoring.
- **Optional wallet enrichment:** Helius Wallet API for parsed Solana transfers and counterparties only. It is attributed separately, never substituted for CoinGecko market data, and excluded from the CoinGecko risk score.
- **Frontend:** Next.js + React.
- **API:** Cloudflare Workers.
- **Persistence:** Cloudflare D1.
- **Source and engineering record:** GitHub and the existing Notion Project HQ.
- **Deployment:** Cloudflare Workers and D1 are the canonical staging/review platform. The Cloudflare branch Preview linked above is the public judge candidate. CI #1214 verified its public landing and keyed API health; CI #1220/#1223 passed the live browser investigation, save/reopen and Dossier export flow. The API proxy targets keyed Worker #70 and disposable Preview D1.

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

Requirements: Node.js 20.9+ and pnpm 12.28+. Install dependencies with `pnpm install --frozen-lockfile`. Copy `.env.example` to `apps/web/.env.local` and set `ROGUE_POLICE_API_URL=http://127.0.0.1:8787`. The CoinGecko key is optional: without it, local token investigations use the limited public keyless mode; add a Demo/Pro key to `apps/api/.dev.vars` only when full holder, trade-history and wallet endpoints are needed. In one terminal, initialize local D1 and start the API Worker:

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

The API Worker can run limited token investigations without a CoinGecko secret by using the official public keyless GeckoTerminal endpoint set. A `COINGECKO_API_KEY` Cloudflare Worker secret is optional and unlocks full holder, trade-history, liquidity and wallet endpoints. Never place the value in Git, `wrangler.toml`, browser code, Notion or logs; the frontend Worker must not receive the provider secret.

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

CoinGecko endpoint access and depth depend on the mode and account plan. Keyless mode samples recent pool trades without cursor pagination and is always marked partial; keyed mode requests a 30-day window with cursor pagination, but explicitly marks the effective window unverified until the account entitlement and returned data establish it. Pool and top-holder collection are bounded and can be marked partial. An HTTP 200 response is not proof that an investigation completed successfully; inspect the persisted case status, source observations and coverage.

Wallet and token analysis must never fabricate missing values or silently switch data providers. Unsupported or incomplete analyses remain unavailable/partial and lower confidence.

## Deployment safety

- Deploy and validate staging first.
- Staging D1 and production D1 are separate.
- No production Worker deployment or production D1 migration without an explicit production-readiness review, data-preservation check, and rollback plan.
- Use Cloudflare for the API and D1. The PR #9 branch Preview is `coinbundlecap-staging-integration` under parent Worker `rogue-police-api-staging`; it is not a separate Worker. Keyed Worker version #70 is the verified API health/session/investigation route and binds disposable `rogue-police-preview-db`; the branch Vercel env now targets #70. CI #1196 passed the wrapped-SOL scan and saved-case reopen. A fresh Vercel build is blocked by the daily deployment quota.
- Vercel Preview routing is branch-scoped. `ROGUE_POLICE_API_URL` for `coinbundlecap-staging-integration` now points to keyed isolated Worker version #70 (`https://3a4bb6c2-rogue-police-api-staging.leprechaunxyz.workers.dev`). Health and session bootstrap pass; CI #1196 passed the wrapped-SOL investigation and saved-case reopen: partial status, 78.3% coverage, 8 observations, 63 evidence records and `INSUFFICIENT DATA`. The current READY Vercel deployment `dpl_DXEWC95jcmaJ1L6acoQK1yEDpubp` was created after this environment update; anonymous access remains SSO-protected.
- Record every substantive implementation, test, build, deployment, defect and resolution in both `docs/GENERAL_LOG.md` and the existing Notion Project HQ.
