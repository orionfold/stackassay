---
title: "Explorables: the assay"
url: https://stackassay.com/tracks/explorables/
updated: 2026-11-17
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---


# Explorables

Interactive visual explanations made with models. Research as of 2026-11-17. Lab with every recorded run: https://stackassay.com/labs/explorables/

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.

## Framing

Explorable explanations such as Bret Victor’s essays, Distill and Bartosz Ciechanowski’s pages used to take an expert weeks. Now an agent makes one in a minute. Claude draws interactive visuals inline (March 2026), Gemini writes a custom page per question, and Claude Code skills turn a codebase or a lecture into an animated walkthrough. Sites such as designed-to-scale show the other way to build them, with a small domain grammar (servers, requests, failures, metrics), one renderer and every lesson written as data. Generative UI asks whether an interface works; design systems ask whether it is on-brand. This track asks what neither does, which is whether the explanation is true, whether it works when you touch it, and whether it teaches.

## Findings

### A grammar makes explainers work and pass WCAG by default

Every page drawn from a model’s scene (31 of 31) loaded, stepped through and passed axe-core’s WCAG 2.2 A/AA rules, and all 260 of its controls did something. Among bespoke pages from the same briefs, 2 crashed on load (Sonnet 5.5, token bucket, both runs), 5 of 76 controls did nothing, and 8 of 32 failed WCAG (contrast, target size). The renderer owns what breaks.

### The concepts are right; the numbers are not

The judge found no stated fact contradicted, and 98% of facts conveyed from scenes vs 85% from bespoke code (91% excluding the crashed pages). But 47% of bespoke pages and 39% of scene pages showed a number or state that disagrees with their own text, such as a 90% hit rate after 2 hits and 2 misses, a queue “draining” while arrivals exceed processing, or counters going backwards. The gap is within the judge’s own noise (re-judging the same 31 scenes moved the count from 10 to 12). Models explain mechanisms well and do arithmetic badly, whatever they write.

### Specs are smaller and faster

A scene took about 1.6k output tokens from Haiku 5.5 vs 3.6k for a bespoke page (characters ÷ 4), and Sonnet 5.5 answered in 16.7 s vs 23.8 s (p50). The grammar moves layout, animation and the step player out of every answer into one renderer.

### Lessons as data can be checked

designed-to-scale writes all 40 lessons as data in a closed vocabulary drawn by one engine. In our grammar a structural check caught a request routed through a service the same step showed as down. A reader sees that error, but a source review of bespoke code would not. One scene failed validation on a metric label 1 character too long, so the grammar can also be too strict.

### One scene, five views, nothing re-asked

Every one of the 31 recorded scenes was drawn four more ways with no model call (isometric, flat 2D, a sequence diagram and charts of the metrics across steps). All 124 pages loaded, stepped, passed WCAG and kept 260/260 controls working, at 16–23 kB each. A three.js view adds orbitable depth but is invisible to axe-core and screen readers, so it ships with a text summary and live narration. Only the charts show a metric’s trend across steps, which is where the inconsistent numbers of Experiment 1 are easiest to see.

### Runtime visual answers ship without a truth check

Claude (inline visuals, March 2026), Gemini (dynamic view, November 2025) and ChatGPT now draw interactive explanations per question. Google’s own post admits “occasional inaccuracies” and publishes no preference numbers; chart benchmarks (VisEval, nvBench) score charts from data, not explanations. Nobody publishes how often these are true.

## Recommended stack

