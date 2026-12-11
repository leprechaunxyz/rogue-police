# Rogue Police

Rogue Police is an evidence-led Solana token and wallet forensic intelligence console. It collects CoinGecko observations, derives transparent measurements, connects observed entities, stores reproducible investigation cases, and reports a verdict only when evidence quality and coverage justify one.

## Product boundaries

- **Chain:** Solana only.
- **External data provider:** CoinGecko only. Do not add RPC providers, Helius, Solscan, Birdeye, or alternate market-data sources.
- **Frontend:** Next.js + React.
- **API:** Cloudflare Workers.
- **Persistence:** Cloudflare D1.
- **Source and engineering record:** GitHub and the existing Notion Project HQ.
- **Deployment:** Cloudflare only. Vercel is not used.

CoinGecko supplies source observations; Rogue Police owns the methodology, evidence model, derived metrics, persistence, graph relationships, investigation history and verdict logic.

## Implemented investigation workflows

### Token investigation (v2)

- Token market data and metadata.
- Pool and top-holder collection.
- Mint and freeze authority interpretation.
- Holder concentration with provider-quality caveats.
- Liquidity-to-market-cap measurement when both values are available.
- Bounded token trade collection, buy/sell counts, priced-volume coverage, trader and pool counts, top seller/buyer sample concentration, and CoinGecko anomaly flags.
- Observed holder and transaction-sender relationships in the persistent wallet graph.
- Evidence-led verdict, confidence, coverage, methodology version, limitations, saved snapshots and case export.

### Independent wallet investigation (v2)

- Solana wallet balances, trades, transfers and PnL observations.
- Bounded pagination with explicit sample completeness.
- Descriptive trading behaviour and a behavioural fingerprint.
- Persistent wallet-to-token relationships and case history.

Wallet relationships describe observed participation only. They do not prove beneficial ownership, control, coordination or wrongdoing.

### Persistent case intelligence

- Versioned methodology and reproducible investigation snapshots.
- Source observations with CoinGecko endpoint, payload, retrieval time and pagination metadata.
- Evidence records linked to source observations and related entities.
- Findings, counter-evidence slots, audit events and token history comparisons.
- JSON case export with SHA-256 integrity digest.

## Verdict contract

- `HEALTHY`
- `CAUTION`
- `HIGH RISK`
- `INSUFFICIENT DATA`

Missing data never counts as reassuring evidence. Dependent signals are deduplicated; confidence and coverage are explicit; hypotheses and neutral graph links cannot independently create a risk verdict.

**Methodology status:** `rp-evidence-v2` is provisional. Thresholds are not empirically calibrated probabilities. Historical backtesting, false-positive analysis and adversarial validation are required before public risk-rating claims.

## Architecture

```
Next.js + React browser console
        |
        v
Next.js API route proxy
        |
        | HttpOnly session cookie
        v
Cloudflare API Worker
        |
        +---- CoinGecko API (exclusive external provider)
        |
        v
Cloudflare D1
  - entities
  - investigations
  - observations
  - evidence / evidence_links
  - findings
  - snapshots / methodology_versions
  - audit_events
  - browser_sessions
  - api_rate_limits
```

The browser receives a server-issued anonymous session cookie. The API stores only its SHA-256 digest in D1 and derives the actor ID server-side. Caller-supplied `X-RP-Client` values are not trusted. These sessions provide browser-level case isolation, **not verified account authentication**; account identity, recovery and cross-device ownership remain requirements before a public customer SaaS launch.

## Repository layout

- `apps/web` — Next.js + React application and same-origin API proxy routes.
- `apps/api` — Cloudflare Worker API, CoinGecko client, investigation services, D1 storage and migrations.
- `packages/forensics` — evidence aggregation and verdict methodology.
- `packages/contracts` — shared contracts.
- `docs/architecture.md` — architecture and deployment boundaries.
- `docs/methodology-rp-evidence-v2.md` — current provisional token methodology.
- `docs/coingecko-capabilities.md` — provider capability and entitlement notes.
- `docs/GENERAL_LOG.md` — chronological engineering log.

## Local development

Requirements: Node.js 20.9+ and pnpm 12.28.0.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

The web app uses `ROGUE_POLICE_API_URL` to select its API Worker. Staging configuration points to the isolated staging API Worker. Do not point local development at production unless specifically authorized.

## Validation

```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm build
```

The CI pipeline also creates the staging API Worker bundle and validates the Next.js/OpenNext Cloudflare build.

## Staging environment

- Web: https://rogue-police-web-staging.leprechaunxyz.workers.dev
- API: https://rogue-police-api-staging.leprechaunxyz.workers.dev
- D1: `rogue-police-staging-db`

The API Worker requires the `COINGECKO_API_KEY` Cloudflare secret. Provision it with Wrangler/Cloudflare secrets management; never place the value in Git, `wrangler.toml`, browser code, Notion or logs. The frontend Worker must not receive the provider secret.

Useful API routes:

- `GET /api/v2/health`
- `POST /api/v2/session`
- `POST /api/v2/investigations/token` with `{ "mint": "<Solana mint>" }`
- `POST /api/v2/investigations/wallet` with `{ "address": "<Solana wallet>" }`
- `GET /api/v2/history`
- `GET /api/v2/history/token/:mint`
- `GET /api/v2/investigations/:id`
- `GET /api/v2/graph/wallet/:address`

Protected API calls require the server-issued `rp_session` cookie. The browser should use the Next.js same-origin proxy routes rather than call the API Worker directly.

## Data and plan limitations

CoinGecko endpoint access and depth depend on the account plan. The current trade collector requests a 30-day window and cursor pagination, but explicitly marks the effective window unverified until the account entitlement and returned data establish it. Pool and top-holder collection are bounded and can be marked partial. An HTTP 200 response is not proof that an investigation completed successfully; inspect the persisted case status, source observations and coverage.

Wallet and token analysis must never fabricate missing values or silently switch data providers. Unsupported or incomplete analyses remain unavailable/partial and lower confidence.

## Deployment safety

- Deploy and validate staging first.
- Staging D1 and production D1 are separate.
- No production Worker deployment or production D1 migration without an explicit production-readiness review, data-preservation check, and rollback plan.
- Use Cloudflare + GitHub only; do not use Vercel.
- Record every substantive implementation, test, build, deployment, defect and resolution in both `docs/GENERAL_LOG.md` and the existing Notion Project HQ.
