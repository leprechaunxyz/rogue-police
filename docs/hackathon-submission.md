# Long Tail Hackathon submission — RugDossier

## Project

**RugDossier — Evidence Before Verdict**

**Track:** Analytics, Data & Media

**Hackathon listing:** https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data

**Live application:** https://rogue-police-web-staging.leprechaunxyz.workers.dev

**Public source:** https://github.com/leprechaunxyz/rogue-police

**Product walkthrough video:** Pending final public upload (maximum three minutes). Use [docs/demo-script.md](demo-script.md) as the recording guide.

## Short description

RugDossier is a Solana token and wallet forensics console built for the long tail of crypto assets. It turns CoinGecko Onchain observations into evidence-linked investigations, showing observed risk, reassuring signals, evidence coverage, confidence and unavailable data separately. Instead of declaring a rug pull from a price collapse or hiding risk behind “not enough data,” it explains what the provider actually returned and what remains unknown.

## Problem

Long-tail tokens often have thin trading histories, incomplete holder data and rapidly changing liquidity. A dashboard can show a sharp price move without explaining who holds the supply, whether liquidity events were observed, or whether the available evidence is complete. Sparse data also creates a dangerous temptation: either overstate a rug verdict or return a generic insufficient-data message that hides useful warning signs.

## Solution

A user enters a native Solana mint or wallet address. RugDossier calls CoinGecko's Solana Onchain API server-side, stores source observations and builds a reproducible case. Optional secondary providers are separately labelled: DEX Screener supplies a current Solana pair snapshot, while Helius can supply parsed wallet transfers and counterparty edges. Neither secondary source replaces CoinGecko market evidence or affects the CoinGecko-derived risk score. Findings are labelled as observed, derived, hypothesis or neutral annotation; risk and reassuring evidence remain distinct. The assessment exposes provider-response coverage, eligible evidence coverage, confidence and source limitations. Users can follow observed holder/sender relationships into independent wallet investigations, reopen saved cases and export both the canonical structured JSON and a readable, SHA-256-digested Markdown evidence report.

## Hackathon-specific feature

The distinct feature set built during the 1–15 December 2026 window is the Solana forensic-investigation workflow and its evidence-led case system. Historical wallet intelligence was merged in PR #6 and deployed to canonical Cloudflare staging on 14 December: repeat rapid buy-to-sell behaviour across tokens, multi-token sell-through review signals, token-level multi-sender rapid trading and concentrated sell bursts, a versioned historical inactive-pool dataset, and separately labelled sanctions evidence. The December 12 sparse-market enhancement surfaces material CoinGecko OHLCV drawdowns even when trade samples are small or unavailable. A trade timeout is labelled unavailable—not misreported as zero market activity. Low activity is descriptive, not proof of fraud. A price collapse alone cannot trigger a rug-pull verdict. Historical wallet signals remain review-only, with explicit sample-coverage gates; sender similarity is not proof of common ownership or coordination. The SolRPDS index is historical token/pool context, not a wallet blacklist. The current release does not claim lifetime chain coverage or treat missing matches as proof that a wallet is clean.

## CoinGecko API integration

CoinGecko is the primary market/token data provider. The API uses CoinGecko Onchain endpoints for token information, pools, top holders, trades, OHLCV, holder history, supported-pool liquidity events, and wallet balances, trades, transfers and PnL. The CoinGecko API key is kept server-side in Cloudflare Worker secrets. Findings are linked to stored provider observations; missing data is not silently substituted with another provider. DEX Screener is a separately attributed current-pair snapshot only (no historical OHLCV in its public API reference) and is not scored. Helius Wallet API is a separately attributed optional transfer graph source; its Worker secret must be configured before live wallet transfer edges are available. The app visibly attributes CoinGecko market/token data.

## Solana integration

Solana is the target network, not a cosmetic label. The product validates native Solana mint and wallet addresses and queries the CoinGecko Onchain solana network for token pools, holders, trades and wallet activity. Helius Wallet API can optionally enrich wallet history with parsed transfers and counterparties. It is read-only: no wallet signature, custody or transaction execution is required.

## Evidence Dossier and judge presentation — 14 December 2026

The Evidence Dossier is implemented on active draft PR #8 (`coinbundlecap-staging-integration`). It presents token and wallet investigations as source-linked case narratives: observed facts are separated from derived findings and review leads; evidence carries provider, endpoint, completeness, event/retrieval timestamp, polarity and confidence/severity where recorded; wallet chronology is explicitly not full chain history or a lot-matched holding-period calculation. Missing, partial and unavailable lookups remain distinct from evaluated no-match results.

The **Export report** action builds a readable Markdown report from the saved v2 case and loaded intelligence supplements, includes endpoint/pagination provenance and interpretation limits, validates external source links as HTTPS, escapes untrusted Markdown text and appends a SHA-256 digest. The structured JSON remains the canonical case record. See [Evidence Dossier guide](evidence-dossier.md), [real staging case study](evidence-dossier-example.md) and the [2:50-minute demo script](demo-script.md).

