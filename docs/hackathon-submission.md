# Long Tail Hackathon submission — TokenCasebook

**Project:** TokenCasebook — Evidence Before Verdict  
**Track:** Analytics, Data & Media  
**Hackathon:** [Long Tail — Analytics, Data & Media with CoinGecko Data](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data)  
**Source repository:** https://github.com/leprechaunxyz/rogue-police (legacy GitHub slug; product brand is TokenCasebook)

## Product links and release status

- **Public app candidate:** https://coinbundlecap-staging-integration-rogue-police-web-staging.leprechaunxyz.workers.dev — latest clean Cloudflare Preview build `44686e47-40dd-4695-82f4-5c5ab6e2bd23`, unique URL https://d572f409-rogue-police-web-staging.leprechaunxyz.workers.dev, application commit `d9ad9ccb3de2e21b440123ef8993eb5062d24a32`. Build passed 204 tests, lint, typecheck, OpenNext production build, asset upload and Wrangler Preview deploy. CI #1224 and #1229 verified public landing and keyed API health (HTTP 200). A separate web-proxy acceptance passed session bootstrap, wrapped-SOL investigation and saved-case reopen (all HTTP 200): partial, `INSUFFICIENT DATA`, 78.3% coverage, 8 observations and 63 evidence records. CI #1220, #1223 and #1228 passed full Chromium browser acceptance of the investigation, Evidence Dossier, Markdown/JSON downloads and saved-case reopen, with zero browser runtime errors.
- **Canonical Vercel URL:** https://tokencasebook.vercel.app — READY deployment `dpl_DXEWC95jcmaJ1L6acoQK1yEDpubp`, built after the branch Preview API env update. Anonymous judge access remains blocked by Vercel SSO (HTTP 302); no SSO change was made.
- **API Preview:** Keyed isolated Worker version #70 at `https://3a4bb6c2-rogue-police-api-staging.leprechaunxyz.workers.dev` returns HTTP 200 health with CoinGecko configured/keyed and disposable D1 reachable; a browser session was created successfully. It inherits the existing CoinGecko secret binding without exposing or copying the value and binds only `rogue-police-preview-db` (`552ecff0-0fe1-4170-9185-dec4bbb135de`). The earlier keyless Preview #20 investigation failed on HTTP 429. CI #1196 passed keyed session bootstrap, wrapped-SOL investigation and saved-case reopen on #70: partial status, `INSUFFICIENT DATA`, 78.3% coverage, 8 observations and 63 evidence records. Cloudflare's separate Workers Builds branch Preview routes to keyed Worker #70 and disposable Preview D1; the latest web Preview build passed all 204 tests and OpenNext deployment. CI #1214 verified the public branch landing and proxied keyed API health (both HTTP 200). A separate web-proxy acceptance run passed session bootstrap, wrapped-SOL investigation and saved-case reopen (all HTTP 200), with partial status, 78.3% coverage, 8 observations, 63 evidence records and `INSUFFICIENT DATA`. CI #1220 and #1223 passed full Chromium browser acceptance of the public app: wrapped-SOL investigation, Evidence Dossier, Markdown/JSON downloads, saved-case reopen and zero browser runtime errors.
- **Legacy Cloudflare staging URL:** https://rogue-police-web-staging.leprechaunxyz.workers.dev — publicly reachable but still serves an older build with rejected pre-lock branding and no Evidence Dossier. Do not use it as the TokenCasebook submission link.
- **Demo video:** [Watch the public 80.76-second captioned TokenCasebook demo](assets/token-casebook-demo.mp4). The real MP4 and four genuine screenshots are committed in this branch; the underlying CI browser artifact is retained for 90 days. The listing specifically requires a YouTube, Loom or X link, so publishing the MP4 to one of those platforms remains a final gate. The [2:50-minute recording script](demo-script.md) is ready.

The GitHub repository slug remains `rogue-police` as a legacy technical identifier; the public product name and Vercel project are TokenCasebook.

## Short description
* [TokenCasebook identity, voice and visual direction](brand-identity.md).  
- **Demo video:** [Watch the public 80-second captioned TokenCasebook demo](assets/token-casebook-demo.mp4). The real MP4 is committed in this branch and the underlying CI artifact is retained for 90 days. The [2:50-minute recording script](demo-script.md) is ready.

