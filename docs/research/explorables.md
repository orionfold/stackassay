# Explorables: interactive visual explanations made with models

**Track 8.** Researched 2026-11-17. Lab: `labs/explorables-lab` (:5180). Track data: `packages/tracks/src/explorables.ts`.
Recommended stack: [ADR 0013](../decisions/0013-explorables-recommended-stack.md).

A growing number of "systems" pair rich interactive visualization with model skills to let people explore a complex
domain visually instead of reading text: a stepped, animated diagram of a load balancer losing a server; a slider that
shows Ohm's law; a walkthrough of how an agent-written algorithm works. This note covers what exists, how it differs
from the [generative UI](generative-ui.md) and [design systems](design-systems.md) tracks, and what can be measured.

**Method.** The trigger was [designed-to-scale](https://designed-to-scale.vercel.app/) (studied hands-on in Chrome and
from its production bundle), then a landscape sweep. Primary sources were checked for the Anthropic, Google and Simon
Willison items; **[unverified]** marks claims seen only in listings or secondary sources. **[V]** marks numbers
published by a party with a stake in the result.

## 1. The trigger: designed-to-scale

An interactive system-design course by Dilum Sanjaya: 40 lessons in 9 chapters (foundations, scaling, data and
storage, communication, reliability, architecture, security, shipping, whole systems), each about 10 steps. Practice
and Design Lab are marked "coming soon" (2026-11-17).

- **Runtime:** one 766 kB React 19 + Vite bundle, no source maps, **no model calls at runtime** (no Anthropic or
  OpenAI endpoints in the bundle). Whether a model helped author it is not stated; we did not assume it.
- **The interesting part is a domain-specific scene grammar.** Every lesson is data, not code. A step declares:
  entities from a closed vocabulary (~50 glyphs such as server, balancer, database, queue, cache; 13 colors), links,
  animated flows (`route` / `routes` / `fanout` with round-robin or weighted picks and a rate), a metrics HUD whose
  keys change per lesson (`p95`, `hitRate`, `dbLoad`, `rps`…), and narration: a chapter type
  (setup → problem → technique → solution → tradeoff → recap), callouts and learning goals tied to steps.
- One custom isometric SVG engine renders all 40 lessons. Interactions: step, replay, pause, keyboard shortcuts,
  progress checklist.

That is the generative UI track's "catalog + spec" pattern with a **domain** vocabulary (requests, failures,
throughput) instead of a UI vocabulary (buttons, cards). A model can write such specs, and the renderer, not the model,
owns animation, layout and accessibility.

## 2. Landscape (2025–2026)