| Dimension | Layer | Pick | Why | Confidence |
| --- | --- | --- | --- | --- |
| Runtime | Renderer | One renderer per domain that owns layout, animation, the step player, reduced motion and accessibility; the model never writes rendering code | In Experiment 1 every scene page worked and passed WCAG; bespoke pages crashed (2/32), had dead controls (5/76) and failed WCAG (8/32). | medium |
| Contract | Scene grammar | A closed domain vocabulary as zod schemas (JSON Schema generated for the prompt), plus structural checks; next, numbers computed from flows and rates instead of written by the model | In Experiment 1 scenes conveyed 98% of facts at under half Haiku’s bespoke output, but hand-written metrics were still inconsistent in 39% of pages. | medium |
| Execution | Probe | A headless browser that steps every page, tries every control and runs axe-core before it ships | Experiment 1 uses it on both arms; dead controls and script errors are invisible in the source. | medium |
| Protocol | Chart tools | MCP chart tools for standard charts; a domain grammar for explanations | Chart servers render data well but carry no steps or narrative. | low |
| Safety | Truth gate | A different, stronger model judges what the reader sees (text and diagram labels, step by step) against held-back facts, and flags numbers that disagree with the text | In Experiment 1 the judge caught 54 false or inconsistent claims across 63 pages, nearly all numeric, with run-to-run noise of about two pages in 31; the authors were not asked to check themselves (Experiment 4). | medium |
| Model | Model | Haiku 5.5 for drafts and Sonnet 5.5 when the numbers matter, until computed numbers (Experiment 3) make the cheaper model enough; Opus 5.5 as the judge | In Experiment 1 Haiku scenes conveyed 97% of facts in about 3 s and 1.6k tokens but 8 of 15 had an inconsistent number; Sonnet scenes 100% of facts and 4 of 16, at 16.7 s. | low |
| Differentiator | Differentiator | Measured truth and teaching value of visual explanations | Chart benchmarks (VisEval, nvBench) score charts from data. EE-Eval (June 2026, 127 concepts, 6 models) now scores how model-made explanations behave, but no public benchmark checks that their numbers are true. | bet |

## Layers

| Layer | Example | Maturity | Experiment |
| --- | --- | --- | --- |
| Learning outcomes | quiz lift vs a text answer; no public benchmark | frontier | Experiment 6 |
| Truth checking | fact-check skills (explain-this), model judges, simulation invariants | frontier | Experiment 4 |
| Computed numbers | metrics simulated from flows and rates instead of written by the model (designed-to-scale’s flows carry rates) | frontier | Experiment 3 |
| Domain scene grammars | designed-to-scale’s lesson specs; this lab’s Scene grammar | emerging | Experiment 1 |
| Runtime visual answers | Claude inline visuals, Gemini dynamic view, ChatGPT concept modules | emerging | Experiment 5 |
| Explainer authoring skills | Claude Code explainer and walkthrough skills, frontend-design, algorithmic-art | emerging | Experiment 1 |
| Chart and diagram tools for agents | AntV mcp-server-chart, Vega-Lite MCP, Excalidraw MCP, Mermaid | converging |  |
| Visual forms | isometric scenes (Isoflow, designed-to-scale), sequence diagrams (LikeC4, Ilograph), charts, 3D (three.js), timeline engines (Manim, Motion Canvas, Remotion) | converging | Experiment 2 |
| Rendering | SVG, canvas, D3, p5.js, three.js | commodity |  |

## Choice: Output form: what the model writes

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| Bespoke code | The model writes the whole page, with its diagram, animation and controls. | Claude inline visuals, Gemini dynamic view, explainer skills, Simon Willison’s interactive explanations | Anything is possible; one file to share. | Every page re-implements layout, animation and accessibility; no structure to check against. |
| Spec in a domain grammar | The model writes data in a closed vocabulary; one renderer draws every lesson. | designed-to-scale (hand-authored), this lab’s Scene grammar | The renderer owns animation and accessibility; the diagram can be checked for internal consistency. | Limited to what the grammar can say; a grammar per domain. |
| Chart tool call | The model picks a chart type and passes data to an MCP tool. | AntV mcp-server-chart, Vega-Lite MCP, Excalidraw MCP | Correct rendering of standard charts. | Charts only, with no steps or narrative to explain them. |

## Choice: When the model works: authoring or runtime

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| Authoring time | An agent writes the explainer once; people read the shipped page. | Claude Code skills, course sites | Can be reviewed and fact-checked before anyone reads it. | Fixed to the questions the author anticipated. |
| Runtime | The assistant draws a visual for each question. | Claude, Gemini, ChatGPT | Answers the reader’s own question. | No review; latency and cost on every question; errors reach the reader directly. |

## Players: the top five (as of 2026-11-18)

