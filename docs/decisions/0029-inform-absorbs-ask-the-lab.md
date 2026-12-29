# 0029. Inform my stack takes in Ask the lab

- **Status:** Accepted
- **Date:** 2026-11-19

## Context

Ask the lab (a product description in, a generative-UI stack recommendation out) and Inform my stack (ADR 0011,
0028: a project scan and a business model in, a checked TO-BE stack out) answered the same question from the same
track picks, on the same model, behind the same "Recommend a stack" button. Ask's one-line prompt is Inform's "What
it does" field. Inform checks more (`validateToBe`, known areas, a track citation for every new pick, one correction
round); Ask only traced numbers after the fact. Two recommenders could give one product two different stacks.

## Options considered

1. **One recommender, two depths** — Inform gains a "Nothing built yet" source; the public site shows Inform on
   recorded worked examples. One engine, one set of checks. Loses the generative-UI rendering.
2. **Split by question** — Ask answers questions about the findings, Inform alone recommends. Needs a new feature.
3. **Split by surface** — Ask public, Inform platform. Smallest change; keeps two engines that can disagree.

## Decision

Option 1, chosen by the founder.

- **Platform** (`pnpm dev:platform`): Inform my stack runs live on the model chosen on the Models page. A fourth
  source, **Nothing built yet**, stands in an empty scan (`ideaScan`, source kind `idea`); the prompt says to plan
  from scratch and `check` rejects any pick that is not an add. The platform
  server's `/generate` route (Ask's only caller) is removed.
- **Public site**: Inform my stack shows four made-up products, three with nothing built and one small example store project,
  each a real run of the same engine recorded with `pnpm --filter @stackassay/hub record:inform` (bridge running)
  into `apps/hub/src/inform/recorded.json`. The page shows the inputs, every step with its time, and the result. A
  test re-checks every recorded run against the current track data, so a track change that breaks a pick fails CI.
- The live page and the demo share one set of views (`apps/hub/src/inform/view.tsx`).
- **Routes by feature** (the site has no visitors yet, so nothing to redirect): `/inform-my-stack/` is the feature in
  every variant (recorded on the public site, live in the platform); the founder's dogfood moves from `/inform/` to
  `/founder-stack/` (nav: Founder stack; `check:site` now blocks that folder); `/ask/` is gone.

## Consequences

- The advisor, its OpenUI Lang catalog and the hub's `@openuidev/react-lang` and `zod` dependencies are gone; the
  generative UI track's lab still shows OpenUI.
- Re-record the demo when the tracks' picks change enough that the test fails, or to refresh it.
- The public page says a self-hosted version runs it live, without naming an offer or price.
