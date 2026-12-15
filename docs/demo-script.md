# TokenCasebook — Product walkthrough (2 minutes 50 seconds)

**One-sentence takeaway:** TokenCasebook turns a Solana token mint into a reproducible, evidence-led investigation, showing what the public data supports and where the gaps remain.

## Shot-by-shot

### 0:00–0:12 — Hook
**Screen:** TokenCasebook title, then the live application.
**Voiceover:** “Long-tail tokens often have thin histories and incomplete data. An investigator needs more than a red warning—or a reassuring ‘not enough data’. TokenCasebook shows what the evidence says, what it does not say, and where the gaps remain.”

### 0:12–0:30 — Start with a Solana mint
**Screen:** Paste a fresh Solana mint address and select Investigate.
**Voiceover:** “Start with a native Solana mint. TokenCasebook retrieves CoinGecko market and token observations server-side. No wallet connection, signature or transaction execution is required.”

### 0:30–0:58 — Token and pool context
**Screen:** Token overview, top-pool sample, assessment and pool OHLCV chart.
**Voiceover:** “The overview separates the current assessment from market context. The chart uses the candles actually returned from the indexed pool. Coverage is explicit: a partial sample is never presented as a complete market history.”

### 0:58–1:25 — Evidence, sources and coverage
**Screen:** Expand findings, source coverage, available pool and trade observations.
**Voiceover:** “Each finding is tied to its source. CoinGecko observations remain distinct from secondary provider data. Coverage, truncation and unavailable endpoints are visible, so a partial sample is not mistaken for the full chain.”

### 1:25–1:55 — Evidence before verdict
**Screen:** Show observed authority/market evidence, derived measurements, and unavailable holder/liquidity/trade-history rows.
**Voiceover:** “The assessment separates observed facts from derived measurements and review leads. In the accepted wrapped-SOL case, 63 evidence records and 8 source observations produce 78.3% eligible coverage. The verdict remains insufficient data—not a clean bill of health or a confirmed rug.”

### 1:55–2:20 — Save and reopen
**Screen:** Save the investigation, return to history, reopen the saved case.
**Voiceover:** “Save the case and reopen it later. The source observations, retrieval times, coverage and interpretation boundaries remain attached to the same investigation.”

### 2:20–2:42 — Evidence Dossier and exports
**Screen:** Open the Evidence Dossier, show chronology and provenance, export Markdown and structured JSON.
**Voiceover:** “The Evidence Dossier turns the investigation into a readable report, with source chronology and limitations. Export the Markdown report for review and the structured JSON for reproducibility.”

### 2:42–2:50 — Close
**Screen:** TokenCasebook wordmark and app URL.
**Voiceover:** “TokenCasebook. Investigate the token. Follow the evidence.”

## Recording notes

- The accepted Preview test uses keyed CoinGecko mode on wrapped SOL (`So11111111111111111111111111111111111111112`). It returned a partial investigation with 8 source observations, 63 evidence records, 78.3% coverage and verdict `INSUFFICIENT DATA`. Use the live UI to verify the exact visible fields before recording; do not imply complete history or a safety verdict.
- The current PR #9 release UI also supports a no-key public Pump.fun wallet-history lookup: provider-reported wallet activity, creator-launch history and a bounded first-SOL funding walk. Attribute it to pumpdata.fun and do not present its classifications as fraud verdicts.
- Public recording candidate: Cloudflare branch Preview at `https://coinbundlecap-staging-integration-rogue-police-web-staging.leprechaunxyz.workers.dev` (latest clean unique URL `https://d572f409-rogue-police-web-staging.leprechaunxyz.workers.dev`, build `44686e47-40dd-4695-82f4-5c5ab6e2bd23`, application commit `d9ad9ccb3de2e21b440123ef8993eb5062d24a32`). The build passed 204 tests, lint, typecheck, Next.js/OpenNext build, asset upload and Wrangler Preview deploy. Public landing and keyed API health returned HTTP 200. A separate public web-proxy acceptance passed session bootstrap, wrapped-SOL investigation and saved-case reopen (all HTTP 200): partial, `INSUFFICIENT DATA`, 78.3% coverage, 8 observations and 63 evidence records. CI #1220, #1223 and #1228 passed full Chromium browser acceptance: investigation, Evidence Dossier, Markdown/JSON downloads, saved-case reopen and zero browser runtime errors.
- Canonical Vercel URL: `https://tokencasebook.vercel.app`, READY deployment `dpl_DXEWC95jcmaJ1L6acoQK1yEDpubp`, created after the branch Preview API environment update. Anonymous requests are redirected to Vercel SSO (HTTP 302); no SSO setting change was made.
- Backend status: isolated API Worker #70 at `https://3a4bb6c2-rogue-police-api-staging.leprechaunxyz.workers.dev`, using disposable D1 `rogue-police-preview-db` (`552ecff0-0fe1-4170-9185-dec4bbb135de`). Health and session creation pass, with CoinGecko reported as configured/keyed. CI #1196 passed keyed wrapped-SOL investigation and saved-case reopen on #70, returning partial status with 78.3% coverage, 8 observations, 63 evidence records and `INSUFFICIENT DATA`. CI #1214 verified the public branch landing and proxied keyed API health (both HTTP 200; TokenCasebook brand and keyed isolated D1 confirmed). A subsequent public web-proxy acceptance passed session, wrapped-SOL investigation and saved-case reopen with 78.3% coverage, 8 observations, 63 evidence records and `INSUFFICIENT DATA`. CI #1220 passed full Chromium browser acceptance of the visible Dossier, Markdown/JSON downloads and saved-case reopen, with zero browser runtime errors.
- The published [80.76-second captioned MP4](assets/token-casebook-demo.mp4) was recorded from the actual live browser flow at 1920×1080, 16:9. CI artifacts retain the raw WebM, screenshots and validated exports for 90 days. The hackathon listing specifically requests a YouTube, Loom or X link; publish this MP4 to one of those platforms before final portal submission.
- Keep the real application visible; do not replace it with mock screens or fabricated values.
- Show actual source attribution, retrieved values and coverage returned by the live investigation.
- Do not imply that missing holder, trade or wallet evidence means a token or wallet is safe.
- Do not show RugPullRadar / CoinBundleCap data. It is not integrated and is not a runtime dependency.
- The MP4 is committed in the public repository at `docs/assets/token-casebook-demo.mp4` and is viewable/downloadable by anyone with the link.
