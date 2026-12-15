## Public demo assets published — 15 December 2026

- CI #1223 and #1228 passed the Chromium browser-acceptance step; #1228's final asset-push step hit a non-fast-forward race. CI #1229 downloaded the accepted 90-day artifact from run #1226, converted its 80.76-second WebM recording to H.264 MP4, and successfully published the MP4 plus four genuine screenshots to the integration branch.
- Public asset commit: `301e5a080b598e5fbc26b714e653b82d576fb317` (`docs: publish TokenCasebook browser demo assets [skip ci]`).
- Published files: `docs/assets/token-casebook-demo.mp4`, `token-casebook-landing.png`, `token-casebook-investigation.png`, `token-casebook-evidence-dossier.png`, `token-casebook-reopened-case.png`.
- Public video URL: https://raw.githubusercontent.com/leprechaunxyz/rogue-police/coinbundlecap-staging-integration/docs/assets/token-casebook-demo.mp4
- The GitHub-hosted MP4 is public, but the official track requires a YouTube, Loom or X link. YouTube is not connected to the publishing workspace; user authorization and explicit privacy/audience choices are still needed before upload.
- Public app candidate: https://coinbundlecap-staging-integration-rogue-police-web-staging.leprechaunxyz.workers.dev
- Full browser acceptance: live investigation, Dossier, Markdown/JSON exports, saved-case reopen, zero runtime errors. API health and public landing HTTP 200; keyed CoinGecko and isolated Preview D1.
- PR #9 remains draft/unmerged; PR #8 remains closed/unmerged. No production deployment, canonical staging writes, Vercel SSO change or hackathon submission. Explicit approval is still required before final submission/merge.

## Full public Preview browser acceptance passed — 15 December 2026

- GitHub Actions CI #1220 (`49472792120`) passed on Ubuntu 24.04. It passed 204 tests, typecheck, brand guard, lint, API Worker bundle, frontend build and Cloudflare/OpenNext Preview bundle.
- Chromium opened the actual public branch Preview URL; HTTP 200 and page title `TokenCasebook — Solana Token & Wallet Intelligence`.
- Live wrapped-SOL investigation rendered with the Evidence Dossier. Markdown export downloaded at 60,329 bytes; JSON export downloaded at 4,657,957 bytes. The same saved case reopened successfully; zero browser runtime errors.
- Isolated browser test case `58a48067-6c21-4557-b87f-f1d2b373f490` was written only to disposable Preview D1.
- CI artifact `token-casebook-browser-acceptance`, ID `16848356258`, contains real screenshots, acceptance JSON, Markdown/JSON exports and a 17.44-second raw WebM recording. The artifact was downloaded and inspected; the landing screenshot confirms the correct blue TokenCasebook identity.
- CI #1223 adds readable captions, timed pauses and a 90-day retention period for the longer walkthrough artifact. It also generates viewport screenshots of landing, investigation summary, Evidence Dossier and reopened case.
- No canonical staging/production D1 writes; no merge, production promotion, SSO change or hackathon submission. PR #9 remains draft; PR #8 remains closed/unmerged.

## Public web-proxy investigation and saved-case acceptance passed — 15 December 2026

- A one-time Cloudflare Workers Builds Preview acceptance run `dcdec74a-54a4-4ac3-9def-8ce5134cc3a3` tested the public branch URL end-to-end. Session bootstrap HTTP 200; wrapped-SOL investigation HTTP 200; saved-case reopen HTTP 200 with matching ID and mint.
- Result: investigation `69c16ffd-9db8-478f-ad9e-f8d05aab7707`, status `partial`, verdict `INSUFFICIENT DATA`, coverage `0.783`, 8 observations, 63 evidence records. Test writes were confined to disposable Preview D1 `rogue-police-preview-db`.
- Removed the one-time acceptance runner after success and restored the Cloudflare Workers Builds trigger to the read-only smoke check. The final clean build below was run after removal.
- Final clean build `7eb1221d-d2dc-4c11-a519-eb57ce8fd870` completed successfully on commit `0b60d2e7b3f15b0ab61f02a26cc46ec6ee693ccb`; unique URL `https://24b19cf4-rogue-police-web-staging.leprechaunxyz.workers.dev`; stable alias `https://coinbundlecap-staging-integration-rogue-police-web-staging.leprechaunxyz.workers.dev`. 204 tests passed (152 API, 27 forensics, 25 web), plus lint, typecheck, OpenNext build, asset upload and Wrangler Preview deploy. Final smoke check passed HTTP 200 for landing and keyed API health with isolated D1 reachable.
- Full visual browser acceptance of Evidence Dossier chronology and Markdown/JSON export controls remains outstanding; refreshed branded screenshots and public demo video are still missing. Browser Rendering remains under a long rate-limit cooldown.
- PR #9 remains draft and unmerged; PR #8 remains closed and unmerged. No SSO policy change, production deployment, merge or hackathon submission.

## Public Preview route and keyed proxy health verified — 15 December 2026

- GitHub Actions CI #1214 (run `49472110462`) completed successfully on branch head `bc0ff8bdaf7dd381063fd033ba861b0726dc7ff6`.
- 204 tests passed: 152 API, 27 forensics, 25 web. Typecheck, TokenCasebook brand guard, staging Worker bundle, lint, frontend build and Cloudflare web Worker Preview bundle all passed.
- The Cloudflare Workers Build bundle uploaded successfully. The optional isolated version upload was skipped because deployment credentials are not configured; no deployment traffic was changed by this workflow.
- The public TokenCasebook landing probe passed HTTP 200 and found the locked brand. The public proxied `/api/v2/health` check passed HTTP 200 and confirmed service `tokencasebook-api`, keyed CoinGecko configuration/mode and disposable Preview D1 reachability.
- The older Vercel public check still correctly reports HTTP 302 to Vercel SSO. That step is configured to continue on error; it does not affect the green Cloudflare Preview verification.
- This confirms the public branch URL and its API proxy/health. It is not yet full interactive browser acceptance of token investigation, saved-case reopen and Evidence Dossier Markdown/JSON exports.
- Submission materials updated to distinguish route/health acceptance from full UI acceptance. Demo video and refreshed screenshots remain outstanding. PR #9 remains draft/unmerged; PR #8 remains closed/unmerged. No production promotion, SSO change, merge or hackathon submission.

## Public Cloudflare TokenCasebook branch Preview built — 15 December 2026

- Cloudflare Workers Builds branch Preview is available at `https://coinbundlecap-staging-integration-rogue-police-web-staging.leprechaunxyz.workers.dev`; latest unique build URL: `https://d572f409-rogue-police-web-staging.leprechaunxyz.workers.dev`.
- Latest web build `44686e47-40dd-4695-82f4-5c5ab6e2bd23` completed successfully on branch `coinbundlecap-staging-integration`, commit `d9ad9ccb3de2e21b440123ef8993eb5062d24a32`. Build logs: 152 API tests, 27 forensics tests and 25 web tests passed (204 total); lint, typecheck, Next.js/OpenNext production build, static asset upload and Wrangler Preview deploy all succeeded. Prior build `91620cc3-5ef8-4ba0-85f6-b11ac86cc173` also succeeded and generated unique URL `https://ce289ab6-rogue-police-web-staging.leprechaunxyz.workers.dev`.
- Preview config routes API requests to keyed isolated API Worker #70 and disposable D1 `rogue-police-preview-db`. No canonical staging traffic or production Worker was changed.
- Canonical Vercel alias `https://tokencasebook.vercel.app` now resolves to READY deployment `dpl_DXEWC95jcmaJ1L6acoQK1yEDpubp`, branch `coinbundlecap-staging-integration`, commit `fe79c9b22ea7c93ffd986433f85a8dd9884777b1`. This deployment was created after the branch Preview API environment update. Anonymous requests still redirect to Vercel SSO; no SSO setting changed.
- Added a read-only Cloudflare Preview landing/API health check to GitHub CI. Its execution on the latest workflow commit is not yet confirmed. Cloudflare Browser Rendering is rate-limited with a 66,525-second retry delay, so live visual/browser verification is pending.
- PR #9 remains draft and unmerged; PR #8 remains closed and unmerged. No merge, production promotion, SSO change or hackathon submission.
- Release state: the Cloudflare Preview is a public candidate URL with successful build evidence, **not yet a fully browser-accepted judge link**. Remaining: verify the live page/brand and proxied keyed API in a real browser, complete UI workflow acceptance, refresh branded screenshots, record/publish the real demo video under three minutes, and obtain explicit approval for merge/final submission. No user input is needed for isolated validation work; explicit SSO approval is only needed if selecting the Vercel canonical URL.

## Cloudflare web Preview build packaged; deployment credential gate confirmed — 15 December 2026

- CI #1208 (run `49471002003`) passed unit tests, typecheck, TokenCasebook brand guard, API Worker bundle, lint, frontend build and OpenNext Cloudflare web Preview build. The hidden `.open-next` artifact upload now succeeds; artifact name `token-casebook-web-preview-bundle`, size 13,088,501 bytes.
- The workflow safely checked for existing GitHub repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Both are absent, so the isolated web Worker version upload was skipped. No new key was requested or created; no Cloudflare Worker version was deployed and canonical staging traffic remains unchanged.
- This confirms the alternative public Cloudflare web Preview cannot be deployed from GitHub Actions without existing deployment credentials. The Vercel project remains protected by SSO, and Vercel's Hobby build-rate limit blocks a fresh deployment. The only available public Cloudflare staging URL still serves the rejected pre-brand-lock RugDossier build and is not suitable for submission.
- CI #1196 API acceptance remains valid: keyed wrapped-SOL case saved and reopened with partial status, 78.3% coverage, 8 observations, 63 evidence records and verdict `INSUFFICIENT DATA`.
- PR #9 remains draft, open and mergeable; PR #8 remains closed and unmerged. No SSO change, merge, production promotion or hackathon submission.
- Next user-controlled gate: explicit approval to disable Vercel SSO protection for the TokenCasebook project. Do not disable it or use an SSO bypass without that approval. No new API key or paid plan will be requested.

## Keyed API acceptance passed; public access still blocked — 15 December 2026

- GitHub Actions CI #1196 (run `49469785264`) passed on release PR #9 head `ec5e805aca1726f9976040c737464bec11e3f915`: unit tests, typecheck, API Worker bundle, lint, frontend build and the isolated keyed API acceptance step all passed.
- The acceptance test used wrapped SOL mint `So11111111111111111111111111111111111111112` against isolated Worker version #70 and disposable D1. Session bootstrap succeeded; the investigation was saved and reopened with matching ID/mint. Result: investigation `a332732e-da4a-4657-834f-668ddb38d161`, status `partial`, verdict `INSUFFICIENT DATA`, coverage `0.783` (78.3%), 8 observations and 63 evidence records. This is a successful workflow acceptance, not a claim that the token is safe.
- The same CI run's anonymous landing probe logged HTTP 302 to `vercel.com/sso-api`. The step is `continue-on-error`, so the overall green run does not mean public judge access passed. Vercel's Git status for the PR separately failed with `build-rate-limit`; no new UI deployment was produced.
- Corrected the app metadata in source to TokenCasebook and added a CI guard against Rogossier/RugDossier/Rogue Dossier strings in `apps/web/src`. Archived the pre-brand-lock product audit proposal with a clear superseded/rejected notice.
- Updated the Vercel branch Preview env and `apps/web/wrangler.jsonc` Preview variable to keyed Worker #70. Canonical staging/production remain untouched. PR #9 is draft and unmerged; PR #8 remains closed and unmerged.
- Remaining: new Vercel build after quota reset, browser UI acceptance, branded screenshots, real public demo video, and explicit approval to change Vercel SSO or merge/promote/submit.

## Keyed isolated API Preview restored for Vercel branch — 15 December 2026

- Found the prior isolated Cloudflare Worker version #70 at `https://3a4bb6c2-rogue-police-api-staging.leprechaunxyz.workers.dev` (version ID `3a4bb6c2-cef7-4f84-8a37-6d904995fd9e`). It inherits the existing parent Worker's `COINGECKO_API_KEY` binding via Cloudflare `inherit`, binds `DB` only to disposable Preview D1 `rogue-police-preview-db` (`552ecff0-0fe1-4170-9185-dec4bbb135de`), and does not inherit Helius. Secret value was not read or copied.
- Direct health probe returned HTTP 200: `databaseReachable:true`, `coinGeckoConfigured:true`, `coinGeckoMode:"keyed"`, `heliusConfigured:false`. Browser session bootstrap returned HTTP 200 with `{"ok":true,"session":"created"}`.
- Updated only the branch-scoped Vercel Preview environment variable `ROGUE_POLICE_API_URL` for `coinbundlecap-staging-integration` from keyless Preview #20 to Worker version #70. Production and canonical staging environments were not changed.
- The direct POST investigation acceptance probe was blocked by the tool's safety gate; no token investigation was initiated against #70 during this check. Do not claim successful provider data collection or saved-case reopen. Earlier keyless Preview #20 test remains a failed 429 result.
- Existing READY Vercel UI deployment `dpl_6A5VJv6MfXbWfHGo8smmSYadcijn` predates this environment update. A new deployment is still blocked by Vercel Hobby daily deployment quota; anonymous judge access remains blocked by SSO. No SSO changes, bypass links, merge, production promotion or submission.
- Refreshed README, submission brief and demo-script backend notes to distinguish keyed #70 from failed keyless #20. Browser acceptance, successful scan, new UI build, screenshots, public demo video and SSO approval remain release gates.

## PR cleanup and TokenCasebook brand correction — 15 December 2026

- Closed PR #2 (sticky top-bar preview) at the user's direction. Its only branch-specific change was a deployment log entry; the sticky header implementation already exists, so no application code was merged.
- Corrected PR #5's user-facing title, description, README, app metadata and product-audit naming note to the fixed **TokenCasebook** brand. The rejected RugDossier proposal is explicitly marked as rejected. PR #5 remains draft and unmerged; GitHub currently reports it non-mergeable, so no merge was attempted.
- PR #8 remains closed and unmerged. Its recorded head is an older source-import snapshot. The active integration branch and PR #5 base have diverged from their common ancestor; the active integration branch is 360 commits ahead and 7 commits behind PR #5's branch. The seven newer base-branch commits are brand/documentation corrections; reconcile those docs carefully before reopening or merging PR #8.
- No production deployment, canonical staging write, D1 migration, SSO change, paid service, or hackathon submission occurred.

## Submission materials refreshed against current release state — 15 December 2026

- Refreshed README, `docs/hackathon-submission.md` and `docs/demo-script.md` to remove stale deployment IDs, obsolete Preview #17 references and the incorrect PR #8 open/draft state.
- Current docs now identify READY UI deployment `dpl_6A5VJv6MfXbWfHGo8smmSYadcijn` (source `cf9b4dcfb2ce24b92cbf8da0631cf86b16b57a2c`), public SSO restriction, the direct isolated API Preview #20 URL, the keyless CoinGecko 429 test result, and the Vercel 24-hour deployment quota gate.
- Documentation commits: README current-release update `2d1624a96d1781b4124bab6c3f6fa57623cb1fb7`, README Preview correction `2e1cab6ae32087c67d8fdda7f3fadb59fd3740e2`, submission refresh `3a51faf6a867eb8153685140ac614d2dd59817f3`, public-access reference update `61b9a8067601ff5329eb73ee70b66bbca382a84b`, demo script refresh `5730dd999566486d284ff4f63ffa48ce6326cb18`, demo backend-gate note `106e0507176083675e9cbcb070781af6ed2176c9`.
- No deployment was created from these docs-only commits. The only app build after brand correction remains READY deployment #dpl_6A5; the Preview API env correction still needs a new build after Vercel quota reset.
- PR #8 remains closed and unmerged. No submission has been made. Public judge access still requires explicit user approval to disable Vercel SSO.

## Vercel Preview backend env correction and deployment quota gate — 15 December 2026

- Updated only the branch-scoped Vercel Preview environment variable `ROGUE_POLICE_API_URL` to the verified direct API Preview `https://c491fb66-rogue-police-api-staging.leprechaunxyz.workers.dev`. It is targeted only to Preview branch `coinbundlecap-staging-integration` and points to disposable `rogue-police-preview-db`; production and canonical staging envs are untouched.
- The current READY Vercel deployment `dpl_6A5VJv6MfXbWfHGo8smmSYadcijn` predates this environment change, so it still uses the prior stable branch alias. A new Preview deployment is required to pick up the corrected API URL.
- Attempted a fresh forced Vercel Preview build from branch head `6c0ed8251286b6eff951f9b047359dcbbfe87188`. Vercel rejected it with HTTP 402: Hobby free deployment quota exceeded (>100 deployments); retry after 24 hours. No CLI workaround, paid upgrade or alternate project was attempted.
- Cloudflare Preview API deployments #24 and #25 were created with the correct isolated D1 binding, but their random URLs and stable branch alias returned Cloudflare's generic 404 page. Do not treat those as working routes. The direct Preview #20 URL remains the only verified health/session route.
- Current hard gates: wait for Vercel deployment quota reset before rebuilding the app with the corrected branch Preview API URL; then re-run full browser acceptance. Public anonymous access still requires explicit approval to disable Vercel SSO. CoinGecko keyless scan test was accepted but failed due provider HTTP 429 and expected 501 key-required endpoints; do not call it a passing investigation.
- No production promotion, canonical staging D1 writes/migrations, PR #8 reopening, merge or hackathon submission.

## Isolated API acceptance probe and Preview routing repair — 15 December 2026

