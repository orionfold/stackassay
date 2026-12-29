# 0034. Lab stories: long-form write-ups compiled from the lab's data

- **Status:** Accepted (its PDF engine superseded by 0040) (2026-11-20)
- **Date:** 2026-11-20

## Context

Track pages are reference material, and Stack pages say what a team can run. Neither tells a reader why a trend
matters: how fast it is being adopted, who the players are, what outside research and vendors claim, and what our lab
found when it tested them. That story is the most citable thing the lab has, for readers, for answer engines (which cite original data and answer-first sections) and for
Google Scholar (which reads Highwire `citation_*` tags and wants a PDF). Each story is also the newsletter's one email
(ADR 0033). The risk is drift: a story that copies numbers by hand goes stale when a lab re-records.

## Options considered

1. **PDF engine:** (a) print the story's own page with Playwright and print CSS; (b) Typst from the Markdown, the
   best typesetting but a second template; (c) Pandoc and LaTeX, the heaviest.
2. **Where stories live:** (a) hub pages under `/stories/`, built by `gen:pages`; (b) a separate app.
3. **Text licence:** CC BY 4.0, so others can quote and cite, or all rights reserved.

## Decision

1a, 2a and CC BY 4.0 for the text.

- **Source:** `apps/hub/content/stories/<slug>.md`, Markdown with front matter and typed directives:
  `{{num key}}` prints a value computed from recorded traces, track data or the run budget ledger
  (`apps/hub/scripts/stories/refs.ts`); `:::figure scene=<track> view=<view> step=<n>` places an explainer frame;
  `:::table <key>` places a table whose cells are references; outside sources live in
  `apps/hub/content/stories/citations.json` and are cited with `{{cite id}}` (listed under References), their figures
  printed with `{{num cite.<id>.<key>}}` and their one short quote with `:::quote id`. Front matter `hero` names the
  featured image. An unknown key fails the build.
- **Guards** (`scripts/stories/stories.test.ts`): no money, percentage, ratio or duration written by hand; under 15%
  of a story's 8-word runs may appear in its track's or Stack's copy; every story has an abstract of at most 150
  words, 3 to 5 key findings, at least three outside references and Limitations; quotes stay under 15 words; figures
  and featured images are current with their scene; no story shows the lab's own spend or internal run machinery.
- **What a story is about:** the trend and the reader's decision, not how the lab is run. Stories lead with why the
  trend matters, adoption and the players, cite outside research, then give our findings.
- **Pages:** `gen:pages` compiles every story into its page with the article pre-rendered inside `#root` (readable
  without JavaScript), plus `/stories/<slug>.md`, Atom and JSON feeds, `/llms.txt`, `/sitemap.xml` and `robots.txt`.
  Head tags: canonical, Open Graph, `TechArticle` JSON-LD and Highwire `citation_*` with `citation_pdf_url`.
- **Images:** `stories:figures` captures explainer frames and the Open Graph cards with Playwright (the scene player
  draws steps at runtime). `stories:social` writes a draft social kit (thread, quote cards, carousel PDF) to the
  gitignored `.stories/`; a person edits and posts it.
- **PDF:** `pnpm print:stories` prints each built story page to `site/dist/stories/<slug>.pdf` in CI.

Versioned URLs (`/stories/<slug>/v1/`) wait until a story's results change; the page carries its version now.

## Consequences

- A re-recorded experiment updates every story that cites it on the next `gen:pages`; the stale-file test says when.
- Stories add a sixth item to the site navigation (Stories), the most DESIGN.md allows.
- Canonical URLs use `https://stackassay.com` (`SITE_ORIGIN` in `compile.ts`); stackassay.pages.dev redirects to it since 2026-12-08.
- Writing a story is still human work: the guards stop drift and copying, not dull writing.

## Addendum (2026-11-22): long-form Track to Stack stories

The first story gave the Stack one paragraph, reused one explainer view, and drew on little of its track, lab or
Stack. A Track to Stack story is now a mini ebook (`docs/patterns/story-playbook.md`), and the format carries it:

- **Parts and contents.** `## Part <n>. <title>` headings with `###` sections; the page builds a contents list (shown
  where the sticky sidebar is not), the PDF starts each part on a new page, and `stories:social` writes each part as
  a standalone article draft.
- **The product from its data.** `:::stack <id> <part>` places the Stack's explainer, flow, defaults, measured
  results, needs, install commands, release history, promises and independence rules from `stacks.ts` and the
  release notes, so the story and the Stacks page cannot drift. `:::experiment` cards link each experiment to its lab
  section. New tables: each track's layers, picks, capabilities, timeline, choices, benchmarks and claims, plus the
  harness lab's control, memory and injection results.
- **Figures in every view.** The 3D view is captured from the hub's Scene3D (a small page built with the hub's Vite
  plugins). A frame appears once, never the hero again; chart and sequence (whole-scene views) once each.
- **The bar.** A `kind: Track to Stack` story has 6,000+ words of prose, shows every explainer step in 3+ views,
  places the Stack's core blocks, and gives the part about the Stack at least 25% of the prose (tests).
- **The spend rule** now checks what the story writes (prose and captions), so Stack blocks can carry the product's
  public facts as `/stacks/` shows them; "claims ledger" is allowed.