The canonical staging application contains the merged PR #6 release, including token/wallet investigations and historical-wallet intelligence. Draft PR #9 carries the Evidence Dossier and Markdown/JSON exports for release review; PR #8 remains closed and unmerged. The public Cloudflare branch Preview is the current app candidate and has passed 204 tests, build, HTTP landing/API health and end-to-end session/investigation/save-reopen through the web proxy. The accepted wrapped-SOL case remains partial (`INSUFFICIENT DATA`, 78.3% coverage, 8 observations, 63 evidence records). The canonical Vercel alias is READY on deployment `dpl_DXEWC95jcmaJ1L6acoQK1yEDpubp`, built after the Preview API env update, but anonymous access remains blocked by Vercel SSO. No production or canonical staging D1 was used.

## Short description

TokenCasebook is a Solana token and wallet forensics console for long-tail assets. It turns CoinGecko Onchain observations into reproducible investigations and explains which findings are observed, derived or merely review leads. It shows source coverage, confidence, pagination and unavailable data alongside risk and reassuring evidence. It does not turn a price collapse, a thin trade sample or a missing record into an unsupported rug verdict.

## Problem and solution

Long-tail tokens often have thin trading histories, incomplete holder data and rapidly changing liquidity. A price chart alone cannot explain authority state, holder concentration, liquidity events or whether the sample is complete. Sparse evidence also creates a risk of false certainty.

A user enters a Solana mint or wallet. TokenCasebook collects CoinGecko Onchain observations server-side, stores source provenance and builds an evidence-linked case. Findings are separated into observed facts, derived measurements, hypotheses/review leads and neutral annotations. The assessment exposes source availability, pagination, evidence coverage and confidence. Users can follow observed holder and transfer relationships into independent wallet investigations, reopen saved cases and export structured case data. The PR #9 release candidate includes a readable Evidence Dossier report with provenance, interpretation limits and a SHA-256 digest.

## What was built during the 1–15 December hackathon window

The existing repository has an earlier baseline. The distinct hackathon feature set is the Solana forensic-intelligence workflow and its evidence-led case system:

- CoinGecko-backed Solana token and independent wallet investigations.
- Source observations, evidence records, findings, counter-evidence slots, snapshots, audit events and saved investigation history.
- Explicit pagination, sample-window, pricing and source-completeness reporting.
- Sparse-market reporting that surfaces a material observed OHLCV drawdown even when trade activity is small or unavailable; low activity remains neutral.
- Historical wallet review signals for repeated rapid buy-to-sell behaviour and multi-token sell-through patterns, with coverage gates.
- Token-cohort review signals for rapid multi-sender trading and concentrated sell bursts.
- A versioned historical inactive-pool dataset and separately labelled, dated sanctions snapshot.
- PR #9 release candidate includes the Evidence Dossier UI and readable Markdown/JSON export with sanitization and provenance.

Historical wallet and cohort signals are human-review leads, not fraud labels, automatic blacklists or proof of coordination. The SolRPDS dataset describes historical token/pool inactivity, not wallet culpability. An absent registry match or undetected pattern does not mean a wallet is clean.

## How CoinGecko API is used

CoinGecko is the core market/token data source and is central to the product. With no API key, TokenCasebook uses the official public keyless GeckoTerminal endpoint set for Solana token data, included top pools, recent pool trades and pool OHLCV; this mode is globally rate-limited to one scan per minute and its recent trade sample is explicitly partial. A Demo/Pro API key unlocks the full CoinGecko Onchain set used for top holders, full trade windows, holder history, liquidity events and wallet balances/trades/transfers/PnL. Every returned response is retained as a provenance-bearing observation with endpoint, retrieval time, payload and pagination/completeness metadata.

CoinGecko data is attributed in the application. Missing or unavailable CoinGecko fields remain unavailable; they are not silently replaced by a different provider. Keyless mode does not claim holder or wallet coverage, and it cannot support a negative/no-pattern conclusion from its bounded recent sample. Access depth and historical range depend on the active API mode, account entitlement and actual response.

## How Solana is used

Solana is the actual target chain, not a cosmetic label. The product validates native Solana mint and wallet addresses and queries CoinGecko's Onchain network ID `solana`. Public keyless mode supports token/pool market observations; a CoinGecko Demo/Pro key enables holder records and independent wallet activity. Wallet relationship views describe observed participation only. The product is read-only: it does not request wallet signatures, custody assets or execute trades. In keyless mode, a public Pump.fun wallet-history lookup can show provider-reported activity class, creator launches and a bounded first-SOL funding walk; this is separately attributed and does not replace CoinGecko wallet balances, trades or PnL.

## Evidence and interpretation contract

- **Observed:** returned directly by a source, with source and retrieval provenance.
- **Derived:** computed by TokenCasebook from observed records, with method and sample boundaries.
- **Hypothesis/review lead:** a pattern for human review; not proof of intent or wrongdoing.
- **Annotation:** neutral context such as partial or unavailable source coverage.
- **Risk/reassuring/neutral:** evidence polarity, not a standalone verdict.

