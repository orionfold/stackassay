# 0024. Split founder-only material from the public site

- **Status:** Accepted (2026-11-18)
- **Date:** 2026-11-18

## Context

The site went live at stackassay.pages.dev with the hub's About page showing the full business model: pricing
tiers, rivals, comparables, risks, founder fit, kill criteria and brand notes. Inform my stack showed the same plan
as its dogfood input. The founder asked for a sweep: product strategy (competition, pricing and so on) stays local,
for the founder only, and the public About page is rewritten for customers. The repo is also meant to go public at
launch (ADR 0016), so build exclusion alone is not enough over time.

## Options considered

1. **Keep tracked, exclude from the build.** Cheapest, but the material leaks the day the repo goes public.
2. **Gitignored `private/` folder.** Truly local, but no backup and no history.
3. **Separate private repo** that the hub's dev server reads when it is checked out beside this one. Backed up, and
   never in the public repo.

## Decision

Option 3, in two steps.

- **Now (hotfix):** founder-only hub code lives in `apps/hub/src/private/` (Strategy page: business model, how a
  track is built in this repo, vocabulary history; Inform my stack). Those pages exist in `pnpm dev` and in builds
  with `VITE_STACKASSAY_PRIVATE=1` only. Their HTML entries carry `data-private`, which `vite.config.ts` skips. Their
  nav links are hidden by `isPrivateBuild()`. `pages.tsx` loads `./private` behind an inline constant, so the public
  bundle drops it. Every private module renders `PRIVATE_MARK`, and `pnpm check:site` (`scripts/check-site-private.mjs`)
  fails if that marker, or any marker listed in the file named by `STACKASSAY_PRIVATE_MARKERS`, appears in `site/dist`.
- The public About page is rewritten for readers: how we test, independence rules, how to read a verdict, terms.
  The home hero's second action points to Ask the lab instead of Inform my stack.
- **Then (same day):** the founder-only code, Stack Assay's dogfood business profile and TO-BE stack (with their
  tests), the full ADRs 0008 and 0011 and the next-session brief moved to the private repo
  `orionfold/stackassay-strategy`, checked out beside this one as `../stackassay-strategy`. `vite.config.ts` aliases
  `@stackassay/strategy` to its `hub/pages.tsx` when present (else `src/strategy-stub.tsx`), resolves its imports
  from the hub (`dedupe`), and runs its tests with the hub's. ADRs 0008 and 0011 keep public summaries here.
  `packages/inform` tests its engine on a fictional profile.
- **Before the repo goes public:** publish a fresh history with no strategy in it. Earlier commits still hold it.

## Consequences

- Public builds are private-safe by default: nothing has to remember to set a flag.
- A new founder-only page is marked `private: true` in `src/entries.ts`, lives in the strategy repo, renders
  `PRIVATE_MARK`, and its folder is added to `PRIVATE_DIRS` in `scripts/check-site-private.mjs`.
- Strategy is still in this repo's git history before this change, including on the private remote.
- CI never sees the strategy repo, so it builds and tests the public code only.

## Addendum (2026-11-22): the business OS replaces the strategy repo and its hooks

The founder-only pages became their own app, the business OS, in a new private repo `orionfold/stackassay-business-os`
(history carried over from `orionfold/stackassay-strategy`, which is retired). It runs locally with Vite on
127.0.0.1:5195, links this repo's packages from `../stackassay`, and holds its own `/ops-api` routes. This repo drops
every hook it had for the strategy pages: the `@stackassay/strategy` alias and stub, the dev-server plugin loading, the
`/strategy/`, `/strategy/ops/` and `/founder-stack/` entries, the `strategy` dev variant (`pnpm dev` now shows the
public site), the founder links in the site menu and `VITE_STACKASSAY_PRIVATE`. `check:site` keeps its leak gate.

Why: the public repo goes public at launch, and the hooks were founder plumbing in it; the OS needs its own menu and
pages rather than the public site's; and its routes get one owner. Consequence: a founder-only page is added in the
business OS repo only. Nothing in this repo needs to know it exists.

