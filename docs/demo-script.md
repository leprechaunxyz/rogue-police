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

- This walkthrough uses public CoinGecko keyless mode for the token investigation. It is limited to token/pool metadata, included top pools, a recent pool-trade sample and pool OHLCV, with one scan per minute. Top holders, full 30-day trade windows, holder charts, liquidity events and full CoinGecko wallet balances/trades/PnL require a Demo/Pro key.
- The latest PR #8 UI also supports a no-key public Pump.fun wallet-history lookup: provider-reported wallet activity, creator-launch history and a bounded first-SOL funding walk. Attribute it to pumpdata.fun and do not present its classifications as fraud verdicts. CI #1167 passed on this UI change; the current Vercel deployment predates it pending the daily deployment quota reset.
- The TokenCasebook Vercel app is READY at `https://tokencasebook.vercel.app` on deployment `dpl_6tbMrktdahFooEjkwg9nX4dPuv8Y`, including the latest no-key Pump.fun wallet-lookup UI. CI #1168/#1169 confirmed anonymous requests are redirected to Vercel SSO (HTTP 302 to `vercel.com/sso-api`); obtain explicit approval for a public-access change before recording or sharing the link with judges. The app routes to the Cloudflare branch Preview `coinbundlecap-staging-integration` under parent Worker `rogue-police-api-staging`; latest Preview deployment #17 binds isolated `rogue-police-preview-db` (`552ecff0-0fe1-4170-9185-dec4bbb135de`). The Vercel branch environment has been switched to API version #70 (`3a4bb6c2-cef7-4f84-8a37-6d904995fd9e`), which inherits the existing staging CoinGecko secret without exposing its value and binds only the isolated Preview D1. The version was created with deployment disabled; canonical staging traffic is unchanged. A fresh Vercel deployment and keyed API acceptance are pending.
- Record at 1920×1080, 16:9. Keep the final video under three minutes.
- Keep the real application visible; do not replace it with mock screens or fabricated values.
- Show actual source attribution, retrieved values and coverage returned by the live investigation.
- Do not imply that missing holder, trade or wallet evidence means a token or wallet is safe.
- Do not show RugPullRadar / CoinBundleCap data. It is not integrated and is not a runtime dependency.
- Make the final video viewable to anyone with the link.
