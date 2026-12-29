# 0020. AI design tells: catalogue, restyle and gate

- **Status:** Accepted (2026-11-18)
- **Date:** 2026-11-18

## Context

After Inform my stack was applied, the founder noticed that the site still looked machine-made. One example was a
coloured accent bar on one edge of each card. An audit traced the gap through three layers:

1. **The design-systems track measured too little.** Experiment 5 scored fonts, gradients, violet and brand colour,
   and nothing about layout.
2. **Inform had no need to flag it.** It had no "distinct design" need, and its `ui-kit` pick said "no restyle".
3. **DESIGN.md (ADR 0015) wrote the look down instead of questioning it.** It made rules of a 4 px track rule, an
   uppercase kicker and 16 px cards.

Research (sources in the track) found public catalogues of these tells:

- Krebs's DOM checks over 1,590 Show HN sites;
- Impeccable's rules;
- Hallmark's lint;
- the list of named defaults in Anthropic's frontend-design skill.

It found no controlled test of whether any technique reduces them.

## Options considered

1. **A computed-style tell check in our own site audit.** It's deterministic and offline, and it catches stripes
   drawn as inset shadows. The catalogue is ours to maintain.
2. **Impeccable `detect` in a sandboxed CI step.** It has 62 maintained rules, but it's a third-party npm package
   (sandbox only), and we can't tune its rules.
3. **A screenshot judge only.** It sees template layouts, but it costs model calls and isn't deterministic.

## Decision

Option 1, with the catalogue's sources cited.

**The rules.** `packages/lab-kit/tells` defines 13 rules, with ids T1–T20:
- `collect.mjs` runs in the page and snapshots computed styles;
- `rules.mjs` is pure and unit-tested.

T20 (middle-dot meta strings) and the layout counts T9 and T10 are reported but not gated. `data-tell-ok="Tn"` marks
an intentional use.

**The gate.** `pnpm audit:site` now reads tells on every page next to axe-core, and fails on any blocking tell
(`--tells report` turns failing off; `--out` writes traces).

**Experiment 6 (design-systems track, "Tell audit").**
- **Generated pages.** We re-scored Experiment 5's 48 pages and added a `banned` arm: the brand DESIGN.md plus
  `BANNED_TELLS`, 16 pages, $0.37.

  | Arm | Mean tells per page | High tier |
  |---|---|---|
  | plain | 4.8 | 13 of 16 |
  | guide | 4.9 | 15 of 16 |
  | brand | 3.1 | 7 of 16 |
  | banned | 0.8 | 0 of 16 |

  The banned arm kept the brand's fonts on all 16 pages. The taste-advice arm put an italic accent word and a stat
  row on all 16 of its pages.
- **Our site.** Before the restyle, the 9 pages carried 6–11 tells each, all high tier. After it, 21 pages carry at
  most 2 tells each, none blocking. The tells left are T20 strings in track data, plus T10 in two labs.

**The restyle (DESIGN.md rewritten).**
- **Type:** Source Serif 4 (upright display) and Source Sans 3 replace Instrument Serif and Instrument Sans.
  Instrument Serif is on Krebs's list of fonts models favour.
- **Paper:** cool neutral `#f5f6f7` instead of warm `#f7f6f3`, which our cream rule catches.
- **Accent:** `#0b63b6` (hue 253°) replaces `#3b5bdb`, which sits at hue 268° in the indigo band. The two violet
  track colours are replaced.
- **Components:**
  - no stripes and no eyebrows; section labels become a dateline under the title;
  - status is a word with a small square marker, not a pill;
  - panels have a 6 px radius, no shadow, and are never nested;
  - lists come before cards;
  - no glyphs on buttons and no italic accent word.
- **Inform.**
  - New Stage 0 need `distinct-design`, with a generic `tell-gate` signal: Impeccable, Hallmark sloplint, pixelslop
    or a computed-style rule set.
  - New pick `ui-tells`, adopted.
  - The `ui-kit` pick is rewritten around the restyle.

## Consequences

- A page that brings a tell back fails CI before it deploys.
- The catalogue will go stale as defaults move; Experiment 5 saw taste advice move models from Inter to Fraunces.
  Revisit the rules when the sources update, and treat open question 3 of the track as live.
- Dependencies: `@fontsource-variable/source-serif-4` and `@fontsource-variable/source-sans-3` (both OFL 5.3.1, same
  publisher as the fonts they replace). `@fontsource/instrument-serif` and `@fontsource-variable/instrument-sans` are
  removed.
- **Not done yet:**
  - T20 strings in track data;
  - the scene renderer's own palette (`packages/scenes/src/render.ts`);
  - a screenshot judge for what the DOM rules can't see (T8 template layouts, fake sequences).