| Item | Who | LLM role | Form | Date | Note |
| --- | --- | --- | --- | --- | --- |
| [Inline interactive visuals](https://claude.com/blog/claude-builds-visuals) | Anthropic | runtime | HTML/SVG in chat, revised as the chat goes | 2026-03-12, all plans; Cowork 2026-04-22 | Explicitly ephemeral; Artifacts stay the durable form |
| [Interactive math & science visuals](https://openai.com/index/new-ways-to-learn-math-and-science-in-chatgpt) | OpenAI | runtime, curated | 70+ fixed concept modules | 2026-03-10 | Closer to templated widgets **[unverified detail]** |
| [Generative UI: dynamic view, visual layout, AI Mode](https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/) | Google | runtime | a custom page or simulation per prompt | 2025-11-18 | Raters preferred it to text/markdown, below expert sites; no percentages published; "a minute or more", "occasional inaccuracies" **[V]** |
| [Interactive explanations](https://simonwillison.net/guides/agentic-engineering-patterns/interactive-explanations/) | Simon Willison | authoring | one HTML page (animated word-cloud placement) | 2026 | Pays down "cognitive debt" in agent-written code; Claude Code + Opus 4.6 |
| explain-this | analyticalmonk | authoring | Claude Code plugin: Distill-style explainers; has a fact-checking skill | 2026-05 | **[unverified]**, small |
| explainer-visuals / explanatory-playground | petekp | authoring | Claude skills for animated essay figures | — | **[unverified]** |
| walkthrough | alexanderop | authoring | codebase walkthroughs with clickable Mermaid | — | **[unverified]** |
| frontend-design, algorithmic-art, canvas-design | Anthropic skills | authoring | craft skills (p5.js with seeded parameters, etc.) | 2025– | Install counts from third-party listings **[unverified]** |
| mcp-server-chart (+ chart skills) | AntV | runtime tool | 25+ chart types, flow/mind maps | v0.9.x, 2026 | Stars vary by listing **[unverified]** |
| Vega-Lite MCP servers | community | runtime tool | save data, render a spec | — | **[unverified]** |
| Excalidraw MCP | Excalidraw | runtime tool | editable hand-drawn diagrams | 2026 | **[unverified]** |
| Observable Canvases AI | Observable | runtime | NL → SQL → Plot charts, human in the loop | 2025-07 | **[unverified]** |
| Data Formulator, LIDA | Microsoft Research | runtime | concept-driven NL → charts | 2023–24 | Research tools |
| "How LLMs work" visual guide (Show HN) | indie | authoring | scrolling guide from a lecture transcript | 2026 | Readers flagged factual errors; seen via an HN mirror **[unverified]** |

**Lineage.** Bret Victor's *Explorable Explanations* (2011), Distill (2016–21), Bartosz Ciechanowski, Nicky Case,
explorabl.es. Those were hand-built over weeks and checked by experts. What is new: an agent can produce one in
minutes, for a codebase (authoring time) or for a single question (runtime), with no built-in check that it is true.

## 3. How this differs from neighbouring tracks

| Track | Question it answers | Its contract |
| --- | --- | --- |
| Generative UI | Can the model compose a working interface at runtime? | UI catalog, transport, state |
| Design systems | Does the output stay on-brand and accessible? | components, tokens, compliance |
| **Explorables** | **Is the explanation true, does it work when you touch it, and does it teach?** | **domain grammar or bespoke code** |

Two sub-modes: **authoring time** (a skill or agent writes a page that ships) and **runtime** (the assistant draws a
visual for one question). They share the truth problem; runtime adds latency and cost per question.

## 4. What can be measured

- **Truth:** facts conveyed correctly, contradicted, or missing; false claims in prose *and* in diagram labels;
  internal consistency between text and diagram (counters, states).
- **Working interaction:** script errors, whether stepping reaches new states, controls that do nothing.
- **Accessibility:** axe-core on what renders; reduced-motion respect; keyboard stepping.
- **Cost and speed:** output tokens, time, retries to a working page; page size.
- **Proportion:** is the form proportionate to the question (no full app for exponential decay).
- **Learning:** quiz before/after vs a text-only answer. Expensive; the real claim.

**Benchmarks to reuse (charts from data, not explanations):** VisEval (TVCG 2024, arXiv 2407.00981), nvBench 2.0
(arXiv 2503.12880), ChartMimic (arXiv 2406.09961; near saturation), MatPlotBench (arXiv 2402.11453), and newer
chart-to-code and agent sets. **Gap:** we found no benchmark for model-made *explorable explanations*: interactive,
didactic and fact-checked. Google's preference study is the nearest, and it publishes no numbers.

## 5. Uncertain or conflicting

- Whether designed-to-scale was model-assisted: unknown.
- Star/install counts and several project dates: third-party listings only.
- Reported OpenRouter output tokens for Haiku 5.5 run 2–3× the visible text (probably hidden reasoning), so the lab
  reports an estimated visible size (characters ÷ 4) alongside.

## 6. Visual forms survey (for Experiment 2)

Where other projects sit on two axes: is the visual drawn from a closed grammar, and are its numbers computed?

| Form | Projects | Grammar? | Numbers computed? |
| --- | --- | --- | --- |
| Isometric architecture | [Isoflow](https://isoflow.io) / FossFLOW (JSON model; a Claude skill writes it), [LikeC4](https://likec4.dev), [Ilograph](https://www.ilograph.com) | yes | no |
| Diagrams as text | [D2](https://d2lang.com), Mermaid | yes | no |
| Live simulators | [Sam Rose's load balancing](https://samwho.dev/load-balancing/), [RaftScope](https://raft.github.io/raftscope/) | no (bespoke code) | yes |
| Model internals in 2D/3D | [Transformer Explainer](https://poloclub.github.io/transformer-explainer/) (Polo Club), [Brendan Bycroft's LLM visualization](https://bbycroft.net/llm) | no | yes |
| Programmatic video | [Manim](https://www.manim.community), [Remotion](https://www.remotion.dev) (both with model skills) | code | sometimes |
| Diagram languages | [Penrose](https://penrose.cs.cmu.edu) (substance/style/domain split) | yes | layout only |
| Course simulations | MicroSims (model-written p5.js per lesson) | no | yes |
| System design lessons | [designed-to-scale](https://designed-to-scale.vercel.app/) | yes | partly (flows carry rates) |

- Only designed-to-scale pairs a closed grammar with numbers that come from the model's flows, which is what
  Experiment 3 tests.
- Published evaluations of model-written Manim report the same failures as Experiment 1's code arm: code that does
  not run, overlapping layout, and visuals that drift from the narration. (Papers noted during the survey; exact
  citations to be added before publishing.)
- Candidate arms for later experiments: an Isoflow JSON scene with a simulated HUD, a queueing-simulation grammar,
  Manim or Remotion as a code arm, Penrose as a second grammar.
