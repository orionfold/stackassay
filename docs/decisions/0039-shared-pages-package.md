# 0039: Shared pages, a content manifest and a profile prop

- **Status:** Accepted (2026-11-24)
- **Deciders:** Founder

## Context

The public site renders the lab's research (tracks, labs, findings, Stacks, stories) from `@stackassay/tracks` and
the story pipeline. Assay Platform, which runs on a buyer's own machine (ADR 0028), needs the same pages so a buyer
can read the lab inside their instance and act on it there. Today each page's body is written inside the hub and tied
to three things only the site has: its page shell, its link helper (`siteUrl`, `hubUrl`) and its Buy buttons. Platform
has started copying pages (its own track page), and copies drift.

## Options considered

1. **Copy pages into Platform.** Fast now; two versions of every page from then on.
2. **Platform links out to the public site.** No copies, but nothing on the page can respond to the buyer's own
   projects, and it fails offline.
3. **A shared package of page bodies.** One version of every page. Each app supplies its own shell, how links
   resolve, and the actions (slots) it offers.

## Decision

Option 3: `packages/pages` (`@stackassay/pages`).

1. **Page bodies, not pages.** The package exports each page family's body and its in-page navigation: the track
   page, the tracks list, findings (across tracks, combined stack, capabilities, timeline, claims), the stories list
   and a story, the Stacks catalogue and a Stack, and the hero map. The app wraps them in its own shell.
2. **Links resolve through the app.** Pages write canonical dev URLs, as they do today (`http://localhost:5170/tracks/<id>/`,
   a lab's `appUrl`), and turn them into hrefs with `href()`. The default resolver is the site's `siteUrl`; another
   app calls `setHrefResolver()` once at start to map them to its own routes.
3. **Actions are slots.** Where the site shows Buy or Copy as Markdown, the page renders an optional slot
   (`actions`, `aside`, `after`). The hub fills it with what it has today.
4. **A profile prop.** Pages take `profile` (type `Profile`, default `EMPTY_PROFILE`). The hub always passes the empty
   profile, and an empty profile renders exactly today's page. The type is public; any profile's contents stay in the
   app that holds them.
5. **A content manifest.** `gen:pages` writes `/data/manifest.json`: an id, kind, content hash and date for every
   track, experiment, finding, claim, Stack, release and story, beside the existing `/data/*.json`. A test fails when
   it is stale. Apps compare manifests to tell what is new or changed.
6. **How each experiment can run.** Each experiment in the track data says whether it can only be replayed from our
   recorded runs (`replay`), run again on another team's models (`rerun`), or also on their own tasks (`rerun-own`),
   and what it needs (for example Docker or an OpenRouter key). A test checks every experiment declares one.
7. **Labs stay their own apps.** The ten labs keep their code; an app that shows them serves their Scripted-mode
   builds, as the site does.

## Consequences

- Moving a page body changes nothing a site visitor sees: the hub's rendered pages are compared before and after
  each move, and every site gate still runs.
- Site-only parts stay in the hub: checkout, account, pricing, legal pages, search metadata and the Buy flow.
- Tailwind scans `packages/pages/src` from the hub's stylesheet, and the lab story styles move into the package's
  stylesheet so any app can show a story.
- New pages for the lab's research are written in the package, not the hub.
