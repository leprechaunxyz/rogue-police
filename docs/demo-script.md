# RugDossier — Product walkthrough (2 minutes 50 seconds)

**One-sentence takeaway:** RugDossier turns Solana token and wallet addresses into reproducible, evidence-led investigations—with historical context, behavioural review signals and explicit coverage limits.

## Shot-by-shot

### 0:00–0:12 — Hook
**Screen:** RugDossier title, then the live application.
**Voiceover:** “Long-tail tokens can have thin histories and incomplete data. An investigator needs more than a red warning—or a reassuring ‘not enough data’. RugDossier shows what the evidence says, what it does not say, and where the gaps remain.”

### 0:12–0:30 — Start with a Solana mint
**Screen:** Paste a fresh Solana mint address and select Investigate.
**Voiceover:** “Start with a native Solana mint. RugDossier retrieves CoinGecko Onchain market and token observations server-side. No wallet connection, signature or transaction execution is required.”

### 0:30–0:58 — Market history and sparse-data handling
**Screen:** Token overview, assessment and OHLCV chart. Switch 30D, 90D, 1Y and ALL.
**Voiceover:** “The overview separates the current assessment from historical market context. The chart uses the candles actually returned. A severe observed drawdown can remain visible even when trade data is sparse or unavailable; missing trades are never silently treated as zero activity.”

### 0:58–1:18 — Evidence, sources and coverage
**Screen:** Expand findings, source coverage, holder and liquidity observations.
**Voiceover:** “Each finding is tied to its source. CoinGecko market evidence stays distinct from secondary provider observations. Coverage, truncation and unavailable endpoints are visible, so a partial sample is not mistaken for the full chain.”

### 1:18–1:58 — Historical wallet intelligence
**Screen:** Open a wallet investigation. Scroll to **Historical wallet intelligence**. Show registry/source matches, behavioural review signals and coverage rows.
**Voiceover:** “The wallet view adds historical context from evidence RugDossier can reproduce: review signals for repeated rapid exits or sell-through behaviour across multiple tokens, the separately labelled dated sanctions snapshot when an address actually matches, and historical pool context where relevant. The registry is deliberately not populated with unverified wallet labels. These signals are leads for human review—not fraud verdicts or automatic blacklists. The panel shows the observed window, pagination, priced-trade, token-address and timestamp coverage. If the sample is insufficient, it says so rather than declaring the wallet clean.”
**Recording note:** Use a wallet with a meaningful returned sample if one is available. Do not invent a match or signal. If the sample is insufficient, show the coverage explanation as an example of the product's restraint.

### 1:58–2:18 — Token-cohort context
**Screen:** Return to token results and show the wallet-cohort intelligence panel and historical inactive-pool context, if populated.
**Voiceover:** “At token level, multi-sender rapid trading and concentrated sell bursts can surface as review leads. Historical inactive-pool observations add context about the token's past pools. Neither proves coordination, intent or a rug pull.”
**Recording note:** If the live sample does not meet the signal thresholds, show the explicit insufficient-history state. Do not stage a positive finding.

### 2:18–2:35 — Wallet relationships (conditional)
**Screen:** Show the wallet graph and transfer list only if a fresh authenticated Helius request succeeds.
**Voiceover:** “Where live transfer data is available, the graph connects observed counterparties to the underlying transfer evidence. A transfer edge does not prove common ownership or coordination.”
**Fallback:** If Helius retrieval is unavailable, omit this segment rather than showing a saved or fabricated graph.

### 2:35–2:50 — Save, export and close
**Screen:** Reopen the saved case, show the Evidence Dossier, export the readable Markdown report and structured JSON, finish on RugDossier branding and the fresh PR #8 Vercel Preview URL.
**Voiceover:** “Save and reopen the investigation, review observed findings separately from interpretation, trace timestamps to their source observations, then export the readable report and integrity-checked case JSON. RugDossier: investigate the mint, follow the evidence.”

## Recording notes

- The dated staging case in [the evidence dossier case study](evidence-dossier-example.md) is a separate historical reference; it is not preloaded into the isolated PR #8 Preview database. If you show it, label it as a saved historical snapshot retrieved at 2026-12-14 14:29:35 UTC, not a fresh scan or a case loaded in the Preview.

- Record the PR #8 application from a **newly built Vercel Preview** only after live browser acceptance confirms that it routes to the isolated API Preview and disposable `rogue-police-preview-db`. Use the branch-scoped Preview `ROGUE_POLICE_API_URL`; never use the older READY Vercel deployment, which predates that isolation setting. The current READY Vercel Preview is `https://rogue-police-pdqmzammd-leprechaunxyz-3113.vercel.app`; it is SSO-protected, not browser-accepted, and one small runtime follow-up behind latest source. A fresh Vercel Preview is now READY on commit `e383290069a1348255a2752ca01f21840fd8621a`, and the branch-scoped API origin is confirmed to target the isolated API Preview. The deployment is SSO-protected and predates the final small runtime follow-up `70f0a93`; an exact-head deployment request returned HTTP 402 at the Hobby daily API cap. Do not claim acceptance or record the Dossier workflow until the latest runtime is deployed and the SSO-protected UI is accessed through an approved method.
- Vercel project SSO protection is enabled. Capture the real application from an authorized signed-in browser; do not bypass SSO or use a stale access-bypass URL.
- The canonical Cloudflare staging app https://rogue-police-web-staging.leprechaunxyz.workers.dev contains the merged PR #6 release, not the PR #8 Evidence Dossier UI. Do not present it as containing the newer export workflow. The Cloudflare PR branch Preview is not the primary acceptance/recording route after the Vercel pivot.
- Use a genuinely fresh Solana mint and wallet. Never use fabricated addresses, prewritten verdicts or stale sample figures.
- The target Vercel Preview must use its branch-scoped API Preview origin, whose API Worker Preview configuration binds the isolated `rogue-police-preview-db` database—not canonical staging or production D1. On first load it POSTs `/api/v2/session` and creates a `browser_sessions` row in that disposable Preview database; an investigation/save creates the case record there. The Preview database has received additive schema setup for `api_rate_limits` and `browser_sessions`, and now contains one application-level session row created at 2026-12-14 22:20 UTC. The origin of that row is unknown; no investigation, observation or evidence rows exist. Canonical staging and production D1 remain untouched. Do not run extra scans solely to manufacture a positive signal.
- Record at 1920×1080, 16:9. Keep the final video under three minutes.
- Keep the real application visible; do not replace it with mock screens.
- Show the actual values, source attribution and coverage returned by the live investigation.
- Historical wallet intelligence may correctly show no match or insufficient history. Do not imply that absence of a match means the wallet is clean.
- OFAC matches are a separate dated compliance signal; re-verification against the official current list is required before reliance.
- Show the wallet graph only after a fresh authenticated Helius transfer request succeeds.
- Do not show RugPullRadar / CoinBundleCap data. It is not integrated, its unused staging credential has been removed, and the product does not wait for a third-party API contract.
- Make the final video viewable to anyone with the link.
