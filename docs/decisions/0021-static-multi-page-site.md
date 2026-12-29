# 0021. Static multi-page site

- **Status:** Accepted (2026-11-18)
- **Date:** 2026-11-18

## Context

The hub was one long page with 13 anchor links, and every lab was one page. An assay result could only be reached
as `/#briefings`. The Stage 0 offer sends one email per assay, and each email needs a URL with a proper link preview.
The design-systems track, Inform and DESIGN.md had no opinion on IA, routing or layout.

## Options considered

1. **Static multi-page build.** Each route is a real HTML file with its own title and description. It adds no
   router dependency, every URL works on Cloudflare Pages and in the WCAG and tell audits, and page changes are full
   loads.
2. **Client router with an SPA fallback.** It gives smooth navigation and nested layouts, but adds a dependency, and
   pages aren't prerendered for previews.
3. **One page with regrouped navigation.** It's the least work, but there's still no page per assay.

## Decision

Option 1, chosen by the founder.

**Routes.**

| Path | Page |
|---|---|
| `/` | Home: hero and the track list |
| `/tracks/<slug>/` | Assay page: headline finding, explainer, findings, recommended stack, experiments, sources |
| `/findings/` | Findings |
| `/ask/` | Ask the lab |
| `/inform/` | Inform my stack |
| `/about/` | About |
| `/labs/<slug>/` | Labs, unchanged |

**How it's built.**
- `apps/hub/src/entries.ts` lists the routes, and `pnpm --filter @stackassay/hub gen:pages` writes the HTML entries.
  `pages.test.ts` fails if one is missing, stale or extra.
- `vite.config.ts` builds every entry. Each entry's `#root` carries `data-page`, and `main.tsx` renders that page.

**Layout.**
- `AppShell` gives every page, labs included, the same five-link site navigation, plus a breadcrumb.
- Pages with three or more sections get a separate local contents bar.
- DESIGN.md has an "Information architecture and routing" section.

**Inform.** New Stage 0 need `assay-urls`, with a generic `multi-page` signal: a Vite multi-page config or a router
dependency. New pick `ia`, adopted.

## Consequences

- A new track needs `gen:pages`, and the test enforces it.
- Pages are still rendered on the client. If link previews need the content itself, prerendering is the next step;
  the HTML already carries titles and descriptions.
- Old anchor links like `/#briefings` now land on the home page. Nothing public pointed at them yet.

## Amendment (2026-11-18): a not-found page

The hub also writes `404.html` (page `notfound`), which Cloudflare Pages serves for any path with no page instead
of falling back to the home page. Without it, retired routes such as `/inform/` showed the home page with a 200.
`audit:site` checks it with the other pages. Its asset URLs are absolute, so it renders at any depth.
