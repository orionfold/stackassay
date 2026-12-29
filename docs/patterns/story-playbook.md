# Story playbook: a Track to Stack lab story

How to write the lab story that launches a Stack (ADR 0034 and its 2026-11-22 addendum). The first one,
`apps/hub/content/stories/harness-bench-to-stack.md`, is the worked example. A Track to Stack story is a mini ebook,
not a blog post. It is written for the person who signs off on a stack choice: a staff engineer, a platform lead or a
security reviewer. It should give them the trend, the players, the outside evidence, every experiment, and the product
in enough depth to act on. It is also the source for months of smaller pieces (`stories:social`).

## The bar (tests enforce it)

`stories.test.ts` fails a story whose front matter says `kind: Track to Stack` unless:

- it has at least 6,000 words of prose (tables and boxes don't count);
- the hero and figures together show **every step** of the track's explainer, in **at least 3 views**;
- no frame (scene, view, step) appears twice, and the hero frame never reappears as a figure;
- the chart and sequence views (which draw every step in one picture) appear at most once each;
- every Stack it names places `:::stack <id> explainer`, `flow`, `defaults`, `measured` and `start`;
- the part(s) that place those blocks hold at least 25% of the prose.

The older guards still apply: every number comes from `{{num}}`, under 15% of 8-word runs may repeat the track's or
Stack's copy, the abstract is at most 150 words, there are 3 to 5 key findings, at least three outside references and a
Limitations section, and the prose never mentions our own costs or run machinery.

## The outline

Use `## Part <n>. <title>` for parts and `###` for sections. The page builds its contents from them, the PDF starts
each part on a new page, and `stories:social` turns each part into a standalone article draft.

1. **Abstract and key findings.** The trend, the method, the headline result, the Stack in one line.
2. **Part 1. The trend.** Why we picked it (adoption ahead of evidence, claims that disagree, a costly or unsafe wrong
   choice), with cited adoption, money and security figures, and the published benchmarks that disagree
   (`:::table benchmarks.<track>.<n>`).
3. **Part 2. What it is.** The anatomy of the thing, how the layer formed (`timeline.<track>`), maturity by layer
   (`layers.<track>`), and what buyers are asked to pay for (`capabilities.<track>`).
4. **Part 3. The players.** The kinds of player, a section per kind, `players.<track>`, and the architectural choices
   every team makes (`choices.<track>.<n>`).
5. **Part 4. Independent research.** The papers and boards, one short quote, and where they agree with the lab.
6. **Part 5. The lab.** What we expected, how every run was set up, then a section per experiment: the heading, the
   `:::experiment <track> <id>` card, its table and a figure. Then the claims ledger (`claims.<track>`), the changed
   recommendation (`picks.<track>`) and what a team would have done without the evidence.
7. **Part 6. The Stack.** At least a quarter of the story. Why we built it; `:::stack <id> explainer` (the category
   beside the Stack); how one run flows (`flow`) with a figure; how it works inside (sandbox, checks, metering,
   control); `defaults` with their evidence; the Stack measured in its own lab (`measured` plus the arm's table);
   getting started (`start`, `needs`); living with it (upgrades, `releases`); what it is not; who it is for and
   when; how selling it is kept honest (`independence`, `promises`).
   A Stack with a station shows it with product shots, `:::station <id>` and a caption (ids in
   `apps/hub/src/station-shots.ts`, files in `apps/hub/public/stations/<stack>/shots/`; a test fails on a missing file).
8. **Part 7. Limits and what comes next.** Limitations, open questions, check it yourself.
9. **Part 8. Glossary.**

## Lab to Platform

The story that launches Assay Platform (`lab-to-platform.md`) follows the same outline with Platform in place of one
Stack. `kind: Lab to Platform` makes `stories.test.ts` hold it to its own bar (`LAB_TO_PLATFORM` in `check.ts`): at least
6,000 words, every screen of Platform's tour (`:::screen <id>`, from `apps/hub/src/platform-data.ts`), at least one
explainer frame from each track it names in at least 3 views, `:::platform explainer`, `includes`, `compare`, `sends`
and `start`, and at least 25% of the prose in the part that places them. `hero: screen home-hero` makes a Platform
screenshot the hero and share card. The screens come from a demo instance (a made-up business, sample runs); say so.

## Case studies

Each Stack's case studies (`packages/tracks/src/case-studies.ts`, shown on /stacks/ as Teams already doing this) are
ready material for Part 1 (the trend, with named adopters) and Part 6 (who it is for). Cite the same source in
`citations.json`, keep each figure as the source states it, and say when a figure is vendor-published.

## Figures

Plan the figures before writing: one per experiment and two or three in the Stack part, across iso, flat, 3D, chart
and sequence. The iso, flat and 3D views redraw per step; chart and sequence show the whole scene with one step
highlighted, so use each once, where an overview helps. Choose a hero that makes a good share card (iso or flat;
3D leaves empty floor at that crop). Run `stories:figures`, then **look at every image**: renderer label placement
can put a badge on the wrong glyph in one view and not another, and the caption has to describe what the frame
actually shows.

## Directives

| Directive | Places |
| --- | --- |
| `{{num key}}`, `{{cite id}}`, `:::quote id` | numbers from `refs.ts`, outside sources from `citations.json` |
| `:::figure scene=<track> view=<iso\|flat\|sequence\|chart\|3d> step=<n>` | an explainer frame (3D is captured from the hub's Scene3D) |
| `:::table <key>` | `harness.*` experiment tables, and per track: `players`, `layers`, `picks`, `capabilities`, `timeline`, `claims`, `choices.<n>`, `benchmarks.<n>` |
| `:::stack <id> <part>` | `explainer`, `flow`, `defaults`, `measured`, `needs`, `start`, `releases`, `promises`, `independence`, from `stacks.ts` and the release notes |
| `:::experiment <track> <id>` | the experiment's question, linked to its lab section |

A new experiment that a story should show as a table needs a function in `tables.ts` and its numbers in `refs.ts`.

## Steps

1. Read the track page, the lab, the Stack page and the Stack's README; list what the story must carry.
1a. **Messaging check, before the body.** Draft the title, subtitle, abstract's last two sentences, the Stack part's
    opening and the close, then run `/messaging-lens` (business OS) on them and revise until the lead seats reach 80%.
    Every story carries the site's message: most leaderboards rank models, but teams ship a stack; know what wins
    (the lab), build on it today and keep up tomorrow (the Stack); cost per solved task as the metric; Claude Code and
    Codex named together where coding agents come up; close on assaying your own work. Scores are recorded privately,
    never in this repo. Re-run it on the finished draft before publishing.
2. Add any missing refs, tables and citations (each citation needs the source's URL and date).
3. Write the story, then `npx vitest run scripts/stories` until only the figure and page checks fail.
4. `pnpm --filter @stackassay/hub stories:figures`, check every image, adjust frames and captions.
5. `pnpm --filter @stackassay/hub gen:pages`, read it in `pnpm dev:public`, then the site gates.
6. `stories:social` for the thread, quote cards, carousel and one article draft per part.
