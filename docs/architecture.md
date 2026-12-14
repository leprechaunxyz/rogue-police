# Rogue Police architecture

## Locked constraints

- Solana only.
- CoinGecko is the primary market/token intelligence provider and remains the source of scored token-market evidence.
- DEX Screener is an optional, separately attributed current-pair snapshot only; it does not backfill CoinGecko history or contribute to the CoinGecko-derived risk score.
- Helius Wallet API is an optional, separately attributed parsed-transfer/counterparty source; it does not replace CoinGecko wallet/market observations or affect the token risk score.
- Historical wallet rug-participation screening is currently disabled in the Preview. Linked-wallet relationships remain observational only; no wallet safety or suspicion classification is inferred without a validated, attributable historical source.
- Token-linked wallet rows may show CoinGecko trade-provider anomaly flags as non-scoring annotations: red `RISK FLAG` when a sender has a flagged trade, green `NO FLAG IN SAMPLE` only when the requested trade window is verified and no flag was returned, otherwise blue `NEUTRAL`. A no-flag sample is not proof of safety and these annotations do not contribute to the composite score.
- Verified transaction-sender concentration may contribute a provisional CAUTION finding only when the 30-day trade query and pagination are complete, sender coverage is at least 80%, at least ten distinct sellers are represented, and the top five sellers account for at least 60% of priced sell volume. At 80% or higher the finding is elevated, but it is not proof of common ownership or manipulation. These thresholds require backtesting and calibration.
- No raw RPC, Solscan, Birdeye or unlabelled provider substitution.
- API: Cloudflare Workers.
- Persistence: Cloudflare D1.
- Product UI: Next.js + React, deployed independently from the Worker.
- All risk conclusions must be traceable to evidence, methodology version, confidence, coverage and counter-evidence.

## Repository layout

- `apps/web`: Next.js + React product frontend.
- `apps/api`: Cloudflare Worker API (being separated from the legacy deployed script).
- `packages/contracts`: shared request/response contracts.
- `infra/baseline`: dated, read-only production source/schema snapshots.
- `infra/migrations`: forward-only D1 migrations.

## Production baseline and safety

The deployed Worker source and live D1 schema are preserved under `infra/baseline`. The baseline files are documentary snapshots, not migrations. Existing production D1 rows must remain intact. All schema changes must be additive and forward-only, tested against a non-production database before production application.

The current production Worker still contains a legacy frontend. Do not deploy a replacement until the standalone Next.js frontend, API compatibility, smoke tests and rollback procedure are ready. Cloudflare staging is the canonical live/demo environment. The linked Vercel project is being used only for an isolated Preview experiment pointed at the Cloudflare staging API; that Preview must not silently target production and is not considered usable until a fresh build and runtime smoke test are confirmed.

## Evidence model

Keep four categories separate:

1. Observed provider facts — raw CoinGecko response provenance, endpoint, event time, retrieval time, pagination and coverage.
2. Derived measurements — reproducible calculations with units, windows and methodology version.
3. Hypotheses — candidate explanations with supporting and contradicting evidence.
4. Investigator annotations — user-authored notes, never silently treated as observed facts.

Do not infer common ownership from a shared funder, causation from temporal correlation, or safety from missing data.

## Verdict contract

- `HEALTHY`
- `CAUTION`
- `HIGH RISK`
- `INSUFFICIENT DATA`

The verdict is not an arithmetic average. Evidence dependencies must be deduplicated; critical findings may override reassuring low-severity indicators; contradictory evidence and alternative explanations must be visible. Insufficient coverage must not produce a reassuring verdict.

## Provider capability gate

Before enabling an analysis, verify the actual CoinGecko plan, endpoint access, response fields, nullability, pagination, historical depth, timestamp precision, rate limits and coverage on Solana. Unsupported analyses must be marked unavailable or partial and lower confidence accordingly.

## Deployment rule

No production Worker deployment or production D1 migration until code is committed, deterministic tests pass, API compatibility is reviewed, production data preservation is verified and rollback is documented. Preview work must remain isolated from production API origins and production aliases. The current Vercel Preview for branch `rug-dossier-release-2026-12-13` is READY on source SHA `f0518a746ddb4a52b0bdcd745161223f9dc08089` (deployment `dpl_8rm7Tysy63fJN46fCtKbRaQaggMM`); authenticated browser testing confirmed session bootstrap, staging health, token and wallet investigations, saved-case reopen, JSON export, a live Helius transfer graph, and OHLCV chart rendering with working range controls. The Preview frontend proxies to the existing Cloudflare staging API and must never target production. This does not authorize a canonical staging API deployment, production deployment, or promotion.


## Staging deployment boundary

The v2 Worker bundle is built from the tested TypeScript source and may be released to the isolated `rogue-police-api-staging` Worker. The staging Worker is bound only to `rogue-police-staging-db`. Its CoinGecko credential is provisioned as a Cloudflare Worker secret and is never stored in the repository or Wrangler manifest. Production Worker and production D1 remain unchanged during staging validation.


Staging bundle publication is automated after the full CI suite passes; the generated bundle is stored as a public release asset and a reproducible repository snapshot.
## Request boundaries

- Token and independent wallet investigations reserve atomic D1 quotas: 3 requests per browser client per minute, 20 per client per hour, and 10 per Cloudflare-observed IP per minute.
- IP addresses are SHA-256 hashed before storage. Expired quota windows are removed by an hourly Worker cron.
- Browser isolation uses a server-issued 256-bit random session token in an `HttpOnly; Secure; SameSite=Lax` cookie. Only the SHA-256 token digest is stored in D1; the associated actor ID is generated by the API and never accepted from a caller-supplied header. The Next.js server proxy forwards the cookie to the API Worker. `X-RP-Client` is not trusted.
- These are anonymous browser sessions, not verified user accounts. They prevent trivial actor-ID spoofing and isolate browser case histories, but they do not provide account recovery, identity verification, or cross-device account ownership. Before a public customer SaaS launch, add account authentication/identity provider and bind sessions to authenticated principals.
- Rate-limit database failures fail closed; no CoinGecko request starts when quota cannot be verified.


Staging v2 API validation now includes independent wallet source capture, atomic request quotas, and scheduled quota retention cleanup.

The staging release target includes the v2 token and independent wallet investigation routes, evidence-led verdict logic, session-scoped case history, atomic request quotas, hourly retention cleanup, and secure browser-session bootstrap.