A no-match, no-pattern or unavailable result is not proof of safety. Bounded provider samples are not lifetime chain history. Wallet associations do not establish beneficial ownership, common control, coordination or causation. The risk methodology is provisional and is not an empirically calibrated probability model.

## Optional enrichments and provider independence

DEX Screener can provide a separately labelled current-pair snapshot; it is not historical OHLCV and is excluded from the CoinGecko-derived risk score. Helius can optionally provide parsed wallet-transfer edges; those edges are separately attributed and do not establish identity or common ownership. Neither optional enrichment is required for the core token investigation.

CoinBundleCap/RugPullRadar is not integrated and is not a runtime dependency. Its unused staging-only credential and the unused adapter scaffolding were removed. No provider email, access request, external API contract or third-party response is part of the build or release plan. The first-party intelligence path uses existing investigation observations, pinned datasets with reviewed licenses and a locally auditable evidence registry.

## Verified case study — 14 December 2026

A real canonical-staging investigation of Solana mint `8VLwJvZyp8pXQtHazQXXYx4U6doBpz3hrvTi9FHDTki5` was retrieved at **2026-12-14 14:29:35 UTC**:

- 12 evidence items and 7 source observations.
- 78.3% eligible evidence coverage; medium confidence.
- Two reassuring authority observations: mint and freeze authorities were revoked.
- One derived market-risk observation: a 65.32% close-to-close decline across the two available daily OHLCV candles (10–11 December).
- Nine neutral holder relationships; no common-ownership inference.
- Holder history was partial (4 points against a 30-day request); daily OHLCV was partial (2 candles against 30 days); trade range was unavailable (zero records and none of ten requested sample windows queried successfully).
- Defensible conclusion: **INSUFFICIENT DATA**—not “safe” and not “confirmed rug”.

This is a dated historical snapshot, not a current market claim or a case preloaded into the isolated PR #8 Preview. See [the full case study](evidence-dossier-example.md).

## Preview and release verification

PR #8 is closed and unmerged. Fresh draft release PR #9 targets `main`; no merge has been made. The integration branch remains unmerged. The public Cloudflare branch Preview now passes landing/API health and web-proxy session, investigation and saved-case reopen acceptance. Keyed API Worker #70 is isolated to disposable Preview D1. The canonical Vercel alias is READY but anonymous access remains SSO-protected. CI #1220 passed full Chromium browser acceptance of the Evidence Dossier, Markdown/JSON downloads and saved-case reopen, with zero browser runtime errors.

