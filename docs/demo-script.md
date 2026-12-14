# RugDossier — Product walkthrough (2 minutes 45 seconds)

**One-sentence takeaway:** RugDossier turns a Solana mint into an evidence-led token and wallet investigation, with provider provenance, historical market context and explicit data limits.

## Shot-by-shot

### 0:00–0:12 — Hook
**Screen:** RugDossier title, then the live application.
**Voiceover:** “A token can look healthy right up until liquidity disappears. But a useful investigator cannot simply shout ‘rug’—and cannot hide real warning signs behind ‘not enough data’.”

### 0:12–0:28 — Start with any mint
**Screen:** Paste a fresh Solana mint address into the input and select Investigate. No preloaded mint.
**Voiceover:** “RugDossier starts with a mint address. CoinGecko supplies the primary token and market intelligence, queried server-side. No wallet connection, signing or trade execution is required.”

### 0:28–0:58 — Read the asset overview
**Screen:** Token overview, verdict, confidence, current market context and daily price chart. Switch between 30D, 90D, 1Y and ALL.
**Voiceover:** “The first screen gives you the asset, the assessment and the important numbers. The chart shows the historical candles actually returned by the provider. The report keeps the recent 30-day price signal separate from longer-term history.”

### 0:58–1:22 — Inspect evidence and coverage
**Screen:** Evidence, holder concentration, liquidity and data coverage. Expand a finding only when needed.
**Voiceover:** “Every finding links back to an observation. CoinGecko market data, DEX Screener's current-pair snapshot and optional Helius transfer observations stay separately labelled. Samples and missing endpoints remain visible as limitations—not silently converted into facts.”

### 1:22–1:42 — Historical wallet intelligence
**Screen:** Open a wallet investigation and show the Historical wallet intelligence panel, one review signal, its threshold/evidence and the priced-trade, token-address and timestamp coverage rows.
**Voiceover:** “RugDossier also reviews repeated rapid exits and sell-through behaviour across multiple tokens. It shows the thresholds and the coverage behind each signal. These are leads for human review—not fraud verdicts—and the underlying CoinGecko history is bounded, not lifetime chain coverage.”

### 1:42–2:00 — Visualize relationships (only after live Helius retrieval is verified)
**Screen:** Open Graph. Show the SVG vector scope and the full address/transfer list.
**Voiceover:** “The vector scope gives you a quick view of observed transfer relationships. Select an address in the list to inspect the underlying evidence. A transfer relationship is not proof of common ownership, identity or coordination.”
**Fallback:** If authenticated Helius retrieval has not been verified, omit this segment rather than showing a saved or fabricated graph.

### 2:00–2:18 — Explain the assessment
**Screen:** Verdict, confidence, coverage, evidence and gaps.
**Voiceover:** “The verdict can remain insufficient data while specific risk signals stay visible. Risk, confidence and coverage are separate. Missing data is not reassurance, and a price decline alone does not establish fraud.”

### 2:18–2:35 — Save and export
**Screen:** Recent cases, reopen the investigation, export the evidence JSON.
**Voiceover:** “Save the investigation as a case, reopen it in the same browser session, and export the evidence with its sources and limitations.”

### 2:35–2:45 — Close
**Screen:** RugDossier name, live application URL and public GitHub repository.
**Voiceover:** “RugDossier. Investigate the mint. Follow the evidence.”

## Recording notes

- Open the exact merged release build only after its deployment commit is verified; paste a genuinely fresh Solana mint address. Do not use a preloaded mint or a fabricated result.
- Record at 1920×1080, 16:9. Keep the final video under three minutes.
- Keep the actual application visible; do not replace the real interface with mock screens.
- Narrate the values and coverage returned by the live investigation. Do not reuse stale sample figures or imply that a bounded sample is a complete ledger.
- Only show the historical wallet-intelligence segment after the merged build is deployed and the panel is confirmed in the live app. Only show the wallet graph segment after a live authenticated Helius transfer request has been verified. If it is not verified, omit the segment.
- Keep CoinGecko attribution visible. Keep DEX Screener and Helius source labels visible whenever their data appears.
- Make the final video viewable to anyone with the link.