The PR #8 Cloudflare branch Preview is deployed at [the branch Web Preview](https://coinbundlecap-staging-integration-rogue-police-web-staging.leprechaunxyz.workers.dev), wired to the matching [branch API Preview](https://coinbundlecap-staging-integration-rogue-police-api-staging.leprechaunxyz.workers.dev), not the canonical staging API. The API Preview's Wrangler `[previews]` configuration binds the isolated `rogue-police-preview-db` database (ID `552ecff0-0fe1-4170-9185-dec4bbb135de`), separate from canonical staging and production D1. The Web Preview's `previews.vars.ROGUE_POLICE_API_URL` points to that branch API Preview. A first browser load POSTs `/api/v2/session` and creates a `browser_sessions` row only in the disposable Preview database; an investigation/save creates a Preview case there. No Preview D1 write has been made during this preparation pass. Do not mistake the dated staging case study below for a case preloaded into the isolated Preview database.

Both Preview builds are successful: API build `ba1856a9-f439-4eff-ac37-45e2957f003f` on source commit `b6b3f0d202e17546eea87a6440def56011d7dc93`, and Web build `00d6450d-c2d6-4c5c-ab0e-f33721b1f76c` on Preview-routing commit `ff93bfca118a926012d2129b649ad44dc76189d7`. GitHub Actions runs `49370532268` and `49370734475` both passed; the current PR #8 head is `d9c2d01daf4dce87f2b6b881e659f69107c54a9f`, with subsequent changes documentation-only. Deployment is verified, but live browser smoke testing remains outstanding because the available browser/network fetchers cannot access the Cloudflare Preview hostname and Browser Rendering remains rate-limited. No Preview, canonical staging or production D1 write has been made.

## Verified staging example (12 December 2026)

The public staging workflow has successfully investigated and persisted the supplied Solana mint 8VLwJvZyp8pXQtHazQXXYx4U6doBpz3hrvTi9FHDTki5. The verified browser report included a -65.32% close-to-close change across two daily OHLCV candles, 99.99% of supply across the ten highest-ranked holder records in an eleven-record sample, a supported-pool liquidity-removal observation, and CoinGecko-reported revoked mint and freeze authorities. The CoinGecko trade request timed out with HTTP 408, so the UI marks trade activity and sender concentration unavailable. The verdict remained INSUFFICIENT DATA; observed risk findings remained visible. Two candles are not a verified 30-day history, holder concentration is not proof of collusion, and a liquidity event does not establish intent.

## Canonical Cloudflare staging release — 14 December 2026

The merged release containing PR #6 is deployed to the canonical staging Workers:

- Web: https://rogue-police-web-staging.leprechaunxyz.workers.dev (Worker version `b57b9c2d-f2ec-49ea-85cd-236be6f156e7`).
- API: https://rogue-police-api-staging.leprechaunxyz.workers.dev (Worker version `f908ef5c-5bd1-4b13-963a-b4c14ef8ee2d`).
- Application source corresponds to the PR #6 merge commit `f9b3fcdfbf3f02bc9b094ee77d70eda79f289751`; a subsequent non-runtime trigger marker was removed from the release branch.

Read-only Cloudflare runtime telemetry confirms, on these deployed versions, HTTP 200 for the web root, the web-to-API proxied health route, and the API health route. Those requests completed with Worker outcome `ok`. The API health handler returns HTTP 200 only when its D1 reachability check succeeds; its JSON also reports provider-binding configuration. Cloudflare's deployed Worker settings show the D1 binding plus server-side CoinGecko and Helius secret bindings are present (secret values were not read). Cloudflare currently reports no detected issues for either staging Worker. The browser/network client available during this review could not independently fetch the hostnames, so this verification is based on Cloudflare's request telemetry rather than a direct browser session. A successful health-route status does not by itself prove a complete token investigation; the final judge-facing interaction still needs a live browser pass.

**CoinBundleCap / RugPullRadar provider status:** the free API key was received and configured only as the `COINBUNDLECAP_API_KEY` secret on the Cloudflare staging API Worker. The production Worker was not changed. The provider's public API entry point is [RugPullRadar Developers](https://rugpullradar.online/developers); its [About page](https://rugpullradar.online/about) describes rug records/net profit, deployer histories, flagged-deployer lists and statistics, with `x-api-key` or Bearer authentication. The [public Terms](https://rugpullradar.online/terms) state that flags are automated estimates that may be wrong and may be corrected, retracted or removed; RugDossier will preserve these as attributed review leads, not established facts. Exact authenticated endpoint paths, response/pagination schemas and retraction/update fields remain pending; no adapter or CoinBundleCap data is claimed in the live product. The provider email confirms free product use with attribution; any later paid feature that includes this data requires a separate commercial agreement before launch.

