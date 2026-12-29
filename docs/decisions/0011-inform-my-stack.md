# 0011. Inform my stack: dogfood first, then a service

- **Status:** Proposed
- **Date:** 2026-11-17

## Decision (public summary)

`@stackassay/inform` (`packages/inform`) reads a repository into a typed profile (`pnpm --filter
@stackassay/inform scan`), compares it with a business profile that lists what each stage needs, finds the gaps,
and checks proposed TO-BE picks against those gaps and the tracks' measured evidence (`validateToBe`). The engine
and scanner are public and tested on a fictional profile.

Stack Assay's own business profile, its TO-BE stack and the Inform my stack page are founder-only and live in the
private strategy repo, along with the full record of this decision (ADR 0024).