The five offerings that make model-made interactive or visual explanations for the most people or publish the most evidence about them. They are the three assistants that draw visuals per question (Claude, Gemini, ChatGPT), the source-grounded study tool (NotebookLM), and the research system that pairs a spec with an automated evaluator (ViviDoc). Chart tools, hand-built courses and single-purpose skills cover fewer dimensions.

| Player | Visual answer per question | Interaction depth | Computed, consistent numbers | Truth and source grounding | Automated quality checks | Accessibility | Save, edit and share | Learning evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Claude inline visuals and Artifacts](https://claude.com/blog/claude-builds-visuals) | yes: On by default since 2026-03-12, all plans; Claude decides when a visual helps and revises it as the chat goes (beta). | yes: Examples include a compound interest curve you manipulate and a periodic table with clickable elements. | partial: Visuals are model-written code that can compute in the page; no simulation engine or consistency check described. | unclear: Anthropic’s post makes no statement on accuracy or on any fact-check step for visuals. | unclear: No published check that controls work or pages render. | unclear: No accessibility statement in the announcement. | leads: Inline visuals are ephemeral but can be saved as Artifacts to publish and share, or downloaded as HTML (press reports). | no: No learning study published for visuals. |
| [Gemini interactive simulations and dynamic view](https://workspaceupdates.googleblog.com/2026/08/generate-interactive-simulations-and-models-in-the-Gemini-app.html) | yes: “Show me” or “help me visualize” returns a simulation or 3D model; on for all Workspace customers since 2026-08-24. | leads: Rotatable 3D models, physics simulations with sliders, interactive tables; immersive explorations zoom from planet to atom. | partial: Simulations run in model-written HTML/JS; Google publishes no check that values match the text. | partial: Generative UI can call web search; Google’s research post admits “occasional inaccuracies” and gives no rate. | partial: Research system runs post-processors on model output to fix common issues (vendor-described); no published pass rate. | unclear: No accessibility statement in the generative UI, simulations or immersive explorations posts. | partial: Immersive explorations are a fixed library; custom lessons not yet available (2026-10-28). Simulations live in the chat. | partial: Raters preferred generative UI to text (no %); Guided Learning RCT +0.258 SD is not about visuals. Vendor-run. |
| [ChatGPT interactive learning and Intelligent UI](https://techcrunch.com/2026/10/07/chatgpt-is-getting-a-lot-more-visual-with-the-launch-of-a-new-interface/) | yes: Intelligent UI (2026-10-07, GPT-6) spins up diagrams, calculators and editable charts per request; all tiers within days. | yes: Modules let readers change inputs and watch formulas and graphs update; Intelligent UI adds tappable, editable visuals. | leads: Module values come from the formula as inputs change (hypotenuse updates live); limited to a fixed list of 70+ topics. | partial: Fixed topic set narrows what can go wrong (build and review process not published); no check described for per-request visuals. | unclear: No published check that generated visuals render or that controls work. | unclear: No accessibility statement in the launch coverage. | unclear: Launch coverage does not say whether visuals can be saved, edited or shared outside the chat. | no: No learning-outcome study; 140M weekly users is usage, not understanding (TechCrunch). |
| [NotebookLM Video Overviews and Mind Maps](https://blog.google/innovation-and-ai/products/notebooklm/generate-your-own-cinematic-video-overviews-in-notebooklm/) | partial: Generates from the notebook’s sources, not from any open question; Cinematic overviews for AI Ultra, 18+, English (2026-03-04). | partial: Mind maps zoom and expand concepts on click; video overviews are watched, not manipulated. | no: No simulation or computed values; videos and maps present source content. | leads: Built from the user’s sources; chat answers cite and link to the quoted passage. Gemini reviews its own video (vendor). | unclear: Vendor says Gemini reviews its output for consistency; no published check or rate. | unclear: Narration gives an audio channel; no published WCAG or caption evidence found. | yes: Overviews and mind maps persist in the notebook beside their sources. | no: No learning study published for video overviews or mind maps. |
| [ViviDoc](https://arxiv.org/abs/2603.27991) | partial: Generates a whole interactive document per topic at authoring time, not in a chat. | yes: 8 interaction types; each visual declared as state, render, transition and constraint (SRTC). | partial: Visuals are state-driven from the spec; numeric consistency not evaluated. | unclear: Evaluator checks HTML validity and that all knowledge units were generated; factual accuracy not defined. | leads: Evaluator agent plus 4-dimension scoring, r > 0.84 vs humans; interaction functionality 0.92 with Gemini 3 Flash. | unclear: The paper does not discuss accessibility. | yes: Editable document spec, style palette and chat-based edits; 12-person user study. Code not released. | no: User study measures authoring, not learning. |

### Dimensions

| Dimension | State of the art | Our coverage |
| --- | --- | --- |
| Visual answer per question | Gemini (interactive simulations, 2026-04, all Workspace 2026-08), ChatGPT (Intelligent UI with GPT-6, 2026-10-07) and Claude (inline visuals, 2026-03-12) draw an interactive visual for an open-ended question in chat. | researched: Landscape of Claude, Gemini and ChatGPT runtime visuals; Experiment 5 (runtime vs authored) is planned, not run. |
| Interaction depth | Gemini builds rotatable 3D models and physics simulations with sliders from one prompt; ChatGPT’s modules recompute formulas and graphs as the reader changes variables. | measured: In Experiment 1 every control was tried, with 260/260 live on scene pages vs 71/76 bespoke. Experiment 2 drew five views of one scene. |
| Computed, consistent numbers | ChatGPT’s 70+ math and science modules derive values from the formula as inputs change (a triangle’s hypotenuse updates live); open-ended generated visuals publish no consistency check. | measured: In Experiment 1, 39–47% of pages showed a number that disagrees with their own text; computed numbers (Experiment 3) planned. |
| Truth and source grounding | NotebookLM builds overviews from the user’s own sources and cites quotes in chat; Google’s generative UI can call web search but admits “occasional inaccuracies”. No vendor publishes an accuracy rate. | measured: In Experiment 1 an Opus 5.5 judge scored held-back facts; 85–98% conveyed, none contradicted. No source-grounding arm. |
| Automated quality checks | ViviDoc’s evaluator agent and 4-dimension scoring (r > 0.84 vs human ratings) and EE-Eval’s state-machine comparison (127 concepts, 6 models) check that interactions work and teach; Gemini adds post-processors. | measured: In Experiments 1–2 a headless Chromium probe steps every page and tries every control; it caught 2 crashes and 5 dead controls. |
| Accessibility | No vendor publishes WCAG results for generated visuals; the best evidence is renderer-owned output, where a fixed renderer passes axe-core on every page and 3D views ship a text alternative. | measured: In Experiment 1, axe WCAG 2.2 A/AA was clean on 31/31 scene pages vs 24/32 bespoke; in Experiment 2, 124/124 views were clean. |
| Save, edit and share | Claude lets a reader save an inline visual as an Artifact to publish or download as HTML; ViviDoc gives authors an editable document spec, style palette and chat edits before anything ships. | researched: Choice section compares authoring time and runtime; no experiment on saving, editing or sharing. |
| Learning evidence | Google’s pre-registered RCT of Gemini Guided Learning (1,763 students, 8 weeks) reports +0.258 SD in maths, but no one has published a learning trial of interactive visuals themselves. | researched: Cites Google’s generative UI preference study (no percentages); Experiment 6 (quiz lift vs text) planned. |

### Why these five

- **Claude inline visuals and Artifacts** (Anthropic): Draws interactive charts and diagrams in chat on every plan and is the only one of the three assistants that turns a visual into a durable, shareable page.
- **Gemini interactive simulations and dynamic view** (Google): The broadest set of visual forms (3D models, simulations, custom pages, a library of immersive explorations) and the only vendor with a published preference study and a learning RCT.
- **ChatGPT interactive learning and Intelligent UI** (OpenAI): Largest reach (140M weekly users for maths and science, vendor figure) and two modes, formula-driven modules for 70+ topics and per-request visuals with GPT-6.
- **NotebookLM Video Overviews and Mind Maps** (Google): The main tool that turns a reader’s own sources into visual explanations (narrated and cinematic videos, clickable mind maps), grounded in those sources rather than the open web.
- **ViviDoc** (Tang et al., research paper (arXiv)): The clearest published test of spec-first authoring, a state/render/transition/constraint spec plus an evaluator agent, scored on a 101-topic benchmark against AutoGen, CAMEL and MetaGPT.

### Others

- **designed-to-scale**: Hand-authored course (40 lessons as data, one renderer) with no model at runtime. It is the track’s model for grammars and generates nothing.
- **Interactive explanations (Simon Willison)**: A pattern for using agents to explain agent-written code, not a product.
- **explain-this**: Small, unverified Claude Code plugin with a fact-check skill; no published results.
- **Anthropic skills (frontend-design, algorithmic-art, canvas-design)**: Visual craft skills for agents, folded into Claude’s offering; no truth or interaction checks.
- **AntV mcp-server-chart**: Narrower. It renders 25+ chart types from data, with no steps or narrative.
- **Vega-Lite and Excalidraw MCP servers**: Narrower. These are chart and diagram tool calls, with no explanation.
- **Data Formulator / LIDA**: Research tools for natural-language charting from data, not explanations.
- **Observable Canvases AI**: Narrower. It goes from natural language to SQL to charts for analysts.
- **Manim agent pipelines (TheoremExplainAgent, Code2Video)**: Programmatic video, not interactive; strong published evaluations (TheoremExplainBench, 240 theorems) worth citing.
- **Remotion**: Programmatic video framework with model skills; a rendering layer, not an explainer product.
- **EE-Eval**: An evaluation framework (state machines over 127 concepts, 6 models) and a rival method for the track’s probe. It generates nothing.
- **Copilot Pages interactive visuals (Microsoft)**: On the Microsoft 365 roadmap for April 2026; no confirmation found that it shipped.

### What the track still misses

- The track says no benchmark scores model-made explorables, but EE-Eval (127 concepts, 6 models, 2026-06), ViviBench (101 topics, r > 0.84 vs humans) and EduVisBench (ICLR 2026) now do; cite them and compare the probe and judge against them.
- No runtime product has been measured yet. Experiment 5 against Claude, Gemini and ChatGPT with the same briefs and probe is the question buyers will ask first.
- The landscape stops in March 2026 and misses Gemini’s interactive simulations (2026-04, Workspace 2026-08), immersive explorations (2026-10-28) and ChatGPT’s Intelligent UI with GPT-6 (2026-10-07).
- Source grounding is not a dimension. NotebookLM builds visuals from the user’s own sources, and no arm tests whether grounding reduces false claims.
- Learning is unmeasured while Google has set the bar with a pre-registered RCT (+0.258 SD, 1,763 students); Experiment 6 needs a design that can match it.
- Spec-first rivals such as ViviDoc’s state/render/transition/constraint spec test the same thesis as the Scene grammar and are not cited or compared.
- The Manim agent papers (TheoremExplainAgent, Code2Video, OmniManim) are noted without citations, and the grammar covers only one domain (system design).

### Sources for the ranking

- [Claude now creates interactive charts, diagrams and visualizations](https://claude.com/blog/claude-builds-visuals)
- [Generative UI: a rich, custom, visual interactive user experience for any prompt](https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/)
- [Generate interactive simulations and models in the Gemini app (Workspace Updates, 2026-08-24)](https://workspaceupdates.googleblog.com/2026/08/generate-interactive-simulations-and-models-in-the-Gemini-app.html)
- [Immersive explorations in the Gemini student hub (2026-10-28)](https://blog.google/innovation-and-ai/products/gemini-app/immersive-explorations-student-hub/)
- [ChatGPT can now create interactive visuals to help you understand math and science concepts (TechCrunch)](https://www.techcrunch.com/2026/03/10/chatgpt-can-now-create-interactive-visuals-to-help-you-understand-math-and-science-concepts)
- [ChatGPT is getting a lot more visual with the launch of a new interface (TechCrunch)](https://techcrunch.com/2026/10/07/chatgpt-is-getting-a-lot-more-visual-with-the-launch-of-a-new-interface/)
- [Generate your own Cinematic Video Overviews in NotebookLM](https://blog.google/innovation-and-ai/products/notebooklm/generate-your-own-cinematic-video-overviews-in-notebooklm/)
- [ViviDoc: Generating Interactive Documents through Human-Agent Collaboration](https://arxiv.org/abs/2603.27991)
- [Evaluating Interactivity: Toward Automated Assessment of AI-Generated Explorable Explanations (EE-Eval)](https://arxiv.org/abs/2606.31012)
- [Measuring the impact of learning with AI in Sierra Leone and beyond](https://deepmind.google/blog/measuring-the-impact-of-learning-with-ai-in-sierra-leone-and-beyond/)

## All players

| Player | Who | Category | Note |
| --- | --- | --- | --- |
| [Claude inline visuals](https://claude.com/blog/claude-builds-visuals) | Anthropic | Runtime | Interactive charts and diagrams in chat since 2026-03-12, all plans; ephemeral, Artifacts stay the durable form. |
| [Gemini generative UI](https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/) | Google | Runtime | Dynamic view and visual layout in Gemini, and AI Mode in Search (2025-11-18). Raters preferred it to text; no percentages published. |
| [ChatGPT math and science visuals](https://openai.com/index/new-ways-to-learn-math-and-science-in-chatgpt) | OpenAI | Runtime | 70+ curated interactive concept modules (2026-03). |
| [designed-to-scale](https://designed-to-scale.vercel.app/) | Dilum Sanjaya | Course | 40 stepped system-design lessons, each written as data in a domain grammar and drawn by one isometric SVG engine; no model at runtime. |
| [Interactive explanations](https://simonwillison.net/guides/agentic-engineering-patterns/interactive-explanations/) | Simon Willison | Pattern | Agents build animated explainers to pay down “cognitive debt” in agent-written code. |
| [explain-this](https://awesome.ecosyste.ms/projects/github.com%2Fanalyticalmonk%2Fexplain-this) | analyticalmonk | Skill | Claude Code plugin for Distill-style explainers with a fact-checking skill (unverified, small). |
| [Anthropic skills](https://github.com/anthropics/skills) | Anthropic | Skill | frontend-design, algorithmic-art and canvas-design, which give agents visual craft. |
| [mcp-server-chart](https://glama.ai/mcp/servers/@antvis/mcp-server-chart) | AntV | Tool | 25+ chart types and diagrams as MCP tools. |
| [Data Formulator / LIDA](https://www.microsoft.com/en-us/research/blog/data-formulator-a-concept-driven-ai-powered-approach-to-data-visualization/) | Microsoft Research | Research | Concept-driven natural-language charting. |

## Benchmark: Spec or code: 8 concepts × 2 models × 2 runs

Source: [Stack Assay, Experiment 1 (2026-11-17)](https://stackassay.com/labs/explorables/#spec-vs-code). Headless Chromium probe on every page; facts judged by Opus 5.5 from what a reader sees. Haiku 5.5 via OpenRouter, Sonnet 5.5 via the Claude Code CLI.

|  | Pages that load and step (%), higher is better | WCAG A/AA clean (%), higher is better | Facts conveyed (%), higher is better | Pages with a false or inconsistent claim (%), lower is better | Output (est. tokens), lower is better |
| --- | --- | --- | --- | --- | --- |
| Haiku 5.5, bespoke code | 100 | 63 | 91 | 50 | 3639 |
| Haiku 5.5, scene spec | 94 | 100 | 97 | 53 | 1595 |
| Sonnet 5.5, bespoke code | 88 | 88 | 80 | 44 | 1952 |
| Sonnet 5.5, scene spec | 100 | 100 | 100 | 25 | 1801 |

## Experiments

- **Experiment 1, Output form: Spec or code?** (built). When a model makes a stepped visual explainer, is it more often true, working and accessible if it writes bespoke code or a spec in a domain grammar? https://stackassay.com/labs/explorables/#spec-vs-code
- **Experiment 2, Visual form: One scene, many views** (built). Can one scene the model wrote be drawn as an isometric scene, a flat diagram, a sequence diagram, charts and a 3D space, and what does each view show, cost and break? https://stackassay.com/labs/explorables/#many-views
- **Experiment 3, Simulation: Computed or written numbers?** (planned). If the renderer computes metrics from flows and rates instead of the model writing them, do the numeric inconsistencies disappear?
- **Experiment 4, Truth gate: Does a fact-check pass help?** (planned). Does a second pass that reviews the explainer against the judge’s findings fix false claims, and what does it cost?
- **Experiment 5, When the model works: Runtime or authored?** (planned). On the same question, are runtime visual answers as accurate and usable as an explainer authored ahead of time?
- **Experiment 6, Learning: Does it teach?** (planned). Does a stepped visual explainer raise quiz scores more than a text answer of the same length?

## Capabilities

| Capability | Maturity | Evidence |
| --- | --- | --- |
| Draw a stepped, animated system diagram from a brief | converging | In Experiment 1, 61 of 64 answers produced a working page; 2 bespoke pages crashed and 1 scene failed validation. |
| Convey the mechanism correctly | converging | In Experiment 1, 85–98% of held-back facts were conveyed and none contradicted. |
| Keep numbers and state consistent with the text | frontier | In Experiment 1, 39–47% of pages had a number or state that disagrees with their own text. |
| Check an explanation’s facts automatically | frontier | Model judges and fact-check skills; no public benchmark. |
| Show the teaching effect over text | frontier | Google’s preference study publishes no numbers; Experiment 6 planned. |

## Timeline

- 2011-03: Bret Victor, “Explorable Explanations”
- 2016-10: Distill launches
- 2025-07: Observable Canvases AI
- 2025-11-18: Google ships generative UI in Gemini and AI Mode
- 2026-03-10: ChatGPT interactive math and science visuals
- 2026-03-12: Claude creates interactive charts and diagrams inline
- 2026-04-22: Inline visuals reach Claude Cowork
- 2026-11-17: Stack Assay probes and judges spec vs code
- 2026-11-18: Renderer v2 for the hub, with entity glyphs, upright labels, axis-routed dashed flows, a 3D view with visible controls

## Risks

- A model judge is not ground truth; facts are textbook-level and held back from the author, but subtle errors may pass.
- The judge sees text and diagram labels only; canvas drawings are invisible to it.
- The grammar is ours, and a different grammar could be easier or harder for models.
- Fast-moving runtime products (Claude, Gemini) change behaviour without notice.

## Open questions

- Does a separate fact-check pass catch what the author missed, and at what cost?
- Does computing metrics from flows remove the numeric inconsistencies, or move them into the rates the model chooses?
- Are runtime visuals as accurate as authored pages on the same question?
- Does a stepped visual teach more than a good text answer, for whom, and on which concepts?
- How do you score whether the form is proportionate to the question (no app where a sentence would do)?
- Can one grammar cover many domains, or does each domain need its own?

## Sources

- [Evaluating Interactivity: Toward Automated Assessment of AI-Generated Explorable Explanations (EE-Eval)](https://arxiv.org/abs/2606.31012), arXiv 2606.31012, June 2026 (research): Scores interaction quality as a state machine against an ideal model, across 127 concepts and 6 models; does not check facts.
- [Claude now creates interactive charts, diagrams and visualizations](https://claude.com/blog/claude-builds-visuals), Anthropic (post): Inline, ephemeral visuals on every plan; Artifacts remain for durable work.
- [Generative UI: a rich, custom, visual interactive user experience for any prompt](https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/), Google Research (research): Preferred to text by raters, behind expert sites; can take a minute or more; occasional inaccuracies.
- [Interactive explanations](https://simonwillison.net/guides/agentic-engineering-patterns/interactive-explanations/), Simon Willison (post): Animated explainers as a way to understand agent-written code.
- [System Design: an interactive course](https://designed-to-scale.vercel.app/), Dilum Sanjaya (demo): Lessons as data in a closed domain vocabulary, one renderer.
- [VisEval: a benchmark for data visualization in the era of LLMs](https://arxiv.org/abs/2407.00981), Chen et al., TVCG 2024 (benchmark): Validity, legality and readability of generated charts; charts, not explanations.
- [nvBench 2.0](https://arxiv.org/abs/2503.12880), Luo et al. (benchmark): Ambiguous natural-language-to-visualization queries.
- [Explorable Explanations](http://worrydream.com/ExplorableExplanations/), Bret Victor (post): The original case for reading environments you can touch.
