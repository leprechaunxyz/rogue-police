# TokenCasebook Evidence Dossier

## Purpose

The Evidence Dossier is the human-readable presentation layer for a saved TokenCasebook investigation. It is built from the same versioned case record as the structured JSON export; it does not create a separate verdict or independently rescore evidence.

The dossier is designed to make four questions easy to answer:

1. What was directly observed?
2. What was derived or interpreted from those observations?
3. Which source endpoints and entities support the item?
4. What is missing, partial, stale or otherwise limiting the conclusion?

## In-console presentation

Token and wallet investigations present a compact dossier summary before the detailed technical panels.

- Token findings are grouped by polarity (risk, reassuring, neutral) and display their evidence class, domain, detail, confidence and severity when those fields exist.
- Related entity addresses link to the appropriate Solscan account or token view when the saved case includes the entity type and address.
- Token chronology is built only from source event/retrieval timestamps linked through the evidence-to-observation relationship. Wallet chronology includes first-observed buy/sell timestamps for qualifying patterns plus dated registry, sanctions-snapshot and historical-pool records. The first-observed buy-to-sell interval is not described as a lot-matched holding period or complete transaction history.
- Wallet summaries keep observed sample counts separate from rule-based behavioural review leads and external/historical matches.
- When loaded in the console, wallet reports also include Pump.fun wallet/deployer/funding-path context and SolRPDS historical pool matches. Token reports can include the secondary DEX Screener market snapshot. These are labelled as contextual provider observations, not automatically promoted to risk-score evidence.
- Coverage gaps and interpretation limitations remain visible in the detailed source panels.
- Missing evidence is explicitly described as insufficient evidence; it is never converted into a clean-wallet or clean-token conclusion.

The UI does not invent item-level source URLs. Where the evidence record has no direct source reference, the dossier identifies its domain/class and points to the structured case export for endpoint-level provenance.

## Readable report export

The **Export report** action downloads a Markdown report from the saved v2 case:

- case and subject identity;
- assessment, confidence and eligible evidence coverage;
- evidence items with domain, classification, polarity, severity and confidence;
- related entity links where recorded;
- recorded observation endpoint paths, provider names, event/retrieval timestamps and pagination metadata;
- assessment limitations and interpretation safeguards;
- loaded wallet behaviour, registry, sanctions, Pump.fun and SolRPDS supplements;
- token activity, OHLCV, cohort and secondary-market context when available.

The report includes a SHA-256 digest over the report body. Untrusted text is escaped for Markdown, including case created/updated times, source event/retrieval timestamps, wallet first-buy/first-sell times, registry dates and optional provider timestamps. Missing timestamps retain an explicit unavailable label. External source links are accepted only as valid HTTPS URLs. Missing subject addresses do not produce placeholder Solscan links, and missing timestamps are labelled as unavailable rather than inferred. A lookup omitted from the report payload is distinguished from an evaluated lookup that returned no match. When currently loaded, wallet supplements include Pump.fun provider history, registry/sanctions matches and SolRPDS historical pool observations; token supplements include activity, OHLCV, cohort and secondary DEX Screener context. SolRPDS is attributed to its pinned CC BY 4.0 source commit and dated source window. The JSON export remains the canonical structured case artifact and retains the original observations and payloads. The Markdown report is a readable companion, not a replacement for the JSON record.

## Evidence semantics

- **Observed:** a source returned a fact or measurement.
- **Derived:** TokenCasebook computed a measurement from observed records.
- **Hypothesis / review lead:** a pattern that merits investigation but does not establish intent or wrongdoing.
- **Annotation:** contextual information, including sample limitations.
- **Risk / reassuring / neutral:** evidence polarity, not an independent verdict.

No match, no detected pattern, or unavailable data does not establish safety. Bounded provider samples are not lifetime chain history. Associations do not establish common ownership, coordination, intent or causation.

## Example case

See [the real staging evidence case study](evidence-dossier-example.md) for a dated, read-only investigation showing observed authority state, a derived market-risk signal, neutral holder relationships and explicit unavailable/partial endpoints. It is intentionally labelled **INSUFFICIENT DATA** rather than forcing a rug verdict. It is a historical snapshot, not a current recommendation or definitive classification.

## Verification

The report generator has unit tests for evidence/provenance separation, explicit missing-data handling, limitations, related entity references, Markdown table escaping and injection attempts through untrusted timestamp/case metadata. The UI and report are validated through the repository's standard web tests, typecheck, lint and production build in CI.
