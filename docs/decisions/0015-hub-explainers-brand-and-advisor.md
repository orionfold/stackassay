# 0015. Hub explainers, brand file and generative UI advisor

- **Status:** Accepted (2026-11-17). The brand file's type, colours and component rules are superseded by ADR 0020;
  the single-page hub by ADR 0021
- **Date:** 2026-11-17

## Context

Phase A (ADR 0014) built the public site and its accessibility gate, but the product looked the same: the tracks'
findings lived only inside their labs. The founder asked for three visible changes, explainers first: interactive
explainers in the hub (Inform pick "explainers", ADR 0013), a real design pass using the design systems findings
(ADR 0012), and a generative UI demo on the site (ADR 0002). The design pass revises Inform's "keep the lab kit, no
restyle" pick: the lab kit stays, but it gets a brand.

## Options considered

1. **Explainers:** (a) the scene grammar and renderer, shared as a package, one hand-checked scene per track;
   (b) model-written scenes per visit; (c) static charts. (b) needs model calls the static site cannot make, and
   Experiment 1 found wrong numbers in 39–47% of model scenes; (c) does not use what explorables measured.
2. **Design:** (a) adopt a measured system (Fluent 2 is the lightest at +72 kB gzip); (b) keep the lab kit and give
   it a brand file, brand fonts and a stronger type scale; (c) leave it. The design systems track found that the
   systems differ in weight and look, not accessibility, and that a brand DESIGN.md is what moves a model's output
   onto a brand (fonts on 16 of 16 pages).
3. **Generative UI demo:** (a) OpenUI Lang over our own catalog, grounded in track data, live through the bridge and
   recorded for the static site; (b) the stock OpenUI component library; (c) model-written HTML in a sandbox.

## Decision

- **1a.** The grammar, checker, renderer and 3D view move from the explorables lab to `@stackassay/scenes`, used
  by the lab and the hub. The grammar gains AI-stack entity kinds (model, agent, tool, sandbox, browser, gate,
  page, judge); recorded Experiment 1–2 scenes stay valid. Each track has an explainer in
  `packages/tracks/src/explainers/`, drafted from the track's ADR, traces and data, with every number listed in
  `sources` against a repo file. `explainers.test.ts` checks grammar, structure, sources and rendering; the hub's
  Explainers section shows them in five views.
- **2b.** `packages/lab-kit/DESIGN.md` is the brand file for people and models. Instrument Serif (display),
  Instrument Sans (text) and JetBrains Mono (data), all OFL and self-hosted via `@fontsource` (no third-party font
  request); a `highlight` token; display section titles; a brand mark; a hub hero with the lab's counts and an
  isometric bench of the tracks. Fraunces and Inter are avoided on purpose: they are the defaults models reach for.
- **3a.** "Ask the lab" in the hub: the model writes OpenUI Lang over six zod-typed components of ours (Advice, Pick,
  Numbers, Evidence, Watch, Next) with a digest of every track's stack picks and findings in the prompt. Each Evidence
  number is checked against the digest and marked "✓ traced" or flagged. Live through the bridge (Claude Code
  subscription); three presets recorded with `pnpm --filter @stackassay/hub record:advisor` replay on the public site.
  OpenUI's development Inspect widget, which also advertises its deploy CLI, is switched off (`no-devtools.ts`).

## Consequences

- New dependencies: `@fontsource-variable/instrument-sans`, `@fontsource/instrument-serif` and
  `@fontsource-variable/jetbrains-mono` 5.3.0 in the lab kit (fonts only, no JS); `@openuidev/react-lang` and `zod`
  in the hub (already used by the genUI lab). three.js moved from the explorables lab to `@stackassay/scenes`.
- Hub bundle: the main chunk is 186 kB gzip; the advisor (40 kB) and the 3D view (145 kB) are lazy chunks.
- `pnpm audit:site` still passes on all 9 pages with the new sections, including the explainer iframes.
- Explainer scenes are written once and checked, not generated per request; their numbers are only as current as
  the files they cite. When a track is re-run, its explainer must be revisited (the sources list says where).
- The renderer still does not compute metrics; explorables Experiment 3 is where that changes.
- Inform still lists "assay explainers" as a Stage 0 gap: the scanner has no generic signal for it, and a signal that
  only matches this repo would mislead on other repos.
- The hub nav now has 13 entries and scrolls on narrower screens; worth regrouping.