No production Worker was deployed, no D1 migration or manual D1 write was performed, and no billing or plan change was made. PR #5 remains open and draft; PR #6 is merged.

## Earlier Vercel Preview acceptance evidence — 14 December 2026 (historical, not the current judge URL)

This is a historical protected Vercel Preview at [RugDossier](https://rogue-police-ljiul2zs2-leprechaunxyz-3113.vercel.app) (deployment `dpl_8rm7Tysy63fJN46fCtKbRaQaggMM`, source commit `f0518a746ddb4a52b0bdcd745161223f9dc08089`, READY at the time of that acceptance run). It is not the current PR #8 branch Preview or judge URL. Vercel's free daily deployment limit currently blocks refreshing this older Preview; no paid upgrade was attempted.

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

## Earlier protected Preview access evidence — 14 December 2026 (historical, not the current judge URL)

This is another historical protected Vercel Preview of PR #5 (deployment `dpl_CEADo9wBdoNFszuGAHa4Y9XdA3SR`, exact PR #5 head `512ecb2ed97b669a6a56479118482c00e1c43b54`, READY at the time of that acceptance run). It is not the current branch Preview or judge URL. Vercel SSO protection was enabled during the recorded test. The separately shared temporary access-bypass URL is required for a browser that is not signed into the Vercel team; do not remove its query parameters. The bypass credential is temporary and is not committed to this repository.

- A clean-browser Playwright check confirmed the access URL bypasses the SSO login and loads the RugDossier app. The mint input and enabled INVESTIGATE control rendered with no failed requests or uncaught JavaScript errors.
- Mobile viewport 390×844 had no horizontal overflow. `/api/v2/health` and `/api/staging-health` both returned HTTP 200 with staging D1 reachable and CoinGecko configured.
- GitHub Actions CI run [#770](https://github.com/leprechaunxyz/rogue-police/actions/runs/49228567796) passed on the exact app-code head.
- This latest smoke check did not submit a session or investigation request and created no additional D1 records. Earlier authenticated token, wallet, chart, case-reopen and export acceptance is recorded above for the preceding app build.
- The Preview UI continues to proxy provider calls to canonical Cloudflare staging, which remains on the pre-PR API. The sparse-trade compatibility path is present in the Preview UI and evidence export; the API-side helper is committed and CI-tested but has not been deployed to canonical staging.

## Run it

For the canonical release baseline, open the [Cloudflare staging app](https://rogue-police-web-staging.leprechaunxyz.workers.dev). To review the new Evidence Dossier before canonical promotion, open the [PR #8 Cloudflare branch Preview](https://coinbundlecap-staging-integration-rogue-police-web-staging.leprechaunxyz.workers.dev), inspect the saved case in [the evidence case study](evidence-dossier-example.md), and export both the readable report and structured JSON. The older Vercel links above are historical acceptance records. See [README setup instructions](../README.md) for local development.

## Submission checklist

- [x] Public live app
- [x] Public GitHub repository
- [x] README describes CoinGecko API use, Solana use and the hackathon-specific feature
- [x] .env.example with no committed secrets
- [x] Visible CoinGecko API attribution
- [x] 2:50-minute product walkthrough script
- [x] Two app visuals in README (full-page live screenshot and a wallet-form detail crop)
- [x] Verify a live authenticated Helius transfer-graph request through Vercel Preview (one observed transfer and counterparty; completeness is limited to the returned provider sample)
- [x] Verify saved token case reopen and SHA-256-protected JSON evidence download in the historical interactive Preview
- [x] Implement token/wallet Evidence Dossier and readable Markdown report export on PR #8; CI validates report generation, provenance, chronology, missing-data semantics and sanitization
- [x] Confirm final PR #8 Cloudflare branch Web Preview and matching API Preview builds succeeded; the Preview UI points to the isolated `rogue-police-preview-db`.
- [ ] Complete a live browser smoke test of saved token/wallet dossiers, partial/empty/legacy cases, and Markdown/JSON export. Browser retrieval of the Cloudflare Preview hostname remains unavailable; no Preview D1 session or case has been created.
- [ ] Promote PR #8 to canonical staging after preview validation and separate release review
- [ ] Public demo video link (maximum three minutes)
- [x] PR #6 historical-wallet-intelligence branch passes GitHub Actions CI run [#943](https://github.com/leprechaunxyz/rogue-police/actions/runs/49347691417) on commit `c1d938dbb19d40cba0f4187cecb08ed29514fb56`: API 145/145, forensics 27/27, web 11/11, TypeScript, lint, API Worker bundle and frontend production build all pass.
- [x] PR #6 merged; historical wallet intelligence is included in the canonical staging release.
- [x] Canonical Cloudflare staging Workers deployed; read-only runtime telemetry confirms HTTP 200 for web root, proxied API health and API health on the deployed versions.
- [ ] Complete a live browser token investigation on the canonical staging URL and verify the returned case/export against the current release.
- [ ] Add the public demo video link (maximum three minutes) and submit the hackathon entry.

