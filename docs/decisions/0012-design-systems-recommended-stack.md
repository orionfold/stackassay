# 0012. Design systems recommended stack

- **Status:** Proposed (researched and lab measured 2026-11-17)
- **Date:** 2026-11-17

## Context

This is track 7 of the recommended-stack research. A design system now has two machine readers: coding agents that
write product UI against it, and generative UI that composes screens from it at runtime (the "catalog" layer of the
generative UI track, ADR 0002). Every major system shipped an AI surface in the last eighteen months: MCP servers
(Primer, Atlassian, Carbon, Ant, shadcn, Shopify, Figma), single-file specs (Google's DESIGN.md, Primer's token guide,
llms.txt), generated manifests (Primer's `components.json`, Storybook manifests) and a stable token format (DTCG
2025.10). The published evidence about which of these works is the vendors' own. Atlassian's numbers are
[V]-flagged, with tasks and sample size undisclosed. Microsoft's accessibility eval reports a 12% baseline on older
models.

- Research: [`docs/research/design-systems.md`](../research/design-systems.md)
- Data: [`packages/tracks/src/design-systems.ts`](../../packages/tracks/src/design-systems.ts)
- Lab: [`labs/design-systems-lab`](../../labs/design-systems-lab) (port 5179; one page per system under `/systems/`)
- Claims ledger: `ds-mcp-accuracy`, `ds-mcp-cheaper`, `ds-single-file`, `ds-a11y-baseline`, `ds-slop`

## Options considered

1. **Context delivery:** nothing (training data), a single guide file, a generated manifest, or MCP-style lookups.
2. **Where the system binds:** code against the library (coding agents), a spec over a catalog each system
   implements (declarative generative UI), or host-themed HTML (MCP Apps).
3. **Which library:** Primer, Fluent 2, Carbon (open source, React 19, MIT/Apache-2.0), or careful hand-written HTML.
   Polaris React is deprecated and restrictively licensed; Atlassian's brand assets are restricted.
4. **Token pipeline:** Style Dictionary 5 or Terrazzo on DTCG 2025.10.

## What the lab measured

All runs on 2026-11-17. Haiku 5.5 went through OpenRouter and Sonnet 5.5 through the Claude Code CLI. axe-core 4.14
audits ran live in Chrome. Model spend for the recorded runs was $0.28 on OpenRouter (Haiku). Sonnet ran on the Claude plan through the CLI,
whose list-price estimate was $1.64.

| # | Experiment | Result |
| --- | --- | --- |
| 1 | **Context arena.** 8 Primer briefs × 2 runs × 4 arms, Haiku 5.5, scored against Primer's real exports, `components.json` props and 1,192 tokens | **Nothing invented:** none 19% → Primer's guide file 38% → generated manifest 81% → lookup tools 94%. **Invented components** (mostly `Box`, removed in v38): 75% → 56% → 0% → 0%. **Real tokens:** 85% → 95% → 100% → 97%. **Input tokens:** 0.3k / 18.3k / 19.9k / 14.4k. **Time p50:** 3.1 s for the single-call arms vs 9.3 s for lookups (4 calls). |
| 2 | **Same spec, many systems.** One 15-component json-render catalog implemented with Primer, Fluent 2, Carbon and hand-written HTML; 4 reference specs + 32 model-written specs | **All four systems:** zero WCAG A/AA violations on all 36 specs, and 12 of 15 components native in each library. **Weight over a plain page:** Fluent +72 kB, Carbon +136 kB, Primer +137 kB (gzip; the plain page already carries 299 kB of React, json-render, zod and axe-core). |
| 3 | **Accessible by default?** 8 briefs × 2 models × 2 runs: raw HTML vs a catalog spec rendered with Primer | **Raw HTML passed WCAG A/AA:** Haiku 5.5 75% (12/16; `aria-prohibited-attr`, `color-contrast`), Sonnet 5.5 94% (15/16; `target-size`). **Catalog specs:** 100% for both models, with about half the output tokens (1.6k vs 2.5k Haiku; 1.0k vs 1.9k Sonnet). |
| 4 | **Token pipeline.** DTCG 2025.10 fixture + Primer's raw token sources through Terrazzo 2.10 and Style Dictionary 5.8 | **Fixture:** both tools read all 16 features. Style Dictionary's default CSS turns display-p3 into sRGB hex (ΔE 1.48) and oklch into hex (ΔE 0.03); Terrazzo keeps the color space. **Primer's files:** of 855 comparable values, Terrazzo matches 89.4% and Style Dictionary 89.8% of GitHub's shipped CSS with no plugins. Misses: 70 alpha values Primer applies in its `org.primer.overrides` extension, composites, and shadows. **Contrast:** all pairings in Primer's AI guide pass 4.5:1 except its own exception, `fgColor-default` on `bgColor-attention-emphasis`, at 3.25:1. **Extensions:** 145 Primer tokens carry `org.primer.llm` usage rules for models inside `$extensions`. |
| 5 | **Slop meter.** 4 invented brands × 3 prompts × 2 models × 2 runs; measured from each page's CSS, no judge model | **Generic display or body font:** brief only 7/8 (Haiku) and 4/8 (Sonnet); with four lines of anti-generic guidance 0/16; with a brand DESIGN.md 0/16. **The guidance made a new default:** Fraunces on 11 of 16 pages. **DESIGN.md:** brand fonts on 16/16 pages and 90–91% of colors on brand, against 17–32% in the other arms. **Gradients:** brief only 9/16, guidance 4/16, DESIGN.md 2/16 (both Sonnet, on a brand whose rules say no gradients). **Violet:** no page in any arm. |

