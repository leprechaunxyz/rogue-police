# Rogue Police architecture

## Locked constraints

- Solana only.
- CoinGecko is the sole external data provider. No raw RPC, Helius, Solscan, Birdeye or substitute provider.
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

The current production Worker still contains a legacy HTML/CSS/JavaScript frontend. Do not deploy a replacement until the standalone Next.js frontend, API compatibility, smoke tests and rollback procedure are ready.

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

No production Worker deployment or production D1 migration until code is committed, deterministic tests pass, API compatibility is reviewed, production data preservation is verified and rollback is documented.


## Staging deployment boundary

The v2 Worker bundle is built from the tested TypeScript source and may be released to the isolated `rogue-police-api-staging` Worker. The staging Worker is bound only to `rogue-police-staging-db` and deliberately has no CoinGecko secret until the owner provisions it. Production Worker and production D1 remain unchanged during staging validation.


Staging bundle publication is automated after the full CI suite passes; the generated bundle is stored as a public release asset and a reproducible repository snapshot.
## Request boundaries

- Token and independent wallet investigations reserve atomic D1 quotas: 3 requests per browser client per minute, 20 per client per hour, and 10 per Cloudflare-observed IP per minute.
- IP addresses are SHA-256 hashed before storage. Expired quota windows are removed by an hourly Worker cron.
- `X-RP-Client` is an opaque browser namespace used for quota and history scoping; it is **not authentication** and can be regenerated. Current Vercel deployment protection/SSO is an additional access boundary. A public multi-user launch requires real account authentication and a server-verified identity before exposing case history or expensive investigations.
- Rate-limit database failures fail closed; no CoinGecko request starts when quota cannot be verified.


Staging v2 API validation now includes independent wallet source capture, atomic request quotas, and scheduled quota retention cleanup.

The staging release target includes the v2 token and independent wallet investigation routes, evidence-led verdict logic, actor-scoped case history, atomic request quotas and hourly retention cleanup.