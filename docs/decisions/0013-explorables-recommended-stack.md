# 0013. Explorables track and recommended stack

- **Status:** Proposed (researched 2026-11-17; Experiments 1–2 measured, 3–6 planned)
- **Date:** 2026-11-17

## Context

A growing set of projects pair interactive visualization with model skills so people explore a complex domain
visually instead of reading text. Claude draws interactive visuals inline (2026-03-12), Gemini writes a custom page
per question (2025-11-18), ChatGPT ships curated concept modules (2026-03), and Claude Code skills turn codebases and
lectures into animated walkthroughs. [designed-to-scale](https://designed-to-scale.vercel.app/) shows the other way to
build them: 40 system-design lessons written as data in a closed domain vocabulary and drawn by one engine.

We had to decide whether this belongs to the generative UI track (runtime interfaces), the design systems track
(on-brand, accessible output), or its own track. Those tracks ask whether an interface works and whether it looks
right. Neither asks whether an explanation is **true**, whether it **works when touched**, or whether it **teaches**,
and no public benchmark does either (VisEval, nvBench and ChartMimic score charts from data).

- Research: [`docs/research/explorables.md`](../research/explorables.md)
- Data: [`packages/tracks/src/explorables.ts`](../../packages/tracks/src/explorables.ts)
- Lab: [`labs/explorables-lab`](../../labs/explorables-lab) (port 5180)

## Decision (proposed)

**Make Explorables track 8.** It borrows the catalog-plus-spec pattern from generative UI and the accessibility gate
from design systems, and owns truth, working interaction and learning.

| Dimension | Pick | Confidence |
| --- | --- | --- |
| Runtime | One renderer per domain that owns layout, animation, the step player, reduced motion and accessibility; the model never writes rendering code | medium |
| Contract | A closed domain grammar as zod schemas (JSON Schema generated for the prompt) plus structural checks; next, numbers computed from flows and rates | medium |
| Execution | A headless browser probe on every page: step through, try every control, run axe-core | medium |
| Protocol | MCP chart tools for standard charts; a domain grammar for explanations | low |
| Safety | A different, stronger model judges what the reader sees against held-back facts and flags numbers that disagree with the text | medium |
| Model | Haiku 5.5 for drafts, Sonnet 5.5 when the numbers matter, until computed numbers make the cheaper model enough; Opus 5.5 judging | low |
| Differentiator | Measured truth and teaching value of visual explanations | bet |

## What the lab measured (Experiment 1, Spec or code?)

8 system-design concepts × 2 models × 2 runs × 2 arms = 64 answers. Arm **code**: the model writes a self-contained
HTML explainer. Arm **spec**: the model writes a Scene in the lab's grammar, drawn by the lab's renderer. Every page,
from either arm, went through the same probe: Playwright Chromium with the network blocked, a fake clock and seeded
randomness, pressing Next until nothing changed, trying every control (on the first view and one step in), and running
axe-core WCAG 2.2 A/AA. Opus 5.5 judged each page's visible text and diagram labels against four held-back facts.

| | Haiku code | Haiku spec | Sonnet code | Sonnet spec |
| --- | --- | --- | --- | --- |
| Usable page | 16/16 | 15/16 (1 schema fail) | 16/16 | 16/16 |
| Loads and steps (≥ 5 views) | 16/16 | 15/15 | 14/16 (2 crashed) | 16/16 |
| Controls that work | 57/58 | 118/118 | 14/18 | 142/142 |
| WCAG A/AA clean | 10/16 | 15/15 | 14/16 | 16/16 |
| Facts conveyed | 58/64 (91%) | 58/60 (97%) | 51/64 (80%) | 64/64 (100%) |
| Facts contradicted | 0 | 0 | 0 | 0 |
| Pages with a false or inconsistent claim | 8/16 | 8/15 | 7/16 | 4/16 |
| Output, est. tokens (p50) | 3.6k | 1.6k | 2.0k | 1.8k |
| Time p50 | 3.3 s | 3.3 s | 23.8 s | 16.7 s |

- **Working and accessible:** the grammar made both a default. Bespoke failures were contrast (8 pages), target size
  (2), two Sonnet token-bucket pages that crashed on load (a `const` without initializer inside `document.write`), and
  dead Back/Next or Replay buttons on three pages.
- **True:** mechanisms were right in both arms. The errors were numbers and state that disagree with the page's own
  text, 54 of them across 63 pages: counters going backwards, a 90% hit rate after 2 hits and 2 misses, a queue
  "draining" while arrivals exceed processing, 4,800 orders with a 40 s wait at 120/min. The spec arm still writes
  its metric values by hand, which is why it improved less here (39% vs 47% of pages).
- **Judge noise:** spec pages were first judged on the flat renderer, then re-rendered isometric (now the default),
  re-probed and re-judged. The scene text is identical, yet the false-claim count moved from 10 to 12 of 31 and
  shifted between models (Haiku 4 → 8, Sonnet 6 → 4). Treat differences of about two pages as noise until the judge
  is calibrated.
- All 32 bespoke pages used SVG (none used canvas), so the judge saw every diagram label.

## What the lab measured (Experiment 2, One scene, many views)

No model call: each of the 31 valid scenes from Experiment 1 drawn by four HTML views and probed the same way, plus
a three.js view in the lab.

| View | Technique | Loads and steps | Controls | WCAG clean | Page size |
| --- | --- | --- | --- | --- | --- |
| Isometric (default) | 2:1 projection, shaded blocks, SMIL packets | 31/31 | 260/260 | 31/31 | 18 kB |
| Flat 2D | Boxes on the grid, same flows | 31/31 | 260/260 | 31/31 | 16 kB |
| Sequence | Lifelines × steps, every hop at once | 31/31 | 260/260 | 31/31 | 22 kB |
| Charts | Metric lines, flows by kind, status grid | 31/31 | 260/260 | 31/31 | 23 kB |
| 3D space | three.js 0.187, orbit, CSS2D labels | not probed | — | text alternative | lab chunk |

- The renderer owning every view kept every view working and accessible; the grammar is rich enough for four
  layouts without asking the model again.
- Only the chart view shows a metric across all steps, which makes Experiment 1's inconsistent numbers visible at a
  glance; the sequence view is the only one that shows the whole story without stepping.
- A WebGL canvas is invisible to axe-core and screen readers, so the 3D view hides it and carries a text summary,
  live narration and its own Back/Next. three.js is lazy-loaded in the lab and never ships in the pages.
- Survey of visual forms (research note §6): isometric architecture tools (Isoflow/FossFLOW, LikeC4, Ilograph) carry
  no numbers; live simulators (Sam Rose, RaftScope) compute numbers but are bespoke code; model-written Manim and
  Remotion videos are code, with the failure modes of Experiment 1's code arm. Nobody but designed-to-scale pairs a
  closed grammar with simulated numbers.

## Consequences

- **The next experiment is computed numbers (Experiment 3).** designed-to-scale's flows carry rates and weights; extend the grammar
  so the renderer simulates metrics (hit rate, queue depth, wait) from flows and rates, and measure whether the
  inconsistencies disappear or move into the rates the model picks.
- **The probe and judge are reusable.** They work on any HTML explainer, so they can assay runtime products
  (Experiment 5) and become an "explainer check" in Inform my stack (ADR 0011).
- **One grammar per domain** is the cost. Start with system design; measure how far it stretches before a second
  grammar is needed.
- **Lessons from building the lab:**
  - Playwright 1.63 is pinned to match the Chromium build already cached on this machine (no browser download).
  - The probe's own `data-probe` marker attributes changed the markup it compared, so dead controls read as live
    until the baseline page was marked the same way. Controls that are no-ops on the first view ("go to step 1")
    are retried one step in.
  - OpenRouter's reported output tokens for Haiku 5.5 run 2–3× the visible text (probably hidden reasoning); the lab
    reports characters ÷ 4 alongside.
  - The grammar's 16-character limit on metric values rejected one otherwise good scene; loosen it before
    Experiment 3.
  - Playwright's `browser.close()` can hang after hundreds of pages; scripts bound it to 5 s and exit.
  - New dependency: three 0.187 (lab only, lazy-loaded) for the 3D view; no smaller library does orbit, lighting
    and tube geometry.

## Revisit

- After Experiment 3 (computed numbers) and Experiment 4 (fact-check pass), revisit the contract, safety and model
  picks.
- Add a small human-labelled set to calibrate the judge before publishing numbers.
- Run Experiment 5 against Claude's inline visuals and Gemini's dynamic view with the same briefs and probe.
