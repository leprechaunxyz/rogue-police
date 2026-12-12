# Rogue Police — Long Tail demo script (2 minutes 45 seconds)

**One-sentence takeaway:** Rogue Police keeps CoinGecko at the centre of Solana token forensics, with separately labelled market cross-checks and wallet-transfer context—without mixing sources or overstating evidence.

## Shot-by-shot

### 0:00–0:12 — Hook
**Screen:** Title card, then live app.
**Voiceover:** “A long-tail Solana token can collapse while the available trade history is thin or incomplete. A useful investigator cannot just guess ‘rug’—and cannot hide the warning behind ‘not enough data’.”

### 0:12–0:28 — Start a real investigation
**Screen:** Open the preloaded demo link. Show the bottom navigation and Solana mint input, then click Investigate.
**Voiceover:** “Rogue Police starts from a Solana mint. CoinGecko is the primary market and token-intelligence source, queried server-side. No wallet connection, signing or trade execution is required.”

### 0:28–0:58 — Show the observed signals
**Screen:** Token results. Focus on market history and holder concentration.
**Voiceover:** “In this verified staging example, CoinGecko returned two daily OHLCV candles showing a 65.32 percent close-to-close decline. Its sampled holder data reported 99.99 percent of supply across the ten highest-ranked holder records in an eleven-record sample. The supported-pool feed also returned one liquidity-removal event. These are material observations—not proof of a rug pull.”

### 0:58–1:22 — Show the unknowns honestly
**Screen:** Data retrieval gaps panel, trade activity and source coverage.
**Voiceover:** “The trade endpoint timed out with HTTP 408. Rogue Police lists the failed endpoint once, then leaves the affected metrics unassessed. Zero retrieved records does not mean zero trades happened. The price history is incomplete: two candles are not a verified 30-day history.”

### 1:22–1:42 — Cross-check market conditions
**Screen:** Secondary DEX Screener market snapshot, with the provider label visible.
**Voiceover:** “A separate DEX Screener snapshot can add current pair price, liquidity and 24-hour activity. It is labelled as a secondary source, is not historical OHLCV, and does not change the CoinGecko-derived risk score.”

### 1:42–2:00 — Wallet transfer graph (only after Helius is configured)
**Screen:** Select Wallet, investigate a wallet, then select Graph. Show the Helius source label and counterparties.
**Voiceover:** “The optional Helius Wallet API adds parsed transfer counterparties to the graph. These are observed transfer relationships—not proof of common ownership, identity or coordination. Helius is a separate source and does not alter the token risk score.”

### 2:00–2:18 — Explain the assessment
**Screen:** Verdict, confidence, coverage and evidence list.
**Voiceover:** “The assessment can remain insufficient data while specific market-risk and concentration findings stay visible. Risk, coverage and confidence are separate. Missing evidence is not reassurance, and a price collapse alone does not establish fraud.”

### 2:18–2:35 — Reproducibility
**Screen:** Recent investigations, reopen case, export evidence JSON.
**Voiceover:** “Each investigation is saved as a case with source observations, evidence links, snapshots and limitations. You can reopen it in the same browser session or export the evidence as JSON.”

### 2:35–2:45 — Close
**Screen:** App URL and GitHub repository.
**Voiceover:** “Rogue Police: evidence before verdict. CoinGecko-first Solana forensics, with clearly attributed secondary context.”

## Recording notes

- Use the public judge link in the README and record at 1920×1080, 16:9.
- Keep the actual app visible during the investigation; do not replace the real UI with mock screens.
- The sample figures above are from the verified staging run on 12 December 2026. If a fresh run returns different values, narrate the values shown on screen and preserve the same interpretation caveats.
- Configure the optional `HELIUS_API_KEY` staging Worker secret before recording the wallet-graph segment. If it is not configured, omit that segment rather than presenting saved-case links as a live transfer graph.
- Keep CoinGecko attribution visible. Keep DEX Screener and Helius source labels visible whenever their data appears.
- Keep the final video under three minutes and make it viewable to anyone with the link.