GitHub Actions CI run [#1196](https://github.com/leprechaunxyz/rogue-police/actions/runs/49469785264) passed on release PR #9 head `ec5e805aca1726f9976040c737464bec11e3f915`: unit tests, typecheck, Worker bundle, lint, frontend build and isolated keyed API acceptance all passed. The test saved and reopened wrapped-SOL case `a332732e-da4a-4657-834f-668ddb38d161` with status `partial`, verdict `INSUFFICIENT DATA`, 78.3% coverage, 8 observations and 63 evidence records. The same run's public landing probe logged HTTP 302 to Vercel SSO; that check is configured `continue-on-error`, so the green workflow does not mean anonymous judge access passed. The Vercel Git status separately failed with `build-rate-limit`. Earlier GitHub Actions CI run [#1092](https://github.com/leprechaunxyz/rogue-police/actions/runs/49407289933) passed on application/docs head `a8609b361a1e804fb4ce7ecb8ca13d0e8bc13bad`. CI [#1095](https://github.com/leprechaunxyz/rogue-police/actions/runs/49408288952) passed on PR #8 head `9d96e75489d2b8de78a35463c12d8686ceea3d38` at that checkpoint; unit tests, typecheck, API Worker bundle, lint and frontend production build all passed, while staging publish/deploy and bundle-snapshot steps were skipped. CI #1096 (`49409591686`) subsequently passed on documentation-only head `94acf54c6dbe087937306d293fbac4df098b50ca`. CI [#1101](https://github.com/leprechaunxyz/rogue-police/actions/runs/49412239732) passed on the Vercel Preview isolation code/test head `52c24317e650e7cd0a5c7dad3c7ac08b9a7ac242`; unit tests, typecheck, API Worker bundle, lint and frontend production build passed, while staging publish/deploy and bundle-snapshot steps were skipped. CI #1104 (`49412750730`) also passed on the then-current docs checkpoint `a3a3e12005997de96de0a84badff4e17c27c8d2d`; it passed the same validation suite with staging publish/deploy and bundle-snapshot skipped. Demo-script commit `886bf8727dbd5cf3bab8aa06d364f5cfd90749bb` passed CI #1105 (`49413829618`): unit tests, typecheck, staging Worker bundle, lint and frontend production build succeeded; staging publish/deploy and bundle-snapshot steps were skipped. Subsequent README, submission-brief and engineering-log changes are documentation-only. The latest CI run does not replace browser acceptance. The isolated Cloudflare API and Web Preview builds remain verified successful on the preceding runtime commit `b8a86ea372d97c749bbb5fb6de756fdfc4514528`; the only subsequent runtime change is the Vercel Preview API-origin fallback hardening.

Public Chromium acceptance now passes on the Cloudflare branch Preview for the primary token workflow: wrapped-SOL investigation, Evidence Dossier, Markdown/JSON downloads and saved-case reopen, with zero browser runtime errors (CI #1220, #1223 and #1228). The captioned 80.76-second MP4 and four real screenshots are published in `docs/assets/`. The canonical Vercel app is READY at https://tokencasebook.vercel.app, but Vercel SSO still blocks anonymous access; the Cloudflare branch Preview is the public judge candidate. Keyed API Worker #70 passes health, session, investigation and saved-case reopen on disposable Preview D1. Wallet-fallback-specific and empty/legacy-state browser scenarios have not been separately exercised; do not claim those as browser-accepted.

## Submission checklist

- [x] Public unauthenticated application link verified on Cloudflare Workers Builds Preview (CI #1224 and #1229; HTTP 200 and keyed API health). Full Chromium browser flow passed in CI #1220, #1223 and #1228. The separate Vercel canonical alias remains SSO-protected.
- [x] Public GitHub repository.
- [x] README explains the CoinGecko integration and Solana usage.
- [x] Root `.env.example` contains configuration guidance and no real credentials.
- [x] CoinGecko attribution is present in the application.
- [x] README includes four genuine application screenshots from the live public Preview.
- [x] README describes the distinct feature work built from 1 December onward.
- [x] Real dated staging case study with source and coverage limitations.
- [x] Demo script under three minutes.
- [x] PR #6 merged and its historical-wallet-intelligence release deployed to canonical staging.
- [x] Evidence Dossier implementation and Markdown/JSON exports are present on the integration branch. PR #8 remains closed/unmerged; draft PR #9 is the current release review. Public Cloudflare Preview is browser-accepted; Vercel deployment is READY but SSO-protected.
- [x] CI #1092 (`49407289933`) passed on application/docs head `a8609b361a1e804fb4ce7ecb8ca13d0e8bc13bad`.
- [x] CI #1095 (`49408288952`) passed on PR #8 head `9d96e75489d2b8de78a35463c12d8686ceea3d38` at that checkpoint.
- [x] CI #1096 (`49409591686`) passed on documentation-only head `94acf54c6dbe087937306d293fbac4df098b50ca` (unit tests, typecheck, API Worker bundle, lint and frontend production build; staging publish/deploy and bundle-snapshot steps skipped).
- [x] CI #1104 (`49412750730`) passed on PR #8 head `a3a3e12005997de96de0a84badff4e17c27c8d2d`; the staging publish/deploy and bundle-snapshot steps were skipped.
- [x] CI #1117 (`49415785674`) passed on PR #8 head `0a7b50a97300f98ff82802a672eb0084f36c1978`; the full validation workflow succeeded. CI #1105 (`49413829618`) passed on demo-script commit `886bf8727dbd5cf3bab8aa06d364f5cfd90749bb`; the subsequent current PR head was documentation-only.
- [x] CI #1114 (`49414984982`) passed on report-sanitization follow-up commit `70f0a93ffbb458094b73e7b026d9082732934088`.
- [x] CI #1122 (`49419178540`) passed on the TokenCasebook brand migration.
- [x] CI #1131 (`49419872320`) passed on latest PR #8 head `d9e8ff6774f7a9489674b6c565c6f5b30a830b06`.
- [x] Complete live browser acceptance covering keyed token investigation, Evidence Dossier chronology, Markdown/JSON exports and saved-case reopen (CI #1220).
- [ ] PR #9 release review and explicit approval before merge or canonical staging promotion.
- [x] Record and publish a real 80.76-second captioned application demo MP4 as a public repository asset, with four real screenshots.
- [ ] Publish the video to YouTube, Loom or X and add that platform URL; the track explicitly requires one.
- [x] Add the public GitHub-hosted MP4 URL to this document and README.
- [ ] Add the YouTube, Loom or X URL when the video is published there.
- [ ] Complete the hackathon entry in the Superteam Earn submission portal.

The video must show the real application and actual returned values. Mock screens, fabricated results and a concept-only video do not meet the track requirements. The product is not submitted by this repository update.
