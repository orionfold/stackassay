# 0009. Bring outside advice in as a claims ledger

- **Status:** Accepted
- **Date:** 2026-11-17

## Context

Best-practice articles, papers and vendor benchmarks arrive faster than tracks can be built. For example,
Anthropic's "when to fold subagents into your main agent loop" (2026-10-22) makes a dozen recommendations, backed
mostly by unnamed deployments. Reading notes would bury them; adopting them unchecked would contradict what Stack
Assay is for.

## Options considered

1. **Reading notes per track:** cheap, but advice and evidence blur together and nothing gets tested.
2. **A separate "best practices" page:** easy to read, but it asserts what we have not measured.
3. **A claims ledger (chosen):** each source becomes testable claims with a verdict from our own runs, and
   untested claims become candidate experiments for the right track.

## Decision

- Shared types `ClaimSource` and `Claim` (with `Verdict`) live in `@stackassay/lab-kit`. The data lives in
  `packages/tracks/src/claims.ts` and is checked by `pnpm --filter @stackassay/tracks test`.
- The hub shows it as the **Claims** section; the procedure is `docs/patterns/claim-intake.md`.
- Verdicts are `supported`, `mixed`, `contradicted`, `untested` (with an experiment and priority) or
  `not-testable` (with a reason). No verdict changes without a recorded run.
- First intake: the Anthropic article (13 claims), plus 3 claims our labs had already settled (Smart Turn's
  accuracy and speed, and the "harness matters" post).

## Consequences

- The agents/bots track gains two candidate experiments from the ledger: "Fold or split" and "Tool-count cliff".
- Claim checks double as the free content stream in the business model's first stage.
- Vocabulary gains "Claim" and "Verdict" (hub taxonomy).