## Decision (proposed)

| Dimension | Pick | Confidence |
| --- | --- | --- |
| Runtime | An open-source React system with accessible primitives. Fluent 2 when weight matters; Primer or Carbon when their look fits | medium |
| Contract | A manifest generated from the library's source (components, props, token names). One manifest feeds prompts, lookup tools and the scorer | high |
| Execution | A compliance gate on every generated screen: manifest check (imports, props, tokens) plus axe-core | high |
| Protocol | DTCG 2025.10 tokens built to CSS variables with Terrazzo or Style Dictionary 5; MCP-style lookups for coding agents | medium |
| Safety | Compose generated UI from a vetted catalog; keep axe-core for anything free-form | medium |
| Model | Haiku 5.5 with lookup tools for on-system code; Sonnet 5.5 when output is free-form HTML | medium |
| Brand | A DESIGN.md (tokens plus a few rules) in the request for any free-form page; never generic taste advice alone | medium |
| Differentiator | Measured design-system compliance as a product feature | bet |

Why:

- **Contract.** Context generated from the system's own source beat both nothing and the vendor's hand-written
  guide (Experiment 1).
- **Delivery depends on the reader.** Lookups win for coding agents, where accuracy matters more than three extra
  seconds. A manifest in the prompt suits runtime generative UI, where one call matters.
- **Accessibility.** The catalog, not the brand system, made accessibility a default (Experiments 2–3). Any
  vetted implementation, including careful hand-written HTML, passed every audit.
- **Tokens.** Both token tools are viable (Experiment 4). Pick Terrazzo if wide-gamut color matters.
- **Brand.** A brand file in the request put the brand's fonts on every page and nine in ten colors on brand
  (Experiment 5). Generic advice only swapped one default typeface for another.

## Consequences

- **The genUI catalog gets a second job.** The generative UI track's catalog (ADR 0002) is also the accessibility
  boundary. Keep it small and vetted, and generate its prompt and lookup surface from code.
- **Coding agents need a manifest per library.** Our scorer (`labs/design-systems-lab/src/lib/score.ts`) works for
  any system that publishes one. That is the seed of a "design-system compliance" check for Inform my stack
  (ADR 0011).
- **System extensions stay system-specific.** Primer's alpha and theme values live in vendor extensions, so a
  generic DTCG tool reproduces about 90% of them. Teams adopting a system should use its own build plugins, or
  move themes to the 2025.10 resolver module.
- **Lessons from building the lab:**
  - json-render's `catalog.validate()` returned a copy without the spec's `state`. Render the original once it
    validates, or `$state` bindings come out empty; our first audit counted that as accessibility failures.
  - Validation also accepted a component missing a required prop.

## Revisit

- Run Experiment 1 on Sonnet 5.5 and on multi-screen tasks, where a manifest's fixed cost may beat four lookups.
- Add interactive briefs (menus, dialogs, comboboxes) to Experiment 3, where Microsoft's eval finds most failures.
- Add a VLM judge to Experiment 5 once a small set of human labels exists.
- Re-measure Primer when `@primer/mcp` publishes a stable tool schema, so its real MCP server can stand in for our
  stand-in lookups.
