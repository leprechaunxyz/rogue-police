# Long Tail Hackathon submission — TokenCasebook

**Project:** TokenCasebook — Evidence Before Verdict  
**Track:** Analytics, Data & Media  
**Hackathon:** [Long Tail — Analytics, Data & Media with CoinGecko Data](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data)  
**Source repository:** https://github.com/leprechaunxyz/rogue-police (legacy GitHub slug; product brand is TokenCasebook)

## Product links and release status

- **App URL:** https://tokencasebook.vercel.app — READY Vercel Preview; external unauthenticated judge access has not yet been confirmed.
- **Brand deployment status (15 December 2026):** TokenCasebook is deployed on READY Vercel Preview `dpl_5ttfpics1QxvfnEjtUo1MqHm7biH` (source commit `c4b2ff7`); the landing HTML confirms the new wordmark and metadata. The previous Rogue Police alias redirects here. CI #1131 passed on latest PR #8 head. SSO protection remains enabled, so unauthenticated judge access has not been independently confirmed.
- **Canonical staging application:** https://rogue-police-web-staging.leprechaunxyz.workers.dev — merged PR #6 release; does not contain PR #8's Evidence Dossier.
- **PR #8 deployment:** READY at `https://tokencasebook.vercel.app` on deployment `dpl_5ttfpics1QxvfnEjtUo1MqHm7biH`, source commit `c4b2ff741fc88de56dd9f2550c6a9d801044642c`. Its branch-scoped API origin targets the isolated API Preview and disposable D1. `/api/v2/health` returns HTTP 200 with D1 reachable, but `coinGeckoConfigured: false` and `heliusConfigured: false`; live investigations are blocked until CoinGecko is configured. Interactive browser acceptance remains outstanding.
- **Isolated API Preview:** https://coinbundlecap-staging-integration-rogue-police-api-staging.leprechaunxyz.workers.dev (backend target for the future Vercel Preview; not a judge-facing UI link).
- **Brand guide:** [TokenCasebook identity, voice and visual direction](brand-identity.md).  
- **Demo video:** Not recorded or published yet. The [2:50-minute recording script](demo-script.md) is ready.

The canonical staging application contains the merged PR #6 release, including token and wallet investigations and historical-wallet intelligence. The newer Evidence Dossier and Markdown report export are on draft PR #8. The new TokenCasebook Vercel Preview is READY at `https://tokencasebook.vercel.app` on deployment `dpl_5ttfpics1QxvfnEjtUo1MqHm7biH`, built from source commit `c4b2ff741fc88de56dd9f2550c6a9d801044642c`; the landing HTML confirms the TokenCasebook wordmark. The branch-scoped `ROGUE_POLICE_API_URL` targets the isolated API Preview and disposable D1. Its health endpoint returns HTTP 200 and confirms D1 reachability, but `coinGeckoConfigured: false` and `heliusConfigured: false`. CoinGecko-dependent investigations are therefore not usable yet. The Vercel project retains SSO protection, and unauthenticated external access has not been verified. CI #1122 passed on the brand migration, and CI #1135 passed on documentation checkpoint `fc7fcd7f6b9fb500ccb45a621705ed2a8bc33ccd`; CI #1137 passed on latest PR #8 head `25f2fbf04467bb7d79ed0f7e7a078c01b3b70534`. No paid upgrade, production change, canonical staging change or submission was made. Preview D1 has the additive browser-session and API rate-limit schema setup applied. One app-level `browser_sessions` row exists from earlier testing; no investigation, observation or evidence rows have been created. Live browser acceptance remains outstanding. PR #8 remains open and draft.

## Short description

TokenCasebook is a Solana token and wallet forensics console for long-tail assets. It turns CoinGecko Onchain observations into reproducible investigations and explains which findings are observed, derived or merely review leads. It shows source coverage, confidence, pagination and unavailable data alongside risk and reassuring evidence. It does not turn a price collapse, a thin trade sample or a missing record into an unsupported rug verdict.

## Problem and solution

Long-tail tokens often have thin trading histories, incomplete holder data and rapidly changing liquidity. A price chart alone cannot explain authority state, holder concentration, liquidity events or whether the sample is complete. Sparse evidence also creates a risk of false certainty.

A user enters a Solana mint or wallet. TokenCasebook collects CoinGecko Onchain observations server-side, stores source provenance and builds an evidence-linked case. Findings are separated into observed facts, derived measurements, hypotheses/review leads and neutral annotations. The assessment exposes source availability, pagination, evidence coverage and confidence. Users can follow observed holder and transfer relationships into independent wallet investigations, reopen saved cases and export structured case data. PR #8 adds a readable Evidence Dossier report with provenance, interpretation limits and a SHA-256 digest.

