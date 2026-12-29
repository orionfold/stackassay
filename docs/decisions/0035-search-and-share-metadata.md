# 0035. Search and share metadata, checked on every build

- **Status:** Accepted
- **Date:** 2026-11-20

## Context

The site went live on stackassay.com with a sitemap, `robots.txt`, `llms.txt` and feeds (ADR 0021, 0034), but only the
lab stories carried a canonical URL, Open Graph tags and JSON-LD. Home, tracks, Stacks and pricing had a title and a
description and nothing else, so links shared on X, LinkedIn or Slack previewed without an image, and search engines
had no structured data and no way to tell which pages changed. Google Search Console is set up for the domain
(verified by DNS). Every push to `main` deploys, so the metadata has to stay right without anyone remembering it.

## Options considered

1. **Hand-written head tags per page** — simple, but they drift as titles change and nothing notices.
2. **A head-tag service or SEO plugin** — another dependency for what a few functions do; our pages are already
   generated from one list (`apps/hub/src/entries.ts`).
3. **Generate the tags from the entry list, draw a share card per page, and gate the built site** — no new
   dependencies (Playwright is already used for figures), and CI fails when something regresses.

## Decision

Option 3:

- `apps/hub/src/seo.ts` adds what each public page lacks: canonical, Open Graph, Twitter card and JSON-LD (an
  Organization and WebSite on the home page, a WebPage and breadcrumbs elsewhere). Pages that bring their own tags (lab
  stories) keep them. Founder-only, Platform and 404 pages get `noindex`.
- `pnpm --filter @stackassay/hub og:cards` draws a 1200×630 share card per page into `public/og/` and records what
  each shows in `src/og-cards.json`; a test fails when a page's title or description no longer matches its card.
  `og:image` carries `?v=<hash of what the card shows>` (stories: kind, title, hero), because X and LinkedIn cache
  images by URL and X no longer offers a validator to refresh one; a redrawn card gets a new URL.
- The sitemap's `<lastmod>` is the last commit that touched each page's sources (`scripts/seo-sources.mjs`), stamped
  by `build:site`; CI checks out full history for it.
- `pnpm check:seo` gates the built site (sitemap ↔ pages, tags, card sizes, JSON-LD, duplicates, `robots.txt`,
  `llms.txt` links) and writes `site/seo.json`. Long titles and descriptions are warnings.
- After each deploy from `main`, the URLs whose `lastmod` moved since the live sitemap go to IndexNow (Bing, Yandex
  and others). Google reads `lastmod` from the sitemap submitted in Search Console. The IndexNow key is a public file
  at the site root, as the protocol requires.

## Consequences

- A new page needs an entry (title, description), a rule in `scripts/seo-sources.mjs`, and `og:cards`; tests and
  `check:seo` say which is missing.
- The cards use the interim three-bar mark. When the brand assets land, bump `CARD_VERSION` in `seo.ts` and redraw.
- Labs under `/labs/` are not in the sitemap yet; adding them needs their own titles and descriptions.
- Search Console API access (sitemap resubmission, index coverage in CI) would need a Google service account; not
  done, since Google rereads submitted sitemaps on its own.
