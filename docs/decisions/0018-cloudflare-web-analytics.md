# 0018. Cloudflare Web Analytics

- **Status:** Accepted (2026-11-17). Code is wired; the site token is the founder's to create
- **Date:** 2026-11-17

## Context

The Stage 0 gate is 2,000 subscribers, and the need `analytics` asks which assay brought sign-ups. The site should
stay cookie-free, so it doesn't need a consent banner. Options are in `packages/inform/src/dogfood/to-be.ts`
(pick `analytics`).

## Options considered

1. **Cloudflare Web Analytics**: free and cookie-free on the same host. Basic reports, no funnels.
2. **Plausible**: cookie-free, with goals and funnels. Paid, or self-hosted.
3. **PostHog**: full product analytics and experiments. A heavier script and more to configure.

## Decision

Cloudflare Web Analytics, loaded through the lab kit's `useAnalytics` (`packages/lab-kit/src/growth.tsx`). It
injects `https://static.cloudflareinsights.com/beacon.min.js` with `data-cf-beacon` when the build sets
`VITE_ANALYTICS_TOKEN`. CI passes the token from `vars.VITE_ANALYTICS_TOKEN`. It's a repository variable, not a
secret, because the token ends up in the page. `VITE_ANALYTICS_SRC` stays as an optional override.

## Consequences

- Dev builds, forks and the accessibility audit load no analytics: there's no token, and the audit blocks the network.
- Funnels (which page led to a sign-up) aren't available. Revisit Plausible when Pro needs conversion funnels.
- If the site is proxied through Cloudflare, Web Analytics can also be turned on in the dashboard with no script.
  Keep only one of the two, or page views get counted twice.