- Confirmed the actual disposable D1 database ID from Cloudflare: `rogue-police-preview-db` = `552ecff0-0fe1-4170-9185-dec4bbb135de`. Earlier notes had a transposed character in this ID; use this exact UUID.
- The working direct API Preview deployment `c491fb66-rogue-police-api-staging.leprechaunxyz.workers.dev` (Cloudflare Preview deployment #20, commit tag `2119f5c`) returned HTTP 200 for health and successfully created a D1-backed browser session.
- Ran one isolated token investigation for the existing case-study mint `8VLwJvZyp8pXQtHazQXXYx4U6doBpz3hrvTi9FHDTki5`. API accepted the request, but the investigation status was `failed`: CoinGecko keyless token/info/pools calls returned HTTP 429; holder, holder-chart and full trade-range endpoints returned the expected key-required 501. Result: zero evidence, zero coverage, verdict `INSUFFICIENT DATA`. Do not present this as a passing investigation. The failed case is isolated to Preview D1.
- Reopened the saved failed case in the same browser session: HTTP 200, matching investigation ID and mint, 7 observations, 0 evidence. This verifies session creation, D1 persistence and case retrieval, but not successful provider data collection.
- The Vercel Preview env variable `ROGUE_POLICE_API_URL` points to the stable branch Preview alias `https://coinbundlecap-staging-integration-rogue-police-api-staging.leprechaunxyz.workers.dev`; direct probes returned Cloudflare 404. Its latest Preview deployment #23 was a proxy targeting a version-specific URL that also returned 404.
- Created isolated Preview deployment #24 (`7a80e3f3-6399-49ad-a2ef-3c1a73955af9`) in the existing `coinbundlecap-staging-integration` Preview, with a minimal proxy forwarding to the verified direct Preview #20 and binding only the disposable Preview D1. This does not touch canonical staging or production D1. The random deployment URL is `https://7a80e3f3-rogue-police-api-staging.leprechaunxyz.workers.dev`; the stable branch alias still needs verification before updating Vercel.
- Current status: health/session/case-reopen paths are verified on the direct Preview #20; provider scan remains blocked by keyless CoinGecko 429; stable branch Preview alias and the Vercel-to-API path are not yet verified. Continue with Preview-only routing checks; do not promote any Worker version to canonical staging or production.

## Corrected TokenCasebook Preview is READY — 15 December 2026

- Vercel project name is `tokencasebook`; the project ID is unchanged. The integration branch's corrected frontend commit `cf9b4dcfb2ce24b92cbf8da0631cf86b16b57a2c` built successfully as READY deployment `dpl_6A5VJv6MfXbWfHGo8smmSYadcijn` (`https://tokencasebook-94imre6im-leprechaunxyz-3113.vercel.app`).
- Vercel now reports the canonical alias `https://tokencasebook.vercel.app` attached to this corrected READY deployment. A fresh lookup by canonical alias resolves to deployment `dpl_6A5VJv6MfXbWfHGo8smmSYadcijn`; no manual alias reassignment or production promotion was performed.
- The deployment includes the restored `TOKENCASEBOOK` footer and `tokencasebook-*` JSON/Markdown export filenames. README, brand identity, submission brief, demo script and brand-lock document on the integration branch are also corrected.
- The two preceding docs-only deployment attempts were canceled by the project's Ignored Build Step because they did not modify frontend/build inputs. The UI commit did change `apps/web/src/components/investigation-console.tsx` and therefore built normally; this is not a daily deployment quota failure.
- Browser Run health probe against the isolated API Preview `https://c491fb66-rogue-police-api-staging.leprechaunxyz.workers.dev/api/v2/health` returned HTTP 200: service `tokencasebook-api`, D1 reachable, keyless CoinGecko mode available, Helius absent. Full keyed CoinGecko functionality is not enabled in this Preview.
- Public access remains blocked: project SSO is enabled with deployment type `all_except_custom_domains`, and the canonical Vercel subdomain is not exempt. The CI #1188 anonymous request returned HTTP 302 to Vercel SSO. No bypass link or SSO setting change was made. Explicit user approval is required to disable SSO for public judge access.
- Isolated API case acceptance and full browser workflow acceptance are still outstanding. The successful health probe is not a substitute. No PR #8 reopening, merge, production deployment, D1 migration, or hackathon submission occurred.

## TokenCasebook brand recovery and release-gate correction — 15 December 2026

- Restored the Vercel project name to `tokencasebook` on the existing project ID `prj_gNja3tQdaJiWKP3V34sFuXttrCBk`. The canonical app alias remains `https://tokencasebook.vercel.app`; no alias reassignment, deployment promotion, SSO change or bypass link was performed.
- Corrected the integration branch's brand-facing materials after detecting unauthorized Rogossier substitutions: `README.md`, `docs/brand-identity.md`, `docs/hackathon-submission.md`, `docs/demo-script.md`, and `docs/decisions/TOKENCASEBOOK-BRAND-LOCK.md`. Corrected the app footer and case/Markdown export filenames in `apps/web/src/components/investigation-console.tsx`. Re-read all five key files; no Rogossier string remains in README, brand identity, submission brief or the UI component. The brand-lock file is also committed on this branch.
- Corrective commit SHAs: `8513ce9d39de060803308d1397cdde6113b1a87d` (demo script), `e030f3ade09f304666a90b8d00bfa0097cd41625` (brand lock), `d8c1f096a3b54252ce2a8fba5215ce2d88a457ff` (README), `c9bc0060f8dffaad69f45681b8879f785986ea21` (brand identity), `49050b9c6318c6ac94363730450f09adddace528` (submission brief), and `cf9b4dcfb2ce24b92cbf8da0631cf86b16b57a2c` (UI footer/export names).
- Vercel attempted preview builds for the documentation/UI correction commits, but they were canceled. The alias still resolves to READY deployment `dpl_8T21gLeYJbzT8rNromX5Z2b9dt8b`, source `4fd38827cdf5670721cd324a131ccce67e82b1f6`; that deployed build predates these corrective commits and still cannot be independently inspected anonymously.
- Important CI correction: CI #1188 run `49428781299` has overall conclusion `success`, but its step `Verify public TokenCasebook Preview and API health` returned HTTP 302 to Vercel SSO and threw an error. The job continued and was reported successful; the step did not pass. The one-time isolated API Preview acceptance step was skipped. Do not describe CI #1188 as proof of anonymous access or case acceptance.
- Vercel project SSO remains enabled with deployment type `all_except_custom_domains`. The canonical Vercel subdomain is protected. User approval is required before disabling SSO or creating any share/bypass link. No input is required for further safe code, documentation, CI or isolated-Preview work; public-access policy is the explicit approval gate.
- PR #8 remains closed and unmerged. Do not reopen it, merge, promote a production deployment, or submit the hackathon entry without explicit approval. Live browser acceptance, isolated API acceptance, refreshed real screenshots and a real demo video under three minutes remain outstanding.

## Keyed isolated API version — 15 December 2026

- Keyless GeckoTerminal requests from the Cloudflare Preview returned HTTP 429 from CoinGecko. The failed one-time test created one failed W-SOL investigation in disposable Preview D1; no canonical staging or production data was touched.
- Avoided asking for a new key or reading any secret value. Created Cloudflare Worker version #70 (`3a4bb6c2-cef7-4f84-8a37-6d904995fd9e`, URL `https://3a4bb6c2-rogue-police-api-staging.leprechaunxyz.workers.dev`) from the latest API Preview code. It inherits `COINGECKO_API_KEY` from existing parent Worker version #69 using Cloudflare's `inherit` binding and binds `DB` only to `rogue-police-preview-db` (`552ecff0-0fe1-4170-9185-dec4bbb135de`). `APP_ORIGIN` is set to `https://tokencasebook.vercel.app`.
- Version #70 was created with `deploy=false`; canonical staging Worker traffic and its D1 binding remain unchanged. Secret values were not read, copied or logged. Helius was not inherited.
- Updated the branch-scoped Vercel `ROGUE_POLICE_API_URL` to version #70. A fresh Git-connected Vercel deployment is required for the build-time environment change to take effect. CI #1174 is running the one-time session/token-investigation/saved-case-reopen test against version #70.
- The public app URL remains SSO-protected; CI #1168/#1169 returned HTTP 302 to `vercel.com/sso-api`. No SSO setting or shareable bypass was changed.

## Vercel deployment and public-access check — 15 December 2026

- Confirmed the canonical alias `https://tokencasebook.vercel.app` now points to READY Vercel deployment `dpl_6tbMrktdahFooEjkwg9nX4dPuv8Y`, source commit `d74f0edd97335a9a6b824e58b3e96f69f7e511a4`. This Git-connected deployment includes the latest public Pump.fun wallet-lookup UI; the earlier statement that the UI was not deployed is superseded.
- Verified the legacy alias `https://rogue-police.vercel.app` redirects to `tokencasebook.vercel.app`.
- An unauthenticated GitHub Actions request returned HTTP 302 with Location `https://vercel.com/sso-api?... `, confirming the Vercel SSO policy blocks anonymous judge access. CI #1168 and #1169 both failed only at this public-access gate; unit tests, typecheck, Worker bundle, lint and frontend build passed. Do not create or share a bypass link or change SSO protection without explicit authorization.
- CI #1171 is running a one-time API acceptance against the isolated Cloudflare Preview URL: session bootstrap, keyless W-SOL token investigation and saved-case reopen. It is permitted to write only to the isolated `rogue-police-preview-db`; no canonical staging or production D1 is involved.
- The app and backend are otherwise configured: latest API Preview deployment #17 binds the disposable D1; health confirms database reachable and CoinGecko keyless mode available. Limited token investigations and the public Pump.fun wallet-history fallback require no user-provided API key.
- PR #8 remains draft and unmerged. Remaining gates are public judge access approval, API acceptance result, live UI browser acceptance, refreshed screenshots, public three-minute demo video and explicit release/submission approval.

## TokenCasebook keyless Preview and wallet fallback — 15 December 2026

- Confirmed the Cloudflare branch Preview is not a separate Worker: parent Worker `rogue-police-api-staging`, Preview name `coinbundlecap-staging-integration`, Preview ID `bad10ae360ac4f04a91b39bcb28856c2`.
- Verified latest Preview deployment #17 (`ad0ea895-31b5-4568-bed3-bed622cc0ef3`, source commit `0ba30959ee8d4bce0b5e8f77b72f19002c0a7140`) binds only `rogue-police-preview-db` (`552ecff0-0fe1-4170-9185-dec4bbb135de`), distinct from canonical staging D1 (`9b1aa79d-bc22-49a2-a4b9-9c5ac106356f`) and production. No production/canonical staging writes or deployments.
- Vercel API health returned HTTP 200 with `service: tokencasebook-api`, `databaseReachable: true`, `coinGeckoMode: keyless`, `coinGeckoKeylessAvailable: true`, and Helius absent. Limited token investigations are available without a key; full holder history, 30-day trades and CoinGecko wallet balances/trades/PnL need a Demo/Pro key. No secret values were read or copied.
- Added a no-key public Pump.fun wallet-history path in the wallet tab, using the existing attributed `/api/v2/wallet-history/pumpfun` route. It exposes provider-reported wallet profile, creator-launch history and bounded first-SOL funding-path checks; it is not presented as a fraud verdict or as a replacement for CoinGecko wallet balances/trades/PnL. CI #1167 passed on commit `351383c9d6fe119ae9f1e4ac4b2d029a0d37085b`.
- Vercel project is `tokencasebook`; canonical app URL is `https://tokencasebook.vercel.app`, READY deployment `dpl_5ttfpics1QxvfnEjtUo1MqHm7biH` from `c4b2ff741fc88de56dd9f2550c6a9d801044642c`. Legacy `rogue-police.vercel.app` alias redirects to the new URL. Current Vercel build predates the latest wallet fallback UI; a fresh exact-head deployment was blocked by the Hobby daily deployment quota (HTTP 402), with no paid workaround.
- Added an unauthenticated CI smoke check for the TokenCasebook landing page and API health. CI #1168 is running; this will establish whether the new app URL is reachable without an authenticated share link.
- PR #8 remains draft and unmerged. Browser acceptance, refreshed screenshots, public demo video, merge approval and hackathon submission remain outstanding. No user input is needed for the current autonomous work.

### Preview session row observed — 14 December 2026

- A later read-only D1 audit found one row in `browser_sessions`, created at `2026-12-14T22:20:01.663Z`; `api_rate_limits` contains two rows. The actor UUID and token hash were not copied into the log. D1 metadata alone does not identify who or what initiated the page load.
- `investigations`, `observations`, `entities`, `evidence`, `findings`, `investigation_snapshots`, and `audit_events` each remain at zero rows. The Cloudflare Browser Rendering session inventory is empty, so the blocked automation attempt did not leave a remote browser session.
- Preserve the application session row; do not assume it belongs to the test harness or delete it. Browser acceptance is still pending the original 7,099-second retry window. Canonical staging and production remain untouched.

### Latest PR #8 validation — 14 December 2026

- PR #8 remains open, draft and unmerged at head `036e3bdf20fc19b00097b1bb90c33bbeeea8eb1e`.
- CI #1089 (`49405987508`) passed on that exact head: unit tests, typecheck, API Worker bundle, lint and frontend production build succeeded. Staging publish/deploy and bundle-snapshot steps were skipped.
- The isolated Preview D1 schema is now prepared: `api_rate_limits` and `browser_sessions` were applied only to `rogue-police-preview-db`; verification confirmed those tables and the investigations/observations tables have zero rows.
- Browser acceptance remains outstanding because the previously reported Browser Rendering HTTP 429 retry window has not elapsed. No browser session or case was created. Wait for the retry window before attempting browser automation.
- No merge, canonical staging/production deployment, paid service or submission occurred.

### PR #8 CI #1088 passed — 2026-12-14

- Exact PR head `756476bc9bca8a46dd6b4d536f668f67ac4f1606`; CI run `49405683448` (#1088) completed successfully.
- Unit tests, typecheck, API Worker bundle, lint and frontend production build all passed. Staging publish/deploy and bundle-snapshot steps were skipped.
- Isolated Preview D1 schema now includes `api_rate_limits` and `browser_sessions`; all test/session/investigation tables remain empty after read-only verification.
- Cloudflare Browser Rendering retry window has not elapsed; browser acceptance remains pending. No canonical staging/production changes, merge or submission.

### Isolated Preview D1 schema readiness — 2026-12-14

- Read-only Cloudflare D1 inspection confirmed the branch Preview database `rogue-police-preview-db` (`552ecff0-0fe1-4170-9185-dec4bbb135de`) is distinct from canonical staging DB `9b1aa79d-bc22-49a2-a4b9-9c5ac106356f`.
- Before setup, the Preview DB had the forensic foundation and observation-scope schema, but lacked `api_rate_limits` and `browser_sessions`; no migration ledger table was present.
- Applied only the additive SQL from `0002_rate_limits.sql` and `0003_browser_sessions.sql` to the isolated Preview DB. Did not rerun the already-present observation-scope migration.
- Read-only verification confirmed both tables now exist and `api_rate_limits`, `browser_sessions`, `investigations`, and `observations` each contain zero rows. Verification queries reported `changed_db=false` and `rows_written=0`.
- This prepares the authorized Preview-only browser-session and saved-case acceptance workflow. Browser automation remains blocked until the previously reported 7,099-second Cloudflare Browser Rendering retry window expires. No canonical staging/production D1 change, Worker promotion, merge or submission occurred.

### Latest PR #8 CI verification — 2026-12-14

- PR #8 current head at verification: `5d875db37995b71f7977b6684b58d16a32f42941`; PR remains open, draft and unmerged.
- CI #1085 (`49404437041`) passed on that exact head. Unit tests, typecheck, API Worker bundle, lint and frontend production build all succeeded. Staging publish/deploy and bundle-snapshot steps were skipped.
- Cloudflare PR bot updates available in the discussion still referred to earlier commits: Web Preview was skipped on `f27a899`; API Preview was still building on `b069f3e`. Confirm the Preview deployment on the current head before browser acceptance.
- Browser acceptance remains outstanding. The first Browser Rendering attempt was rejected with HTTP 429 and a 7,099-second retry window before a browser session started; no Preview D1 rows were written. User has authorized disposable Preview D1 writes. Do not retry before the retry window expires.
- No merge, canonical staging/production deployment, paid service or hackathon submission occurred.

### PR #8 acceptance-readiness update — 2026-12-14 22:10 UTC

- Re-checked PR #8: open, draft, unmerged; exact head at the start of this pass was `d96ac9b66428984fc8e5628b46e6c3f1fcb15bee`.
- CI #1082 (`49403422381`) passed on that exact head: unit tests, typecheck, API Worker bundle, lint and frontend production build. Staging publish/deploy and bundle-snapshot jobs were skipped.
- Latest isolated Cloudflare API and Web Preview builds both succeeded after provider-registry cleanup; Web Preview routes to its matching API Preview and disposable D1, not canonical staging.
- User explicitly authorized disposable Preview D1 session/case writes for browser acceptance. First Browser Rendering attempt was rejected with HTTP 429 and a 7,099-second retry window before a browser session started; no browser session and no D1 rows were created. Do not retry before the retry window expires.
- Static review of Evidence Dossier/report code confirms report generation from the saved v2 case payload, explicit missing-data semantics, HTTPS-only external evidence links, Markdown escaping, separate observed/source records, and SHA-256 integrity footer. JSON remains the structured case export.
- Updated PR #8 verification/remaining-work notes, hackathon submission brief and README to reflect exact CI and browser blocker. PR remains draft/unmerged. No staging or production deployment, no merge and no hackathon submission.

### Provider independence and submission-readiness pass — 2026-12-14 21:35 UTC

- Followed project direction: no provider emails, access requests or external API-contract follow-ups. CoinBundleCap/RugPullRadar is not integrated and is not a runtime dependency.
- Removed the unused CoinBundleCap Worker environment binding and health indicator, generic provider HTTP helper/tests, CoinBundleCap attribution helper/tests, and the staging-only `COINBUNDLECAP_API_KEY` secret. Cloudflare metadata-only read-back confirms the remaining staging API secrets are CoinGecko and optional Helius; no secret values were read or exposed.
- Rebuilt `docs/hackathon-submission.md` around the verified canonical release vs PR #8 Preview state, current case study, actual hackathon requirements and outstanding acceptance gates.
- Updated README local setup instructions, release/Preview distinctions, provider independence and screenshots references; corrected the demo script to avoid unimplemented provider claims.
- Rewrote stale historical-wallet validation notes to describe the actual isolated API Preview, its disposable D1 and outstanding browser smoke test. First-party roadmap is now raw transaction parsing, local registry provenance and reproducible cohort analysis.
- CI run #1069 passed before the provider helper removal. CI run #1072 (`49397993112`) validates the cleanup: API unit tests, typecheck, API Worker bundle and lint passed; frontend production build was still running at log entry time.
- PR #8 remains open/draft/unmerged. No canonical staging or production deployment, no D1 write/migration and no hackathon submission was performed. PR #8 Preview browser acceptance and the public three-minute demo recording remain outstanding.

### Vercel production-target deployment scope clarified — 2026-12-12 09:04 UTC

- Follow-up inspection of Vercel deployment metadata confirms the sticky-header commit `c7ffa0d8` was built as a Vercel `production` target deployment (`dpl_3SkatSDziHBN2JGR6FwH7HHdhBUJ`, READY). The subsequent main-branch documentation commit `a8bc3531` also produced a READY Vercel `production` deployment (`dpl_5hYCT696qzW4Jp4Dz26z7JwhfxgC`) with the project's production aliases listed.
- This is separate from Cloudflare: no Cloudflare production Worker was changed or promoted. The earlier "production untouched" statement applies to Cloudflare Workers, not Vercel.
- No new Vercel production deployment or promotion was performed during the Preview work. Vercel's current daily deployment API quota blocks creating a new Preview until reset or user-side plan resolution.

### Vercel Preview creation blocked by deployment quota — 2026-12-12 09:03 UTC

- Created isolated branch `preview/sticky-topbar` from main and draft PR [#2](https://github.com/leprechaunxyz/rogue-police/pull/2) to request a Preview build without merging.
- Vercel project `rogue-police` is linked to this repository. The branch currently has no Vercel Preview deployment; the GitHub check run currently visible is only the repository's own CI.
- Direct Vercel Preview deployment request was rejected with HTTP 402: the team's `api-deployments-free-per-day` quota is exhausted (more than 100; retry after 24 hours). No settings or billing were changed. No deployment was created by this request.
- Project SSO protection is enabled for deployments except custom domains. Production deployments remain as-is; no promotion, alias change, or merge was performed.
- Next: once the Vercel deployment quota resets or the team resolves the plan limit, create a Preview from branch `preview/sticky-topbar` and run the desktop/mobile scroll acceptance checks. Keep issue #1 open.

### Sticky top bar visual verification attempt rate-limited — 2026-12-12 08:52 UTC

- Inspected the committed layout: `.topbar` is the existing page header inside the main console, with no overflow-clipping ancestor in the global layout rules; its CSS rule is `position: sticky; top: 0; z-index: 100; background: var(--bg)`. The fixed bottom tabs remain a separate navigation element.
- Attempted a real desktop (1440×900) and mobile (390×844) Playwright scroll check through Cloudflare Browser Rendering. Cloudflare returned HTTP 429 and a 54,147-second retry delay. Do not retry before that window expires.
- Therefore computed-position/scroll behaviour, visual overlap and bottom-tab interaction are not runtime-verified. Keep issue #1 open. Staging version #104 remains active at 100% traffic; production untouched.

### Sticky top bar staging deployment confirmed — 2026-12-12 08:51 UTC

- GitHub Actions run [48954312808](https://github.com/leprechaunxyz/rogue-police/actions/runs/48954312808) completed successfully for commit `c7ffa0d8deb486a3246b4bd3e95ee960d0451196`: unit tests, typecheck, lint, staging Worker bundle/upload and frontend production build all passed.
- The workflow's optional publish/snapshot steps were skipped. Independently checked Cloudflare Worker deployments: `rogue-police-web-staging` now has deployment `52fd788f-8642-4d6a-92fc-32bb2b79a2d2`, version `e96271a0-c43d-43b4-9725-1ec47591ba8b` (#104), created 08:50:33 UTC and serving 100% traffic. Previous active version was #103. The deployment is temporally subsequent to the CI run; Cloudflare version metadata does not expose the source commit, so the exact commit-to-version mapping is not independently encoded in that metadata.
- API staging was not changed. Production remains untouched.
- Live page opening via the available web viewer was inaccessible, and no interactive browser automation was available in this pass. Desktop/mobile scroll acceptance checks remain unverified; keep GitHub issue #1 open.

### Sticky top bar CI progress — 2026-12-12 08:51 UTC

- CI run `48954312808`: unit tests, typecheck, staging Worker bundle and bundle upload have passed; lint is running; frontend build and staging-bundle publication are queued. No final CI result yet.
- The change is not deployed or visually verified. Continue with build completion, then confirm the staging Worker version and sticky behaviour at desktop/mobile widths before closing issue #1.

### Sticky top bar implementation pushed — 2026-12-12 08:50 UTC

- Updated `apps/web/src/app/globals.css`: `.topbar` now uses `position: sticky; top: 0; z-index: 100; background: var(--bg)` so page content scrolls beneath an opaque, elevated header.
- Implementation commit: `c7ffa0d8deb486a3246b4bd3e95ee960d0451196`.
- GitHub Actions CI run `48954312808` is in progress. GitHub issue [#1](https://github.com/leprechaunxyz/rogue-police/issues/1) updated with implementation and verification status.
- Staging deployment and desktop/mobile visual acceptance checks are still pending. Production untouched.

### Sticky top bar reported and tracked — 2026-12-12 08:49 UTC

- User reported that the primary top bar scrolls out of view and requested that it remain visible while page content moves underneath.
- Created GitHub issue [#1 — Keep the top bar sticky while scrolling](https://github.com/leprechaunxyz/rogue-police/issues/1). Acceptance checks cover desktop/mobile, investigation/history scrolling, opaque header background, stacking order and interaction with the fixed bottom navigation.
- Implementation in progress: apply CSS sticky positioning to the existing `.topbar` with `top: 0`, an opaque page background and a stacking level above scrolling content. No structural markup changes planned.
- Not yet deployed or visually verified; CI and staging checks remain required. Production untouched.

# Rogue Police — General Engineering Log

This is the version-controlled companion to the **Rogue Police — Project HQ** general engineering log in Notion.

## Standing operating rules

- Keep a chronological general log of product and architecture decisions, implementation changes, commits, CI/test results, Cloudflare builds and deployments, runtime verification, defects, blockers, root causes, resolutions, and remaining risks.
- Maintain the log in **both Notion and this dedicated GitHub repository** as work progresses, not only at milestones.
- Notion Project HQ is the readable project record; this file is the version-controlled engineering record.
- Cross-reference exact commit SHAs in Notion and, where practical, link Notion updates from this file.
- Clearly distinguish verified facts from proposals, assumptions, queued work, and unverified runtime behaviour.
- Never claim a write, test, build, deployment, or runtime check unless its result has been verified.
- **Cloudflare + GitHub only. No Vercel** for builds, previews, staging, or deployments.
- Preserve the locked architecture: Solana only; CoinGecko as the exclusive external data provider; Cloudflare Workers + D1 backend; Next.js + React frontend.

## 2026-12-11 — General log policy established

- User confirmed that Rogue Police work should continue and explicitly required progress, issues, resolutions, and related engineering activity to be logged continuously in both Notion and GitHub.
- This file and the Notion Project HQ section `General engineering log — standing operating rule` establish the dual-write process.
- Repository baseline inspected: latest commit at inspection was `a9ab702ab5659fa2b37a8fdef68a3848b75c7b7d` (`test(api): assert holder concentration on returned token summary`).
- Initial storage integrity review: `persistInvestigationCase` resolves/upserts entity rows before the D1 batch that writes the investigation case. If that later batch fails, entity upserts may remain without a corresponding investigation. This is a verified design limitation, not yet fixed. Next review: assess an atomic persistence strategy compatible with D1 and current foreign-key constraints.
- Current work remains in progress. This entry does not claim any new tests, deployments, or runtime verification.

## 2026-12-11 — Top-ten holder concentration CI corrections

- GitHub Actions run `48857701951` (commit `a9ab702ab5659fa2b37a8fdef68a3848b75c7b7d`) passed all 59 unit tests but failed workspace typecheck in the web app: the historical-case token mapper had not populated the newly required top-ten concentration fields.
- Commit `1045cd2eae19fe43665b856286fbc25227201001` (`fix(web): restore holder concentration from saved token cases`) addressed the frontend mapping. The next CI run exposed a separate API contract issue: `TokenInvestigationResult.token` had not declared `top10HolderConcentrationPct` and `topHoldersSampled`, although the service implementation and tests now used them.
- API CI runs `48857961869` and `48858031232` each passed all 59 unit tests but failed TypeScript for those missing interface members. The failure was isolated to the declared result type, not the concentration calculation or its test assertions.
- Resolution committed as `a96eeb13859bc23eeabd43480cece3a17ea0f3f2` (`fix(api): type top-ten holder concentration fields`). This adds both fields to `TokenInvestigationResult.token`. CI for this fix has not yet been verified; do not treat it as green until a new workflow result confirms it.
- No Cloudflare deployment is claimed for these commits. Continue by checking the new CI run, then the Cloudflare API and web staging build queues. Runtime smoke verification remains separate and unverified.

## 2026-12-11 — Holder concentration type correction validated; staging builds queued

- GitHub Actions run `48858216144` (run 253) for API type-fix commit `a96eeb13859bc23eeabd43480cece3a17ea0f3f2` completed successfully. Verified steps: unit tests, workspace typecheck, staging Worker bundle, lint and frontend production build all passed; deployable staging bundle publication and commit snapshot steps completed as part of the run.
- Cloudflare API staging build `aeacbca7-417b-4dd5-8eae-7082a460ce1e` was observed as `queued` for the same source commit.
- Cloudflare web staging build `c7b3fd81-257e-45d0-bc1e-8778340f2e15` was observed as `running` for the same source commit.
- These are build states, not deployment confirmations. Wait for terminal build outcomes and verify the active Worker versions before recording deployments.

### Staging deployment progress — 2026-12-11

- Cloudflare web build `c7b3fd81-257e-45d0-bc1e-8778340f2e15` passed its build command: all 59 tests passed, lint and typechecks passed, and OpenNext completed the Next.js production bundle. Its deploy command has started and Wrangler is uploading static assets. The build remains `running`; no successful deployment/version ID has been confirmed yet.
- Cloudflare API build `aeacbca7-417b-4dd5-8eae-7082a460ce1e` remains `queued`. No API deployment is claimed.

### Frontend staging deployment succeeded — 2026-12-11

- Cloudflare web build `c7b3fd81-257e-45d0-bc1e-8778340f2e15` completed with `build_outcome: success` for commit `a96eeb13859bc23eeabd43480cece3a17ea0f3f2`.
- Cloudflare confirmed deployment of Worker `rogue-police-web-staging` at `https://rogue-police-web-staging.leprechaunxyz.workers.dev`.
- Active frontend Worker version: `4a4ba293-158e-4fd5-b056-8ac7ee55b5ad` (100% traffic; deployment record `7255f70f-9bb1-4bd2-9c21-c1574ff9b59c`).
- The deployment log confirmed the `ROGUE_POLICE_API_URL` environment variable points to the isolated staging API hostname. This confirms configuration only, not a successful end-to-end HTTP request.
- API build `aeacbca7-417b-4dd5-8eae-7082a460ce1e` was still queued at the latest status check; API deployment remains pending.

### API staging build resumed — 2026-12-11

- Cloudflare API build `aeacbca7-417b-4dd5-8eae-7082a460ce1e` transitioned from `queued` to `running` after the frontend deployment completed. It is initializing/installing dependencies for commit `a96eeb13859bc23eeabd43480cece3a17ea0f3f2`; no build outcome or deployment version is available yet.

### API staging deployment succeeded — 2026-12-11

- Cloudflare API build `aeacbca7-417b-4dd5-8eae-7082a460ce1e` completed with `build_outcome: success` for commit `a96eeb13859bc23eeabd43480cece3a17ea0f3f2`.
- Verified validation in Cloudflare build logs: forensics tests 11/11; API tests 59/59; web lint; all workspace TypeScript checks; Wrangler staging dry-run; API Worker deploy.
- Cloudflare confirmed deployment of `rogue-police-api-staging` at `https://rogue-police-api-staging.leprechaunxyz.workers.dev`.
- Active API Worker version: `892a7a42-92ca-4157-8d41-1c77bc4af996`. Binding shown in deployment logs: `DB` points to `rogue-police-staging-db` only. No CoinGecko secret was present in the logged bindings; authenticated provider calls remain unconfigured.
- Frontend and API staging Workers are now both deployed from the same source commit. This does not yet prove live HTTP end-to-end behaviour; smoke testing remains open.

## 2026-12-11 — Storage evidence-reference integrity hardening

- Review of `persistInvestigationCase` found that `EvidenceInput.observationId` could be supplied without an `observationIndex`. The persistence layer would then attach an arbitrary pre-existing observation ID to evidence in a newly created investigation. The FK only proves the observation exists; it does not prove that the observation belongs to this investigation. This could create cross-case provenance contamination.
- Fixed by requiring evidence observation references to use `observationIndex`, which is validated against the current input case before any entity resolution or writes. A caller supplying a standalone `observationId` is rejected with an explicit error.
- Implementation commit: `af15076b3223060415c5a763132ca90b3bfed2c8` (`fix(storage): prevent cross-investigation observation references`).
- Regression test commit: `15b324280f4131d2d8ce73db76f8ef105de6e8b0` (`test(storage): reject cross-investigation observation references`).
- CI and Cloudflare staging deployment for these commits are pending verification.
- Separate known limitation remains: entity upserts occur before the case D1 batch, so a failed case batch can leave newly created/updated entity rows behind. This issue is not addressed by this patch and remains an open atomicity improvement.
- Staging schema audit confirmed all ten application tables, including the observation-to-investigation scope column and indexes, exist in `rogue-police-staging-db`. No production schema changes were made.

### CI failure and correction — 2026-12-11

- GitHub Actions run `48859321483` (run 265) for storage integrity commits passed unit tests (including the new 13-test storage suite), TypeScript, and staging Worker bundling, then failed the web lint step.
- Exact lint failure: `apps/web/src/components/investigation-console.tsx:895:232`, `react/no-unescaped-entities` for the apostrophe in `Largest sender's priced sell volume...`. Frontend build and later CI steps were skipped as a consequence.
- Corrected the JSX text by escaping the apostrophe as `&apos;` in commit `a65503447fcb590c2959cf352ab44c307ceb4be8` (`fix(web): escape apostrophe in sender concentration copy`).
- The fix commit's CI and Cloudflare staging build/deployment are pending. Do not claim validation until new runs complete.

### Cloudflare staging rebuilds queued — 2026-12-11

- API staging build `d4057f9a-b593-48bc-a273-0540ac3e512e` was queued for storage fix/test commit `15b324280f4131d2d8ce73db76f8ef105de6e8b0`.
- Frontend staging build `a3f39041-bbdd-4871-8a60-d21e51dc4970` was queued for lint correction commit `a65503447fcb590c2959cf352ab44c307ceb4be8`.
- Both are queued states only; no new deployment has yet been confirmed.

### Storage provenance regression CI passed — 2026-12-11

- GitHub Actions run `48859466211` (run 267) completed successfully for frontend lint correction commit `a65503447fcb590c2959cf352ab44c307ceb4be8`.
- Verified steps: unit tests (including 13 storage tests), TypeScript, staging Worker bundling, lint, and Next.js frontend production build all passed.
- The two final artifact publication/snapshot steps were skipped by the workflow for this run; no additional deployable bundle snapshot is claimed from GitHub Actions.
- Cloudflare API and frontend staging rebuilds remain queued as of the latest check. Existing deployed versions remain active until those builds finish.

## 2026-12-11 — API identity/security review finding

- Review of `apps/api/src/index.ts` confirmed that investigation ownership and history scoping currently rely on the caller-supplied `X-RP-Client` header. The value is format-checked but is not authenticated or cryptographically bound to a server-issued session. Therefore, it must not be treated as a secure user identity or authorization credential; a caller can choose/spoof a syntactically valid client ID.
- Impact: current actor scoping is useful for accidental browser-session separation but does not provide a production-grade tenant security boundary. A guessed/leaked client ID could permit access to that actor's saved investigation records.
- Status: OPEN, HIGH PRIORITY before production or handling sensitive customer investigations. No production data changes made.
- Recommended remediation: server-issued opaque session token backed by a high-entropy signing secret (or a proper external identity provider), HttpOnly/Secure/SameSite cookie or equivalent secure transport, rotation/expiry/revocation strategy, and authorization checks using only verified server-side identity. Do not accept `X-RP-Client` as proof of identity.
- Staging currently has no CoinGecko secret and no session-signing secret. User intervention will be required to provision secrets securely once the code path is ready; do not request secret values in chat.

## 2026-12-11 — Verdict aggregator zero-strength evidence correction

- Code review of `packages/forensics/src/aggregate.ts` found that supported observed/derived risk findings with zero effective strength (for example, confidence `0`) were still considered scorable. Such findings could add zero to the risk-dependency average and dilute genuinely supported risk signals. They could also inflate dependency coverage when grouped with a positive-strength finding.
- Corrected scoring so only supported observed/derived risk or reassuring findings with positive effective strength contribute to scorable evidence, risk presence, and coverage. Hypotheses, annotations, neutral observations, and zero-strength evidence remain excluded from standard scoring.
- Implementation commits: `68f6b46a224758cfb46d1005b3fd90dd659ea9ec` and `d017bd50c00875087e8ccafb01dfd39490af7688`.
- Regression test commits: `2dda496bb454d6f2ec7de588843258c1e6eceb77` and `75d44273c7c59d85cc2be1cd7466d6965dbf6e90`.
- CI and Cloudflare staging builds for this aggregator change are pending; no deployment claimed.

### Cloudflare API build failed on stale pre-lint-fix commit — 2026-12-11

- Cloudflare API build `d4057f9a-b593-48bc-a273-0540ac3e512e` stopped with `build_outcome: fail` for commit `15b324280f4131d2d8ce73db76f8ef105de6e8b0`.
- The 61 API/forensics tests passed, but the API Workers Builds command runs workspace-wide web lint and failed on the same stale apostrophe at `investigation-console.tsx:895` because this build was triggered before lint fix commit `a65503447fcb590c2959cf352ab44c307ceb4be8`.
- This is a stale-build ordering issue, not a failure in the storage regression. A later frontend build for the lint fix is running; newer forensics commits should trigger a fresh API build against current `main`. No deployment from the failed build.

### Fresh Cloudflare staging builds queued against current forensic changes — 2026-12-11

- Cloudflare API build `2292f0af-87be-44a7-bab6-74a8fa08c53a` queued for latest forensics commit `75d44273c7c59d85cc2be1cd7466d6965dbf6e90`.
- Cloudflare web build `856d3a5d-ed91-4fb8-9929-e1c1e85751d9` queued for the same latest commit.
- These newer builds include the lint correction and zero-strength scoring changes, unlike the older API build that failed on stale source. Awaiting build/deploy results.

### Verdict aggregator regression tests exposed expected-value assumptions — 2026-12-11

- GitHub Actions run `48859929647` (run 275) failed in `packages/forensics/src/aggregate.test.ts`: 3 assertions failed, 11 passed. The implementation correctly removed zero-strength evidence from scoring, but one legacy test still expected zero-severity evidence to count as a caution finding; two new assertions expected 81 when the actual weighted strength is `85 × 0.95 × 0.90 = 72.675`, rounded to 73.
- Corrected the legacy zero-severity test to expect `INSUFFICIENT DATA` with null score/zero coverage, and corrected the two weighted-score expectations to 73.
- Test correction commit: `c3e130654c40df4212aa35f35dd86d9e0a4e9100` (`test(forensics): align zero-strength expectations with weighted coverage`). CI and staging builds for this correction are pending.

### Latest corrected aggregator CI and Cloudflare builds queued — 2026-12-11

- GitHub Actions run `48860145567` (run 279) was created for test correction commit `c3e130654c40df4212aa35f35dd86d9e0a4e9100`; currently in progress.
- Cloudflare API build `e81d1fc9-fbf6-4e9d-b96d-b7acc9ba5cf1` and web build `a68e90c3-cfe2-40ca-a176-aea29170db63` were queued for the same source commit. Both include the aggregator fix and corrected tests.
- No new deployment claimed yet.

## 2026-12-11 — Cloudflare CoinGecko secret inventory verified

- Checked Cloudflare's Worker secret-binding inventory directly for `rogue-police-api` (production) and `rogue-police-api-staging` (staging).
- Production `rogue-police-api` has a `secret_text` binding named `COINGECKO_API_KEY`. This confirms the CoinGecko key is already configured on the production API Worker.
- Staging `rogue-police-api-staging` currently has no secret bindings. Therefore staging provider calls remain unconfigured.
- Cloudflare exposes the secret binding name/type but does not return the secret value through the list operation. The production value cannot be read back or copied programmatically; it must be securely re-entered into staging by an authorized operator (Cloudflare dashboard or secure secret-management workflow). Do not paste it into chat, source code, Notion, or GitHub.
- No secret values were accessed, changed, rotated, or logged. No production or staging configuration was mutated during this audit.

## Entry template

For each substantive work session, record:

- **Date / area**
- **Change or decision** — what changed and why
- **Files / schema / API surface** — exact affected areas
- **Validation** — commands or checks and actual results
- **GitHub** — commit SHA(s), workflow run(s)
- **Cloudflare** — build ID, deployment/version ID, Worker and environment, if applicable
- **Issues** — observed failure, impact, and root cause (if established)
- **Resolution** — exact fix and verification (or state that it remains open)
- **Remaining risks / next action**


### Cloudflare build failure diagnosed and test expectations corrected — 2026-12-11

- Inspected Cloudflare build logs for API build `e81d1fc9-fbf6-4e9d-b96d-b7acc9ba5cf1` and web build `a68e90c3-cfe2-40ca-a176-aea29170db63`. Both stopped during `pnpm test`, before lint, typecheck, bundling, or deployment. Both ran commit `c3e130654c40df4212aa35f35dd86d9e0a4e9100` and reported the same three failed assertions (11 passed, 3 failed).
- Root cause was the test expectations, not the runtime implementation: the independent serious-risk case computes `90 × 0.95 × 0.95 = 81.225`, rounded to **81**; the two 85-severity cases compute `85 × 0.95 × 0.90 = 72.675`, rounded to **73**. The preceding correction had inadvertently assigned these expected values to the wrong tests.
- Corrected the three assertions in `packages/forensics/src/aggregate.test.ts`: independent serious-risk score expects 81; the two zero-confidence regression cases expect 73. This preserves the intended assertion that zero-confidence evidence neither dilutes risk nor inflates coverage.
- GitHub commit: `77d3da920137f4f0f1504bec9bd3a5bf889301d0` (`test(forensics): correct weighted aggregator score expectations`).
- Cloudflare confirmed both previous staging deployments remain active at 100% traffic: API version `892a7a42-92ca-4157-8d41-1c77bc4af996`; web version `4a4ba293-158e-4fd5-b056-8ac7ee55b5ad`. The failed builds did not replace either active deployment.
- New CI and Cloudflare builds triggered by the correction are pending verification. No new deployment is claimed.
- Secret configuration clarification: `COINGECKO_API_KEY` belongs on the backend API Worker `rogue-police-api-staging` only. The Next.js frontend Worker `rogue-police-web-staging` must not receive the CoinGecko secret; browser-facing code must call the backend API, which holds the provider credential server-side. A separate session-signing secret may be required on the API Worker when secure session authentication is implemented.


### Corrected aggregator validation and frontend staging deployment — 2026-12-11

- GitHub Actions run `48861318179` (run 283) completed with conclusion `success` for commit `77d3da920137f4f0f1504bec9bd3a5bf889301d0`.
- Cloudflare web build `1fd90eec-87d9-4f5a-ab81-1b5a372c7ac3` completed with `build_outcome: success` for the same commit. Verified forensics tests 14/14 and API tests 61/61 passed; the workspace lint/typecheck and Next.js OpenNext build completed, followed by successful deployment.
- Frontend Worker `rogue-police-web-staging` deployed successfully at `https://rogue-police-web-staging.leprechaunxyz.workers.dev`; active version `480b035e-a264-4646-a348-9b4e24d1447d`, 100% traffic (deployment `00cd2a82-bb63-4d1d-97e4-9ce4fa98c31e`).
- API Cloudflare build `759ce74c-d4d0-457c-bf79-379e95d08210` for the same commit has started; it remains in progress. API deployment is not yet confirmed.
- No production Worker or production D1 changes were made. Runtime end-to-end HTTP checks remain separate from build/deployment validation.


### API staging deployment succeeded after corrected aggregator tests — 2026-12-11

- Cloudflare API build `759ce74c-d4d0-457c-bf79-379e95d08210` completed with `build_outcome: success` for commit `77d3da920137f4f0f1504bec9bd3a5bf889301d0`.
- Verified in build logs: forensics tests 14/14, API tests 61/61, workspace lint and TypeScript checks, Wrangler staging dry-run, and API Worker deployment all passed.
- Cloudflare deployed `rogue-police-api-staging` at `https://rogue-police-api-staging.leprechaunxyz.workers.dev`; active version `4ff48945-edfc-4097-a632-0f354dfbd1e2`, 100% traffic (deployment `10342311-c79e-495f-a3cb-32a5f2c2589b`). D1 binding points to `rogue-police-staging-db` only.
- Frontend remains deployed at version `480b035e-a264-4646-a348-9b4e24d1447d`, 100% traffic. Both staging Workers now run the corrected source commit.
- API deployment logs show only the D1 binding and no `COINGECKO_API_KEY` binding. Staging provider calls remain unconfigured until the user adds that secret to the backend API Worker. The frontend Worker must not receive this credential.
- No production Worker or D1 changes were made. Runtime HTTP and CoinGecko endpoint checks remain pending.


### Staging CoinGecko secret configured — 2026-12-11

- After the operator confirmed completion, queried Cloudflare's secret-binding inventory for backend Worker `rogue-police-api-staging`.
- Verified exactly the expected binding: `COINGECKO_API_KEY`, type `secret_text`. This is metadata-only verification; the secret value was not read, returned, copied, or logged.
- The secret is attached to the API Worker only. No CoinGecko secret was added to `rogue-police-web-staging`.
- This confirms configuration presence, **not** that the credential is valid or that the account plan entitles the project to every required endpoint.
- Runtime verification is still blocked in this session: the container could not resolve the staging Worker hostname (DNS resolution failure), and the web retrieval tool reported the Worker URL inaccessible. No authenticated CoinGecko request was successfully exercised, so provider connectivity, endpoint entitlement, response fields, pagination, historical coverage, and rate limits remain unverified. Do not interpret this as an invalid key.
- Next validation: perform an HTTP smoke test against `/api/v2/health`, then a controlled staging-only token investigation against `/api/v2/investigations/token` using a valid Solana mint. Capture endpoint-level CoinGecko outcomes and coverage metadata. This will write only to `rogue-police-staging-db`; do not run against production.
- No production Worker, production D1, or frontend Worker configuration was changed.

## 2026-12-11 — Staging CoinGecko runtime failure isolated and fixed

- Cloudflare Workers Observability telemetry was used after the public staging hostname could not be reached from the assistant's outbound network. The retained telemetry independently confirms requests reached `rogue-police-api-staging`: `GET /api/v2/health` returned HTTP 200 and `POST /api/v2/investigations/token` returned HTTP 200 (Worker execution outcome `ok`).
- A read-only inspection of `rogue-police-staging-db` showed that the HTTP 200 investigation response was not a successful forensic run: the persisted case was `failed`, with zero evidence and five unavailable provider observations.
- All five CoinGecko observations carried the same runtime error: `Illegal invocation: function called with incorrect this reference`. The cause was `options.fetchImpl ?? fetch` storing the Worker global `fetch` function and later invoking it as `this.fetchImpl(...)`, which supplied the client instance as the receiver. Workers' native fetch requires the global receiver.
- Fixed `apps/api/src/coingecko.ts` to invoke the default implementation as `globalThis.fetch(input, init)`, while preserving injected `fetchImpl` support for tests.
- Added a regression test in `apps/api/src/coingecko.test.ts` that asserts the default Worker fetch is invoked with `globalThis` as its receiver.
- Commits: `9f42c7f250cf3b1c0f8fb43bdc53bd4bdbccf3ff` (implementation); `d7384d2d449c120646d22a9596a5b648d024d1a7` (regression test).
- The fix is committed to `main`; CI and a fresh staging deployment are pending. The earlier failed investigation is retained as evidence of the defect. No production Worker or production D1 database was changed.
- Next verification: CI, staging API build/deploy, then a fresh staging-only health and token investigation. A new successful run must show successful CoinGecko observations and persisted non-failed investigation status before provider access is declared validated.

- Follow-up validation: GitHub Actions CI run `48863757951` (run 289, commit `d7384d2d449c120646d22a9596a5b648d024d1a7`) completed successfully. Unit tests, typecheck, staging API Worker bundle, lint and frontend build all passed; optional deployable-bundle publication steps were skipped by workflow conditions.
- Cloudflare Workers Builds automatically queued both staging builds for the same commit: API build `28fad5d8-5aae-48cf-be8b-5a9b0ed22614`; frontend build `7520f236-ee5b-487b-997d-8ad9fd7c17f5`. At the latest check both remained queued, so no deployment is claimed yet.

- Additional build-system verification: Cloudflare frontend build `8dc60ada-924c-44e2-a99a-97a4a6d506be` for implementation commit `9f42c7f250cf3b1c0f8fb43bdc53bd4bdbccf3ff` completed successfully and deployed `rogue-police-web-staging`, version `43ddf8c5-826e-4be5-bfde-0097ddcf8222`. Its logs show all 14 forensics tests and 61 API tests passed, lint/typecheck passed, Next.js/OpenNext build passed, and deploy command completed.
- The API build auto-triggered for the implementation-only commit `9f42c7f250cf3b1c0f8fb43bdc53bd4bdbccf3ff` was superseded and stopped as `skipped` before initialization. The latest test commit's API build `28fad5d8-5aae-48cf-be8b-5a9b0ed22614` remained queued, so a manual staging API build was also requested for the exact latest commit `d7384d2d449c120646d22a9596a5b648d024d1a7`: `006f9627-2ffc-43f8-be23-27ee91aa994f`. Both API builds were still queued at the latest poll. No API deployment or successful CoinGecko runtime retest is claimed.

## 2026-12-11 — Secure browser-session boundary implemented

- The previous `X-RP-Client` value was generated in browser localStorage and accepted by the API as the actor identity. It was therefore caller-controlled and spoofable; it was not suitable as an isolation boundary for persistent case history.
- Replaced caller-supplied actor IDs with server-issued anonymous browser sessions. The API creates a 256-bit random token, stores only its SHA-256 digest in D1, and sets an `HttpOnly; Secure; SameSite=Lax` cookie. A server-generated actor UUID is bound to the session row. The API resolves every protected v2 history, case, graph and investigation request against the unexpired session row; `X-RP-Client` is no longer trusted.
- The Next.js server proxy now forwards only the session cookie to the API Worker and relays the session bootstrap `Set-Cookie` response. The React client bootstraps the session before health/history requests and no longer writes a client identity into localStorage.
- Added hourly cleanup for expired browser sessions, a dedicated `POST /api/v2/session` bootstrap route, regression coverage for cookie issuance and spoofed-header rejection, and removed the obsolete public staging smoke route that hard-coded a test client identity.
- Added `apps/api/migrations/0003_browser_sessions.sql`; the corresponding `browser_sessions` table and expiry index were applied directly to **rogue-police-staging-db only**. The D1 query confirmed the DDL succeeded. Production D1 was not touched.
- Updated architecture documentation to distinguish anonymous browser isolation from authenticated account identity and corrected stale Wrangler comments about the provisioned staging CoinGecko secret. Vercel is explicitly excluded from the deployment path.
- Key commits: API session implementation `10186db73fce3eea5e8420504ef8da6b38683a30`; proxy `921939db80e3bd5e39eacc56836e2e46496a35b9`; UI `b5b6f1edfc2b849c486cdcbab4d33dbec0e734c6`; migration `72a158656df3610d12b0b52761e5d1262dfb3818`; tests `99d956ac2e60b95f75ebac82471e27bc817f4b9d`; final UI health-ordering fix `3a4fe8c3259871bd7672e09c13b153e77a4e2d30`.
- CI run `48870461933` (run 316) for the latest UI/session changes was still in progress at log time. An earlier run caught three outdated assertions expecting HTTP 400 rather than the new correct HTTP 401; those assertions were corrected. No deployment of the session change is claimed yet.
- Remaining security scope: anonymous sessions isolate browser cases but do not authenticate a real customer account or provide account recovery. Account identity/authentication remains a required pre-public-customer-launch milestone. Session-backed code must pass CI, deploy to staging, and be verified through a real browser session before production consideration.

### Secure-session validation — CI passed; staging builds pending

- GitHub Actions CI run `48870655695` (run 318, commit `b7d883b8ad4b149e6a6ada38517490afae687a38`) completed successfully: all 64 API tests passed, forensics tests passed, TypeScript checks passed, staging Worker bundle passed, lint passed, and the Next.js production build passed.
- Cloudflare automatically queued API staging build `b2ed9e9c-bc74-4d11-baa6-05d117767464` and started frontend staging build `0577c549-21cd-4cbf-b63c-99b340eaf83e` for the same commit. At latest check, API remained queued and frontend remained running. The secure-session code is not yet deployed; do not claim runtime validation until both Worker deployments and a browser-session request are verified.

### Secure-session staging deployment completed — 2026-12-11

- Cloudflare frontend build `0577c549-21cd-4cbf-b63c-99b340eaf83e` completed successfully for commit `b7d883b8ad4b149e6a6ada38517490afae687a38`; `rogue-police-web-staging` is active at version `ef60b94e-9ce0-4de7-8293-2a6c2bfaf1a2` with 100% traffic. The build output includes the new `/api/v2/session` route.
- Cloudflare API build `b2ed9e9c-bc74-4d11-baa6-05d117767464` completed successfully for the same commit; `rogue-police-api-staging` is active at version `aa5757bb-32bd-4fc7-bbdb-df16c3971cf0` with 100% traffic. Build logs confirm 64/64 API tests, 14/14 forensics tests, lint, TypeScript and deploy passed. D1 binding is `rogue-police-staging-db`.
- The `browser_sessions` table and expiry index were already applied to staging D1 before this deployment. No production Worker or production D1 changes occurred.
- No `/api/v2/session` request has yet appeared in post-deployment observability, so the deployed browser cookie round-trip is not yet runtime-verified. Deployment success is not being conflated with end-to-end browser verification.
- Expanded `README.md` with setup, routes, architecture, data limits and staging operations (commit `1cbb7f62b54931dd422ed33f4c2ec0f508411746`). Updated `docs/coingecko-capabilities.md` with the live staging result: token and info endpoints complete; pools, top-holder sample and trade pagination partial; wallet endpoint family still awaits its own live staging audit (commit `09f99a84e31646b8e7744d124728c6e024a9001a`).

### Automated staging runtime smoke — session boundary verified, persistence defect exposed

- Added a GitHub Actions staging smoke workflow and Node runner. It calls the public staging Worker from GitHub-hosted infrastructure, so it verifies the deployed runtime rather than only unit tests.
- Smoke run `48871871060` (run 3, commit `6bba0e2124f8fc28261f9b04c3360e1a3acb2c12`) confirmed `GET /api/v2/health` returned HTTP 200 with D1 reachable and CoinGecko configured. Two independent `POST /api/v2/session` calls returned valid HttpOnly session cookies. Session-scoped history and cross-session isolation checks passed.
- The same run found a shared runtime failure: both the Wrapped SOL token investigation and a sampled wallet investigation returned HTTP 500 (`INVESTIGATION_FAILED` / `WALLET_INVESTIGATION_FAILED`) before any case was persisted. D1 case history confirms no new case was created by those failed requests. This is not a CoinGecko entitlement conclusion; it is a common investigation/persistence failure that must be diagnosed first.
- Added secret-redacted error logging to the API token/wallet catch paths (commit `cb3fb9de9f8c17a9697e783c755d11532338983e`). The API staging build for that change was still running at log time; once deployed, repeat the same smoke run to capture the sanitized failure message. No production resources were touched.

### High-activity investigation persistence failure diagnosed and corrected

- Post-deployment Cloudflare telemetry exposed the exact exception: `Observation payload exceeds the 262144-byte storage limit.` It occurred before persistence in both high-activity token and wallet investigations; the earlier low-activity token case had fit below the limit. This explains the common HTTP 500 without implicating the CoinGecko credential.
- Increased the guarded raw observation envelope from 256 KiB to 1 MiB; the guard remains fail-closed and does not truncate source evidence.
- Reduced bounded collection sizes to fit the storage envelope: token trades 25/page (maximum 5 cursor pages), wallet trades/transfers 25/page (maximum 5 cursor pages), and wallet PnL 50/page (maximum 5 pages). Pagination and completeness metadata continue to report bounded/incomplete samples explicitly.
- Added regression coverage for the 1 MiB storage boundary and updated wallet pagination tests. CI run 335 exposed one stale PnL fixture expectation (the fixture contained 51 records after reducing page size); corrected the fixture to a 51-record two-page sample in commit `0fdeee46dca5146f54d1718892a9c0f8794d0871`.
- Commits: token page bound `00e0b16236d479fdea0adbbb8146dc0351d2424d`; wallet page bounds `c5a0c0481e31f442e1e7322de4ce2d169e149cb3`; 1 MiB observation guard `02f6fea572312a0cd41e264db1c7473c7d40e408`; updated tests `9912d4d03bce78bb33c94042b08bfd3b6711e491`, `966251058eb7f5bc6f98cabcd84079b455103837`, `0fdeee46dca5146f54d1718892a9c0f8794d0871`; capability documentation `7edc42f3043b81374c8af385f59783c5f302fad7`.
- CI run 336 was queued/in progress at log time. Staging redeployment and repeat runtime smoke are pending. Production Worker and D1 remain untouched.

### Storage-boundary fix CI passed — staging rebuilds queued

- GitHub Actions CI run `48872841494` (run 339, commit `f7e8a3c34476b09d93ffc6588ecdd70902bb9609`) completed successfully: 64 API tests, 14 forensics tests, workspace TypeScript, staging Worker bundle, lint and Next.js production build passed. Deployable-bundle publication/snapshot steps were skipped by workflow conditions.
- The final test correction changed the bounded PnL fixture's token-count assertion from 301 to the actual 51 returned records for its 50+1 two-page fixture (commit `f7e8a3c34476b09d93ffc6588ecdd70902bb9609`).
- Cloudflare queued API staging build `1280746a-0513-4a57-8914-3b52e8de0bc2` and frontend staging build `e6c5d513-eceb-43d5-80be-3f372961789b` for the same commit. Both are queued states; no deployment is claimed yet.
- Next: allow staging builds to deploy, then rerun the automated smoke to validate high-activity token and wallet persistence under the new 1 MiB observation bound. Production remains untouched.

### Frontend wallet proxy route gap found and fixed

- Review of the actual React console request paths found that the UI calls `POST /api/v2/investigations/wallet`, but the Next.js API route tree did not contain a corresponding proxy handler. The backend Worker route existed, which is why direct API smoke tests did not catch the frontend integration gap.
- Added `apps/web/src/app/api/v2/investigations/wallet/route.ts`, forwarding POST requests through `proxyWorker` with the secure session requirement. Commit `0f671528d224f8efd16c5f7f27497dce6f35e1e4`.
- This closes the missing frontend-to-API route, but it is not yet deployed or runtime-verified. The current staging frontend remains on the previous version until the next build completes.

### Storage-boundary API deployed; frontend wallet proxy build pending

- GitHub Actions run `48872841494` (run 339, commit `f7e8a3c34476b09d93ffc6588ecdd70902bb9609`) passed all CI gates, and Cloudflare API build `1280746a-0513-4a57-8914-3b52e8de0bc2` completed successfully. `rogue-police-api-staging` is active at version `63dbe6cb-e0e9-4a85-b803-47def4d53c14` (100% traffic); logs confirm 64/64 API tests and the updated storage/page bounds deployed to staging D1.
- Cloudflare frontend build `e6c5d513-eceb-43d5-80be-3f372961789b` for commit `f7e8a3c34476b09d93ffc6588ecdd70902bb9609` completed successfully, but it predates the wallet proxy route fix.
- New wallet proxy route commit `0f671528d224f8efd16c5f7f27497dce6f35e1e4` passed GitHub CI run `48873355988` (run 341). Cloudflare frontend build `ce6d0807-4a97-4502-93ac-096ce293321b` was queued for that commit at the latest check; deployment remains pending.
- Next: deploy the updated frontend, then run the staging smoke through the actual Next.js web proxy (not only direct API) to verify page load, session cookie forwarding, token/wallet routes, case history, graph and cross-session isolation.


### Staging end-to-end smoke passed; source completeness gaps quantified — 2026-12-11

- The updated Next.js staging frontend is now deployed. Cloudflare's active frontend deployment is version `9a3eaab6-2825-4b95-8ac0-a130a744342f` at 100% traffic; the API staging Worker remains active at version `63dbe6cb-e0e9-4a85-b803-47def4d53c14` at 100% traffic. These are staging resources only.
- GitHub Actions staging runtime smoke run `48873896100` (run 6, commit `9295eb2a7d3f945534daf02d40bc876f7c3104a1`) completed successfully. It exercised the deployed web page, health through the Next.js proxy, server-issued HttpOnly session bootstrap, token and wallet POST routes, saved-case reopening, history, token history, wallet graph, and cross-session isolation.
- Smoke result: web HTTP 200; health HTTP 200 with D1 reachable and CoinGecko configured; token investigation HTTP 200, persisted as `partial` with `CAUTION`, two complete source observations, three incomplete/bounded observations, no unavailable endpoints, and five persisted observations; wallet investigation HTTP 200, persisted as `partial`, all four CoinGecko endpoint families returned successfully; session isolation passed.
- Read-only D1 inspection confirms the wallet's 30-day trade and transfer collectors each reached the five-page ceiling (125 records each) while a continuation cursor remained. PnL reached the five-page ceiling (250 of 6,895 declared token records). Balance response completeness remains `unknown`. Therefore endpoint success coverage of 4/4 must not be described as complete wallet-history coverage; the wallet assessment correctly remains `INSUFFICIENT DATA`.
- The smoke confirms the Next.js wallet proxy route is deployed and works; the earlier log entry saying deployment was pending is superseded by this entry.
- CI run `48873896294` (run 345, same commit) completed successfully. No production Worker, production D1, or Vercel resource was changed.
- Remaining work: inspect and improve token source pagination/holder/pool completeness; verify the actual wallet balance schema and timestamp variants; improve wallet behavioural evidence only where defensible, keeping an insufficient-data verdict until calibrated; continue UI clarity around endpoint success versus dataset completeness and finish adversarial/integration tests.

### Full Next.js-to-Worker staging smoke passed — wallet provider access confirmed

- Staging smoke workflow run `48873896100` (run 6, commit `9295eb2a7d3f945534daf02d40bc876f7c3104a1`) completed successfully through the actual web origin, not direct API calls.
- Verified: homepage HTTP 200; proxied API health HTTP 200; D1 reachable; CoinGecko secret configured; HttpOnly session cookie issued through the Next.js proxy; token investigation persisted; token history returned the saved case; wallet investigation persisted through the newly added frontend proxy route; wallet graph endpoint returned a valid response; second session could not read first session's history.
- Token sample (Wrapped SOL): status partial; 2 complete source endpoints and 3 partial endpoints; 5 observations persisted. It returned `CAUTION`, but the persisted findings showed the two authority flags were created because CoinGecko returned the literal sentinel string `"no"`, which the old parser incorrectly treated as an active address. This false positive is now fixed in API commit `775e583a0102ddc553f0034c5b520c340e53f075`, with regression tests in `c2bd77abc23479e45e9c8db35d0eb839bccea966`. A fresh deployed run must verify the corrected verdict before calling the methodology fix complete.
- Wallet sample: status partial, all 4 CoinGecko source families succeeded, provider coverage 1.0. The sample persisted 125 trades, 125 transfers and 250 PnL token records across bounded five-page collection; 6,895 PnL records were reported by the provider, so the captured sample remains partial. Balance payload returned but completeness metadata is unknown. This confirms staging wallet endpoint access; it does not mean full 30-day or complete history.
- Token history returned one case. The graph endpoint response was valid but the smoke's chosen wallet address was not a trader in this particular token case, so graph connection count was zero; adjust the smoke to select a related wallet from the current case before asserting graph edges.
- Overall: the website, session proxy, token persistence, wallet persistence, history and session isolation all passed in staging. Methodology false-positive correction and graph-edge assertion remain to be re-verified. Production untouched.

### CoinGecko authority false-positive correction

- Live CoinGecko token-info payload for Wrapped SOL explicitly returned `mint_authority: "no"` and `freeze_authority: "no"`. The previous parser treated any non-empty string except `unknown` as an active address, creating two unsupported risk findings and a false `CAUTION` verdict.
- Updated authority normalization: `null`, `false`, and string sentinels `no`, `none`, `null`, `false`, `0` are interpreted as absent/revoked; missing, empty and `unknown` remain unresolved; only concrete non-sentinel strings are treated as active addresses.
- Added regression tests for both provider `no` sentinels and concrete active authority addresses. The first test attempt referenced a nonexistent `result.findings` property; the API returns evidence entries, so tests were corrected to assert `result.evidence` in commit `b356af28a3c5fd7db5f59444ea29712457787fbf`.
- Updated methodology documentation with CoinGecko sentinel semantics (commit `a1b1adffcc84d9c7c131d97c13b6eaf8a3d52c3b`). CI run 356 was in progress at log time. Staging redeploy and a fresh Wrapped SOL run are pending to verify the corrected verdict.
- The staging smoke's graph endpoint returned a valid empty graph because its chosen wallet was not connected to the current Wrapped SOL case. Next smoke revision will select a related wallet address from the case's own evidence before asserting graph connections.


### Wallet-balance pagination implemented; CI validation in progress — 2026-12-11

- Live staging D1 payload inspection confirmed that CoinGecko's Solana wallet-balance response nests `total_holdings` and `balances[]` under `data.attributes`. The existing collector made one request without `page`/`per_page`, so a multi-page portfolio could be silently undercounted.
- Added page/per-page parameters to `CoinGeckoClient.getWalletBalances`, with safe client-side bounds (1–100) and a collector ceiling of 25 records/page × 5 pages to respect the 1 MiB observation payload guard.
- The collector now follows page numbers until the provider-declared `total_holdings` is reached or the five-page ceiling is reached. It persists returned counts, page count, declared total, completeness and truncation metadata; it does not call a page-limited sample complete.
- Added API-client query parameter tests and wallet-service regression tests covering a 26-holding, two-page response. Updated the React wallet case view to display balance snapshot page/count/completeness separately from endpoint response coverage.
- Commits: API client `ce0abf168153871aa9758f2cf386871ef5f76371`; wallet collector `5e1f11048397cff85aeff36c38cf3df35aa72cd7`; wallet collector tests `1fb93a37e620e880f36199e4c8504bc8a2108d61`; API client tests `9e6387b208913b9a2c4f5b871ca964e86ffc365b`; corrected stale authority assertion `4018dbe587618e641b7882b08d5bd105c5d3cf11`; UI coverage `6c393a44d1130e1317f4c8f20b36b1e5486efcc1`.
- GitHub CI runs for the successive commits were queued/in progress at log time. One earlier run failed on an unrelated stale test assertion that still referenced the removed `result.findings` field; the test now reads the current `result.evidence` report. No staging API deployment is claimed for this new pagination change yet.
- Next: obtain a clean CI run, deploy API and frontend to staging, rerun the wallet smoke, and verify the real provider's page-2 response and persisted balance completeness. Production remains untouched.


### Wallet pagination smoke correctly caught stale API staging deployment — 2026-12-11

- The frontend build for commit `87879dd4f02b45efc6c838f3650da0e709c6f765` completed successfully and deployed `rogue-police-web-staging` version `1ce3ffc3-559d-4a19-96e7-8f9540e44c0c` (100% traffic).
- CI run `48874567339` (run 363) passed for the complete code/documentation chain; CI run `48874984084` (run 364) is validating the expanded smoke script.
- Expanded smoke run `48874983893` (run 7, commit `951573080cf9b5e7fae2cbf6db92bab70438c2c0`) correctly failed its new balance-pagination assertion: staging API still returned the pre-pagination wallet result (no `balancePages`, `balanceRecords`, or `balancePaginationComplete`). All prior health, token, wallet endpoint, history, graph and session-isolation checks passed. This is a stale API deployment, not a provider outage.
- Cloudflare API build for the API code commit `87879dd4f02b45efc6c838f3650da0e709c6f765` remained queued longer than the frontend build. A manual build was also queued as `6bb81442-0c98-496b-9006-042417a12d90`; the original push build is `ead57fa3-bc8d-4a6a-95ee-2a754d62001f`. Neither is claimed deployed yet.
- Next: wait for one API build to complete, verify the active Worker version, rerun smoke v7, and inspect persisted balance pages/counts/completeness. Production Worker/D1 and Vercel remain untouched.


### Wallet balance pagination deployed and end-to-end verified — 2026-12-11

- API staging build `ead57fa3-bc8d-4a6a-95ee-2a754d62001f` completed successfully for commit `87879dd4f02b45efc6c838f3650da0e709c6f765`: 68 API tests passed, lint/typecheck passed, and the Worker dry-run showed `env.DB` bound to `rogue-police-staging-db`. Deploy command succeeded.
- Active staging API Worker version: `516a84d9-bfd5-41b5-a128-605c0fcf8684` (100% traffic). Active staging frontend version: `1ce3ffc3-559d-4a19-96e7-8f9540e44c0c` (100% traffic).
- Reran staging smoke run `48874983893` (run 7, attempt 2, commit `951573080cf9b5e7fae2cbf6db92bab70438c2c0`): success. Web and health HTTP 200; D1 reachable; CoinGecko configured; token and wallet investigations persisted; session isolation passed; token history and wallet graph routes responded.
- Live wallet response now includes balance pagination metadata: one page, one returned holding, provider-declared total one, `balancePaginationComplete=true`, and no truncation. Read-only D1 confirms the balance observation is marked `complete` and the wallet case remains `INSUFFICIENT DATA` (no calibrated wallet risk verdict). This verifies the live first-page and declared-total path; the two-page path is covered by automated regression tests, not by this particular wallet's live data.
- Token smoke case remains `partial` / `INSUFFICIENT DATA` despite 0.783 evidence coverage because the available observations do not support a defensible score. No false healthy verdict is emitted.
- The previous smoke failure was caused by the API staging Worker lagging behind the frontend deployment. That mismatch is resolved and the rerun passed. Production Worker/D1 and Vercel remain untouched.
- Next: inspect token holder/pool/trade pagination completeness in more depth, improve wallet PnL sample coverage and its UI wording, and continue end-to-end evidence/verdict validation before considering production readiness.


### Staging readiness review — secure-session deployment and schema audit — 2026-12-11

- Re-queried the Cloudflare deployment history for `rogue-police-api-staging`. The latest 100%-traffic version is `63dbe6cb-e0e9-4a85-b803-47def4d53c14` (deployment `200c51db-8a18-462e-a907-468dfae1d516`, 2026-12-11T20:53:34Z). This is the currently active API version; no new deployment was made during this review.
- Read-only staging D1 schema audit confirms the expected application tables are present, including `browser_sessions`, `investigations`, `observations`, `evidence`, `findings`, `evidence_links`, `investigation_snapshots`, and `audit_events`. The database queried was `rogue-police-staging-db` only.
- The deployed API code uses a cryptographically random browser token, stores only its SHA-256 hash in D1, and resolves actor identity from the HttpOnly cookie-backed session row. The caller-controlled `X-RP-Client` header is not used as the actor identity in the current source.
- Important qualification: this review confirms deployment metadata, schema presence and source-level session implementation. It does not by itself prove a fresh browser cookie round-trip or complete customer authentication; those remain separate runtime/product acceptance checks.
- No files, D1 rows, secrets, production Workers or production databases were changed during this audit. No tests or builds were run in this review, so no new CI/deployment success is claimed.
- Next engineering focus: validate the latest full web-to-Worker smoke result, inspect evidence/finding generation and wallet behavioural assessment, then close remaining forensic and UI gaps with regression tests. Continue dual-writing progress and outcomes to this log and Notion Project HQ.


### Token pool pagination and bounded top-holder coverage implemented — 2026-12-11

- Live D1 inspection of the latest token smoke case found that the pool collector persisted only page 1 (20 pools), while token trades reached the five-page cap and the holder endpoint returned a bounded 40-holder sample. The previous pool observation was therefore marked partial even when more pages could be collected.
- Added a page collector for CoinGecko top pools: 20 records/page, up to 10 pages, stop when a short page proves the returned set is complete, otherwise mark the set partial at the page ceiling or on a later-page error. All retrieved pool pages are retained in the case observation and their reserves feed the pool-level fallback calculation.
- Added explicit holder-sample metadata using the provider's total holder count and the Solana top-holder cap of 40. The observation is complete only when the returned sample covers the entire provider-reported holder set; otherwise it is labelled as a bounded top-holder sample, not a full holder ledger.
- Persisted provider pagination/sample metrics in the case snapshot and added them to the UI, including the distinction between pool-page completeness and top-holder sample coverage.
- Added regression tests for multi-page pool collection, the ten-page ceiling, and holder-sample metadata. CI run `48875940491` (run 370, commit `ddb3f08c165d0c3c0105dbd44a1d217e25462d97`) passed: 70 API tests, TypeScript checks, lint and frontend build. The prior run on the API-only commit failed solely because the UI type did not yet expose the new provider fields; corrected in the follow-up commit and verified.
- Cloudflare staging API build `4b7226ca-effa-4cf0-9bc3-2aae8a2fe34d` and frontend build `01888c4e-7fcf-4b40-9fe8-cb361374d79c` are queued. No deployment or live verification is claimed yet.
- Next: verify both staging builds, run token smoke, inspect all persisted pool pages and holder sample counts, and ensure the UI clearly labels the holder sample and trade-window uncertainty. Production remains untouched.


### Historical holder trend integrated into token investigations — 2026-12-11

- Integrated the existing CoinGecko `holders_chart` client method as a sixth token-investigation observation, requesting `days=30`.
- Parses CoinGecko's `data.attributes.token_holders_list` tuples, sorts by timestamp, and reports the first/last holder count, absolute delta, percentage change, point count and date range.
- A 30-day chart is marked complete only when at least 30 valid daily points are returned. Shorter charts are retained as partial (the token may be newer; full 30-day history is not asserted). Empty valid arrays are unknown; malformed responses are unavailable.
- The trend is descriptive only and does not currently add risk findings or score weight because CoinGecko documents this endpoint as beta. Analyst-tier access is required; plan restriction is surfaced as an unavailable source, not fabricated data.
- Persisted the holder trend in the investigation snapshot and exposed it in the React token case view. The smoke script now asserts the provider fields and persisted observation metadata.
- CI run `48877272198` (run 377, commit `b1732852cad94a3b6229099eb9c3ced3a0a158de`) passed: 71 API tests, lint, typecheck, staging Worker bundle and frontend build.
- Cloudflare staging API build `839855e5-beea-42bc-b28d-184dc86dcecf` is queued; frontend build `490ec88e-a393-4b17-b0dc-b645dc9ed6a5` is running. The earlier build on commit `cbeaf980` failed because it preceded the API return/persistence fix; that omission is fixed and covered by the passing CI run. No new deployment claimed yet.
- Official provider reference: [Historical Token Holders Chart by Token Address](https://docs.coingecko.com/reference/token-holders-chart-token-address). CoinGecko marks the chart beta and defines `days=30` as daily intervals; its holder-data guide states Analyst tier or above is required.
- Next: complete staging builds, rerun smoke v9, verify persisted 30-day points and ensure no risk verdict is driven by beta trend data.


### Staging smoke assertion correction — unavailable holder-chart metadata — 2026-12-11

- Latest staging smoke run `48877599943` (run 10, commit `c39d04551c225d1bb9219591cca8cdff1e40b0a0`) failed after the live requests completed. The failure was in the smoke script's metadata assertion, not a Worker HTTP failure: the CoinGecko holder-chart request was unavailable, correctly yielding zero points and `holderHistoryComplete: null`, but the assertion incorrectly required a boolean.
- The same run confirms staging web and health HTTP 200, D1 reachable, CoinGecko configured, wallet investigation persisted with all four endpoint families successful, one balance page complete, and browser-session isolation passed.
- Token investigation persisted as partial / `INSUFFICIENT DATA`, with 2 successful and 3 incomplete endpoint families. Pool collection reached its ten-page ceiling (200 records) and correctly reported truncation; top-holder data was a bounded sample (40 of provider-declared 3,921,601), not a complete holder ledger. These are source coverage limitations and remain visible, not silently treated as complete.
- Corrected `scripts/staging-smoke.mjs` to accept a null holder-history completeness value only when zero points were returned and the persisted holder-chart observation is explicitly unavailable. A present chart with a boolean completeness value is still checked against persisted metadata.
- Smoke assertion correction commit: `a6ec5ac51e5c44ff045441594c5c31b2784a887a`. The follow-up smoke run and its outcome are pending; no pass is claimed yet.
- Wallet behavioural risk assessment intentionally remains `INSUFFICIENT DATA`: the service currently produces descriptive behavioural metrics / DNA but calls `assessFindings([])` and persists no wallet findings. Do not convert raw sell/buy ratios, PnL or counterparty counts into risk findings without a validated methodology and tests. Numeric timestamp parsing is also a small robustness gap: active-day counting currently accepts only string `block_timestamp` values.
- No production Worker/D1 changes and no Vercel usage.


### Staging smoke v10 passed after API deployment — 2026-12-11

- Reran staging smoke run `48877599943` (run 10, attempt 2) after the latest API deployment became active. The rerun passed end to end.
- Verified staging web and health HTTP 200, D1 reachable, CoinGecko configured, token and wallet investigations persisted, token history, wallet graph route response shape, and browser-session isolation.
- The live token case remained appropriately partial / `INSUFFICIENT DATA`: coverage 0.333, 2 successful and 4 incomplete source families. Pool pagination reached its configured ceiling (10 pages / 200 records) and is explicitly truncated. Top-holder sample is 40 against provider-declared 3,921,601 and is explicitly incomplete. Holder chart returned 27 points for a requested 30 days and is explicitly partial; observed change is descriptive only.
- Wallet case returned all four source families successfully; first balance page covered the provider-declared single holding and was complete. Wallet verdict remains `INSUFFICIENT DATA`; no wallet behavioural risk rules are enabled.
- Follow-up smoke run `48877752544` attempt 1 raced the API deployment: its requests began before the API deployment completed, so it observed the prior response shape and failed the holder-history assertion. Cloudflare now reports API staging version `7ef6007e-79c3-495d-88d7-4c67f7104baf` at 100% traffic. Attempt 2 has been queued and is pending; no result claimed yet.
- CI for commit `a6ec5ac51e5c44ff045441594c5c31b2784a887a` passed. No production resources or Vercel were touched.


### Staging smoke v11 passed after deployment-race rerun — 2026-12-11

- Staging smoke run `48877752544` (run 11, attempt 2) passed. CI run `48877806498` also passed for the concurrent documentation update.
- Live output confirms web/health HTTP 200, D1 reachable, CoinGecko configured, token and wallet cases persisted, six token observations, token history, wallet graph endpoint response shape, and session isolation.
- Token evidence remains deliberately conservative: partial / `INSUFFICIENT DATA`, 0.333 coverage, 2 successful and 4 incomplete source families. Pool capture hit 10 pages / 200 records and remains truncated; top holders are 40 of 3,921,601; holder history is 27/30 points and partial. None of these incomplete datasets supports a healthy verdict.
- Wallet capture succeeded across four endpoint families; the tested wallet had one fully covered balance holding. Wallet verdict remains `INSUFFICIENT DATA` pending calibrated behavioural findings. Graph endpoint returned a valid response but zero connections for the selected test wallet; this smoke assertion verifies endpoint shape, not a non-empty relationship traversal.
- The earlier failed attempts were timing/assertion issues: run 10 attempt 1 used an overly strict null-holder-chart assertion; run 11 attempt 1 began before the API deployment completed. The corrected assertion and post-deployment reruns now pass.
- Current staging API version remains `7ef6007e-79c3-495d-88d7-4c67f7104baf` at 100% traffic. Production Worker/D1 and Vercel remain untouched.


### Holder-trend beta guard and full staging verification — 2026-12-11

- Added a source-consistency check comparing the latest historical chart point with CoinGecko's current token-info holder count. The report marks the latest point as matching only when the absolute difference is <=1%; it is a data-quality annotation, not a risk score.
- Updated the React UI to label the holder chart **beta / not scored**, show the 30-day point count and observed change, and indicate whether the latest chart point aligns with current token-info count. The methodology caveat also explicitly excludes beta holder trend from verdict scoring.
- Active staging API version `d4f8a54b-8124-4f57-9f83-3fd2f5fbc6b5` (100% traffic); active staging frontend version `c42ad4c8-9dc6-46e9-9121-d0b22d35e7ad` (100% traffic).
- CI run `48878421288` (run 386, commit `8193ccb840dd1dc2149b09d3b6dad1799067cbf1`) passed. Staging smoke run `48878421207` (run 13, attempt 2, same commit) passed.
- Live smoke observations: 27 valid daily holder-chart points for the requested 30 days; observed first-to-last change `-5,045,100` (`-56.286%`). The latest point matches the current token-info holder count within the 1% check. Because the endpoint is beta and the 30-day series has only 27 valid points, this movement is displayed as descriptive/unverified and does not affect the verdict.
- Live token case remains `partial` / `INSUFFICIENT DATA`: 2 of 6 source observations complete, 4 incomplete, none unavailable. The pool collector returned 200 records across 10 pages and reports more may remain; the top-holder endpoint returned 40 of 3,921,601 holders; trade pagination remains bounded. The wallet smoke case has 4/4 successful sources and a complete one-page balance snapshot, but remains `INSUFFICIENT DATA` because wallet risk rules are not calibrated.
- The first smoke attempt raced the API deployment and saw the previous response shape; rerunning after the active API version changed passed. Production Worker/D1 and Vercel remain untouched.
- Next: improve token trade pagination coverage without exceeding the D1 observation-size guard; audit the provider's remaining pool/trade limits and wallet PnL sample representation; continue calibrating wallet evidence before enabling risk scoring.


### Trade sample time-span visibility and adaptive D1 payload budget — 2026-12-11

- The live 375-record token-trade sample spanned only one second for Wrapped SOL. The report now exposes the actual sampled timestamp range/span so a `trading_period=30d` request cannot be mistaken for 30 days of retrieved history.
- Expanded the cursor collector to 75 records/page and up to 10 pages, with a 900,000-byte observation payload budget. If the next raw page would exceed the budget, it is not persisted; the cursor remains resumable and the observation is marked partial. Regression test verifies the byte-budget stop.
- Live staging now retrieves 750 trade records across 10 pages, with a 5-second sampled span. The persisted D1 observation is 783,842 bytes, below the 900,000-byte budget and the 1 MiB storage guard; cursor remains, so the 30-day window is still unverified.
- Added `sampleStart`, `sampleEnd`, `sampleSpanSeconds`, `payloadBytes`, `sizeLimitReached`, and `returnedRecordCount` to pagination metadata and snapshot provider coverage. UI shows record count, page count, sampled span, byte-budget status, and the unverified 30-day window.
- CI run `48880392714` (run 395, commit `7fe2d146d6f64192134d8770832aee5534e9950b`) passed: 72 API tests, lint, typecheck, Worker bundle and frontend build.
- Staging API build `71b3f05c-d401-440c-9370-f335ab9431c5` deployed API version `ebb4ed7f-580d-4870-af51-875560894471`; frontend build `2a405687-6b75-4485-861a-6409450ebcfa` deployed web version `d98862bd-ae31-45e1-ad23-466b5147d891`. Both are at 100% staging traffic.
- Staging smoke run `48880095147` (run 16, attempt 2) passed, including persisted pagination metadata and session isolation. Token case remains `partial` / `INSUFFICIENT DATA`: 2/6 source observations complete, 4 incomplete, none unavailable. Pools remain capped at 200; top holders are 40 of 3,921,623; holder chart is 27/30 beta points and excluded from scoring.
- The wallet smoke case has four successful sources and a complete one-page balance snapshot, but still returns `INSUFFICIENT DATA` because wallet risk methodology is not calibrated.
- Production Worker/D1 and Vercel remain untouched.
- Next: inspect CoinGecko's daily pool OHLCV capability for a true 30-day aggregate time series; continue wallet PnL sample coverage and evidence calibration.


### Wallet evidence pagination expansion and timestamp normalization — 2026-12-11

- Increased the bounded wallet trades/transfers cursor walk from five to ten pages per endpoint (25 records/page; up to 250 per endpoint) while preserving the explicit 30-day window and partial status when a cursor remains.
- Increased CoinGecko wallet PnL page size to 300 (documented provider maximum) and retained a five-page cap (up to 1,500 token-stat rows). The provider-declared `total_tokens` is surfaced as `pnlTotalRecords`; sampled rows and truncation are separately exposed in API/UI so a 6,895-token provider result is not presented as complete when only 1,500 rows are sampled.
- Fixed PnL pagination to continue when a provider page contains fewer than the requested page size but the declared total has not yet been reached. Empty pages still stop safely; page cap still marks the sample partial.
- Added Unix-seconds / Unix-milliseconds / ISO timestamp normalization for active trade-day calculations; regression test covers numeric timestamps.
- Bumped wallet methodology version to `rp-wallet-observation-v6`, documented page bounds and PnL coverage limitations, and updated the wallet coverage UI to show sampled vs provider-declared PnL rows.
- CI run `48881460761` (run 401, commit `43e34aa80ba1272850a898017751498645f83dba`) passed all tests, lint, typecheck, and frontend build.
- Cloudflare staging API and frontend builds were queued for commit `43e34aa80ba1272850a898017751498645f83dba`; deployment verification is pending. Production Worker/D1 and Vercel remain untouched.
- Official CoinGecko wallet PnL method note: PnL covers supported GeckoTerminal DEX tokens; native SOL is excluded and provider current token balances can differ from onchain balances. API pagination reference reports `per_page` valid values 1–300. References: https://support.coingecko.com/articles/5738866888-methodology-for-wallet-pnl and https://skmtc.dev/coingecko/apis/coingecko-api/docs/onchain/wallets/%3Aaddress/pnl/get


### 30-day daily OHLCV intelligence and wallet pagination hardening — 2026-12-11

- Added 30-day daily OHLCV capture to token investigations. The service requests token OHLCV first and falls back to the first pool returned by CoinGecko when token-level OHLCV is unavailable; it reports source, candle count, observed date span, total/average/maximum volume, zero-volume days, close-to-close price change, and completeness. These metrics remain descriptive and are not used as a standalone risk verdict.
- Exposed `marketHistory` on the token investigation API response as well as in persisted snapshots. Fixed historical-case hydration so the React console restores OHLCV details from the saved report. The UI avoids presenting missing or partial candle history as complete.
- Hardened wallet balances and PnL pagination to continue when a provider page is shorter than the requested page size but the provider-declared total has not yet been reached. Empty pages stop safely; page caps remain explicit.
- Added regression coverage for short balance pages, numeric timestamps, 1,500-row PnL samples against a larger provider-declared total, OHLCV fallback, and the provider error constructor. Corrected the OHLCV test's daily aggregate expectation.
- CI run `48882590837` (run 411, commit `3b8b5e321be88d9aca3b1620c77a1ad6a9a020ee`) passed: 76 API tests, lint, typecheck, staging bundle and frontend build.
- Cloudflare staging API build `8b227c48-ed82-47a5-a5dc-357774f0dd28` was queued for commit `3b8b5e321be88d9aca3b1620c77a1ad6a9a020ee`; deployment verification is pending. Frontend staging build will follow the API build. Production Worker/D1 and Vercel remain untouched.
- Known limitation: wallet PnL reports an all-token provider total but the stored per-token detail is capped at 1,500 rows; positive/negative token counts and PnL win-rate must be interpreted as sample-level, not lifetime-complete.


### OHLCV empty-response fallback and deployment hardening — 2026-12-11

- Found an edge case in the new 30-day OHLCV collector: a successful token-level response containing an empty candle list did not invoke the pool fallback (the fallback only ran on thrown errors). Changed empty/invalid candle samples to trigger the same bounded fallback to the first returned pool.
- Added a regression test verifying empty token OHLCV uses the pool endpoint and returns a complete daily sample when available.
- CI run `48883295892` (run 416, commit `8a996503258439e3aab5ea1be6c4e30b008ddf3e`) passed. Staging API build `a16d9ace-43dd-444e-b2b4-411c7650c0b3` is queued for this final API fix; deployment verification is pending.
- Staging frontend version `b3446107-7a1b-4af6-9227-b8ed691ff5e6` is deployed at 100% traffic with historical OHLCV hydration and sample-level PnL labels. API version `d708ecd3-29e1-4cb4-aff5-a901af99410a` is currently active until the queued fix deploys.
- Production Worker/D1 and Vercel remain untouched.


### Live staging verification of OHLCV, wallet PnL and session isolation — 2026-12-11

- Active staging API version `595521d4-3312-448b-a54e-3343297023b4` and frontend version `0b97559a-8d5d-4744-af04-923abfe9d222`, both at 100% traffic.
- Staging smoke run `48884110186` (run 19, commit `96cefdef94a2d183a3d79e2200ca788054a52b32`) passed. Health and web returned HTTP 200; token and wallet cases persisted; same-session history reopening and cross-session isolation passed.
- Token case correctly remained `partial` / `INSUFFICIENT DATA`: 2/7 complete observations, 5 incomplete, none unavailable. Pool sample 200 records/10 pages (more remain); top-holder sample 40 of 3,921,693; holder chart 27/30 beta points; token trades 750 records/10 pages with a 4-second sampled span and 785,027-byte observation; requested 30-day trade window remains unverified.
- Daily OHLCV endpoint is now live and persisted, but returned only 3 daily candles for the wrapped-SOL smoke token (Dec 9–11), so the chart is explicitly partial, not a 30-day series. Added a follow-up implementation to compare the token-level series against the first returned pool's OHLCV and select the more complete sample; this is undergoing CI/staging deployment.
- Wallet case: 4/4 CoinGecko sources responded; 250 trades and 250 transfers across ten pages each; PnL returned 1,500 per-token rows of a provider-declared 6,895; PnL sample is correctly marked truncated/partial. One-page balance snapshot complete. Wallet verdict remains `INSUFFICIENT DATA` pending calibrated behavioural rules.
- Smoke run `48884084985` (run 18) also passed the base web/API/ownership checks. The enhanced run 19 additionally verified persisted wallet trade/transfer/PnL pagination metadata.
- Latest pool-vs-token OHLCV comparison change: CI run `48884372916` (run 421, commit `b3e2d5a4f6023c73663efc78a819c4ed539ad861`) passed; staging API build is queued.
- Production Worker/D1 and Vercel remain untouched.


### Wallet PnL D1 payload-size verification — 2026-12-11

- Read-only staging D1 verification confirms the 1,500-row PnL sample persists as an 856,688-byte observation across five pages of 300, with provider total 6,895, `hasMore=true`, and `complete=false`. This remains below the 1 MiB per-observation guard; no truncation or storage failure occurred.
- Two smoke-run investigations produced the same bounded sample, confirming repeatability of pagination and persistence.


### OHLCV provider semantics and request-cost correction — 2026-12-11

- Live smoke run 20 showed the token OHLCV endpoint and a pool-level request for the first returned pool both yielded the same three daily candles. CoinGecko documents that token OHLCV is already sourced from the token's most-liquid pool; the top-pools endpoint ranks by liquidity and 24-hour activity. Re-requesting the first pool for every partial token series was therefore redundant in the observed case.
- Removed the extra pool OHLCV request for non-empty but partial token-level history. The service now preserves the partial token series as-is; pool fallback remains for token endpoint errors or empty/invalid candle lists. This reduces provider calls without manufacturing a longer history.
- Regression test now asserts a three-candle token series remains partial and does not trigger a redundant pool request. Existing tests still cover empty/error fallback.
- CI run `48885465461` (run 427, commit `1d7b22aff58f8a4a412d1060356ff5ca7eb73d9f`) passed.
- Staging API build `40efe499-4e83-488b-8be1-e2b063b4bb2d` queued for this correction; active staging API remains `03ce56de-0e71-455f-9c4c-b39600c4d3a4` until deployment.
- Official CoinGecko references: token OHLCV uses the most-liquid pool and historical availability depends on pool tracking start ([token OHLCV docs](https://coingecko-api-v3.readme.io/reference/token-ohlcv-token-address)); top-pool ranking combines liquidity and 24-hour activity ([top pools docs](https://coingecko-api-v3.readme.io/reference/top-pools-contract-address)).


### Post-deployment OHLCV verification and API build refresh — 2026-12-11

- Staging runtime smoke run `48885270796` (run 20, commit `e8795ab3420b50379729553ca4e0a84f911da80d`) passed against the deployed staging Workers: web/health HTTP 200, token and wallet cases persisted, and session isolation passed. Wallet sample remained 250 trades, 250 transfers, and 1,500/6,895 PnL rows with explicit truncation.
- The live token OHLCV endpoint returned three daily candles (Dec 9–11) for the Wrapped SOL smoke mint. This is persisted and explicitly partial; the pool-level retry returned the same three-candle sample, so a second provider call does not improve coverage.
- Reviewed current CoinGecko documentation: token OHLCV is plan-gated (Analyst+), pool OHLCV is the documented alternative for lower tiers; onchain OHLCV history is dependent on the pool's tracking history, and `before_timestamp` is available for historical pagination. We will not invent missing candles or relabel this sample as 30 days.
- Removed redundant retry behaviour for a partial-but-valid token OHLCV sample (retaining pool fallback for empty/invalid/error responses); regression tests and CI run `48885603759` (run 428, commit `41ff6eb03e66740b5443d137099578578aca3237`) passed.
- Triggered staging API build `5c0286f2-0f84-41f3-972e-fee9980f5ff2` for the latest main commit; build/deployment verification pending.
- Staging frontend build `1c3483ed-b67f-45b4-8817-0f3151baed39` succeeded and deployed version `6a166187-27fb-4047-93fc-6611c880ce2b`. API version `03ce56de-0e71-455f-9c4c-b39600c4d3a4` is active until the queued API build completes.
- Production Worker/D1 and Vercel remain untouched.


### Final OHLCV source-cost correction deployed and smoke-verified — 2026-12-11

- Active staging API version `a16de8e0-bbe1-49c2-a6c2-a588081b96c0` and frontend version `f0dc64f9-0a78-4c38-86d8-5dd6596be899`, both at 100% traffic.
- Staging smoke run `48885986478` (run 21, commit `10de0af48af091bd4a20a361ea9af3c41a936486`) passed, including the assertion that partial token-level OHLCV does not trigger an unnecessary pool request.
- The live result remains 3 daily candles; no earlier candles were returned by the provider. The observation is partial and is not promoted to a 30-day series. The fallback is retained only for token-endpoint errors or empty/invalid responses.
- CI run `48885986339` (run 429, same commit) passed unit tests, lint, typecheck and frontend build.
- The latest staging token verdict remains `INSUFFICIENT DATA`; missing or incomplete source coverage is not treated as evidence of safety. Production Worker/D1 and Vercel remain untouched.


### Latest staging API deployment — 2026-12-11

- Cloudflare API staging build `5c0286f2-0f84-41f3-972e-fee9980f5ff2` completed successfully for commit `41ff6eb03e66740b5443d137099578578aca3237`; API Worker version `30d5a434-8454-4610-be03-a8321f224fe9` is deployed at 100% traffic.
- Latest frontend staging build `26904a5c-ae5c-4585-bf13-76d7c7b7befe` succeeded for commit `1d7b22aff58f8a4a412d1060356ff5ca7eb73d9f`; frontend Worker version `f0dc64f9-0a78-4c38-86d8-5dd6596be899` is deployed at 100%.
- API build passed 78 API tests, lint, typecheck and staging bundle/deploy. The code change removes a redundant pool OHLCV request when a valid token-level partial sample already exists; incomplete history remains explicitly partial.
- Most recent full staging runtime smoke (run 20) passed before this no-retry optimization; no new runtime smoke has yet been executed against API version `30d5a434-8454-4610-be03-a8321f224fe9`.
- Production Worker/D1 and Vercel remain untouched.


### Wallet sample annotation history-mapping correction — 2026-12-11

- Wallet investigations now persist neutral, provenance-linked sample annotations (balance snapshot, observed trade/transfer samples, and bounded PnL sample) without contributing to risk scoring. The frontend's current live wallet response renders these notes.
- A historical-case adapter initially omitted the new `annotations` property, causing the CI TypeScript check to fail at `apps/web/src/components/investigation-console.tsx:608`. Corrected the adapter to parse stored report annotations with strict source-key validation and default to an empty list for older snapshots.
- Fix commit: `b4a519f0190619b6b5f55c22460c550458c38918`. CI run `48886697139` queued at log time; verification pending.


### Atomic entity and case persistence — 2026-12-11

- Addressed the known storage atomicity gap: subject, observation, and related-wallet entity upserts now execute as the opening statements of the same D1 transactional batch as methodology, investigation, observations, evidence, findings, snapshot, and audit records. Case foreign keys resolve the just-upserted entities inside that batch; the subject ID is read only after successful commit.
- This removes the prior pre-batch entity writes that could leave orphaned entity mutations if the later investigation batch failed.
- Added regression assertions that entity upserts are included in the batch, multiple entity identities are included when related-wallet evidence is present, and a failed batch does not proceed to post-commit subject resolution.
- Implementation commit: `78db0b5eebf917b6923cd60b67e5c47f5c43cd3f`; follow-up cleanup `a47b18757231e88b84ce467cd005df6f4795bcba`; tests `1acb3c76177b94f01698bc23a9abece8f2fd817f`, `4320bc56e678fe631f7bd638c955bcf4ec8bd245`. CI run `48887016303` queued at log time; verification pending.
- Also corrected wallet annotation rendering for historical cases; source-key type narrowing fix is commit `8404d0fb23ee2aa29357e99ac7d4104e1509fddf`. CI run `48886958179` was in progress at log time.
- Not yet deployed to staging; deployment will follow green CI and staging bundle verification.


### Atomic persistence CI and staging deployment queued — 2026-12-11

- CI run `48887016303` (run 444, commit `4320bc56e678fe631f7bd638c955bcf4ec8bd245`) completed successfully: unit tests, TypeScript typecheck, staging API bundle, lint, and frontend build all passed.
- Triggered Cloudflare staging API build `74dd27b4-08c0-438a-a9f6-cba56154e2dc` and frontend build `20d0cdec-af27-4530-98c8-c3b030784135`, both pinned to the same green CI commit. Build/deployment and post-deploy smoke verification pending.


### Atomic persistence deployment and expanded staging runtime smoke — 2026-12-11

- API staging deployment for commit `4320bc56e678fe631f7bd638c955bcf4ec8bd245` succeeded as Worker version `6f7c4d88-dcaa-4e7c-a778-5ba8c530998b` at 100% traffic. Frontend staging deployment for the same commit succeeded as version `6e05da39-2652-47e8-a15c-d27b8aea1fd1` at 100%.
- CI run `48887613272` (run 448, smoke harness changes) passed. Runtime smoke run `48887613275` (run 23, smoke harness `2026-12-11.19`) passed against the deployed staging environment.
- Runtime assertions passed: web and health HTTP 200; CoinGecko configured; token and wallet investigations persisted; caller-session history access and second-session isolation passed; token history and graph endpoints returned valid structures; wallet observations matched live pagination metadata; four neutral annotation records were returned, stored in the snapshot report, and persisted as zero-severity neutral evidence.
- Token sample is explicitly partial: 2 successful endpoints, 5 incomplete, 0 unavailable; pools 200 rows/10 pages and trades 750 rows/10 pages both truncated; 40/3,921,981 top holders sampled; 27 holder-history points; 3 daily OHLCV candles; verdict INSUFFICIENT DATA. The holder count trend is not interpreted as proof of holder exit or wrongdoing.
- Wallet sample: 4 successful sources; 250 trades, 250 transfers, and 1,500 of 6,895 PnL rows; PnL truncation remains explicit. The 4 sample annotations are provenance-linked and non-scoring.
- Smoke harness now checks the annotation contract in `scripts/staging-smoke.mjs` (commit `88a0485f68bc03d14b34a52a69a50203b80363e3`), preventing silent loss between live response, snapshot report and evidence ledger.
- Production Worker/D1 and Vercel remain untouched.


### Anonymous session bootstrap abuse control — 2026-12-11

- Security review found that anonymous browser sessions were server-issued, opaque, HttpOnly/Secure/SameSite cookies backed by hashed tokens in D1, but the unauthenticated bootstrap endpoint had no per-IP creation quota. A bot could create unnecessary session rows until the daily cleanup ran.
- Added atomic minute/hour reservations using the existing rate-limit table and a one-way SHA-256 digest of Cloudflare's `CF-Connecting-IP`; raw IPs are not persisted. New session creation is capped at 5 per minute and 30 per hour per IP. Existing valid sessions are returned before the quota check, so normal refreshes do not consume bootstrap quota. Missing IP in local/test contexts remains fail-open.
- On quota exhaustion the endpoint returns HTTP 429 with `Retry-After`; added unit coverage for successful hashed reservations, minute/hour exhaustion, and missing-IP behavior.
- Commits: `930a7f87a82b217a66683b7064669dc7e5f60e22`, `e66dbbaa9ee23fe5cf0d2d3ca7fde1bab44e5016`, `c13672117ecf5b1f9ab5b45a54c04329692ce340`. CI and staging deployment pending.
- This is an abuse-control layer, not a substitute for full user authentication or a guarantee against distributed IP rotation.


### Token trader graph evidence: correct unverified-window wording — 2026-12-11

- Audit of persisted token findings exposed a provenance-language defect: trader graph evidence described trades as being in a "retrieved 30-day sample" even though the service correctly sets `tradeWindowVerified=false`. This could overstate the provider's verified historical coverage.
- Corrected each trader evidence detail to say that a 30-day window was requested but not verified, and to disclose the actual observed sample span in seconds when available (or explicitly say the span is unavailable). Related entity metadata now records `requestedActivityWindowDays`, `activityWindowVerified:false`, and `observedTradeSampleSpanSeconds`, rather than implying a verified 30-day interval.
- Added a regression assertion preventing the former wording. Commits: `69b67b182664cef22ea9895342304e6742b994d7`, `c42ca4db0278bd6e236c538265406c11e23209f2`. CI and staging deployment pending.


### Frontend trade-sample wording consistency — 2026-12-11

- Updated the token largest-sell metric caption to describe the returned trade sample and explicitly state that the requested 30-day window is unverified. This removes the last frontend reference that presented the unverified token trade window as a retrieved 30-day sample.
- UI commit: `7fa5622cf6495d3c60fa904262ddc6fe106e8143`. CI and frontend staging deployment pending.


### Atomic audit payload compatibility — 2026-12-11

- Follow-up review of the D1 atomicity refactor identified an audit payload compatibility change: the pre-transaction subject ID had been replaced by a subject type/address object. Preserved the established `subjectEntityId` field without reintroducing pre-batch writes by resolving it with a scalar subquery inside the transactional audit-event INSERT (`json_object`).
- Added a regression assertion for the JSON payload construction and subject lookup bindings. Commits: `11ec324e337b37c54d455b5be01eb9a56664b6ac`, `fdccc058a9a8e9748647bb990d11742bf32c3a90`. CI and staging deployment pending.


### Security and trade-window correction CI verification — 2026-12-11

- CI runs `48888523524` (run 459), `48888543817` (run 460), `48888564085` (run 461), and latest docs run `48888429816` (run 458) completed successfully. The session bootstrap rate limiter, unverified token trade-window evidence wording, audit-payload compatibility, and frontend caption all pass unit tests, typecheck, lint, Worker bundle and frontend build.
- Latest API staging build `3bb6b100-cd12-4b92-b17f-19b7b7cf12ac` is queued for commit `fdccc058a9a8e9748647bb990d11742bf32c3a90`; latest frontend build `fcc4a164-9aca-44a1-b4b5-0f4f5b04e6bb` is running for the same code state. Deployment and runtime verification pending.


### Session bootstrap rate limit and provenance corrections deployed — 2026-12-11

- API build `3bb6b100-cd12-4b92-b17f-19b7b7cf12ac` completed successfully for commit `fdccc058a9a8e9748647bb990d11742bf32c3a90`; API Worker version `51dd30dd-ae00-456c-8cee-3f09cf2264b3` is active at 100% traffic with staging D1 binding.
- Frontend build `fcc4a164-9aca-44a1-b4b5-0f4f5b04e6bb` completed successfully; frontend Worker version `5e54d23a-4029-423c-824f-0c13d2db0e05` is active at 100% traffic.
- API build ran 82 tests successfully, including the session bootstrap rate-limit tests, atomic entity writes, audit subject-reference preservation, and unverified token trade-window evidence wording. CI runs 459–461 also passed.
- Updated runtime smoke harness to version `2026-12-11.20` (commit `a535bd5be835b6e8a4a6f999f8edb75b2f6e831f`) to verify token trader evidence does not claim a verified 30-day sample and that the atomic audit event retains the subject entity ID. New runtime smoke pending.
- Production Worker/D1 and Vercel remain untouched.


### Runtime smoke filter correction — 2026-12-11

- The first post-deployment smoke run reached the new evidence checks and failed because the harness selected every `wallet_graph` evidence item, which includes top-holder relationships as well as token trader relationships. The actual trader records were correctly worded; the assertion was overbroad.
- Narrowed the smoke filter to titles beginning `Observed token trader #`, retaining the checks for requested/unverified trade windows. Corrected smoke harness commit: `c8e155a404056f984ad12fdf59532f1275584f5b`. Rerun pending.


### Post-security deployment runtime smoke passed — 2026-12-11

- Runtime smoke run `48889270573` (run 25, harness `2026-12-11.20`, commit `c8e155a404056f984ad12fdf59532f1275584f5b`) passed against API Worker `51dd30dd-ae00-456c-8cee-3f09cf2264b3` and frontend Worker `5e54d23a-4029-423c-824f-0c13d2db0e05`.
- Session bootstrap and isolation passed; token/wallet investigations and history/graph endpoints passed. The new token evidence check confirms 20 trader links explicitly say the 30-day window was requested but is not verified; observed sample span was 7 seconds. The audit event's `subjectEntityId` matches the investigation subject entity.
- The runtime still correctly reports token verdict INSUFFICIENT DATA with 2 successful and 5 incomplete endpoints; 200 pools/10 pages and 750 trades/10 pages are bounded; 40 of 3,921,981 holders sampled; 27 holder-history points; 3 OHLCV candles. Wallet sample still reports 250 trades, 250 transfers, and 1,500 of 6,895 PnL rows; four provenance-linked annotations remain neutral/non-scoring.
- Latest CI run `48889270505` (run 465) had unit tests and typecheck passed; bundle/lint/frontend build were still running at log time.


### Final verification of the security/provenance release — 2026-12-11

- CI run `48889270505` (run 465, commit `c8e155a404056f984ad12fdf59532f1275584f5b`) completed successfully: unit tests, TypeScript, Worker bundle, lint, and frontend build all passed.
- Staging runtime smoke run `48889270573` (run 25) also passed after correcting the smoke harness to distinguish trader links from top-holder links.
- The currently active staging versions remain API `51dd30dd-ae00-456c-8cee-3f09cf2264b3` and web `5e54d23a-4029-423c-824f-0c13d2db0e05`, both 100% traffic.


### Preserve visitor IP through the frontend Worker proxy — 2026-12-11

- Security review of the new IP-based session bootstrap quota found that the Next.js Worker proxy forwarded only the session cookie and JSON body, not Cloudflare's trusted ingress IP. Cloudflare documents that same-zone Worker subrequests derive `CF-Connecting-IP` from `x-real-ip`; without preserving that value, the API could rate-limit on an internal/ambiguous address rather than the visitor.
- The proxy now copies the incoming Cloudflare-generated `CF-Connecting-IP` into `x-real-ip` on the same-zone API subrequest. The API continues to hash the IP before storage; raw IP is not persisted. No caller-supplied `X-Forwarded-For` value is trusted.
- Added proxy tests for forwarding the trusted IP and not inventing one when the Cloudflare header is absent. Implementation `ae72c5f979648a7082ad6b3ba8ce47bb4964719f`; tests `25c28b6b3265a7219e36e041749dbc86d7d36c43`. CI and staging deployment pending.
- Reference: Cloudflare HTTP headers, “CF-Connecting-IP in Worker subrequests” — https://developers.cloudflare.com/fundamentals/reference/http-headers/


### Session bootstrap route-level quota test — 2026-12-11

- Added a Worker API integration test proving that when the per-IP reservation is exhausted, `POST /api/v2/session` returns HTTP 429, a `Retry-After` header, and the stable `SESSION_RATE_LIMITED` error code.
- Test commit: `dd7aff05d89b5ca4c60f878ab122e6407fd5fa8e`. CI pending.


### Proxy IP-forwarding test placement correction — 2026-12-11

- The first proxy test file was placed under the web workspace, which does not depend on Vitest; the web TypeScript check correctly rejected that import. Moved the same two tests into the API Vitest suite, importing the proxy module directly. No application code change was needed.
- Commits: test move `39a7039ab0dd8643aecce368139944f4b342e336`; API Vitest test `2128f3dea0b373e3066a422aa3cc88f638a0ea4c`. CI pending.


### Session quota integration-test assertion correction — 2026-12-11

- The route-level quota test correctly received HTTP 429, but its call-count assertion expected an extra database lookup even when no session cookie was supplied. The implementation intentionally skips session lookup for absent cookies; corrected the test to expect only the rate-limit reservation query.
- Test correction commit: `f51c2f7a8efc04775c0f3cf9975570f3c11ed41c`. CI pending.


### Quota-test correction passed CI; staging builds in progress — 2026-12-11

- Corrected session bootstrap quota test commit `f51c2f7a8efc04775c0f3cf9975570f3c11ed41c` passed GitHub Actions CI run `48889933061` (run 477): unit tests, TypeScript typecheck, staging API bundle, lint, and frontend build all passed. The API suite reported 85/85 tests passing, including route-level 429/Retry-After/error-code coverage and trusted-IP proxy tests.
- Cloudflare build-minute availability check reported `has_reached_build_minutes_limit=false`; the Vercel failure status previously observed is a separate check and is not blocking the Cloudflare build path.
- Cloudflare's existing main-branch triggers started from the corrected commit: API staging build `63c909cf-7806-488a-acc4-e6d2d1d2ffaa` queued; web staging build `fa254d7a-fb8a-4861-a545-432c6093a598` running.
- Web build logs confirm 85 tests, lint, workspace typechecks, Next.js compilation and static generation passed; OpenNext bundle generation was still in progress at log time. Deploy and staging smoke verification pending. Production untouched.


### Frontend staging deployed; API build running — 2026-12-11

- Cloudflare frontend build `fa254d7a-fb8a-4861-a545-432c6093a598` succeeded for commit `f51c2f7a8efc04775c0f3cf9975570f3c11ed41c`. It passed 85 tests, lint, workspace typechecks, Next.js production compilation/static generation, OpenNext bundle generation, and deployment.
- Frontend staging Worker `rogue-police-web-staging` is deployed at `https://rogue-police-web-staging.leprechaunxyz.workers.dev`, version `536ae1c6-037d-4ebc-9c32-cf3bfb7a05ca`.
- Matching API staging build `63c909cf-7806-488a-acc4-e6d2d1d2ffaa` initialized and is running; dependency installation was still in progress at log time.
- API deployment, frontend/API runtime smoke, and production remain pending/untouched.


### API staging deployed; live runtime smoke constrained by runner network — 2026-12-11

- Cloudflare API build `63c909cf-7806-488a-acc4-e6d2d1d2ffaa` succeeded for commit `f51c2f7a8efc04775c0f3cf9975570f3c11ed41c`: 85 tests, lint, workspace typechecks, Wrangler dry-run bundle, and staging deploy all passed.
- API staging Worker `rogue-police-api-staging` deployed at `https://rogue-police-api-staging.leprechaunxyz.workers.dev`, version `e715bf0d-bd5c-4f57-a73d-0cb518128b79`, 100% traffic. Frontend staging Worker `rogue-police-web-staging` deployed at `https://rogue-police-web-staging.leprechaunxyz.workers.dev`, version `536ae1c6-037d-4ebc-9c32-cf3bfb7a05ca`, 100% traffic.
- API build confirms the `rogue-police-staging-db` D1 binding. Both builds target staging Workers; production Worker/D1 were not targeted.
- Attempted direct HTTP smoke from this execution environment, but DNS resolution for both `workers.dev` hosts failed and the web fetch surface could not access them. This is an execution-network limitation, not an observed application failure. Deployment metadata/build logs verify deployment, but live health/session smoke is not claimed as passed.
- Next verification: run the established runtime smoke from a network-enabled runner against these exact versions and record the result. No rollback or production change performed.


### Trusted visitor-IP forwarding deployed to staging — 2026-12-11

- Frontend proxy build `fa254d7a-fb8a-4861-a545-432c6093a598` succeeded; web Worker version `536ae1c6-037d-4ebc-9c32-cf3bfb7a05ca` is active at 100%.
- API build `63c909cf-7806-488a-acc4-e6d2d1d2ffaa` succeeded; API Worker version `e715bf0d-bd5c-4f57-a73d-0cb518128b79` is active at 100% with staging D1. API bundle ran 85 tests across seven test files, including two proxy IP-forwarding tests and the session-bootstrap 429 route test.
- CI run `48890189334` (run 479, commit `4e75c55950263f04030cf2cb0b7f2a4f37459aa0`) passed. Runtime smoke harness advanced to `2026-12-11.21` (commit `c988547c782628ae283b486386af16d0df00d0be`) to exercise the new proxy path; smoke pending.


### Live session bootstrap quota smoke added — 2026-12-11

- Updated `scripts/staging-smoke.mjs` to harness version `2026-12-11.22` in commit `21f1f0192a57597596e142bc80ecce22d8f4a9d7`.
- The smoke now creates one session, immediately performs four more allowed session bootstraps from the same ingress IP, then asserts the sixth total request is rejected with HTTP 429, `Retry-After`, and `SESSION_RATE_LIMITED`. The first two distinct session cookies are retained for the existing isolation check. This exercises the frontend Worker proxy's trusted-IP forwarding path against the live API.
- GitHub Actions Staging runtime smoke run `48890472318` (run 27) started from the push; CI run `48890472278` (run 484) also started. At log time the smoke job had completed checkout and was setting up Node.js; the actual HTTP exercise had not started yet.
- The deployed staging targets remain API version `e715bf0d-bd5c-4f57-a73d-0cb518128b79` and web version `536ae1c6-037d-4ebc-9c32-cf3bfb7a05ca`, both 100%. No deployment was triggered by this script-only commit.


### Forward Retry-After through the frontend proxy — 2026-12-11

- The first live test of the five-per-minute session bootstrap quota reached the configured limit, but the smoke check failed because the Next.js proxy forwarded the API's HTTP 429 and error body while dropping the `Retry-After` response header.
- Corrected the proxy to preserve `Retry-After` and added a regression test proving the 429 status, header, and stable error code survive the proxy. The quota itself behaved as configured; the missing response header was the defect.
- Commits: `1e16cc5982372301fa69382528514b0c13c1989c`, `b665a08fa92aec08e0c2e84830644875cb8a7c37`. CI and staging redeploy pending.


### Retry-After proxy defect and live quota cooldown reconciliation — 2026-12-11

- Added upstream `Retry-After` response-header forwarding in `apps/web/src/lib/worker-proxy.ts` (commit `7720e77cc48fef5dc56ddae017146d8b4086dff2`). The proxy previously rebuilt the response and dropped this header.
- Added a proxy regression test covering HTTP 429, `Retry-After`, and the stable `SESSION_RATE_LIMITED` body (commit `bb87b30732a5cc06f85fc5935e1600073a0bcd1f`). Updated the staging smoke error to include HTTP status, code, and Retry-After presence (commit `c98cfd2e018e183d5fac0750f5c2bc3762030a15`).
- Smoke run `48890587078` (run 28) failed at initial session creation with HTTP 429 before reaching the quota assertion. This is consistent with the prior smoke run having exhausted the same ingress-IP quota and the minute window still being active. It confirms the IP quota is being applied across smoke runs; it is not a test of the new header fix because the updated frontend had not deployed yet.
- Cloudflare builds queued for the fixed source: API `eefacf7e-1690-4f6c-a34e-6ef3861edc55`; frontend `69297323-a90b-490e-925b-10ad23caaaa7`. GitHub CI run 488 pending. Wait for the frontend deployment and quota cooldown before rerunning the end-to-end smoke. Production untouched.


### Retry-After regression test and CI green — 2026-12-11

- GitHub Actions CI run `48890587120` (run 488, commit `c98cfd2e018e183d5fac0750f5c2bc3762030a15`) completed successfully: unit tests, typecheck, staging Worker bundle, lint, and frontend build all passed.
- API suite now reports 86/86 passing tests; `worker-proxy.test.ts` includes Retry-After preservation coverage.
- Cloudflare frontend staging build `69297323-a90b-490e-925b-10ad23caaaa7` is building the Next.js/OpenNext app with the proxy fix. API build `eefacf7e-1690-4f6c-a34e-6ef3861edc55` remains queued. Neither updated Worker has deployed yet at log time.
- Runtime smoke is deferred until the frontend fix is live. Prior smoke attempts exhausted the same ingress-IP quota, so the harness will wait for a valid forwarded Retry-After before retrying initial session creation.


### Retry-After proxy fix deployed and quota smoke rerun — 2026-12-11

- Frontend build `69297323-a90b-490e-925b-10ad23caaaa7` succeeded; web Worker version `d84a5cf9-3f0f-4d81-9f71-bf5f47be9b22` is active at 100% with Retry-After forwarding.
- API Worker version `e715bf0d-bd5c-4f57-a73d-0cb518128b79` remains active at 100%; no API runtime code changed in the proxy-header fix. API test suite and CI runs 489–490 passed.
- Run 28 failed before the quota assertion because the previous smoke run had already exhausted the same ingress-IP minute quota. This was a cooldown collision, not a new code failure. The rate-limit window rolled over; smoke harness advanced to `2026-12-11.23` (commit `f51095b271b8450e035c4e7461ce205d4c452b69`) to rerun the full quota test through the newly deployed proxy.


### Session quota smoke passed through deployed proxy — 2026-12-11

- Staging runtime smoke run `48890895989` (run 29, harness `2026-12-11.23`, commit `f51095b271b8450e035c4e7461ce205d4c452b69`) passed against web Worker `d84a5cf9-3f0f-4d81-9f71-bf5f47be9b22` and API Worker `e715bf0d-bd5c-4f57-a73d-0cb518128b79`.
- The full quota test passed through the real frontend proxy: five new session bootstraps allowed, sixth rejected with HTTP 429, stable `SESSION_RATE_LIMITED` code and forwarded `Retry-After`; a second independent session still passed isolation.
- Token and wallet forensic smoke assertions also passed, including audit subject linkage, explicitly unverified token trade window, partial-data verdicts, and neutral wallet annotations. CI run `48890896018` (run 496) had unit tests passed and typecheck running at log time.


### Staging runtime smoke passed after Retry-After fix — 2026-12-11

- Staging runtime smoke run `48890895989` (run 29, harness `2026-12-11.23`, commit `f51095b271b8450e035c4e7461ce205d4c452b69`) passed end-to-end against the deployed staging frontend/API.
- Confirmed web HTTP 200, API health HTTP 200, D1 reachable, CoinGecko configured. The session bootstrap IP quota test passed: first five session bootstraps allowed, sixth returned HTTP 429 with `Retry-After` and `SESSION_RATE_LIMITED`; a second session remained isolated from the first.
- Token case persisted and reopened: partial, verdict `INSUFFICIENT DATA`, coverage 0.286; 2 successful / 5 incomplete endpoints; 200 pools across 10 pages (truncated); 40 sampled holders of 3,922,000; 27 holder-history points; 750 trades across 10 pages; sample span 3 seconds; payload 782,004 bytes; 20 trader evidence records correctly mark the 30-day window unverified; audit subject entity reference matches; 3 token OHLCV candles remain partial, source `token_ohlcv`, no redundant pool fallback.
- Wallet case persisted and reopened: partial, coverage 1.0, 4 successful endpoints; 250 trades and 250 transfers; 1,500 of 6,895 PnL rows across 5 pages (bounded/truncated); 4 neutral annotations persisted as 4 neutral evidence items.
- This closes the immediate security release smoke. Data coverage remains intentionally partial; no false completeness claims. API staging version `e715bf0d-bd5c-4f57-a73d-0cb518128b79`; frontend staging version `d84a5cf9-3f0f-4d81-9f71-bf5f47be9b22`, each 100%. Production untouched.


### Quota proxy CI and smoke final verification — 2026-12-11

- CI run `48890896018` (run 496, commit `f51095b271b8450e035c4e7461ce205d4c452b69`) completed successfully: unit tests, typecheck, API Worker bundle, lint, and frontend build passed.
- Runtime smoke run `48890895989` (run 29) completed successfully, including the live five-allowed/sixth-rejected session quota check through the deployed frontend proxy.
- The frontend proxy now preserves the API's `Retry-After` header on HTTP 429 responses; the user-facing error body and status were already forwarded.


### Live D1 confirmation of session bootstrap quota — 2026-12-11

- Read-only staging D1 inspection after smoke run 29 confirms the same hashed ingress-IP key recorded five reservations in the 22:38 minute window and fifteen in the current hourly window. The sixth request was rejected without incrementing the minute counter, matching the configured five-per-minute quota.
- The stored key is a SHA-256-derived identifier; no raw client IP is stored.


### Session quota user-facing error — 2026-12-11

- Updated the frontend session bootstrap error handler to surface the API's actionable message (including the wait/retry guidance on `SESSION_RATE_LIMITED`) instead of replacing every bootstrap failure with a generic message.
- UI commit: `51a13bba07b8adcec77fea897a96de9cac638cf3`. CI and staging deployment pending.


### Token trade sample temporal coverage investigation — 2026-12-11

- The successful staging smoke showed the current 10-page sequential token-trade sample returned 750 records but covered only 3 seconds for the high-activity Solana test token. That is insufficient for recurring-behaviour analysis across a 30-day window; the API correctly keeps `tradeWindowVerified=false`.
- CoinGecko announced exact time-range token/pool trade endpoints with inclusive `from`/`to` filters and cursor pagination: https://status.coingecko.com/info_notices/398467. Detailed reference for the token range endpoint, including 30-day maximum and `meta.next_cursor`: https://www.withone.ai/knowledge/coin-gecko/conn_mod%3A%3AGOMBb6PSAvE%3A%3ARlPoD9cURc-O6ordc63R7g.
- Planned change: replace ten consecutive 75-record cursor pages with ten non-overlapping 3-day range slices, 75 records per slice (750 max total, same ten provider requests and existing 900 KB observation budget). Persist per-slice range and cursor/truncation metadata. This gives bounded temporal stratification, not complete trade history.
- `tradeWindowVerified` remains false unless all ten slices have no next cursor, no size-budget truncation, and observed timestamps span at least 29 days. Otherwise expose sample span and number of slices with more data; never imply full 30-day coverage.
- Next: add client/service tests, update staging smoke to assert sampling mode and temporal span, and verify the exact-range endpoint against the configured CoinGecko plan in staging. This is data-quality groundwork for independent sell-impact analysis, not a causal claim. No code change/deployment yet.


### Time-stratified 30-day token trade sampling — implementation and CI reconciliation — 2026-12-11

- Added CoinGecko's exact-range token trades client (`/onchain/networks/solana/tokens/{mint}/trades/range`) and replaced ten sequential recent cursor pages with ten non-overlapping 3-day windows, 75 records per window. Maximum sample remains 750 trades and the existing 900 KB D1 observation budget is unchanged.
- Each persisted page includes its `from`/`to` range. Pagination records windows with a `next_cursor`. `tradeWindowVerified` is true only if all ten windows complete and observed timestamps span at least 29 days. A 401/403 on the range endpoint falls back to the existing relative 30-day cursor endpoint, explicitly marked `legacy_cursor` and unverified.
- Added tests for exact range URL/query, range boundaries, time-stratified sampling, incomplete windows, full-window verification, payload budget, and plan-restricted fallback.
- Initial CI runs 506–511 repeated one new client-test failure (88/89 passed): `getTokenTradesRange` threw synchronously for invalid boundaries while the test expected the Promise contract. Made the method `async` so validation errors reject the returned Promise. Fix commit `a9b89aa6841a35b80efef53ca1f8228bfc707f42`; run 514 pending.
- Staging smoke has not yet been updated or run against this API build. The currently deployed API still uses the prior sequential sample until green CI and a new staging deployment complete.


### Time-stratified token trade sampler UI and CI green — 2026-12-11

- GitHub Actions CI run `48892021394` (run 516, commit `fd0cd5e98874c95a6cf980e0615b78a162664bfc`) passed all stages: unit tests, typecheck, staging Worker bundle, lint, and frontend production build.
- API tests cover exact range request construction, ten contiguous non-overlapping 3-day windows, 29-day minimum span for verification, cursor-bearing windows, payload budget stop, and plan-restricted legacy fallback.
- Updated the investigation UI to display time-stratified window count/size, observed span, windows with more records, and true 30-day verification state. The largest-sell card now uses the actual verification flag instead of hardcoded unverified wording.
- Cloudflare API staging build `24d3d9e5-c29d-483c-b092-2469e8f4c559` queued; web build `2c0dec9a-1dc2-4038-b513-c2e26f1e260f` running; follow-up UI build `d1206721-cc79-401b-8f4e-a442ebd25696` queued.
- Live staging smoke pending both Worker deployments. Production untouched.


### Time-stratified trade sampler deployed to API staging — 2026-12-11

- Cloudflare API build `24d3d9e5-c29d-483c-b092-2469e8f4c559` succeeded: 90 tests, lint, workspace typechecks, Wrangler dry-run, and deployment passed.
- API staging version `dd8295e0-7093-438e-8433-cfae403e0d4b` is at 100% traffic with `rogue-police-staging-db` binding.
- Frontend proxy-compatible version `9d165890-f31e-4e60-a990-9940530c711e` is at 100% and includes Retry-After forwarding. UI coverage display build `d1206721-cc79-401b-8f4e-a442ebd25696` queued separately.
- Updated smoke harness to `2026-12-11.24` in commit `3fac2d28c44ef47d3af0e7946aeabbbc7b8f6b9c`. Staging smoke run `48892498285` (run 30) and CI run `48892498240` (run 518) queued.
- Smoke will verify live range endpoint entitlement, ten-window metadata consistency, evidence wording, and session quota/isolation. Production Worker/D1 untouched.


### Time-stratified range smoke passed; bounded 30-day sample remains incomplete — 2026-12-11

- Staging runtime smoke run `48892498285` (run 30, harness `2026-12-11.24`, commit `3fac2d28c44ef47d3af0e7946aeabbbc7b8f6b9c`) passed against API `dd8295e0-7093-438e-8433-cfae403e0d4b` and frontend `9d165890-f31e-4e60-a990-9940530c711e`.
- Confirmed the configured CoinGecko plan can access the exact-range token trades endpoint: all ten non-overlapping 3-day windows returned HTTP 200. Sample: 750 records, 780,625 bytes, all ten windows report additional cursor pages, observed timestamp span 2,332,800 seconds (27 days).
- `tradeWindowVerified=false` is correct: the sample spans less than the 29-day threshold and all windows have more data beyond the bounded 75-record sample. This is better temporal distribution than the previous 3-second sequential sample, but it is not complete trade history.
- Token investigation remains partial / `INSUFFICIENT DATA`, coverage 0.286, 2 successful / 5 incomplete endpoints. All five are bounded/limited HTTP 200 responses: pools (200/10 pages), top holders (40 of 3,921,986), holder chart (27/30 points), trades (10 range windows with more), OHLCV (3/30 candles). Wallet persistence, bounded PnL, audit linkage, session quota and isolation all passed.
- CI run `48892498240` (run 518) passed tests, typecheck, bundle, and lint; frontend production build was still running at log time. UI build `d1206721-cc79-401b-8f4e-a442ebd25696` was deploying. Production untouched.


### Trade coverage UI deployed; CI and staging release green — 2026-12-11

- Cloudflare web build `d1206721-cc79-401b-8f4e-a442ebd25696` succeeded. Frontend staging version `de6d44c8-a40d-424c-a6dd-aadda2768567` is at 100% traffic.
- API staging remains `dd8295e0-7093-438e-8433-cfae403e0d4b`, 100%. Both Workers target staging resources only.
- GitHub Actions CI run `48892498240` (run 518, smoke harness commit `3fac2d28c44ef47d3af0e7946aeabbbc7b8f6b9c`) completed successfully: tests, typecheck, staging bundle, lint, and frontend build all passed.
- Staging runtime smoke run 30 passed against the range sampler and proxy-compatible frontend version. UI changes are covered by production build/typecheck; the smoke did not browser-assert the new label rendering.
- Current data-quality truth: exact-range endpoint accessible; 750-record sample spans 27 days and all ten 3-day windows have additional cursor pages. Full 30-day completeness remains unverified. Token verdict remains `INSUFFICIENT DATA`; no sell-impact conclusion is generated from this sample. Production untouched.


### Recurring seller role — implementation plan — 2026-12-11

- The time-stratified trade sample retains a range/window index for each returned record. This enables descriptive wallet roles based on recurrence across distinct 3-day windows rather than raw page count or a recency-biased sample.
- Proposed neutral `recurring_seller` role: same transaction-sender address has at least three observed sells in at least three distinct time-stratified windows. Evidence will state the number of windows and sample limits, and explicitly avoid beneficial-ownership, coordination, intent, wrongdoing, or price-impact claims.
- Do not assign the role in legacy cursor fallback mode because cursor pages are not independent time windows. It remains neutral and does not affect token verdict/risk scoring.
- Add evidence metadata and wallet graph title/detail plus tests for recurring and legacy cases. This is descriptive wallet-graph capability, not a sell-impact score; sell-impact remains gated on historical price/liquidity coverage.


### Recurring seller role implemented — CI pending — 2026-12-11

- Added per-trade sample-window tracking and a neutral `recurring_seller` role in token trader graph evidence. Qualification: at least three observed sells across at least three distinct 3-day time-stratified windows.
- Evidence title adds `— recurring seller (sample)` when qualified. Wallet metadata records observed sell-window count, sampling mode, sample span/window limits, and role flag. Evidence explicitly disclaims beneficial ownership, control, coordination, intent, wrongdoing, and price impact.
- Legacy cursor fallback never receives a recurrence role because cursor pages are not independent time windows. The role is neutral and does not affect token verdict or risk scoring.
- Added tests for positive recurrence and no role under legacy fallback. API commit `e6da9bc485a9f8045f9c305ee3a4ff3d3450619b`; tests commit `77edb75d579bec768f312bbfd9cf700824860b3f`. CI and staging deployment pending.


### Exact-range UI copy fix deployed — 2026-12-11

- Cloudflare web build `739bfbb9-4c4a-4503-a366-7657668b0e60` succeeded; frontend staging version `db7f12fd-f648-4df6-a32b-10382c0a3511` is at 100% traffic.
- Removed stale wording that said exact-range entitlement was unconfirmed. UI now reports exact-range vs legacy fallback mode, time-stratified window count, and whether full temporal coverage is verified, while retaining the non-causal/price-impact disclaimer.
- GitHub CI run `48892843263` (run 522) passed all stages. No new runtime smoke required because this was UI copy only.
- Recurring-seller API implementation/tests are queued for staging builds. API remains `dd8295e0-7093-438e-8433-cfae403e0d4b` at 100% until those builds complete.


### Recurring seller test failure and reconciliation — 2026-12-11

- CI run `48893064643` (run 525) failed one of 91 tests; 90 passed. The new recurring-seller test did not locate its expected evidence using the nested `entity.address` field; existing tests and range-sampling tests passed.
- Updated the test to locate the expected evidence by public role title (`recurring seller (sample)`) rather than relying on the nested entity shape. This is a test assertion change only; implementation commit `e6da9bc485a9f8045f9c305ee3a4ff3d3450619b` remains unchanged pending rerun.
- Test fix commit `cd4faed979553e58059fff43ec6ae9987ae8eb47`; CI rerun pending. If the role evidence is still absent, inspect trade-window mapping and sender parsing.


### Recurring seller tests green — staging build queued — 2026-12-11

- CI run `48893657456` (run 532, commit `be638660673253c3eaa828f03093a096b46fcfea`) passed unit tests, typecheck, Worker bundle, lint, and frontend build.
- The test verifies three sells across three distinct 3-day windows produce neutral `recurring seller (sample)` evidence and threshold detail, with a non-null wallet graph link and expected related-wallet count. Legacy cursor fallback does not assign the role.
- Failure reconciliation: runs 525–529 were caused by an overly strict assertion against the public evidence projection (`relatedEntityAddress` exact string equality). The role title was emitted; the final test asserts the public contract—role title/detail and a non-null graph link—rather than an internal exact address representation. CI 530 and 532 passed.
- Cloudflare API build `8279c864-6597-418e-a8bd-f6b1efe2d950` queued. Current live API remains `dd8295e0-7093-438e-8433-cfae403e0d4b` until deployment and smoke complete.


### Sell-impact data foundation — provider capability research — 2026-12-11

- Next dependency is pool-specific intraday price history plus liquidity-event flow. CoinGecko pool OHLCV supports hourly candles, `limit` up to 1,000, `before_timestamp`, and token selection (`base`, `quote`, or token address); 720 hourly candles cover 30 days in one request. References: https://www.coingecko.com/learn/coingecko-api-troubleshooting-guide-and-solutions and https://www.orthogonal.com/api/coingecko/pool-ohlcv-chart-by-pool-address.
- CoinGecko `/onchain/networks/solana/pools/{pool_address}/liquidity_events` returns add/remove events, base/quote amounts, USD prices at event time, `volume_in_usd`, and cursor pagination (`per_page` max 50). Analyst plan and above; currently Solana PumpSwap and Meteora DAMM v2 only; event history starts May 2026. References: https://status.coingecko.com/info_notices/406437 and https://www.withone.ai/knowledge/coin-gecko/conn_mod_def%3A%3AGOMBa06l410%3A%3A3qwSiul-QjKnmsWFssRNkw.
- Next implementation plan: select the most-traded sampled pool; capture 30 days of hourly OHLCV for target and quote tokens; capture bounded liquidity add/remove events. Unsupported DEXes or plan errors are marked unavailable; no provider substitution.
- Methodological boundary: liquidity events are flow/delta records, not historical reserve snapshots. They cannot alone reconstruct exact depth because swaps and price changes also alter reserves. First output should be hourly post-sell price-movement association and observed liquidity-event context—not causal impact or historical liquidity ratio. Keep sell-impact scoring gated until coverage is sufficient and quote/market movement can be controlled.
- No code or deployment yet for this phase; recurring-seller role release still awaits staging build and smoke.


### Smoke 31 harness mismatch — evidence links are a separate collection — 2026-12-11

- Staging smoke run `48894176590` (run 31, harness `.25`) failed at the new trader-link assertion after all earlier checks passed.
- Diagnosis: persisted GET `/api/v2/investigations/{id}` returns evidence rows in `result.evidence` and wallet links separately in `result.evidenceLinks`. The harness incorrectly expected `relatedEntityAddress` on each evidence row. Link rows expose `evidence_id`, `related_entity_type`, and `related_entity_address`.
- This is a smoke-harness contract mismatch, not evidence of missing D1 links. The immediate POST result includes `relatedEntityAddress`; persisted GET requires joining `evidence.id` to `evidenceLinks.evidence_id`.
- Update the smoke to count wallet links by joining both collections, retain the all-trader-evidence linked invariant, and rerun against API `4a55d81b-eeff-489e-9b9f-0c3f460b90d7`. No backend change.


### Recurring seller role live smoke passed — 2026-12-11

- Staging smoke run `48894501551` (run 32, harness `2026-12-11.26`, commit `119c5fecbacb04d041861fb687cc7e0f168bd6a6`) passed against API `4a55d81b-eeff-489e-9b9f-0c3f460b90d7` and frontend `47ea6002-fc9f-461b-ba4e-8b6b9269813a`.
- Persisted trader evidence link join passed: 20/20 trader evidence items have a wallet `evidenceLinks` row. Three senders qualified for neutral `recurring seller (sample)` evidence. Smoke verified threshold basis and disclaimers; no risk score/verdict change.
- Trade sample remains bounded: 10 × 3-day windows, 750 records, 780,149 bytes, all ten windows have additional cursor pages, observed span 2,332,800 seconds (27 days), `tradeWindowVerified=false`. Token remains `INSUFFICIENT DATA`, coverage 0.286, 2 successful / 5 incomplete endpoints.
- Wallet smoke green: 250 trades, 250 transfers, 1,500/6,895 PnL records over five pages, four neutral annotations persisted. Session quota and cross-session isolation passed; audit subject reference matched. Production untouched.
- Smoke harness mismatch in run 31 fixed by joining evidence rows to `evidenceLinks` on evidence ID. No backend change.


### Provider limitation diagnostics improved — CI pending — 2026-12-11

- Replaced generic incomplete-endpoint text for trades and OHLCV with explicit diagnostics. Trade output reports records, time-stratified window count/size, windows with additional cursor pages, observed span, and unverified 30-day status; OHLCV reports returned candle count against 30 days.
- Added regression assertion for all ten 3-day windows and ten windows with more cursor data.
- API commit `2342959ee5eddd5f79bd63a2c3b14e349d4edced`; test commit `93c665a6cb9c40c2186d26aacf2497502e9d469b`. CI/staging pending. No scoring or verdict logic change.


### Coverage diagnostics test failure and grammar fix — 2026-12-11

- CI runs `48894683111` (540) and `48894710052` (541) failed one test. The fixture returned a cursor in one of ten windows, but the assertion incorrectly expected ten windows with more data. API output correctly reported one.
- Reconciled the test to expect `1 window has additional cursor pages`; improved singular/plural wording in API diagnostics and UI labels. No sampling/scoring logic changed.
- Commits: API `821554772a334ba8c024b125c404ef679b283cb3`, test `91175e76e04fafbcc39378a91118e0a3210e1fd6`, UI `462cf9a53d4236e6217919bd003960fe445117b4`. CI/staging pending.


### Coverage diagnostics reconciliation green — staging builds queued — 2026-12-11

- CI run `48894965279` (run 543) passed all stages for API reason/test correction. CI run `48894994333` (run 544) passed all stages for UI singular/plural labels.
- Test fixture correctly has one of ten windows with a cursor; live smoke had all ten. Diagnostics now pluralize both cases correctly.
- Cloudflare API build `de4a98bf-117d-45f9-8fb4-b3ee754d51b4` and web build `9ea85d12-f5fb-4acc-90cc-eb63b822ea37` queued. Current versions remain API `4a55d81b-eeff-489e-9b9f-0c3f460b90d7`, web `47ea6002-fc9f-461b-ba4e-8b6b9269813a` until builds complete. No scoring changes.


### Sell-impact pool selection refined from staging observations — 2026-12-11

- Read-only staging D1 inspection shows 200 token pools across Raydium CLMM, Orca, Raydium, Meteora, PumpSwap, ZeroFi, PancakeSwap v3, and Meteora DAMM v2. Top trade pools by count are ZeroFi/PancakeSwap (not supported by liquidity_events), so blindly selecting the top pool would fail.
- Supported PumpSwap pools with observed sells exist. `FnzKY6x7entQ1eR3D225dQyT7ybfka4PskBMQhb8L3CC` (ANSEM/SOL) was created 2026-06-16 and has one sampled sell; it can support a 30-day history. `45YzTFoNHrkgvg2UDmCGGALhYcarVXutu3C3Y4bwBkWX` (TA/SOL) has four sampled sells but was created hours before the smoke, so it cannot provide 30 days of history.
- Selection should weigh DEX support, pool age, and sell count: prefer supported PumpSwap/Meteora DAMM v2 pools with at least one sell and >=29 days of existence; otherwise select best supported pool and report age/coverage limitation. Unsupported DEXes must not be used for liquidity events.
- Pool OHLCV works across DEXes; liquidity events are limited to PumpSwap and Meteora DAMM v2. Keep price and liquidity observations separate so OHLCV can still be captured when liquidity events are unavailable.


### Explicit provider coverage diagnostics deployed — smoke pending — 2026-12-11

- Cloudflare API build `de4a98bf-117d-45f9-8fb4-b3ee754d51b4` succeeded; API staging version `eb1b532b-5e85-4be4-abbb-9d4bd3af11ca` at 100%.
- Cloudflare web build `9ea85d12-f5fb-4acc-90cc-eb63b822ea37` succeeded; frontend staging version `380ba7a7-9958-40ba-9adb-c042606ba9d8` at 100%.
- CI 543 (API) and 544 (UI) passed. API now reports exact sampled window count/size, cursor continuation count, observed span, and unverified 30-day status; OHLCV reports candle count. UI pluralization matches count.
- Runtime smoke against these versions pending; production untouched.


### Security quota change deployed to staging; runtime smoke connector limitation — 2026-12-12

- GitHub Actions CI run `48889933061` (run 477, commit `f51c2f7a8efc04775c0f3cf9975570f3c11ed41c`) completed green: unit tests, typecheck, API staging bundle, lint, frontend build. The workflow's staging publish/snapshot steps were skipped; Cloudflare's connected build triggers performed the deployments.
- Cloudflare API build `63c909cf-7806-488a-acc4-e6d2d1d2ffaa` succeeded. 85 API tests passed; lint/typechecks and Wrangler dry-run passed. Deployed `rogue-police-api-staging`, version `e715bf0d-bd5c-4f57-a73d-0cb518128b79`.
- Cloudflare web build `fa254d7a-fb8a-4861-a545-432c6093a598` succeeded. Tests, lint, typechecks, Next.js/OpenNext build and deploy succeeded. Deployed `rogue-police-web-staging`, version `536ae1c6-037d-4ebc-9c32-cf3bfb7a05ca`.
- Attempted runtime checks on API `/health`, `/api/v2/health`, web `/`, and `/api/staging-health` via Cloudflare connector. Connector policy rejected these requests before sending them because its execution environment only reaches `api.cloudflare.com/client/v4`; these are NOT application 403s. Runtime smoke remains unverified.
- Follow-up: use the existing staging smoke workflow or an approved external HTTP runner to verify staging endpoints, session isolation, quota behavior, and investigation paths. Production remains untouched.


## Staging runtime smoke passed; coverage contract reconciled — 2026-12-12

- The existing GitHub Actions workflow `Staging runtime smoke` was identified and used as the approved external runner; this bypasses the Cloudflare connector's workers.dev hostname restriction without changing deployment architecture.
- Earlier smoke run `48895434014` failed at the trade-coverage assertion. Harness review found it read a non-existent `provider.incompleteEndpointDetails` property instead of the API's `provider.incompleteEndpoints`, and hard-coded one expected cursor count. Follow-up harness runs exposed a double-escaped regular expression. These were smoke-harness defects, not API response failures; the assertion now validates the actual 10-window diagnostic format and accepts singular/plural cursor wording.
- Smoke harness commits: `f86ef0ca1a7538c830db57dca6e8aae7db62877f` (correct property/semantic check), `87c30b958a9695021116116dcbd73a8b2803dd90` (singular/plural), and final regex correction `734013684f871094acc4df7c5465ca8367529fee`.
- Final smoke run `48937962358` succeeded against the deployed staging web/API. Verified web HTTP 200; API health HTTP 200; D1 reachable; CoinGecko configured; token and wallet investigation POSTs HTTP 200; wallet case persistence/reopen; evidence/audit subject reference; token history and graph response shape; wallet trade/transfer/PnL pagination metadata; neutral annotations persisted; session bootstrap quota (429 + Retry-After + SESSION_RATE_LIMITED on the sixth attempt); and cross-session history isolation.
- Live token sample remains explicitly partial, not a pass on analytical completeness: verdict `INSUFFICIENT DATA`, coverage 0.286, 2 complete / 5 incomplete endpoints. Pools: 200 records over 10 pages (provider cap); holders: 40 of 3,923,305; holder chart: 28/30 points; trades: 750 records across 10 × 3-day windows, all ten with additional cursor pages, observed span 2,332,800 seconds (27 days), so `tradeWindowVerified=false`; OHLCV: 4 candles for a 30-day request, incomplete. No unsupported completeness or risk claim is made.
- Live wallet sample persisted as partial with 4 successful endpoints; balance pagination complete (2 records), trade/transfer samples 250 each, PnL 1,500 of 6,964 records across five pages (incomplete), and all four neutral annotations persisted. Session isolation and quota assertions passed.
- Smoke run link: https://github.com/leprechaunxyz/rogue-police/actions/runs/48937962358. CI run `48937962297` for final harness commit was still running at the time of this entry; record its terminal result separately. No production deployment or data mutation was performed by the smoke beyond creating staging investigations used for verification.


### Final harness CI green — 2026-12-12

- GitHub Actions CI run `48937962297` (run 551, commit `734013684f871094acc4df7c5465ca8367529fee`) completed successfully after the staging smoke passed. Unit tests, typecheck, staging Worker bundle, artifact upload, lint, and frontend production build all passed. Staging release publication/snapshot steps were skipped because this commit did not carry the `[deploy-staging]` marker; no deployment was attempted or needed for this harness-only change.
- Runtime smoke run `48937962358` (run 34) is green against the already-deployed API/web staging Workers. Combined verification is now green for the deployed quota/security change and its live session isolation paths. Provider data coverage remains partial as recorded above; production untouched.


## Liquidity-event capability audit — implementation scoped — 2026-12-12

- Read-only inspection of the staging D1 observations confirmed the token pool payload stores pool DEX IDs, creation timestamps, H24 sell counts and volumes. The current 200-pool sample includes PumpSwap and Meteora DAMM v2 candidates; some eligible pools are older than 29 days. For the wrapped-SOL staging sample, supported PumpSwap candidates include older pools such as `A6KHMiFzn9AM7VKBtVP4fZNY9bCo2jP63R9dphaW1vrq` (created 2026-02-05; observed 86,154 H24 sells) and `FnzKY6x7entQ1eR3D225dQyT7ybfka4PskBMQhb8L3CC` (created 2026-06-16; observed 1,966 H24 sells). These are candidate metadata from a bounded token pool response, not evidence of historical sell impact.
- CoinGecko's liquidity-events endpoint is confirmed as Analyst+ and supports only Solana PumpSwap and Meteora DAMM v2; history is available from May 2026. It returns add/remove events with transaction sender, timestamp, token amounts/prices and combined USD volume; cursor pagination uses `meta.next_cursor`, `per_page` up to 50, and must not be page-number paginated. Unsupported DEXes return 400. References: https://status.coingecko.com/info_notices/406437 and https://www.withone.ai/knowledge/coin-gecko/conn_mod_def%3A%3AGOMBa06l410%3A%3A3qwSiul-QjKnmsWFssRNkw.
- Scoped implementation: make one deterministic selection from the bounded pool sample, preferring a supported pool with observed sells and at least 29 days of age; if none qualify, select the oldest supported pool with observed sells and expose the age limitation. Fetch a small bounded cursor sample, persist raw source observations and pagination metadata, expose aggregate add/remove context, and keep it out of risk scoring until validated. Do not reconstruct reserves or claim causal sell impact from liquidity-event flow records.
- No code, schema, deployment or provider request has been made for this feature yet. Current staging runtime smoke and CI are green; production untouched.


## Bounded CoinGecko liquidity-event capture implemented — CI green, staging builds pending — 2026-12-12

- Added a CoinGecko Pro client method for `/onchain/networks/solana/pools/{pool_address}/liquidity_events` with cursor, kind, positive USD-volume filter and per-page bounds (max 50). Unit tests cover query encoding, the per-page cap and invalid thresholds. Client implementation `9c8ece25b3a5614f79a1f0692ccb8a6a074b8a4b`; client tests `442caa49f00ab819f62c50cf45d87d3511e0a7d6`.
- Token investigation now selects from its bounded pool response only DEX IDs `pumpswap` and `meteora-damm-v2`, requires observed H24 sells, prefers pools at least 29 days old, and otherwise selects the oldest supported active pool while exposing the age-limited selection reason. It retrieves at most three cursor pages (50/page), stores the source pages as a D1 observation, and exposes pool identity/age, page/event counts, add/remove counts, total event volume, largest observed removal, cursor completeness and May-2026 history floor. It does not reconstruct reserves or add these observations to risk scoring.
- Service implementation and summary commits: `a1a420426d687a19332f7bf5e808613ead0beb8c`, `bf873565e6b74c2e630ff3140d551dbe9b4e697e`; service tests `1c405686d3630311a23e9afdda01facffd1cbea9` cover age-qualified selection, supported DEX gating, cursor continuation, and add/remove aggregation.
- CI failures and reconciliation: runs `48938259142` (commit `a1a42042...`), `48938280017` (`bf873565...`) and `48938291884` (`1c405686...`) failed typecheck because TypeScript inferred the reducer accumulator over `unknown[]` as `unknown` in the liquidity-event error-path page count. Unit tests had passed. Fixed with an explicit `reduce<number>` accumulator in commit `a0cddfb97b1717d8b328df94487822e87c12d3ed`.
- GitHub Actions CI run `48938326372` (run 555, commit `a0cddfb97b1717d8b328df94487822e87c12d3ed`) passed unit tests, typecheck, API staging bundle, artifact upload, lint and frontend build. GitHub staging publication/snapshot steps were skipped because this feature commit did not include the `[deploy-staging]` marker.
- Cloudflare connected builds for the same commit are pending: API build `89c4a926-c757-4c59-b592-14079d4a0639` is queued; web build `9b157715-dcff-4866-be39-9d72819daacf` is running. No new staging deployment is claimed until both finish and active versions are verified.
- Next: verify build outcomes/deployments, update smoke harness to assert the new optional liquidity-event contract, then run the live staging smoke. CoinGecko plan gating or absence of supported active pools must remain an explicit unavailable state, not a failure or fabricated zero. Production untouched.


## Liquidity-event capture deployed and staging-smoke verified — 2026-12-12

- Cloudflare API staging build `89c4a926-c757-4c59-b592-14079d4a0639` completed successfully for commit `a0cddfb97b1717d8b328df94487822e87c12d3ed`; API Worker version `17369e12-93b8-47c6-b1d1-4f5cb49cc564` is active at 100% traffic. Web Worker version `88f4e268-4996-46db-baa1-c05724a06267` was also deployed at 100% from the API-change-triggered web build `9b157715-dcff-4866-be39-9d72819daacf`; the subsequent UI panel change has a separate web build queued (see below).
- Staging runtime smoke run `48938630262` (harness `2026-12-12.29`, commit `31f7b25557ad95f569d213acd64bea25819d8f1b`) passed against the new API version. Web/health HTTP 200, D1 reachable, CoinGecko configured, token/wallet investigations persisted, audit subject link, session bootstrap quota and session isolation all passed.
- New liquidity-event result: selected PumpSwap pool `A6KHMiFzn9AM7VKBtVP4fZNY9bCo2jP63R9dphaW1vrq`, created 2026-02-05 (309 days old), chosen by supported-DEX + observed-sells + >=29-day age rule. One cursor page returned 3 events: 2 adds, 1 remove; total gross event volume USD 457.60; largest sampled removal USD 243.90; pagination complete. The raw three-event payload and pagination metadata were independently confirmed in staging D1 with read-only SQL. Events occurred on 2026-12-11. These are pool-level flow observations only: they do not establish net reserve changes, actor control, malicious intent or causal sell impact; not used in risk scoring.
- Token case coverage is now 0.375 (3 complete / 5 incomplete across 8 observations), verdict remains `INSUFFICIENT DATA`. Pool sample 200/10 pages truncated; holders 40 of 3,923,380; holder chart 28/30; trades 750 across ten 3-day windows with additional cursors in all ten, observed span 27 days; OHLCV 4 candles for a 30-day request. Wallet case remains partial: balances complete (2 records), trades/transfers 250 each, PnL 1,500/6,965 across five pages incomplete; four annotations persisted.
- UI now hydrates and displays supported-pool liquidity event summary (event counts, add/remove, gross flow, DEX, pool age, page completeness and history floor), explicitly labelled not scored. UI commits `8391fe4b3075a5ebb730ca0bf9fad7af2aa84905`, `6eb9faccc6c4807db54882eb8fc80ed4a1d4629b`, `9594cccceb9188794cb830c9d8d4775b327a49d5`, `1dd15e6bb2868447ec0000788c72b95ca572f84b`. A first UI CI run `48938579822` failed typecheck because the nested optional liquidityEvents object was not guarded; corrected optional chaining in `1dd15e6b...`. Final UI CI run `48938595822` is still running at time of this entry; Cloudflare web build `b9c32eab-f634-4c9a-a957-9c956b3148b4` is queued.
- Smoke harness validates optional capability behavior, supported DEX gating, age-qualified selection, 3-page/50-event bounds, add/remove arithmetic, persisted observation parity and plan-gated unavailability. Smoke link: https://github.com/leprechaunxyz/rogue-police/actions/runs/48938630262. Production Worker/D1 and Vercel untouched.


### Liquidity-event smoke and final UI CI confirmed — 2026-12-12

- GitHub Actions staging runtime smoke run `48938630262` completed successfully; companion CI run `48938630237` for harness commit `31f7b25557ad95f569d213acd64bea25819d8f1b` also completed successfully.
- Final UI CI run `48938595822` for commit `1dd15e6bb2868447ec0000788c72b95ca572f84b` completed successfully, including unit tests, typecheck, lint and frontend build. The earlier optional-property typecheck failure is reconciled; no further source correction is required.
- Cloudflare web build `c46812ae-e0fc-4610-858f-a9492ba8d912` for initial UI commit `8391fe4b...` is still running; latest build `b9c32eab-f634-4c9a-a957-9c956b3148b4` for final UI commit `1dd15e6b...` is queued. The final UI Worker deployment/version remains pending. API version `17369e12-93b8-47c6-b1d1-4f5cb49cc564` is active and runtime-smoke verified.


## OHLCV fallback provenance correction — 2026-12-12

- Investigated the partial 30-day OHLCV result against staging D1 observations. The latest SOL pool sample contained 200 pools: the investigated mint was the base token in 18 and quote token in 182. The previous implementation selected the first returned pool without checking token side, so its pool OHLCV could describe the paired asset rather than the investigated mint. This is a provenance defect, not merely a candle-count shortfall.
- Read-only D1 analysis identified eligible base-side SOL pools and showed the highest-liquidity eligible pool was SOL/USDC on Orca (about $14.35m reserve, created 2026-05-01, about $59.0m 24h volume at observation time). Selection now filters to pool relationships whose base token id is exactly `solana_<mint>` (or the raw mint id) and chooses the highest observed reserve. Quote-side pools are never used as an OHLCV substitute. If no eligible base-side pool exists, the fallback remains unavailable rather than attributing a different asset's candles.
- Added regression coverage for a higher-liquidity quote-side distractor, selecting the highest-liquidity base-side pool, and refusing fallback when only quote-side pools exist. Updated methodology text to document the base-token provenance requirement.
- First CI attempt exposed an implementation reconciliation: replacing the original pool-attribute list also removed the local `poolAttrs` aggregation still used by liquidity-reserve analysis, producing `ReferenceError: poolAttrs is not defined` across investigation tests. Restored that aggregation independently of OHLCV candidate selection. Corrected CI run `48939249548` on commit `af664b2423d58e86534182ea3510268fbab6400d` passed unit tests, typecheck, Worker bundle, lint, and frontend build; staging publish steps were skipped by the workflow's deploy-marker gate.
- One exploratory D1 query using a complex `LIKE` pattern was rejected by SQLite with `LIKE or GLOB pattern too complex`; reran read-only analysis with `instr()` exact substring predicates. No D1 data was changed.
- Cloudflare API staging build queued for commit `af664b2423d58e86534182ea3510268fbab6400d`: build UUID `c8c17c27-09d8-4032-90e9-d950dd10df78`. Deployment and runtime verification are pending. Production untouched.


### Partial token OHLCV comparison and corrected CI — 2026-12-12

- Follow-up review found that the original token-level OHLCV path returned any non-empty sample immediately, so a 4-candle partial response never attempted the now-correctly matched base-token pool. Updated behavior: when token history is partial and an eligible base-side pool exists, fetch the pool history and compare observed day-span first, then candle count. Select pool history only when it improves coverage; otherwise retain token history. A complete token-level result does not incur a redundant pool request. Pool fallback failures do not erase valid token-level partial evidence.
- Tests now cover: selecting highest-liquidity base-side pool while ignoring higher-liquidity quote-side pool; no quote-side fallback; selecting pool history when it improves a 3-candle token sample; retaining token sample when pool sample is worse; and the existing token-error fallback path.
- Intermediate CI run `48939516518` failed because it ran on the implementation commit before the corresponding test update landed; its old assertion still expected no pool request for partial token data. The test update then landed in `328c483c2efcde7b92ac28503f91463a18d42fb8`; final CI run `48939530889` passed unit tests, typecheck, API Worker bundle, lint, and frontend build.
- An earlier staging build for the intermediate commit `af664b2423d58e86534182ea3510268fbab6400d` was still queued and was explicitly cancelled before deployment to prevent deploying superseded behavior. Final API staging build queued for tested commit `328c483c2efcde7b92ac28503f91463a18d42fb8`, build UUID `adcf253c-55df-463a-8813-be4cac0e47bd`; awaiting build/deploy completion before runtime smoke. Production untouched.
- CI: https://github.com/leprechaunxyz/rogue-police/actions/runs/48939530889


## Base-token OHLCV coverage improvement deployed and runtime-verified — 2026-12-12

- Final API CI run `48939783833` passed unit tests, typecheck, staging Worker bundle, lint, and frontend build. Final smoke-harness CI run `48940050063` also passed the same repository validation stages.
- Cloudflare push-event build `d8841e2b-47b7-4ccf-83ad-29d12066cd80` for commit `da52397fcd2a924e75d8984b7a0fb007c19bd1ff` completed successfully. Staging API Worker version `c4aa0f80-aae6-4b2c-b7d7-8cc3dd587437` (version 52) is deployed 100% in deployment `4b004854-1071-468f-9629-e762fc74c206`. Production untouched.
- Runtime smoke `48940050037` passed against staging API and web. Web HTTP 200; API health HTTP 200; D1 reachable; CoinGecko configured; token/wallet investigations HTTP 200; case persistence/reopen; audit subject reference; token history; session bootstrap quota; and cross-session isolation all passed.
- OHLCV regression is now corrected in live staging: previous token-level response returned 4 daily candles (4 observed days) for a 30-day request. New result selected the highest-liquidity discovered pool where SOL is the base token, returned 30 candles, and marked 30-day OHLCV complete. Runtime output: source `pool_fallback`, 30 points, total observed volume USD `2,834,695,450.76`, observed close-to-close change `-25.837%`. The smoke harness independently checked that the selected pool was the highest-liquidity base-side pool in the persisted 200-pool sample. The pool-level series was selected because it improved the partial token-level series.
- This does not upgrade the overall token verdict: still `INSUFFICIENT DATA`, provider coverage `0.5`, 4 successful / 4 incomplete endpoints. Pools: 200 across 10 pages (collection cap); holders: 40 of 3,923,406; holder chart: 28/30 points; trades: 750 across ten 3-day windows, all ten with additional cursor pages, observed span 2,332,800 seconds (27 days), trade window not verified. Incomplete endpoint diagnostics remain explicit.
- Wallet smoke remains partial: 4 successful endpoints; balances complete (2 records); trades and transfers 250 each; PnL 1,500 of 6,965 records across five pages (incomplete); all four neutral annotations persisted. Liquidity-event capture returned 3 events (2 adds, 1 remove) from an eligible Pumpswap pool in one complete page.
- Reconciliations/failures recorded in this work: initial pool-selection patch temporarily removed `poolAttrs` still used by liquidity-reserve aggregation; restored it, with CI passing on corrected commit. An intermediate test run failed because it ran before the matching smoke-test update landed; the subsequent test commit passed. A manual Cloudflare build for an intermediate commit was cancelled while already running and had uploaded/deployed a staging version before cancellation; the subsequent push-event build deployed the final commit as version 52. A later manual build queue was cancelled before deployment. All changes and deployments were staging-only. An exploratory D1 query referenced a nonexistent `error_message` column; `PRAGMA table_info(observations)` identified the actual schema, and the follow-up query was read-only. The earlier complex `LIKE` predicate was replaced with `instr()` after SQLite rejected its pattern complexity.
- Runtime smoke run: https://github.com/leprechaunxyz/rogue-police/actions/runs/48940050037. Final smoke harness CI: https://github.com/leprechaunxyz/rogue-police/actions/runs/48940050063. Final API CI: https://github.com/leprechaunxyz/rogue-police/actions/runs/48939783833.
- Smoke harness commit `51a0a99c4aa55d1c3b90aaf8609080f25c53a166` updates its assertions to accept complete OHLCV without an incomplete-endpoint reason and verifies that any pool fallback uses the highest-liquidity observed base-side pool.


## Bounded pool-pagination cap raised and regression reconciled — 2026-12-12

- Extended the top-pool discovery ceiling from 10 to 15 pages (20 pools/page; maximum 300 records). Pagination still stops early when a short page proves the provider collection is exhausted. The provider result remains explicitly partial when the 15-page ceiling is reached; no full-universe completeness claim is made.
- CI run `48940315139` initially failed one assertion: the prior test expected 10 calls, while the new bounded implementation correctly made 15. The implementation was not weakened to satisfy the stale assertion. Updated the test to assert 15 requests, 300 records, `poolPaginationComplete=false`, `poolRecordsTruncated=true`, and an incomplete-endpoint diagnostic.
- Corrected test commit `21d9e16a190ed917cd22432d542cbe04ee10f61a`; CI run `48940322298` passed. The preceding OHLCV fallback test suite also passed in run `48939530889`. The API source currently includes both the base-token OHLCV source comparison and the 15-page pool cap.
- Current API staging deployment before this latest pagination change was Worker version `c4aa0f80-aae6-4b2c-b7d7-8cc3dd587437` (deployment `4b004854-1071-468f-9629-e762fc74c206`), already runtime-smoke verified for the OHLCV correction. A fresh staging API build was queued for commit `21d9e16a190ed917cd22432d542cbe04ee10f61a`, build UUID `0589dfc9-8bd1-4672-aa01-c855a76cb8a2`; deployment and a fresh pagination smoke are pending. Production untouched.
- CI failure and passing correction: [failed run 48940315139](https://github.com/leprechaunxyz/rogue-police/actions/runs/48940315139), [passing run 48940322298](https://github.com/leprechaunxyz/rogue-police/actions/runs/48940322298). OHLCV comparison CI: [run 48939530889](https://github.com/leprechaunxyz/rogue-police/actions/runs/48939530889).


### Fifteen-page pool cap: staging smoke, diagnostic reconciliation, and rebuild — 2026-12-12

- Staging deployment `1c0bb840-d88d-4915-b27a-59803c9835dc` (deployment `7c1eabb6-42fd-419c-85e5-c37723952007`, 100%) was verified by runtime smoke run `48940546175` / `48940546168`. Runtime returned 300 pools across 15 pages; pagination flags were `complete=false`, `truncated=true`; 30 OHLCV candles were selected from the base-token pool fallback; token verdict remained `INSUFFICIENT DATA`; health, D1, CoinGecko, wallet persistence, audit linkage, session quota and isolation passed.
- Smoke run `48940579244` failed during session bootstrap with HTTP 429 because concurrent smoke runs hit the shared quota window. The harness was hardened to honor a valid bounded `Retry-After` and retry once. A later smoke run `48940663984` reached the full investigation and correctly exposed a stale deployed diagnostic: it said “ten-page collection limit” although the API returned 15 pages. This was not a pagination-data failure; the smoke assertion now requires the diagnostic to match the configured 15-page limit.
- Corrected API diagnostic in commit `5a209ab1aec4f85e026153bc79358ba5f8167e0c` to interpolate `POOL_PAGE_LIMIT`, with regression test commit `1665ed479fcdf39d86e38c383815ed4d0ab85e2f`. Both CI runs `48940614692` and `48940621953` passed. Latest smoke harness commit `cbf411cd8b522f8f4332b5d6d34927e56206d72e`; its CI run `48940663969` passed.
- Cloudflare build `0589dfc9-8bd1-4672-aa01-c855a76cb8a2` for earlier pagination commit terminated after tests (98 API and 14 forensics tests passed) as the lint phase began; no deployment resulted. A follow-up build `bbbce1b3-87bf-4953-ac0b-fb6fff423c6f` for an intermediate smoke-harness commit was explicitly cancelled after branch advancement to avoid deploying stale code. Fresh API staging build `cb70da6f-f526-4bad-99ec-564451702be0` is queued for latest commit `cbf411cd8b522f8f4332b5d6d34927e56206d72e`; the active API version remains `1c0bb840-d88d-4915-b27a-59803c9835dc` until the new build succeeds. Production untouched.
- Smoke evidence: [15-page staging smoke passed](https://github.com/leprechaunxyz/rogue-police/actions/runs/48940546175); [stale diagnostic exposed](https://github.com/leprechaunxyz/rogue-police/actions/runs/48940663984). API fix CI: [48940614692](https://github.com/leprechaunxyz/rogue-police/actions/runs/48940614692); test CI: [48940621953](https://github.com/leprechaunxyz/rogue-police/actions/runs/48940621953); latest harness CI: [48940663969](https://github.com/leprechaunxyz/rogue-police/actions/runs/48940663969).


## Mint review, evidence-gap audit, and CI reconciliation — 2026-12-12

- Reviewed Solana mint `8VLwJvZyp8pXQtHazQXXYx4U6doBpz3hrvTi9FHDTki5`. It is valid Base58 public-key format (44 characters; decodes to 32 bytes). Staging D1 read-only lookup found no prior token investigation for this mint. No authenticated CoinGecko-backed API investigation was executed in this review, so it is not marked as tested.
- An earlier exploratory third-party snapshot was mistakenly consulted and is explicitly excluded from this review: it is not CoinGecko data, must not be used as evidence, and its token identity/metrics are withdrawn from the project assessment. Rogue Police evidence and product decisions for this case must come exclusively from CoinGecko API responses. Pair creation time and mint creation time are distinct and must not be conflated.
- Code review confirmed the sparse-collapse product gap remains: the investigation service calculates and returns 30-day OHLCV price change, but does not turn that change into a risk finding; low trade count is reported as activity metadata rather than a standalone observed/derived finding. The assessment is built from emitted evidence items, so severe market deterioration can remain unclassified when other evidence domains are unavailable. Follow-up requirement: surface verified extreme price deterioration and low observed activity as separate, clearly qualified findings, while keeping confidence/coverage separate and never inferring a rug solely from low activity.
- Reconciled recent security CI failures. Run `48942452389` exposed a stale proxy test after HMAC signing replaced unsigned forwarding. Run `48942483395` passed all 102 tests but failed API TypeScript checking because decoded signature bytes were typed as `Uint8Array<ArrayBufferLike>`. Fixed the decoder to allocate ArrayBuffer-backed bytes in commit `039b37d5e6451473176c99ab95528a207f20323d`. CI run `48942659407` passed unit tests, typecheck, staging Worker bundle, lint and frontend build. The workflow's deploy-marker gate skipped publishing/deployment; no new Worker version was deployed by this CI run.
- Cloudflare staging currently serves Worker version `55`, ID `9eb3fd7f-ce51-4bfb-9241-52a274594aec`, at 100% traffic (deployment `5fd94b1a-0a1a-4d59-99fd-40cbeb48372f`, created 2026-12-12 06:32 UTC). Production untouched. Notion's previous entry still showed an older queued build/version and needed this reconciliation.
- Evidence: [CI failure: stale proxy test](https://github.com/leprechaunxyz/rogue-police/actions/runs/48942452389); [CI failure: typed-array typecheck](https://github.com/leprechaunxyz/rogue-police/actions/runs/48942483395); [passing CI after correction](https://github.com/leprechaunxyz/rogue-police/actions/runs/48942659407); [fix commit](https://github.com/leprechaunxyz/rogue-police/commit/039b37d5e6451473176c99ab95528a207f20323d).


## 2026-12-12 — Sparse-activity market-collapse reporting (implementation in CI)

- Product priority reaffirmed: deliver a usable end-to-end investigation/report journey; avoid backend hardening that does not improve the user-facing investigation.
- Code review confirmed that CoinGecko OHLCV price change was calculated and returned as descriptive market history but was not emitted as a risk finding. Consequently, a severe price collapse could be present in the captured data yet absent from the evidence-led assessment when other evidence domains were unavailable.
- Commit `34e7348869969c60fe283c6804f9d758bcdd3c65` adds a distinct market-behaviour risk finding for CoinGecko close-to-close declines of at least 50% when at least two daily candles spanning at least two days are available. Declines of 80% or more are labelled severe. The finding explicitly says it does not alone prove a rug pull or establish cause. Incomplete OHLCV history remains labelled incomplete.
- Commit `21c85659bdf1624fa8819f2a81e7d453d94b90ab` adds a regression test for a 100% close-to-close collapse with five trades across a verified 30-day sample. Sparse trade count is emitted only as a neutral annotation when the 30-day sample is verified; it never contributes to risk scoring.
- GitHub Actions CI run `48943481601` (run 618) was observed queued, then in progress at the latest check. Unit tests, typecheck, staging Worker bundle, lint and frontend build are not yet verified. No deployment is claimed; production remains untouched.
- Next gate: resolve any CI failures, verify the regression test and full validation pass, then validate the user-facing report in staging using CoinGecko-backed data only.


### CI correction — 2026-12-12

- CI run `48943481601` passed all 103 unit tests (including 28 API investigation-service tests), then failed API TypeScript validation because the shared finding helper's evidence-class parameter excluded `annotation`. The failure was a type-contract mismatch; the new regression test itself passed.
- Commit `d4470131935835a5873664ceb01e3e6e4569e0c3` widens the helper's evidence-class parameter to the existing `Finding` evidence classes (`observed`, `derived`, `hypothesis`, `annotation`). No scoring semantics were changed.
- Follow-up CI run `48943558938` (run 620) was observed in progress after the correction. Its unit tests, typecheck, staging bundle, lint and frontend build remain unverified at this log update. No staging deployment is claimed.


### Validation and staging gate — 2026-12-12

- Follow-up GitHub Actions run `48943558938` (run 620) completed successfully: all 103 tests passed, all workspace TypeScript checks passed, the staging Worker bundle succeeded, lint passed, and the frontend production build passed. The optional GitHub prerelease-bundle steps were skipped because this commit did not carry the explicit `[deploy-staging]` marker; this is not a deployment.
- Cloudflare Workers Builds automatically queued staging API build `276fe3dc-8918-4caf-914f-95e6a71391af` for commit `d4470131935835a5873664ceb01e3e6e4569e0c3`. At the latest check it remained `queued`, with no build outcome or deployment version yet. Its build configuration targets `rogue-police-api-staging` via the existing staging trigger. Active API staging version remains `e458077d-15e9-4957-83d3-ea42aeeb1ce5` at 100% traffic; production has not been touched.
- Runtime verification of the supplied mint `8VLwJvZyp8pXQtHazQXXYx4U6doBpz3hrvTi9FHDTki5` is still pending. The staging D1 check previously found no existing investigation record, and no authenticated CoinGecko investigation has yet been run. Do not describe the feature as live until the queued staging build succeeds, the active Worker version changes, and a CoinGecko-only investigation response is inspected.


### Sparse-market reporting deployed to staging — 2026-12-12

- Cloudflare Workers Build `276fe3dc-8918-4caf-914f-95e6a71391af` completed successfully for commit `d4470131935835a5873664ceb01e3e6e4569e0c3`. Build ran `pnpm test` (103 tests passed), lint, workspace typecheck, staging Worker dry-run bundle, and `deploy:staging`; all completed successfully.
- Staging API Worker `rogue-police-api-staging` now serves version `59973c8b-2971-4f81-823b-d9275d6262c8` at 100% traffic (deployment `7adcde0b-914f-433e-92a7-4925b0ff3b72`). Deployment log confirms staging URL `https://rogue-police-api-staging.leprechaunxyz.workers.dev`. Production untouched.
- GitHub CI run `48943558938` completed successfully for the same commit; all tests, TypeScript, lint, Worker bundle, and frontend production build passed.
- Runtime health and authenticated CoinGecko investigation for mint `8VLwJvZyp8pXQtHazQXXYx4U6doBpz3hrvTi9FHDTki5` remain unverified. The existing smoke workflow is available, but the current connected GitHub actions interface is read-only for workflow dispatch, and Cloudflare API execution cannot send requests to the Worker hostname. Do not claim the actual mint report has been run. Next required gate is execute the existing staging smoke against the supplied mint from a runner that can reach the staging web/API, then inspect the persisted evidence and report. CoinGecko remains the sole product data provider; production untouched.


### Long Tail submission sprint — verified browser report and methodology v2.1 — 2026-12-12

- Live staging browser flow verified against Solana mint `8VLwJvZyp8pXQtHazQXXYx4U6doBpz3hrvTi9FHDTki5`: prefilled judge link opens, secure browser session and health checks complete, investigation submits through the CoinGecko-backed API, result renders in the web app, and the case persists/reopens through the authenticated smoke harness. Case from the first authenticated smoke: `1b028f30-3737-49d7-b85c-e06ac9273680`.
- Verified CoinGecko snapshot: -65.32% close-to-close change across two daily OHLCV candles (not a complete 30-day history); 11 holder records; ten highest-ranked returned holders sum to 99.99% of supply; CoinGecko reports mint and freeze authorities revoked; one supported-pool liquidity removal event with approx. $45,614 gross event volume and approx. one-day pool age. Holder concentration is not proof of common ownership; a pool age is not mint age; a liquidity event does not establish intent.
- CoinGecko trade request returned HTTP 408. No trade records were retrieved, so activity and sender concentration are unavailable—not zero. Initial UI incorrectly described the failure as more pages remaining and displayed zero-valued sender metrics. Fixed pagination semantics, UI availability labels and a regression test for HTTP 408.
- Fixed holder concentration evidence to derive from the ten highest-ranked returned holder records (only when ten complete percentage records exist), not the provider distribution bucket when the sample is absent. Finding now explicitly states the sample used and beta/exchange/treasury caveats. Added regression coverage.
- Added a 75% minimum complete CoinGecko endpoint-coverage gate before a HEALTHY verdict. Evidence coverage and provider coverage remain separately reported. Methodology version advanced to `rp-evidence-v2.1`; a saved case records the method that generated its verdict.
- UI refinements: prefilled shareable judge mint link; waits for secure session/API health before enabling scan; labels evidence class (observed/derived/hypothesis/annotation); verdict summary lists observed risk and reassuring observations; composite risk says “Not scored” when appropriate; unavailable trade metrics do not display as zero.
- README now contains a judge quick-start, live prefilled demo link, CoinGecko/Solana sections, hackathon-specific feature description, visible CoinGecko attribution, and a live app screenshot at `docs/assets/rogue-police-home.png`. Added `docs/hackathon-submission.md` and `docs/demo-script.md`.
- GitHub CI run `48949137918` passed: 104 tests, typecheck, Worker bundle, lint and frontend build. Cloudflare staging API build `c6f31ca3-4e63-4eea-94c8-61b1d59a851a` remains queued; Cloudflare staging web build `c49fed39-0dac-41ac-91fb-b3fd1b07d95f` is running. Do not claim the methodology v2.1 changes are deployed until active Worker versions and a fresh browser investigation are verified.
- Production remains untouched. CoinGecko remains the exclusive product data provider.
- Remaining submission gates: deploy and verify methodology v2.1 on staging; add 2–4 real screenshots/GIFs (one screenshot currently included); create and publicly host a demo video under three minutes; complete the Superteam Earn submission. Complimentary Analyst access claim deadline is 2026-12-12 23:59 UTC.


### Judge-facing staging release and verified investigation — 2026-12-12 08:00 UTC

- Live staging web app: `https://rogue-police-web-staging.leprechaunxyz.workers.dev`; judge deep link preloads mint `8VLwJvZyp8pXQtHazQXXYx4U6doBpz3hrvTi9FHDTki5`. It prepopulates the mint; the judge must click Investigate to run a fresh scan.
- Cloudflare Browser Run opened the deployed app successfully. Browser title: `Rogue Police — Solana Forensic Intelligence`. Landing screen visibly attributes market/on-chain data to CoinGecko API and describes the app as Solana-only, read-only and no-wallet-connection-required.
- Fresh authenticated UI-driven investigation completed on staging at 2026-12-12 07:59:06 local browser time. UI showed medium confidence, 63% provider-response coverage and 70% eligible independent evidence-group coverage; verdict remained `INSUFFICIENT DATA`.
- Fresh result: -65.32% close-to-close decline from two daily candles (2/30 requested candles, partial/unverified); top ten holder records 99.99% in an 11-record provider sample; one supported-pool liquidity removal event, $45,614 gross event volume; CoinGecko reports mint and freeze authorities revoked. Trade request returned HTTP 408; UI labels trade count, buy/sell volume, traders/pools and sender concentration unavailable, and warns zero retrieved records do not mean zero market activity.
- Report caveats: top-holder concentration is sampled distribution, not proof of collusion. Liquidity event is surfaced as not scored. Two OHLCV candles are not represented as a verified 30-day price history. Risk and reassuring observations remain separate from evidence coverage/confidence.
- Web UI changes (trade-timeout state, visible CoinGecko attribution, corrected OHLCV/history and sample labels) passed GitHub CI on commits `241371e`, `3dc2aa4` and `50231c4`; Cloudflare web staging latest deployment observed at 100% traffic, version `22c9859d-6a29-4683-bcfa-1137c3c12a32`. The web build for commit `50231c4` was queued at last check; do not claim newest copy commit deployed until its build completes.
- API staging latest deployment observed at 100% traffic, version `f2f1fb2f-eec9-4223-b42b-0dc87224b6c2`.
- README and submission brief include live app, preloaded judge link, public repository, hackathon-specific feature, CoinGecko attribution/use, Solana use, setup and two-minute demo script. One screenshot is present; Superteam requires 2–4 screenshots/GIFs and a public demo video (max 3 minutes). These remain submission tasks.
- Official Analytics, Data & Media listing: `https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data`. Judging criteria: usefulness, meaningful CoinGecko API use, end-to-end execution, Solana integration, design/demo; track emphasis is original and accurate insight worth sharing. Existing baseline requires a distinct feature built during the hackathon. No leaked keys or fabricated results.
- Browser screenshot capture was rate-limited by Cloudflare Browser Run; no additional screenshot was produced. Production remains untouched.


### Staging submission build verified — 2026-12-12 08:02 UTC

- API Worker `rogue-police-api-staging` active version `f2f1fb2f-eec9-4223-b42b-0dc87224b6c2` at 100% traffic; methodology `rp-evidence-v2.1` is deployed.
- Web Worker `rogue-police-web-staging` active version `ba2afc2a-a2fc-4388-a7cd-554866f1362a` at 100% traffic. Shareable judge link preloads the verified Solana mint and the app waits for secure session/API health before enabling investigation.
- Fresh browser run after the API deployment rendered the report successfully: 63% provider coverage, 70% evidence coverage, 3 independent evidence domains, -65.32% across 2/30 OHLCV candles, ten highest-ranked holder records sum to 99.99% in an 11-record sample, one supported-pool removal event, revoked mint/freeze authorities, and trade endpoint HTTP 408. UI correctly shows trade data unavailable, not zero; verdict remains INSUFFICIENT DATA with risk and reassuring observations visible.
- UI presentation fixes deployed: evidence-class labels, risk/counter-evidence verdict summary, honest unavailable metrics, unscored composite risk label, single-snapshot case comparison copy, correct holder trend units and singular pool/liquidity-event grammar.
- GitHub CI run `48949619207` passed 104 tests, TypeScript, Worker bundle, lint and frontend production build. Cloudflare web build `9b0000ee-5dad-4a0f-9f58-0a4ead8957f4` succeeded and deployed version above. API staging build `c6f31ca3-4e63-4eea-94c8-61b1d59a851a` succeeded and deployed version above.
- README now includes official hackathon listing, judge quick-start, prefilled live demo URL, CoinGecko/Solana explanations, setup instructions, attribution, full-page live app screenshot and a wallet-form detail crop. Added submission brief `docs/hackathon-submission.md` and two-minute demo script `docs/demo-script.md`.
- Remaining external submission item: public demo video under three minutes. Script is ready; do not render narration until user approves the script. Complimentary CoinGecko Analyst access claim deadline remains 2026-12-12 23:59 UTC.
- Production remains untouched; CoinGecko remains the primary market/token data provider, with separately labelled optional secondary sources documented in the latest provider decision.


### UX correction and secondary-provider integration — 2026-12-12 08:14 UTC

- User review identified that the token evidence-list “LOAD WALLET” action only populated the wallet address input. It now calls the wallet investigation workflow directly; wallet graph retrieval failures are surfaced rather than silently discarded.
- Added bottom navigation tabs for Token, Wallet, Graph and Cases. Results are separated by screen rather than stacked in one endless page. Replaced the green/gradient visual system with black/white surfaces and a restrained blue accent. Removed decorative arrow glyphs from controls. The Notion HQ emoji icon was cleared.
- The prior “Wallet graph” was a saved-case relationship list, not a live transfer network. The app now labels that fallback honestly and includes a graph renderer for actual Helius transfer counterparties.
- Added Helius Wallet API adapter and tests. It reads Solana transfer pages, aggregates incoming/outgoing counterparties, caps retrieval at five 100-transfer pages, and preserves incomplete state if the provider reports more pages or omits a cursor. Helius data is separately attributed and excluded from CoinGecko-derived token risk scoring. The Helius Free plan supports wallet balances, history and transfers; identity/funded-by endpoints are paid-only.
- Added optional `HELIUS_API_KEY` Worker-secret support and setup documentation. The secret has not yet been provisioned; until it is, the Graph tab uses the labelled saved-case fallback rather than live transfer edges.
- Official hackathon listing confirms CoinGecko must be core and explicitly permits other APIs, data and infrastructure. Source policy updated: CoinGecko primary market/token intelligence; Helius optional wallet transfers; DEX Screener optional current market cross-check.
- Added DEX Screener public Solana token-pair snapshot adapter and tests. It selects the highest-liquidity pair where the investigated mint is the base token, and exposes current price, liquidity, 24h volume, buys/sells, price change and pool metadata. The separate UI card is not scored. The official public API documents 300 requests/minute for token-pair endpoints; no historical OHLCV endpoint is documented, and pool creation time is not mint creation time.
- GitHub CI run `48950806336` passed unit tests, TypeScript, API Worker bundle, lint and frontend production build for the tabs/monochrome/wallet-graph changes. DEX Screener adapter tests passed; API route build `48950927559` passed tests, typecheck, bundle, lint and frontend build. Combined DEX Screener UI run `48950960498` passed tests, typecheck and Worker bundle; lint/frontend build were still running at log time.
- Cloudflare Workers Builds for API commit `83de0aaf` and web commit `ad4024ee` were queued at last check. Do not call these changes deployed until both builds succeed and active staging versions are verified.
- Production remains untouched. Public staging still needs a fresh browser smoke test after deployment. Helius live graph still needs the optional API key secret provisioned.


### UX data-gap summary validated — 2026-12-12 08:18 UTC

- Added a single provider-gap summary near the top of token results. Repeated unavailable metric values now use neutral em dashes / “not scored” / “not returned” labels; the panel explains that retrieval gaps are not evidence of zero activity and lists endpoint status/reason once.
- Moved the provider-gap summary into the token report (not the wallet report) after an initial TypeScript nullability failure; the corrected build passed.
- GitHub CI run `48951376801` passed unit tests, TypeScript, API Worker bundle, lint and frontend production build for commit `58bbd49197f39450b7e22fa503f457272d5424d7`.
- Cloudflare web staging build for `58bbd491` is queued. The currently active web version is `b53b7ba2-27fa-4276-b761-735fbc337d4c` at 100% traffic (from commit `130bd275`), which already includes bottom tabs, monochrome styling, the wallet action fix, Helius graph UI and DEX Screener snapshot UI. The consolidated data-gap panel is not yet deployed.
- API staging active version is `0d610929-db06-49cd-a0fe-ab8d418b98a7` at 100% traffic (from commit `83de0aaf`), including Helius and DEX Screener API routes.
- Helius secret remains unconfigured; live transfer graph requires user to add `HELIUS_API_KEY` to the staging Worker. DEX Screener requires no key.
- No fresh browser-driven smoke test was possible after the earlier Cloudflare Browser Run rate limit; do not claim post-deploy UI interaction was re-verified. Production remains untouched.


### Staging UX refresh deployed — 2026-12-12 08:20 UTC

- Cloudflare web build for commit `58bbd491` completed successfully and deployed as version `9df6168e-b581-4122-afa3-525f38574f02` at 100% traffic. This version includes the consolidated data-retrieval-gaps panel, neutral missing-value labels, bottom navigation, monochrome palette, wallet action fix, Helius graph UI and DEX Screener market snapshot UI.
- API staging remains active on version `0d610929-db06-49cd-a0fe-ab8d418b98a7` at 100% traffic, including the Helius wallet transfer graph adapter and DEX Screener snapshot route.
- GitHub CI run `48951376801` passed all tests, typecheck, API bundle, lint and frontend build for the data-gap summary. The follow-on explicit-empty-state UI commit `fbf0451c` also passed CI and its Cloudflare build is running.
- Revised the demo script to cover bottom tabs, consolidated data gaps, secondary market snapshot, and an optional Helius graph segment. The video remains unrecorded.
- The Helius secret is still not configured. Live transfer counterparties will not appear until the user creates a free Helius key and adds it to the staging API Worker as `HELIUS_API_KEY`. DEX Screener requires no key.
- No post-deploy interactive browser smoke test was possible because the browser automation service remains rate-limited. Deployment and CI are confirmed; browser behavior should still be checked manually. Production remains untouched.


### Latest staging build active — 2026-12-12 08:21 UTC

- Follow-on Cloudflare web build for commit `fbf0451c` completed successfully and deployed as version `3c37d2ca-690e-435f-a2b5-fdd2f615eea6` at 100% traffic. It includes the explicit empty state when DEX Screener returns no eligible base-token pair.
- API staging remains version `0d610929-db06-49cd-a0fe-ab8d418b98a7` at 100% traffic. Both staging Workers are on the intended release line.
- Latest UI commit CI run `48951502458` passed tests, typecheck, API bundle, lint and frontend build.
- Demo script updated to a 2:45-minute walkthrough. Public recording remains pending.
- Browser automation remains rate-limited, so deployment is verified but a new interactive browser smoke test has not been completed.


### Vercel Preview deployment and API environment — 2026-12-12 09:06 UTC

- Confirmed the existing Vercel project `rogue-police` is Git-linked to `leprechaunxyz/rogue-police` under team `leprechaunxyz-3113`. Production was not promoted or modified.
- Created branch `vercel-preview-2026-12-12` from current `main` commit `558e15e5af411a246f9fa5b969bad056f391d947` and created Vercel Preview deployment `dpl_5nhhRcXKZBRpFyCfeDVmQKGNqqoF`.
- Preview build reached `READY`; preview URL: https://rogue-police-git-vercel-preview-2026-12-12-leprechaunxyz-3113.vercel.app. HTTP fetch of the landing route returned 200, and the judge mint query was rendered into the input.
- Runtime inspection showed the frontend remained in CONNECTING state because Vercel had no `ROGUE_POLICE_API_URL` environment variable. Added that non-secret URL, scoped only to Preview branch `vercel-preview-2026-12-12`, pointing at `https://rogue-police-api-staging.leprechaunxyz.workers.dev`. No API credentials were placed in frontend environment variables.
- Redeployment to apply the new variable was rejected by Vercel with HTTP 402 `api-deployments-free-per-day` (retry after 86400 seconds). Do not claim this preview is fully API-connected until a fresh deployment after the quota window succeeds and the session/health flow is verified.
- The initial build emitted a non-fatal `fatal: bad revision ''` from the configured Ignored Build Step check, then continued to a successful Next.js build. Review/fix this check separately so future Preview builds do not emit a misleading error.
- Cloudflare staging and production remain unchanged. Next steps: once Vercel quota resets or the team plan/allowance is resolved, redeploy the same branch and verify API health, session creation, demo investigation, and sticky header behavior.


### Vercel Preview follow-up — 2026-12-12 09:07 UTC

- Updated the Vercel project's Ignored Build Step to handle an empty `VERCEL_GIT_PREVIOUS_SHA` by explicitly running the build instead of calling `git diff` with an empty revision. Existing change-scope paths are preserved. This addresses the non-fatal `fatal: bad revision ''` seen in the Preview build log.
- The project setting update succeeded. It affects future build-skip decisions only; it does not deploy, promote, or change production traffic.
- Preview branch API origin variable remains scoped to `vercel-preview-2026-12-12`. Applying it still requires a new deployment, which Vercel's free daily API deployment quota currently blocks until the retry window expires.


### Preview API isolation guard — 2026-12-12 09:09 UTC

- Found that `apps/web/src/lib/worker-proxy.ts` defaulted to the production API Worker when `ROGUE_POLICE_API_URL` was absent. That is unsafe for an isolated Preview deployment.
- On branch `vercel-preview-2026-12-12`, changed the default origin: Vercel Production retains the production API; Preview and local development default to `http://127.0.0.1:8787` unless an explicit API origin is configured. The branch-scoped Preview variable points to the Cloudflare staging API.
- Commit: `0895160e91085b7b5f69a499f0cb87f54010776b`. Draft PR [#3](https://github.com/leprechaunxyz/rogue-police/pull/3) opened for review; it has not been merged.
- GitHub Actions CI run `48956074340` is in progress. No new Vercel deployment has appeared for the updated commit; Vercel's deployment quota currently blocks the redeploy required to apply the branch-scoped variable and validate the guard at runtime.
- Do not use the earlier READY Preview to run investigations: it was built before the branch-scoped staging API origin was added and before the isolation guard commit. It is only a rendered landing-page preview at present.


### Architecture and deployment documentation reconciled — 2026-12-12 09:21 UTC

- Updated `README.md` to state that Cloudflare staging remains the canonical live/demo environment and that Vercel is currently an isolated Preview experiment pointed at the Cloudflare staging API. The Preview is not considered usable until a fresh deployment and runtime smoke test are confirmed; no production promotion is part of this work.
- Updated `docs/architecture.md` to reflect the implemented provider boundaries: CoinGecko remains the primary/scored market-token provider; DEX Screener is a separately attributed current-pair snapshot excluded from scoring; Helius is a separately attributed optional transfer/counterparty source excluded from token risk scoring. Removed obsolete statements prohibiting those integrations and corrected Preview deployment safety language.
- Main commits: `0022a96f75165ef65f01fe7ccae4beda9a01b087` (README) and `09f38e330d3761a8072288decd9931cbd6899a5a` (architecture). GitHub Actions runs `48957184765` and `48957193879` were created for these pushes; first was in progress and second queued at log time. No test result is claimed yet.
- Independently checked Cloudflare API staging bindings: `HELIUS_API_KEY` and `COINGECKO_API_KEY` secret bindings exist; the misspelled `HELUIS_API_KEY` binding has been removed. Secret values remain write-only; this verifies binding names, not provider authentication or live transfer retrieval.
- Cloudflare staging active versions remain API #66 (`593e755c-21ef-45dd-ad3b-3f928168ad96`) and web #104 (`e96271a0-c43d-43b4-9725-1ec47591ba8b`), each at 100% traffic. No staging deployment or production change was performed during this documentation update.


### Vercel Preview end-to-end acceptance and missing proxy route fix — 2026-12-14 01:55 UTC

- Latest PR #5 head: `4bc1dd07996ce1a77430fb79e16084e49c33b7c4`. Added the missing same-origin Next.js route `apps/web/src/app/api/v2/market-snapshot/[mint]/route.ts`. It validates Solana mint syntax, requires the secure browser session, and proxies to the existing authenticated API Worker route. This fixes the Preview's prior HTML 404 for the DEX Screener secondary snapshot request.
- Vercel Preview deployment `dpl_6jEjfJiViktFLi66uVDVrFGs1HMW` reached READY for the exact commit. URL: https://rogue-police-k4x2p04xq-leprechaunxyz-3113.vercel.app. Deployment protection remains enabled; a temporary share link was generated for review and expires 2026-12-15 00:45:53 UTC.
- Real Playwright browser run on the Vercel Preview confirmed: homepage HTTP 200; automatic `POST /api/v2/session` HTTP 200; `rp_session` cookie attributes `HttpOnly; Secure; SameSite=Lax`; `/api/v2/health` HTTP 200 with D1 reachable and CoinGecko configured; session-scoped history HTTP 200.
- Fresh live Wrapped SOL mint `So11111111111111111111111111111111111111112` investigation returned CoinGecko market, holder, pool, trades and OHLCV observations and persisted a partial case. Verdict remained `INSUFFICIENT DATA`; bounded top-holder/pool/trade samples and older-history pagination were explicitly caveated. The new market-snapshot proxy route no longer returns 404; the upstream DEX Screener call returned HTTP 429, which the UI labels as an unavailable secondary snapshot. No fallback data is substituted into CoinGecko scoring.
- Saved-case UI acceptance passed: token history returned the new case, `OPEN CASE` fetched the saved case and restored the report, and `EXPORT EVIDENCE JSON` downloaded a 4,374,085-byte `rogue-police.case-export.v1` JSON file with SHA-256 integrity metadata.
- Independent wallet UI acceptance passed for a CoinGecko-observed Solana transaction sender: 113 balance assets, 250 sampled trades and 250 sampled transfers. The UI labels the requested 30-day history as partial/page-limited and PnL as a bounded sample; verdict remains `INSUFFICIENT DATA`. A live authenticated Helius graph request returned one parsed transfer and one counterparty with pagination complete for that returned sample; the UI rendered the wallet SVG scope and top-counterparty list. This does not establish broad or lifetime-complete transfer history.
- Mobile acceptance at 390×844: document/body width stayed 390 px, no horizontal overflow, wallet input fit the viewport, bottom navigation remained visible, and no uncaught JavaScript errors were observed.
- Local validation on the exact branch head passed: 14 forensics tests + 118 API tests; ESLint; workspace TypeScript checks; and Next.js production build. The build output includes `/api/v2/market-snapshot/[mint]`. GitHub combined status for this commit currently reports Vercel success only; no new GitHub Actions run was attached, so local test/build evidence is recorded separately from GitHub CI.
- Updated README, architecture deployment rule, and hackathon submission brief to identify Vercel as the protected Preview UI host and Cloudflare staging as the backend. Marked live Helius graph and JSON reopen/export acceptance complete. Public demo video link (maximum three minutes) remains an external submission asset; the existing demo script has not been rendered into a video.
- This run created browser-session and investigation test records through the normal application workflow in the Cloudflare staging D1 database. No manual D1 mutation, schema change or migration was made. No canonical staging API deployment, production deployment, alias change, billing/plan change, merge or LoneWolf action occurred.


### Final Vercel Preview, OHLCV chart compatibility and dependency hardening — 2026-12-14 02:35 UTC

- Final branch head `f0518a746ddb4a52b0bdcd745161223f9dc08089`; final Vercel Preview deployment `dpl_8rm7Tysy63fJN46fCtKbRaQaggMM` is READY: https://rogue-police-583c08o21-leprechaunxyz-3113.vercel.app. Protected share URL was generated separately and expires on 15 December 2026 at 1:35:37 AM (Vercel display time).
- Fixed the chart/API-version mismatch without deploying or mutating the canonical staging API. The Preview API report did not include `marketHistory.candles`, although the saved case retained raw CoinGecko OHLCV observations. Shared forensics helpers now reconstruct close candles from those observations, deduplicate inclusive pagination boundaries, sort by timestamp, and derive exact recent-window point/day coverage. The token investigation now reopens its saved case detail after the immediate result so the chart is available on first render as well as on saved-case reopen.
- Final browser acceptance on the exact READY deployment: secure session bootstrap POST 200; staging health GET 200; token investigation POST 200; saved-case detail GET 200; history GET 200. The UI rendered 30 OHLCV points; 30D, 90D, 1Y and ALL range controls each responded; reopening the saved case retained the chart; no false zero-candle coverage warning; zero uncaught JavaScript errors.
- The optional DEX Screener market-snapshot request still returned HTTP 502 because the upstream provider responded HTTP 429. The UI reports this optional secondary snapshot as unavailable and does not use it in CoinGecko scoring. Primary token investigation, chart, case persistence and export remain functional.
- Wallet and Helius UI acceptance remains verified from the prior live run: CoinGecko wallet evidence is explicitly page-limited; the authenticated Helius graph returned one transfer and one counterparty, and the SVG graph rendered. This is completeness for the returned sample, not lifetime-complete history.
- Dependency security: upgraded Vitest to 4.1.12 in API, web and forensics workspaces; added a patched Terser override. Full `pnpm audit` reports no known vulnerabilities. Vercel project install command was changed to `pnpm install --frozen-lockfile`; the final Vercel build confirms the lockfile passes supply-chain policies and completed successfully.
- Final local validation: 21 forensics tests, 6 web proxy tests and 112 API tests passed (139 total); ESLint, workspace TypeScript checks and Next.js production build passed. Vercel Preview build completed on the exact source commit. GitHub Actions still has no new workflow run attached to this GitHub-API-written commit; local validation and Vercel build evidence are kept distinct.
- README, hackathon submission brief and architecture deployment boundary now point to the final Preview. The public demo video (maximum three minutes) remains the only identified submission asset not produced; the existing demo script has not been rendered into a video.
- The live acceptance run created browser-session and investigation records through normal application workflows in staging D1. No manual D1 mutation, schema change or migration occurred. No canonical staging API deployment, production deployment, alias change, billing/plan change, merge or LoneWolf action occurred. PR #5 remains draft, open and unmerged.


## Historical wallet intelligence first implementation — 2026-12-14

- Created a separate `historical-wallet-intelligence` branch from the frozen PR #5 head `6623f7305eb450c9667f8a719e0345f4dedebfb5`; PR #5 itself was not modified.
- Added a versioned static source registry with explicit provider access, attribution, refresh and retraction policies. It contains no fabricated or unverified wallet addresses.
- Added deterministic review signals for repeated rapid buy/sell round trips across multiple tokens and repeated multi-token sell-through. Each signal preserves thresholds and token-level observations and is explicitly not a fraud/rug verdict or automatic blacklist.
- Integrated the derived intelligence object into wallet investigation persistence/response and added a UI panel for source matches, pattern evidence and coverage.
- Older saved wallet cases without the new object remain explicitly unavailable/insufficient; no historical values are invented.
- Added unit tests for repeated patterns, sparse samples, no-clean-wallet inference and exact source-label preservation.
- Important limitation: this first implementation operates on the existing CoinGecko 30-day bounded wallet trade sample. It does not yet provide lifetime Solana coverage, token-holder cohort extraction, cross-wallet cluster analysis, or a populated third-party blacklist registry.
- RugPullRadar's free one-month key remained outstanding at the last provider check. Its public site is not scraped as an API workaround. Community lists are not ingested until their terms, provenance, scope and label semantics are verified.
- Hosting deliberately remains read-only and bundled with the existing Worker; no new Worker, D1 migration, scheduled indexer, paid source, account, secret, canonical deployment or merge was created.
- CI and runtime validation are pending for this branch. No end-to-end or live provider validation is claimed.


## Historical wallet intelligence CI validation — 2026-12-14

- GitHub Actions CI run #885 (run ID `49340317864`) passed on exact PR #6 head `34f4ae425f0f1d5bb925229e21f58094bfda3d43`.
- Passed: dependency installation, unit tests, TypeScript typecheck, API Worker dry-run bundle, lint, and frontend production build. Staging bundle publication steps were skipped.
- GitHub combined status shows Vercel failure due the daily Hobby build-rate limit; no Vercel Preview deployment was produced.
- PR #6 remains open, draft and unmerged. PR #5 remains unchanged and open/draft/unmerged.
- No Cloudflare isolated Preview deployment or interactive runtime smoke test was performed for this new branch. No live RugPullRadar key/API call occurred. CI success is not end-to-end runtime validation.


## Public historical-data source audit and final validation — 2026-12-14

- Added source catalogue entries for SolRPDS (CC BY 4.0, token/pool liquidity history), SolArchive (CC BY 4.0, raw historical Solana Parquet archive), Crime Wallets (4,816 aged-wallet-sale-listing addresses; no repository LICENSE found, so not imported), and AllenHark (referenced as a daily public Pump.fun list by Wallet Sleuth methodology; original feed/licence unverified, so not imported).
- The public-source audit is documented in `docs/historical-wallet-intelligence.md` and the source catalogue is visible in the wallet intelligence panel.
- SolRPDS is a token/pool research dataset, not wallet-level rug evidence. SolArchive is a large offline indexing source, not a low-latency API; no archive-scale indexing job was run.
- Final code head before this documentation-only append: `c277f2d2ecb5130627fb2ac359840b3748309e8c`. GitHub Actions CI #889 (run ID `49341099502`) passed: unit tests, TypeScript, Worker dry-run bundle, lint and frontend production build. Staging publication steps skipped.
- Vercel still fails with the Hobby daily build-rate limit. No Vercel Preview, Cloudflare Preview, interactive runtime smoke test or live provider validation is claimed.
- PR #6 remains open/draft/unmerged; PR #5 remains unchanged at `6623f7305eb450c9667f8a719e0345f4dedebfb5`, open/draft/unmerged. No canonical deployment, D1 mutation, secret configuration, paid data/API use or merge.


## Historical wallet intelligence cohort expansion and final CI — 2026-12-14

- Extended wallet-level review signals with token-level cohort analysis in `apps/api/src/token-cohort-intelligence.ts`. It uses the already-collected CoinGecko token trade sample (no additional provider calls) to detect: (1) at least three observed transaction senders with first observed buy-to-sell intervals within 60 minutes; and (2) at least three senders and five sells within a 10-minute interval.
- Cohort signals are explicitly review-only, remain outside the automatic verdict/risk score, preserve sender evidence and thresholds, and state that transaction senders are not assumed to be beneficial owners. Complete samples with no configured pattern are distinguished from insufficient samples; neither implies safety.
- Added a separate OFAC sanctions snapshot containing the two Solana addresses in a CC0 re-export of the US Treasury SDN list (snapshot date 2026-09-13, pinned mirror commit `2d587e997e319ebac983b2748e44f8d798638439`). It is displayed separately from rug/scam labels; the historical snapshot must be re-verified against the official current export before reliance. The same source repository's 19-entry dead-token archive is BSC-only contract data and was not imported into this Solana product.
- SolRPDS static token/pool index is bundled as 16 JSON shards. Manifest/build checks validate 19,293 token mints with at least one historically inactive pool pair. This is historical token/pool evidence, not a wallet blacklist or proof that an observed trader caused a pool to become inactive.
- Added explicit legacy-case fallback text so older saved investigations are not represented as if the new cohort or sanctions checks had been run.
- Latest GitHub Actions CI run #925 (run ID `49345712220`) passed on current PR #6 head `cf5f906922c079b6b719f112e94496ef5ebdfc2e`: unit tests, TypeScript typecheck, API Worker dry-run bundle, lint and frontend production build. Staging publication and bundle-commit steps were skipped.
- Vercel status remains failed due to the Hobby daily deployment rate limit; no current Preview deployment or interactive runtime smoke test is claimed. Cloudflare staging publication was skipped. CI success is build/test validation, not live runtime validation.
- RugPullRadar's free trial API key had not arrived at the last mailbox check. No API key or secret was configured.
- Remaining limits: CoinGecko wallet history is still bounded to its existing 30-day sample; token cohort signals cover only the returned transaction-sender sample; lifetime Solana indexing, complete buyer/seller extraction and cross-token multi-wallet clustering remain unimplemented. Silent Killer v1.3 is now catalogued as a CC-BY-4.0 research candidate, but its event-level address provenance has not yet been reviewed, so no Solana rug-wallet addresses are imported from it.
- PR #6 remains open, draft and unmerged. PR #5 remains unchanged at `6623f7305eb450c9667f8a719e0345f4dedebfb5`, open, draft and unmerged. No canonical staging/production deployment, D1 mutation, paid source, new account, secret configuration, billing change or merge occurred.


## Historical wallet-intelligence coverage test correction — 2026-12-14

- CI run 938 reached the API unit tests and exposed a bad test fixture: one missing token address out of ten still leaves 90% token-address coverage, which correctly passes the configured >=80% threshold. The test incorrectly expected that sample to be insufficient.
- Corrected the fixture to omit three of ten token addresses (70% coverage), so it now tests the intended below-threshold condition rather than contradicting the rule.
- No production logic was relaxed. The earlier test results in run 938 were 144 passing / 1 failing; rerun is required on the corrected head.


## Historical wallet intelligence coverage gates and final CI — 2026-12-14

- Wallet-level negative results now require at least 10 observed trades, complete trade/transfer pagination, and >=80% priced-trade, token-address and timestamp coverage. Token-cohort negative results additionally require >=80% sender and timestamp coverage. Positive review signals may still be emitted from partial samples, but the UI exposes the coverage and warnings.
- The wallet interval is named as the first observed buy-to-sell interval, not a lot-level holding period; the provider sample does not contain lot matching.
- Added explicit UI mapping for token timestamp coverage and regression tests for sparse token-address, sender and timestamp samples. The missing-token fixture was corrected to 70% coverage so it tests below the 80% threshold.
- GitHub Actions CI run #944 (run ID `49347944668`) passed on exact PR #6 head `209acc99342d31b73aa838c10b378135e93c1a80`: unit tests, TypeScript typecheck, API Worker dry-run bundle, lint and frontend production build. Staging publication and bundle-commit steps were skipped.
- An isolated Cloudflare web Preview was built at `https://historical-wallet-intelligence-rogue-police-web-staging.leprechaunxyz.workers.dev`; its API URL still targets canonical staging. It is not an isolated API/D1 preview, so no investigation requests were sent through it.
- Vercel Preview remains blocked by the Hobby daily deployment rate limit. No end-to-end runtime validation of PR #6 is claimed.
- The hackathon submission checklist still lacks the public demo video. No submission has been made on the user's behalf.
- PR #6 remains open, draft and unmerged; PR #5 remains unchanged at `6623f7305eb450c9667f8a719e0345f4dedebfb5`, open, draft and unmerged. No canonical staging/production deployment, D1 mutation, paid source, secret configuration, billing change or merge occurred.


## 2026-12-14 — baseline semantics clarified and Evidence Dossier active

The earlier log wording describing a “frozen baseline” is superseded by the user's clarification: the RugDossier release/reference snapshot is retained to compare the product against competitors, not to freeze development, builds or staging iteration. The `rug-dossier-release-2026-12-13` branch remains the reference lineage and PR #8 base; active implementation continues on `coinbundlecap-staging-integration`. PR #5 is a competitor-comparison reference, not a development stop. PR #8 remains active, draft and unmerged pending review.

The Evidence Dossier is implemented on PR #8:
- Token and wallet dossiers separate observed sample facts from interpretation and show evidence polarity/class/domain, source provider, endpoint/completeness, confidence/severity when recorded and related entity links.
- Token chronology uses linked source event/retrieval timestamps. Wallet chronology uses first-observed buy/sell times for qualifying patterns plus dated registry, sanctions and historical-pool records. The first-observed buy-to-sell interval is explicitly not a lot-matched holding period.
- Readable Markdown report export combines the saved v2 case record with loaded wallet behaviour, registry/sanctions, Pump.fun and SolRPDS supplements, plus token activity/OHLCV/cohort/secondary DEX Screener context when available. It includes endpoint/pagination provenance, limitations and a SHA-256 digest; structured JSON remains canonical.
- SolRPDS source attribution includes the pinned CC BY 4.0 source commit and dated source window. Secondary DEX Screener data remains contextual and is not promoted to the risk score.
- Report output escapes untrusted text, accepts only HTTPS source links and avoids fabricated placeholder explorer links or empty token sections in wallet-only reports.
- Tests cover provenance, chronology, missing data, report supplements, licensing, source limitations and URL/text sanitization.

No production deployment, D1 write/migration, paid service, merge or hackathon submission is authorized by this work. The web preview Worker is a branch-specific deployment, but its API URL points to the canonical staging API; the API preview also binds the existing staging D1. Do not run stateful investigation/save flows in this preview. No D1 writes were performed.


## 2026-12-14 — Evidence Dossier branch preview deployed

Cloudflare Workers Builds preview build `b43c0028-a17c-4c9a-aa81-d837c2fb51ae` succeeded for application commit `c813d62a39dda54824dd2acc9ae9bf04a58be5c7`. It ran workspace tests, lint, typecheck, Next.js/OpenNext production build and `wrangler preview`. The build logs show 157 API tests, 24 web tests, 3 forensics tests and 3 token-pool dataset checks passing.

- Branch preview alias: https://coinbundlecap-staging-integration-rogue-police-web-staging.leprechaunxyz.workers.dev
- Unique preview deployment: https://8df0e1c1-rogue-police-web-staging.leprechaunxyz.workers.dev
- API preview: https://coinbundlecap-staging-integration-rogue-police-api-staging.leprechaunxyz.workers.dev (API source unchanged since its successful preview build).
- GitHub CI #1046 passed on the tested application commit; follow-on CI #1051–#1055 passed on documentation updates. No application-source changes followed c813; the current branch head changes only documentation.
- The web preview is a branch-specific Worker but its `ROGUE_POLICE_API_URL` still points to the canonical staging API. The API preview also binds the existing staging D1. No stateful smoke flow was run, no D1 write/migration occurred, and no production/canonical staging Worker was updated.
- Browser retrieval could not access the preview hostname; deployment success is confirmed from Cloudflare build logs, but runtime HTTP health remains unverified.



## 2026-12-14 — Preview session-write boundary

Source review of `apps/web/src/components/investigation-console.tsx` and `apps/api/src/index.ts` confirms the branch Preview UI automatically POSTs `/api/v2/session` on mount. When opened without a valid preview-origin session cookie, the API inserts a row into the existing staging D1 `browser_sessions` table. The preview UI is therefore not read-only merely on page load. No preview browser session was created. Do not open it in a fresh browser context or run investigation/save flows until the user explicitly authorizes the D1 write.


## 2026-12-14 — Isolated PR #8 Preview verified and provider API docs located

The previous Preview notes above describe an earlier configuration and are superseded by this update. The Web Preview no longer targets canonical staging API/D1.

- API Preview build `ba1856a9-f439-4eff-ac37-45e2957f003f` succeeded on source commit `b6b3f0d202e17546eea87a6440def56011d7dc93`. API Preview URL: https://coinbundlecap-staging-integration-rogue-police-api-staging.leprechaunxyz.workers.dev.
- API Preview Wrangler `[previews]` D1 binding is `rogue-police-preview-db`, ID `552ecff0-0fe1-4170-9185-dec4bbb135de`, separate from canonical staging and production.
- Web Preview build `00d6450d-c2d6-4c5c-ab0e-f33721b1f76c` succeeded on Preview-routing commit `ff93bfca118a926012d2129b649ad44dc76189d7`. The Preview-only `ROGUE_POLICE_API_URL` points to the branch API Preview. Web Preview URL: https://coinbundlecap-staging-integration-rogue-police-web-staging.leprechaunxyz.workers.dev.
- GitHub Actions runs `49370532268` and `49370734475` passed all validation jobs. A docs-only update on commit `816ef48bbefc65693972569dc60b933023079014` also passed CI run `49393290075`. Latest docs commit: `867f47bf9486f43f4450af11acb7ee7c9f386a98`; no app source changed after the previously green app head.
- No Preview D1 session/case was created. First load creates a session only in the disposable Preview D1; browser-driven UI smoke testing remains outstanding because available browser retrieval cannot access the Cloudflare Preview host.
- Provider source discovery: official RugPullRadar About page documents a JSON API covering rug records/net profit, deployer histories, flagged-deployer list and statistics, with `x-api-key` or Bearer auth; API entry point is https://rugpullradar.online/developers. Public Terms say automated flags/figures are estimates and may be wrong, and describe correction/retraction/removal semantics. Exact authenticated endpoint paths, response/pagination schemas and update/retraction fields still need to be obtained. A follow-up email requesting OpenAPI/Postman/sample responses was sent in the existing provider thread at 22:12 UTC. No adapter is implemented or claimed.
- PR #8 description, `docs/hackathon-submission.md` and `docs/historical-wallet-intelligence.md` now reflect the successful isolated Preview and the known provider API scope. PR #8 remains open, draft and unmerged.
- No canonical staging or production D1 write, production deployment, paid service, merge or hackathon submission occurred.


## 2026-12-14 — Final provider caveats and submission checklist sync

- Public provider docs and terms are now linked from `docs/historical-wallet-intelligence.md` and `docs/hackathon-submission.md`. The brief states that provider flags are automated estimates subject to correction/retraction/removal and must be shown as attributed review leads, not established facts. It records the provider's free attributed-use confirmation and separate commercial agreement requirement for paid features.
- Submission checklist now marks both isolated Cloudflare Preview builds as verified and keeps live browser smoke testing as a separate unchecked gate. The Preview DB is disposable and separate; no session/case was created.
- Latest PR #8 head: `71a87a70ad2bac45cc458d694ecc6eb9193f46b4`. The latest runtime-source commit remains `c813d62a39dda54824dd2acc9ae9bf04a58be5c7`; later differences are the Preview-only web API target and documentation. CI #1062 passed after the Preview routing change; subsequent changes are documentation-only.
- Provider API endpoint/schema request was followed up by email; no reply received yet. No adapter is implemented or claimed.
- Actual demo recording remains outstanding. The evidence-case-study PDF layout correction could not be completed due to a file-generation tool rate limit. No production deployment, canonical staging/production D1 write, merge, paid purchase or hackathon submission occurred.


## 2026-12-14 — PR #8 preview and CI reconciliation

- Verified GitHub Actions CI #1076 on current PR #8 head `2d861f25414d18d0414d58ebf0c086efeab7d054`: unit tests, typecheck, API Worker bundle, lint and frontend production build all passed; staging publish and bundle snapshot were skipped.
- Read-only Cloudflare Builds API check confirmed the PR #8 branch Preview has successful API build `7bba0081-ca9e-47c0-ade3-e6df71d804e7` and Web build `1ae5aa5e-1ebc-4b1d-add2-16a5533a8635`, both on application-code commit `815e272fd0fb0dc6fcfcc26c2e731711903fe920`. The current PR head has later documentation-only commits; CI #1076 passed on that head.
- Reconciled stale provider metadata: removed the unused RugPullRadar source row from the local wallet-risk registry. No CoinBundleCap/RugPullRadar adapter, credential, external API contract or outreach is retained.
- Corrected README deployment wording to identify Cloudflare branch Preview, not Vercel, as the isolated Preview environment.
- Browser acceptance remains outstanding. The first browser load creates a session row in disposable Preview D1; no Preview D1 write was made because explicit approval for even disposable Preview writes has not been given.
- PR #8 remains open/draft/unmerged. No canonical staging promotion, production deployment, merge or hackathon submission occurred.


## 2026-12-14 — CI #1077 and Preview rebuild

- CI #1077 (`49402544622`) passed on the current PR #8 head after the local wallet-risk registry cleanup: unit tests, typecheck, API Worker bundle, lint and frontend production build passed; staging publish/bundle-snapshot steps skipped.
- The latest PR #8 API Preview build (`9858930e-40a6-4713-90c9-6f64806d99e6`) succeeded on commit `c81bcec81320028f5f65154cc6b181958b9ea8d8` and deployed to the existing Preview URL. Cloudflare build logs show 148 API tests passed, 24 web tests passed, 27 forensics tests passed, and 3 SolRPDS parser tests passed.
- The latest Web Preview rebuild (`fcdf4109-6a9d-4ea5-9e6a-3bff2f1b6680`) was running at this checkpoint; prior Web Preview build `1ae5aa5e-1ebc-4b1d-add2-16a5533a8635` succeeded on application-code commit `815e272fd0fb0dc6fcfcc26c2e731711903fe920`.
- Browser acceptance remains outstanding and is held until explicit approval for the disposable Preview D1 session/case writes required by the flow.


## 2026-12-14 — latest PR #8 Cloudflare Previews green

- Confirmed Cloudflare API Preview build `9858930e-40a6-4713-90c9-6f64806d99e6` and Web Preview build `fcdf4109-6a9d-4ea5-9e6a-3bff2f1b6680` both completed successfully on cleanup commit `c81bcec81320028f5f65154cc6b181958b9ea8d8`. Both updated the existing PR #8 Preview URLs; no canonical staging or production deployment occurred.
- CI #1077 passed on the current PR head. The API Preview build logs recorded 148 API tests, 24 web tests, 27 forensics tests and 3 SolRPDS parser tests passing; the Web Preview build completed its own test/lint/typecheck/Cloudflare build/deploy pipeline successfully.
- Browser acceptance is the only outstanding technical validation gate before final release review. The first browser visit writes a session row to the disposable Preview D1; that write is not authorized yet, so no browser session or case has been created.


## 2026-12-14 — Vercel Preview isolation check

- Read-only Vercel inspection found a READY PR deployment on the current branch, but the project environment-variable inventory did not show a branch-specific `ROGUE_POLICE_API_URL` for that branch. The only visible branch-scoped API-origin variable is attached to a different legacy preview branch and points to canonical staging.
- The Vercel Preview was not opened or used for acceptance because its backend routing is not proven isolated from canonical staging. No Vercel project settings or environment variables were changed.
- The Cloudflare PR #8 Preview remains the only verified isolated UI/API pair: its Web Preview config explicitly routes to the matching API Preview, and the API Preview config binds the disposable `rogue-police-preview-db`.


## 2026-12-14 — Preview session audit and final documentation CI checkpoints

- Corrected the earlier Preview-acceptance status: a later read-only audit found one application-level `browser_sessions` row created at `2026-12-14T22:20:01.663Z` and two `api_rate_limits` rows. The origin of that app session cannot be attributed from D1 metadata alone. Preserve it; do not assume it belongs to a browser automation attempt or delete it.
- The isolated Preview D1 still has zero rows in `investigations`, `observations`, `entities`, `evidence`, `findings`, `investigation_snapshots` and `audit_events`. The Cloudflare Browser Rendering session inventory is empty. Therefore the application session bootstrap has been exercised at least once, but no token/wallet investigation, case persistence, dossier rendering or export has been browser-verified.
- The first Cloudflare Browser Rendering attempt returned HTTP 429 with a 7,099-second retry window before an automated browser session started. For safety, do not retry before 00:20 UTC on 15 December 2026. The user has authorized disposable Preview D1 session/case writes for acceptance; canonical staging and production D1 remain untouched.
- CI #1095 (`49408288952`) passed on PR #8 head `9d96e75489d2b8de78a35463c12d8686ceea3d38`: unit tests, typecheck, API Worker bundle, lint and frontend production build passed; staging publish/deploy and bundle-snapshot steps were skipped.
- Documentation synchronization commit `94acf54c6dbe087937306d293fbac4df098b50ca` updated `docs/hackathon-submission.md` to distinguish CI #1092's earlier application/docs head from CI #1095's checkpoint. CI #1096 (`49409591686`) passed on that docs-only head with unit tests, typecheck, API Worker bundle, lint and frontend production build successful; staging publish/deploy and bundle-snapshot steps were skipped.
- Follow-up documentation commits `f977ced115b5c5274ad32a20ca7475ab371cbb27` (README) and `092b3b797b37e009e2b45b30d2abf6decfde6295` (submission brief) synchronize the CI record and correct the historical-head wording. CI #1097 (`49409836944`) was running on the latter head at the time of this entry.
- No application source changed after the isolated Preview runtime builds on `b8a86ea372d97c749bbb5fb6de756fdfc4514528`. PR #8 remains draft/unmerged. No canonical staging or production deployment, merge, paid service, provider outreach or hackathon submission occurred.


## 2026-12-14 — follow-up documentation CI status

- CI #1097 (`49409836944`) completed successfully on submission-brief docs commit `092b3b797b37e009e2b45b30d2abf6decfde6295`; unit tests, typecheck, API Worker bundle, lint and frontend production build passed. Staging publish/deploy and bundle-snapshot steps were skipped.
- Corrected one remaining phrase in `docs/hackathon-submission.md`: CI #1095 is now described as passing on the PR #8 head at that checkpoint, not as the current head. This is a wording-only correction.
- CI #1098 (`49409938306`) is running on the preceding General Log commit `2ed6f7445554db9acd31d0b6e16ef21f6e31facd`; the correction above will trigger another docs-only CI run.


## 2026-12-14 — Vercel Preview isolation pivot

- Per user direction, pivoted the acceptance path from Cloudflare Browser Rendering to Vercel Preview rather than waiting for the Cloudflare browser cooldown.
- Read-only Vercel inspection confirmed the `rogue-police` project is on the Hobby team, with SSO protection enabled. The only previously configured `ROGUE_POLICE_API_URL` Preview variable was scoped to a different legacy branch and pointed at canonical staging.
- Added a branch-scoped Preview-only `ROGUE_POLICE_API_URL` for `coinbundlecap-staging-integration`, targeting `https://coinbundlecap-staging-integration-rogue-police-api-staging.leprechaunxyz.workers.dev` (the API Preview bound to disposable `rogue-police-preview-db`). No production or canonical-staging environment variable was changed.
- Hardened `apps/web/src/lib/worker-proxy.ts` so Vercel Preview defaults to that isolated API Preview when no explicit URL is present; added a unit test. Runtime change commit `482557f49e101a0264443318387e606fc566d24f`; unit-test commit `52c24317e650e7cd0a5c7dad3c7ac08b9a7ac242`; CI #1101 (`49412239732`) passed on that code/test head. Later docs-only commits bring current PR head to `e3710af1c49745f6ee92d8837fa7788bde4646cd`.
- GitHub Actions CI #1101 (`49412239732`) passed on the exact current head: unit tests, typecheck, API Worker bundle, lint and frontend production build succeeded. Staging publish/deploy and bundle-snapshot steps were skipped.
- A Vercel deployment created through the API was canceled by the project's Ignored Build Step because the requested commit was documentation-only. A subsequent fresh deployment request for the runtime Preview returned HTTP 402 `api-deployments-free-per-day` with a 24-hour retry. The latest READY Vercel deployment predates the branch-scoped API setting and is unsafe for app session/case writes. No Vercel Sandbox, plan upgrade, paid workaround or billing change was used.
- Live browser acceptance remains outstanding. Do not use the stale Vercel deployment or route writes to canonical staging. PR #8 remains draft/unmerged; no production deployment, canonical staging write, merge or hackathon submission occurred.


## Vercel-first demo and submission documentation reconciliation — 14 December 2026

- Corrected `docs/demo-script.md`: browser acceptance and the real demo recording now require a fresh Vercel Preview configured for the isolated API Preview and disposable `rogue-police-preview-db`. The stale READY deployment is explicitly unsafe for session/case writes; Cloudflare Browser Rendering is no longer the primary acceptance route.
- Updated `docs/hackathon-submission.md` to remove the old Cloudflare Preview as a judge-facing UI link. The isolated API Preview is documented only as the backend target; no verified judge-facing Evidence Dossier URL exists until a fresh Vercel Preview is deployed and accepted.
- Updated README to distinguish canonical staging (merged PR #6) from PR #8's unaccepted Evidence Dossier. It no longer points judges to the Cloudflare Preview for the newer workflow.
- CI #1105 (`49413829618`) passed on demo-script commit `886bf8727dbd5cf3bab8aa06d364f5cfd90749bb`: unit tests, typecheck, staging Worker bundle, lint and frontend production build passed; staging publish/deploy and bundle-snapshot steps were skipped. Subsequent README and submission-brief changes are documentation-only.
- PR #8 remains open, draft and unmerged. Vercel's Hobby deployment API cap remains the blocker; no new deployment, browser acceptance, paid workaround, canonical staging/production mutation, merge or hackathon submission occurred.


## Evidence report Markdown injection hardening — 14 December 2026

- Static review found several provider-/case-controlled timestamp fields were normalized for control characters but emitted without Markdown escaping. This left case created/updated times, source event/retrieval times, wallet first-buy/first-sell times, registry observation dates, sanctions snapshot dates and optional Pump.fun dates vulnerable to Markdown structure injection.
- Updated `apps/web/src/lib/evidence-report.ts` to pass displayed metadata through the Markdown text escaper; values used for Solscan URL construction remain separately encoded. Missing observation timestamps retain the explicit `Not recorded` label.
- Added a regression test covering malicious Markdown links in case metadata, observation timestamps, wallet signal timestamps and registry dates.
- CI #1113 (`49414811606`) passed on the first sanitization/test patch. CI #1114 (`49414984982`) passed on follow-up commit `70f0a93ffbb458094b73e7b026d9082732934088`: unit tests, typecheck, staging Worker bundle, lint and frontend production build all succeeded; staging publish/deploy and bundle-snapshot steps were skipped.
- This is a report-rendering security hardening change only. No staging/production deployment, D1 write, merge, paid service or hackathon submission occurred.


## Vercel Preview became READY; SSO remains the acceptance gate — 14 December 2026

- Vercel Git-connected Preview deployment `dpl_H4RhYNA7ZYALJpSg2JMTGFYU33KR` is READY at `https://rogue-police-pdqmzammd-leprechaunxyz-3113.vercel.app`, branch `coinbundlecap-staging-integration`, source commit `e383290069a1348255a2752ca01f21840fd8621a`, created 2026-12-14 23:00:06 UTC.
- Read-only Vercel environment metadata confirms Preview-only `ROGUE_POLICE_API_URL` is scoped to this branch and points to `https://coinbundlecap-staging-integration-rogue-police-api-staging.leprechaunxyz.workers.dev`, which binds the disposable `rogue-police-preview-db`. No production or canonical staging variable was changed.
- The READY deployment includes the Markdown timestamp sanitization patch, but predates the small follow-up runtime commit `70f0a93ffbb458094b73e7b026d9082732934088` that preserves explicit `Not recorded` labels for absent observation timestamps. A new exact-head deployment request returned HTTP 402 `api-deployments-free-per-day` (retry after 24 hours).
- Project SSO protection is enabled. No share/bypass link was created, no SSO protection was changed, and no browser session/case write was made against this deployment. The deployment is not yet browser-accepted or judge-ready.
- Updated README, submission brief and demo script to reflect the READY-but-protected Preview, confirmed API-origin configuration, exact-head deployment quota and remaining acceptance gate. PR #8 remains draft/unmerged; no canonical staging/production change, paid workaround or hackathon submission occurred.


### Public Vercel app alias established — 14 December 2026 23:12 UTC

- Assigned the verified project custom domain `rogue-police.vercel.app` to READY Preview deployment `dpl_H4RhYNA7ZYALJpSg2JMTGFYU33KR` (source commit `e383290069a1348255a2752ca01f21840fd8621a`). The prior alias target was replaced; no production Cloudflare Worker or D1 was changed.
- Read-only Vercel metadata confirms the branch-scoped Preview `ROGUE_POLICE_API_URL` points to the isolated PR #8 API Preview and disposable D1. The deployment's server-rendered landing page returned HTTP 200 via the authenticated Vercel fetch path. This does not constitute interactive browser acceptance or unauthenticated external-browser verification.
- The READY deployment predates final runtime follow-up `70f0a93ffbb458094b73e7b026d9082732934088`; the exact-head deployment remains blocked by the Hobby daily API cap. CI #1117 (`49415785674`) passed on PR head `0a7b50a97300f98ff82802a672eb0084f36c1978`.
- Updated README and submission brief with the public alias and precise acceptance caveats. PR #8 remains draft/unmerged. No case data was written, no production/canonical-staging change was made, and no hackathon submission was performed.


### Preview API health blocker — 15 December 2026 23:13 UTC

- Read-only GET through the public Vercel alias `https://rogue-police.vercel.app/api/v2/health` returned HTTP 200 and `databaseReachable: true`, but `coinGeckoConfigured: false` and `heliusConfigured: false`. The app shell is served; live CoinGecko investigations cannot be considered ready.
- Cloudflare Workers Previews do not inherit production secrets. The canonical `rogue-police-api-staging` script has the existing `COINGECKO_API_KEY` secret, while the branch Preview has a separate runtime configuration and no inherited key. Secret values are write-only and were not read or exposed.
- The branch Preview is `coinbundlecap-staging-integration`, under the parent Worker `rogue-police-api-staging` (it is not a separate Worker). Cloudflare Previews do not inherit production secrets. If a Preview-only key is eventually authorized, the dashboard path is Workers & Pages → `rogue-police-api-staging` → select Preview `coinbundlecap-staging-integration` → Settings → Variables and secrets. The key must be re-entered manually; do not use Previews Base or modify canonical staging. No CLI command or key-sharing request is being made.
- Until that Preview-only secret exists, no token/wallet investigation, case save/reopen, dossier export or demo recording is claimed as accepted. No D1 case rows were created; only read-only health was checked. PR #8 remains draft/unmerged and no submission was made.

## TokenCasebook rebrand — 15 December 2026

- Adopted **TokenCasebook** (Token + Casebook) as the product brand: a plain-language name for investigating Solana tokens and wallets, connecting evidence, and producing case reports. The existing blue visual identity is retained.
- Updated the app's page metadata, visible wordmark and footer, and Evidence Dossier download filenames.
- Updated README, hackathon submission brief, demo script, Evidence Dossier guide, historical-wallet-intelligence guide and this engineering log on PR #8.
- Renamed the Vercel project to `tokencasebook`; attached `https://tokencasebook.vercel.app` to the `coinbundlecap-staging-integration` Preview branch. The prior `https://rogue-police.vercel.app` alias is configured as a redirect to the new brand URL.
- Checked `tokencasebook.com` and `tokencasebook.app`; both appeared available. No domain was purchased and no paid service was used.
- The GitHub repository slug `leprechaunxyz/rogue-police` and internal `@rogue-police/*` workspace package scopes remain legacy technical identifiers. The connected GitHub actions do not expose a repository-rename operation; no repository recreation or risky package-scope migration was attempted.
- PR #8 remains open, draft and unmerged. No production deployment, canonical staging change, database mutation, provider-secret change, merge or hackathon submission was performed.

## TokenCasebook deployment gate — 15 December 2026

- CI #1122 (`49419178540`) passed on brand migration commit `22bfef4203baa28f024d740266ccfcfc2d79ecb5`: unit tests, typecheck, staging Worker bundle, lint and frontend production build succeeded; staging publish/deploy and bundle-snapshot steps were skipped.
- The Vercel project is renamed `tokencasebook`. `https://tokencasebook.vercel.app` is verified and attached to the `coinbundlecap-staging-integration` Preview branch. The former `https://rogue-police.vercel.app` alias is configured to redirect to the new address.
- Attempted one exact-head Vercel Preview deployment from the current PR branch. Vercel rejected it with HTTP 402 `api-deployments-free-per-day` and a 24-hour retry window. No plan upgrade, payment, or paid workaround was used.
- The new alias still resolves to the last READY Preview deployment, commit `c0027dbf89ddc221d3d26e3399f5b95724101baa`, which predates the TokenCasebook wordmark. The source rebrand is committed and CI-verified but is not yet live in the deployed UI.
- README, hackathon submission brief and demo script now state this limitation. No production or canonical staging deployment, D1 mutation, secret change, merge or hackathon submission occurred.

## TokenCasebook brand guide and UI token audit — 15 December 2026

- Added `docs/brand-identity.md` documenting the Token + Casebook naming rationale, the Solana token/wallet intelligence descriptor, “Evidence before verdict” positioning, calm source-first voice, and the existing blue/periwinkle design tokens.
- Confirmed the current primary accent is `#A8B7FF`, positive accent `#C8D0FF`, and risk indicator `#FF7373`; the overall visual identity remains dark neutral with blue accents, not danger-red.
- Updated the stylesheet's product-pass comment to TokenCasebook and linked the brand guide from the README and hackathon submission brief.
- CI #1122 passed on the preceding brand migration head; these latest changes are documentation/style-comment-only and will receive a fresh CI run. The new Vercel deployment remains blocked by the 24-hour Hobby daily deployment API quota; the alias currently points to the prior READY build, not the new wordmark.

## TokenCasebook deployment completed — 15 December 2026

- Correction to the immediately preceding deployment-gate entry: although a direct Vercel deployment API request returned HTTP 402 due to the Hobby daily API cap, the subsequent Git-connected Preview deployment completed automatically.
- Vercel project `tokencasebook` now has READY deployment `dpl_5ttfpics1QxvfnEjtUo1MqHm7biH` at `https://tokencasebook.vercel.app`, built from PR branch commit `c4b2ff741fc88de56dd9f2550c6a9d801044642c`. The alias now points to this deployment. Authenticated HTML fetch returned HTTP 200 and verified the `TokenCasebook` wordmark, page title and application metadata.
- The former `https://rogue-police.vercel.app` alias returns HTTP 307 and redirects to the new TokenCasebook address.
- API health returns HTTP 200 and confirms Preview D1 is reachable, but reports `coinGeckoConfigured: false` and `heliusConfigured: false`. No CoinGecko investigation can yet be accepted as working.
- The project SSO policy remains enabled. The connected fetch path is authenticated; unauthenticated judge access has not been independently verified. No SSO/bypass settings were changed.
- CI #1131 (`49419872320`) passed on PR #8 head `d9e8ff6774f7a9489674b6c565c6f5b30a830b06`. Follow-up docs updates are in progress under CI #1133 (`49420200267`).
- Updated README, hackathon submission brief, demo script and brand guide to reflect the READY deployment and remaining API/access gates. Updated Notion Project HQ deployment status.
- No paid plan change, production/canonical-staging deployment, production/canonical-staging D1 mutation, secret-value access, merge or hackathon submission occurred.

## TokenCasebook documentation CI follow-through — 15 December 2026

- CI #1134 (`49420295701`) passed after the deployment-status documentation and Notion sync: unit tests, typecheck, API Worker bundle, lint and frontend production build succeeded; staging publish/deploy and bundle-snapshot steps were skipped.
- CI #1135 (`49420367861`) passed on documentation checkpoint `fc7fcd7f6b9fb500ccb45a621705ed2a8bc33ccd` with the same validation steps green. The latest README, submission brief and demo-script CI references now point to #1135.
- TokenCasebook remains deployed on READY Vercel Preview `dpl_5ttfpics1QxvfnEjtUo1MqHm7biH`; the API health endpoint still reports D1 reachable but CoinGecko unconfigured. SSO and interactive browser acceptance remain outstanding.
- PR #8 remains draft and unmerged. No production/canonical-staging change, secret-value access, billing change, merge or hackathon submission occurred.

## TokenCasebook final docs checkpoint CI — 15 December 2026

- CI #1137 (`49420608214`) passed on branch head `25f2fbf04467bb7d79ed0f7e7a078c01b3b70534`: unit tests, typecheck, API Worker bundle, lint and frontend production build all succeeded; staging publish/deploy and bundle-snapshot steps were skipped.
- README, hackathon submission brief and demo script now identify #1137 as the latest verified docs-only checkpoint.
- The rebranded Vercel Preview remains READY at `https://tokencasebook.vercel.app`; API health is HTTP 200 with D1 reachable, but the isolated API Preview still lacks `COINGECKO_API_KEY`. No keyless fallback was substituted: current public documentation does not establish that unauthenticated access covers the full Onchain DEX and wallet endpoint set used by this product, so it is not a safe replacement for the configured CoinGecko API credential.
- SSO protection remains enabled and unauthenticated judge access is not confirmed. Browser acceptance and the real demo recording remain outstanding. PR #8 remains draft/unmerged; no submission or production/canonical-staging change occurred.

## TokenCasebook CI #1141 — 15 December 2026

- CI #1141 (`49420989851`) passed on documentation checkpoint `65ceed624ae89c52360ffa5609e5081c9077d5d2`: unit tests, typecheck, API Worker bundle, lint and frontend production build succeeded; staging publish/deploy and bundle-snapshot steps were skipped.
- The latest General Log clarification records the exact Cloudflare hierarchy: parent Worker `rogue-police-api-staging`, branch Preview `coinbundlecap-staging-integration`; it is not a separate Worker. The Preview has D1 only and no CoinGecko secret.
- TokenCasebook Vercel deployment remains READY. API health remains HTTP 200 with D1 reachable and CoinGecko unconfigured. SSO/public access, live browser acceptance and demo recording remain outstanding.
- PR #8 remains draft/unmerged. No production/canonical-staging change, secret-value access, billing change, merge or hackathon submission occurred.

## TokenCasebook CI #1143 — 15 December 2026

- CI #1143 (`49421186758`) passed on documentation checkpoint `7e352aa9b0df796209a0b64053dceee0fa0396eb`: unit tests, typecheck, API Worker bundle, lint and frontend production build succeeded; staging publish/deploy and bundle-snapshot steps were skipped.
- Replaced the obsolete repository-root Wrangler secret command in the earlier Preview health entry with the verified Cloudflare dashboard path and correct parent Worker/Preview names. No CLI action is being requested.
- The current TokenCasebook deployment and API health remain unchanged: branded app READY; isolated D1 reachable; CoinGecko secret absent; SSO and live browser acceptance unverified.
- PR #8 remains draft and unmerged. No production/canonical-staging change, secret-value access, billing change, merge or hackathon submission occurred.

## TokenCasebook API health branding deployed — 15 December 2026

- Updated the API health response service identifier from `rogue-police-api` to `tokencasebook-api` and added a regression assertion. Code commit: `04bbcc2e529cf18a4d6aa8dbc05f536c37cc952a`; test commit: `1f7a19990514d8ea373107ecdf43a9afb7a9fb7d`.
- CI #1146 (`49421476025`) passed: unit tests, typecheck, API Worker bundle, lint and frontend production build all succeeded; staging publish/deploy and bundle-snapshot steps were skipped.
- Deployed the updated bundle to the isolated Cloudflare branch Preview as deployment #15 (`d3babb70-a1fc-4e4f-b406-7a186f0ad865`), retaining only the Preview D1 binding. No secret or canonical staging binding was added.
- Verified through the TokenCasebook Vercel app proxy: `/api/v2/health` returns HTTP 200, `service: tokencasebook-api`, and `databaseReachable: true`. It still reports `coinGeckoConfigured: false` and `heliusConfigured: false`.
- The branded health response is deployed; CoinGecko-backed investigations, unauthenticated judge access, browser acceptance and the real demo recording remain outstanding. PR #8 remains draft and unmerged.

## TokenCasebook Trace navigation and plain-language pass — 15 December 2026

- Created branch `restore-trace-plain-language` from `coinbundlecap-staging-integration`; no changes were made to the default branch or production.
- Restored a visible **Trace** navigation tab. It opens the existing wallet investigation view, preserving wallet lookup, linked-wallet checks and saved wallet cases.
- Rewrote major navigation, action labels, investigation summaries, wallet report headings, data coverage explanations, comparison labels and risk caveats in simpler English. Preserved source attribution, incomplete-data warnings and the distinction between observations and conclusions.
- Added `docs/ui-language-guide.md` with preferred wording, writing rules and accuracy requirements for the remaining interface copy.
- Code commit: `acbb7b4fb122b68b2fb96fb1c579260ea4c28f90`. A full build/test run and visual review are still required; this entry does not claim the entire interface has passed language QA.
- No merge, production deployment, canonical staging write or hackathon submission was made.


## Trace navigation and plain-language UI pass — final validation — 15 December 2026

- Restored the **Trace** navigation label for the existing wallet activity investigation view. The underlying wallet lookup and linked-wallet investigation logic is unchanged.
- Rewrote the main token and wallet investigation copy: navigation, actions, report headings, metric descriptions, data-source explanations, missing-data states, historical checks, comparison labels and safety caveats.
- Updated the global page title and description, plus the footer tagline, to describe the product in ordinary language.
- Corrected the bottom navigation grid from four columns to three equal columns so Token, Trace and Saved cases occupy the full navigation width at desktop and mobile breakpoints.
- Added and extended `docs/ui-language-guide.md` with preferred wording, navigation rules and accuracy requirements.
- Exact runtime code commit validated: `fb4f909129f842cac4212bfc62b9df5f07186449`. Cloudflare Preview build `01357d92-5966-4492-9de5-fec4afba8c55` completed successfully. It ran 204 Vitest tests (27 forensics, 25 web, 152 API) plus 3 Node tests; lint, workspace TypeScript checks, Next.js production build, OpenNext bundle and Wrangler Preview deploy all passed.
- Branch Preview: https://restore-trace-plain-language-rogue-police-web-staging.leprechaunxyz.workers.dev. Unique build URL: https://fa2a62ae-rogue-police-web-staging.leprechaunxyz.workers.dev.
- Visual browser acceptance remains unverified. Cloudflare Browser Rendering returned HTTP 429 and requested a 63,878-second wait; the normal web viewer could not access the preview URL. No desktop/mobile screenshot review or interaction test is claimed. The three-column layout was checked in source CSS, but visual confirmation remains outstanding.
- Vercel's check remains blocked by the existing Hobby build-rate limit. Cloudflare Preview validation succeeded independently.
- An initial non-preview build request was canceled while still queued after its configured deploy command was found to target the staging Worker deployment rather than the isolated Preview. It was canceled before execution; no canonical staging deployment occurred.
- No canonical staging write, production deployment, merge, production promotion or hackathon submission was made. PR #10 remains draft/open pending visual browser acceptance and final review.

