# Rogue Police — Long Tail demo script (2 minutes)

**One-sentence takeaway:** Rogue Police turns CoinGecko's Solana market and on-chain observations into a reproducible investigation, while keeping observed risk, evidence coverage and unknowns separate.

## Shot-by-shot

### 0:00–0:12 — Hook
**Screen:** Title card, then live app.
**Voiceover:** “A long-tail Solana token can collapse while the available trade history is thin or incomplete. A useful investigator cannot just guess ‘rug’—and cannot hide the warning behind ‘not enough data’.”

### 0:12–0:28 — Start a real investigation
**Screen:** Open the preloaded demo link. Show the Solana mint input and click Investigate.
**Voiceover:** “Rogue Police starts from a Solana mint. It queries CoinGecko's Solana Onchain data through a server-side API key. No wallet connection, signing or trade execution is required.”

### 0:28–0:58 — Show the observed signals
**Screen:** Token results. Focus on market history and holder concentration.
**Voiceover:** “In this verified staging example, CoinGecko returned two daily OHLCV candles showing a 65.32 percent close-to-close decline. Its sampled holder data reported 99.99 percent of supply across the ten highest-ranked holder records in an eleven-record sample. The supported-pool feed also returned one liquidity-removal event. These are material observations—not proof of a rug pull.”

### 0:58–1:22 — Show the unknowns honestly
**Screen:** Trade activity, source coverage and limitations.
**Voiceover:** “The trade endpoint timed out with HTTP 408. Rogue Police marks that source unavailable. It does not pretend zero retrieved records means zero trades happened. CoinGecko also reported revoked mint and freeze authorities—reassuring observations, not a guarantee of safety. The price history is incomplete: two candles are not a verified 30-day history.”

### 1:22–1:42 — Explain the assessment
**Screen:** Verdict, confidence, coverage and evidence list.
**Voiceover:** “That is why the verdict remains insufficient data, even while the market-risk and concentration findings stay visible. Risk, coverage and confidence are separate. Missing evidence is not reassurance, and a price collapse alone does not establish fraud.”

### 1:42–1:55 — Reproducibility
**Screen:** Recent investigations, reopen case, export evidence JSON.
**Voiceover:** “Each investigation is saved as a case with source observations, evidence links, snapshots and limitations. You can reopen it in the same browser session or export the evidence as JSON.”

### 1:55–2:05 — Close
**Screen:** App URL and GitHub repository.
**Voiceover:** “Rogue Police: evidence before verdict. Solana-only investigations, powered by CoinGecko API.”

## Recording notes

- Use the public judge link in the README and record at 1920×1080, 16:9.
- Keep the actual app visible during the investigation; do not replace the real UI with mock screens.
- The sample figures above are from the verified staging run on 12 December 2026. If a fresh run returns different values, narrate the values shown on screen and preserve the same interpretation caveats.
- Keep the final video under three minutes and make it viewable to anyone with the link.
