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
**Voiceover:** “The overview separates the current assessment from market context. The chart uses the candles actually returned from the indexed pool. Public keyless mode is deliberately bounded; the interface does not pretend that a recent sample is a full 30-day history.”

### 0:58–1:25 — Evidence, sources and coverage
**Screen:** Expand findings, source coverage, available pool and trade observations.
**Voiceover:** “Each finding is tied to its source. CoinGecko observations remain distinct from secondary provider data. Coverage, truncation and unavailable endpoints are visible, so a partial sample is not mistaken for the full chain.”

### 1:25–1:55 — Evidence before verdict
**Screen:** Show observed authority/market evidence, derived measurements, and unavailable holder/liquidity/trade-history rows.
**Voiceover:** “The assessment separates observed facts from derived measurements and review leads. Public keyless access does not expose top holders, full trade windows, holder charts or liquidity events. Those sources are shown as unavailable, not replaced with invented values. If coverage is insufficient, the correct result is insufficient evidence—not a clean bill of health or a confirmed rug.”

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

- This is the keyless public-mode walkthrough. It does **not** demonstrate wallet investigations. Wallet balances, transfers, full wallet trade history and PnL require a CoinGecko Demo/Pro API key; do not click the disabled wallet workflow or imply it works in keyless mode.
- Keyless mode uses the official CoinGecko/GeckoTerminal public endpoint set and is globally limited to one scan per minute. It provides token data, included top pools, a recent pool-trade sample and pool OHLCV. Top holders, full 30-day trade windows, holder charts, liquidity events and wallet endpoints remain unavailable. Keep those coverage gaps visible.
- The dated staging case in [the evidence dossier case study](evidence-dossier-example.md) is a separate historical reference. It is not preloaded into the isolated PR #8 Preview database. If shown, label it as a saved historical snapshot retrieved at 2026-12-14 14:29:35 UTC, not a fresh scan.
- The TokenCasebook Vercel Preview is READY at `https://tokencasebook.vercel.app`. Its authenticated landing HTML confirms the new wordmark. Vercel SSO protection remains enabled; unauthenticated judge access has not been independently confirmed.
- The API Preview must be updated with the keyless-mode build and the Vercel frontend must be redeployed before recording. Verify that the health endpoint reports `coinGeckoMode: "keyless"`, `coinGeckoKeylessAvailable: true`, and that a real token investigation returns a saved case before filming.
- The API Preview parent Worker is `rogue-police-api-staging`; the branch Preview is `coinbundlecap-staging-integration` under that Worker. It binds the isolated `rogue-police-preview-db`, not canonical staging or production D1.
- Record at 1920×1080, 16:9. Keep the final video under three minutes.
- Keep the real application visible; do not replace it with mock screens or fabricated values.
- Show actual source attribution, retrieved values and coverage returned by the live investigation.
- Do not imply that missing holder, trade or wallet evidence means a token or wallet is safe.
- Do not show RugPullRadar / CoinBundleCap data. It is not integrated and is not a runtime dependency.
- Make the final video viewable to anyone with the link.