## What was built during the 1–15 December hackathon window

The existing repository has an earlier baseline. The distinct hackathon feature set is the Solana forensic-intelligence workflow and its evidence-led case system:

- CoinGecko-backed Solana token and independent wallet investigations.
- Source observations, evidence records, findings, counter-evidence slots, snapshots, audit events and saved investigation history.
- Explicit pagination, sample-window, pricing and source-completeness reporting.
- Sparse-market reporting that surfaces a material observed OHLCV drawdown even when trade activity is small or unavailable; low activity remains neutral.
- Historical wallet review signals for repeated rapid buy-to-sell behaviour and multi-token sell-through patterns, with coverage gates.
- Token-cohort review signals for rapid multi-sender trading and concentrated sell bursts.
- A versioned historical inactive-pool dataset and separately labelled, dated sanctions snapshot.
- PR #8 Evidence Dossier UI and readable Markdown/JSON export with sanitization and provenance.

Historical wallet and cohort signals are human-review leads, not fraud labels, automatic blacklists or proof of coordination. The SolRPDS dataset describes historical token/pool inactivity, not wallet culpability. An absent registry match or undetected pattern does not mean a wallet is clean.

## How CoinGecko API is used

CoinGecko is the core market/token data source and is central to the product. With no API key, TokenCasebook uses the official public keyless GeckoTerminal endpoint set for Solana token data, included top pools, recent pool trades and pool OHLCV; this mode is globally rate-limited to one scan per minute and its recent trade sample is explicitly partial. A Demo/Pro API key unlocks the full CoinGecko Onchain set used for top holders, full trade windows, holder history, liquidity events and wallet balances/trades/transfers/PnL. Every returned response is retained as a provenance-bearing observation with endpoint, retrieval time, payload and pagination/completeness metadata.

CoinGecko data is attributed in the application. Missing or unavailable CoinGecko fields remain unavailable; they are not silently replaced by a different provider. Keyless mode does not claim holder or wallet coverage, and it cannot support a negative/no-pattern conclusion from its bounded recent sample. Access depth and historical range depend on the active API mode, account entitlement and actual response.

## How Solana is used

Solana is the actual target chain, not a cosmetic label. The product validates native Solana mint and wallet addresses and queries CoinGecko's Onchain network ID `solana`. Public keyless mode supports token/pool market observations; a CoinGecko Demo/Pro key enables holder records and independent wallet activity. Wallet relationship views describe observed participation only. The product is read-only: it does not request wallet signatures, custody assets or execute trades.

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

PR #8 is open and draft. Its API Preview build and Web Preview build both completed successfully. The Web Preview points to the matching API Preview, whose Wrangler Preview configuration binds the separate `rogue-police-preview-db`; canonical staging and production D1 are not used by that Preview. First browser load creates a session only in the disposable Preview database. No Preview investigation or case write was made during preparation.

