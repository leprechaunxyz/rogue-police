# TokenCasebook brand identity

## Name

**TokenCasebook** — one word, combining *Token* and *Casebook*.

The name describes the product directly: a structured place to investigate Solana tokens and wallets, connect observations, preserve evidence provenance, and produce case reports. Use the exact spelling **TokenCasebook** in prose and **TOKENCASEBOOK** in the wordmark. Do not hyphenate or split the name.

## Product descriptor

**Solana token and wallet intelligence**

## Core message

**Evidence before verdict.**

TokenCasebook helps investigators understand what the available evidence supports, what remains uncertain, and where source coverage is incomplete. It is an investigation and documentation tool, not an automated guilt label or a trading signal.

## Visual direction

Keep the existing blue/periwinkle accent and dark neutral interface. The current design tokens in `apps/web/src/app/globals.css` are:

- Primary accent: `#A8B7FF`
- Positive / reassuring accent: `#C8D0FF`
- Risk indicator: `#FF7373`
- Dark background: `#08090C`
- Main text: `#F4F5F8`

Use blue for the wordmark accent, focus states, navigation, and evidence-linked interface details. Reserve red for an actual risk indicator; do not make the overall identity feel aggressive or alarmist.

## Voice

- Calm, precise, and source-first.
- Prefer “investigate”, “review”, “evidence”, “coverage”, “case”, and “findings”.
- Distinguish observed facts from derived measurements and review leads.
- State uncertainty and unavailable data plainly.
- Avoid language that implies guilt, certainty, or a guaranteed rug-pull verdict.

## Rollout checklist

- The current README screenshot assets were captured before the TokenCasebook wordmark change. The branded application is now deployed on READY Vercel deployment `dpl_5ttfpics1QxvfnEjtUo1MqHm7biH`. Refresh them from the real application after browser acceptance; do not substitute a mock-up.
- Record the real product walkthrough only after CoinGecko is configured in the isolated Preview and the live token/wallet, saved-case and export workflows have passed browser acceptance.

## Naming boundaries

- Public product name: **TokenCasebook**.
- Public app URL: `https://tokencasebook.vercel.app`.
- The previous `rogue-police.vercel.app` address redirects to the new app URL.
- GitHub repository slug `leprechaunxyz/rogue-police`, branch names, Worker names, database names, and internal `@rogue-police/*` workspace scopes remain infrastructure identifiers until they can be migrated safely. They are not public product names.
