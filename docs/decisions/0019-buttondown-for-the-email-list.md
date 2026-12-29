# 0019. Buttondown for the email list

- **Status:** Superseded by [0033](0033-in-house-newsletter.md) (2026-11-20). The Buttondown account was never created
- **Date:** 2026-11-17

## Context

The Stage 0 need `email-list` is "an email list with sign-up on the site, one email per assay". The business rule
is no vendor money in measured categories, and the Stage 0 gate is 2,000 subscribers. Options are in
`packages/inform/src/dogfood/to-be.ts` (pick `email`).

## Options considered

1. **Buttondown**: small and Markdown-first, with an API and paid subscriptions. Fewer growth tools.
2. **Ghost**: newsletter, site and paid memberships in one. More to run, and it overlaps the hub.
3. **Beehiiv**: strong growth and referral tools, but its ad network sits awkwardly with the independence rule.

## Decision

Buttondown. The lab kit's `SignUp` form (`packages/lab-kit/src/growth.tsx`) posts `email` to Buttondown's embed
endpoint, `https://buttondown.com/api/emails/embed-subscribe/<list>`. For that endpoint it adds `embed=1`. It
renders only when the build sets `VITE_SIGNUP_URL`, which CI passes from `vars.VITE_SIGNUP_URL`. The form appears in
the shell footer of the hub and every lab.

## Consequences

- No API key is needed. The embed endpoint is public, and Buttondown handles double opt-in.
- Paid subscriptions leave a way to sell Pro later without moving the list.
- The form opens Buttondown's confirmation page in a new tab. A same-page flow through the API would need a server
  function (Stage 1, ADR 0017).