GitHub Actions CI run [#1092](https://github.com/leprechaunxyz/rogue-police/actions/runs/49407289933) passed on application/docs head `a8609b361a1e804fb4ce7ecb8ca13d0e8bc13bad`. CI [#1095](https://github.com/leprechaunxyz/rogue-police/actions/runs/49408288952) passed on PR #8 head `9d96e75489d2b8de78a35463c12d8686ceea3d38` at that checkpoint; unit tests, typecheck, API Worker bundle, lint and frontend production build all passed, while staging publish/deploy and bundle-snapshot steps were skipped. CI #1096 (`49409591686`) subsequently passed on documentation-only head `94acf54c6dbe087937306d293fbac4df098b50ca`. CI [#1101](https://github.com/leprechaunxyz/rogue-police/actions/runs/49412239732) passed on the Vercel Preview isolation code/test head `52c24317e650e7cd0a5c7dad3c7ac08b9a7ac242`; unit tests, typecheck, API Worker bundle, lint and frontend production build passed, while staging publish/deploy and bundle-snapshot steps were skipped. CI #1104 (`49412750730`) also passed on the then-current docs checkpoint `a3a3e12005997de96de0a84badff4e17c27c8d2d`; it passed the same validation suite with staging publish/deploy and bundle-snapshot skipped. Demo-script commit `886bf8727dbd5cf3bab8aa06d364f5cfd90749bb` passed CI #1105 (`49413829618`): unit tests, typecheck, staging Worker bundle, lint and frontend production build succeeded; staging publish/deploy and bundle-snapshot steps were skipped. Subsequent README, submission-brief and engineering-log changes are documentation-only. The latest CI run does not replace browser acceptance. The isolated Cloudflare API and Web Preview builds remain verified successful on the preceding runtime commit `b8a86ea372d97c749bbb5fb6de756fdfc4514528`; the only subsequent runtime change is the Vercel Preview API-origin fallback hardening.

A live browser smoke test of the current PR #8 Preview remains outstanding. Disposable Preview D1 session and case writes are authorized for acceptance. Acceptance and recording are Vercel-first, not Cloudflare Browser Rendering. The READY TokenCasebook Preview at `https://tokencasebook.vercel.app` serves the rebranded HTML and its branch-scoped API origin targets the isolated API Preview. Its health endpoint confirms D1 reachability but reports `coinGeckoConfigured: false`. CI #1131 passed on the latest PR #8 head. The project SSO policy remains enabled; unauthenticated judge access has not been confirmed. The demo script requires a live TokenCasebook deployment, an authorized browser, and verification of the isolated API origin before recording; it excludes Cloudflare Preview as the primary route. The Preview-only environment variable and application fallback now route future Vercel Preview builds to the isolated API Preview, never canonical staging. No browser session was started against either Vercel deployment because the current access path is SSO-protected and no bypass link has been authorized. One app-level `browser_sessions` row appeared at 2026-12-14 22:20 UTC, origin unknown; no investigation, observation, entity or evidence rows exist. Required acceptance scenarios are: new token investigation, wallet investigation, saved-case reopen, partial/empty/legacy case rendering, Evidence Dossier chronology, Markdown export and structured JSON export. Do not describe Preview builds or unit tests as a substitute for browser acceptance.

## Submission checklist

- [x] Public live application link.
- [x] Public GitHub repository.
- [x] README explains the CoinGecko integration and Solana usage.
- [x] Root `.env.example` contains configuration guidance and no real credentials.
- [x] CoinGecko attribution is present in the application.
- [x] README includes two application visuals.
- [x] README describes the distinct feature work built from 1 December onward.
- [x] Real dated staging case study with source and coverage limitations.
- [x] Demo script under three minutes.
- [x] PR #6 merged and its historical-wallet-intelligence release deployed to canonical staging.
- [x] PR #8 Evidence Dossier implementation; latest isolated API and Web Preview rebuilds both succeeded on cleanup commit `c81bcec81320028f5f65154cc6b181958b9ea8d8`.
- [x] CI #1092 (`49407289933`) passed on application/docs head `a8609b361a1e804fb4ce7ecb8ca13d0e8bc13bad`.
- [x] CI #1095 (`49408288952`) passed on PR #8 head `9d96e75489d2b8de78a35463c12d8686ceea3d38` at that checkpoint.
- [x] CI #1096 (`49409591686`) passed on documentation-only head `94acf54c6dbe087937306d293fbac4df098b50ca` (unit tests, typecheck, API Worker bundle, lint and frontend production build; staging publish/deploy and bundle-snapshot steps skipped).
- [x] CI #1104 (`49412750730`) passed on PR #8 head `a3a3e12005997de96de0a84badff4e17c27c8d2d`; the staging publish/deploy and bundle-snapshot steps were skipped.
- [x] CI #1117 (`49415785674`) passed on PR #8 head `0a7b50a97300f98ff82802a672eb0084f36c1978`; the full validation workflow succeeded. CI #1105 (`49413829618`) passed on demo-script commit `886bf8727dbd5cf3bab8aa06d364f5cfd90749bb`; the subsequent current PR head was documentation-only.
- [x] CI #1114 (`49414984982`) passed on report-sanitization follow-up commit `70f0a93ffbb458094b73e7b026d9082732934088`.
- [x] CI #1122 (`49419178540`) passed on the TokenCasebook brand migration.
- [x] CI #1131 (`49419872320`) passed on latest PR #8 head `d9e8ff6774f7a9489674b6c565c6f5b30a830b06`.
- [ ] Resolve Preview CoinGecko configuration and SSO access, then complete live browser acceptance covering token/wallet investigation, saved-case reopen, partial/empty/legacy rendering, dossier chronology and Markdown/JSON export.
- [ ] PR #8 release review and explicit approval before merge or canonical staging promotion.
- [ ] Record and publish a real application demo video (maximum three minutes), viewable by anyone with the link.
- [ ] Add the public demo video URL to this document and README.
- [ ] Complete the hackathon entry in the Superteam Earn submission portal.

The video must show the real application and actual returned values. Mock screens, fabricated results and a concept-only video do not meet the track requirements. The product is not submitted by this repository update.
