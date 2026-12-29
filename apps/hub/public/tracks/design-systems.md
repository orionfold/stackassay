---
title: "Design systems: the assay"
url: https://stackassay.com/tracks/design-systems/
updated: 2026-11-17
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---


# Design systems

The components and tokens AI builds with. Research as of 2026-11-17. Lab with every recorded run: https://stackassay.com/labs/design-systems/

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.

## Framing

A design system used to be documentation for people. It was a Figma library, a component package and a website of usage rules. Now two kinds of machine read it too. Coding agents write product UI against it, and generative UI composes screens from it at runtime. Every serious system is shipping machine-readable surfaces (MCP servers, llms.txt, component manifests, DESIGN.md files, DTCG tokens). The open question is which of those actually make a model stay on-system, and what the system itself still guarantees once a model is doing the composing.

## Findings

### The model’s default design system is out of date

Asked to use Primer with no context, Haiku 5.5 reached for Box and the sx prop in 75% of answers; both were removed in Primer React v38. Only 19% of answers had nothing invented. Training data lags fast-moving systems, so the contract has to travel with the request.

### Generated manifests and lookups beat guide files

Primer’s own 48 KB AI token guide lifted clean answers only to 38%, because it covers tokens and leaves out components. A manifest generated from Primer’s components.json reached 81%; MCP-style lookup tools 94% with fewer input tokens (14k vs 20k), but 3× slower (9.3 s vs 3.1 s).

### The catalog makes accessibility a default, whichever system

Every spec composed from a catalog passed axe-core’s WCAG 2.2 A/AA rules. That was 36 specs × Primer, Fluent 2, Carbon and hand-written HTML, including 32 the models wrote. Raw model HTML passed 75% (Haiku 5.5) and 94% (Sonnet 5.5). The systems differed in weight (+72 to +137 kB gzip) and look, not accessibility.

### A brand file beats taste advice

With the brief alone, 7 of 8 Haiku pages used a generic font. Four lines of anti-generic advice removed them, but every model then reached for Fraunces (11 of 16 pages), which became a new default. A brand DESIGN.md got the brand’s fonts on 16 of 16 pages and 90% of colors on brand. No page in any arm used violet.

### A brand file fixes fonts, not layout tells; a banned list does

Read from computed styles with 13 catalogued rules (Krebs 2026, Impeccable, Anthropic’s frontend-design skill), the 64 generated pages averaged 4.8 tells with the brief alone and 4.9 with taste advice, which put an italic accent word and a stat row on all 16 of its pages. A brand DESIGN.md cut that to 3.1, and the same file plus a banned list to 0.8, with no page in the high tier and the brand fonts kept on 16 of 16. Our own site carried 6–11 tells on every page before its restyle, including stripes drawn as inset shadows that a class scan misses. A screenshot judge (Sonnet 5.5, 51 pages) agreed with the rules on accent words, eyebrows and cream with a serif, but could not name fonts and read our cool grey paper as cream, so it advises and the rules gate.

### DTCG works; systems still need their own extensions

Terrazzo and Style Dictionary 5 both read every DTCG 2025.10 feature, and reproduced 89–90% of Primer’s shipped CSS from Primer’s raw token files with no plugins. The misses were Primer’s own extensions (alpha and themes in org.primer.overrides). Style Dictionary’s default CSS squeezes display-p3 into sRGB (ΔE 1.5).

## Recommended stack

| Dimension | Layer | Pick | Why | Confidence |
| --- | --- | --- | --- | --- |
| Runtime | Component library | An open-source React system with accessible primitives; Fluent 2 when weight matters (+72 kB), Primer or Carbon when their look fits (+137 kB) | In Experiment 2, all three rendered every spec with zero WCAG violations and the same catalog coverage; size and look are the real differences. | medium |
| Contract | Machine contract | A manifest generated from the library’s source (components, props, token names), never hand-written; the same manifest feeds prompts, lookup tools and the scorer | In Experiment 1, generated context reached 81–94% clean answers vs 38% for a vendor guide file and 19% for none. | high |
| Execution | Compliance gate | Score every screen against the manifest (imports, props, tokens), with axe-core, and for the catalogued AI design tells from computed styles, before it ships | In Experiments 1, 3 and 6, even the best arm invented something in 6% of answers; raw HTML failed WCAG in 6–25%; pages with a brand file still averaged 3.1 design tells. | high |
| Protocol | Interchange | DTCG 2025.10 tokens, built with Terrazzo or Style Dictionary 5 to CSS variables; MCP-style lookups for coding agents | In Experiment 4, both tools read the full 2025.10 fixture and 89–90% of Primer’s real files without plugins. | medium |
| Safety | Accessibility | Compose generated UI from a vetted catalog rather than raw HTML; keep an axe-core gate for whatever is still free-form | In Experiments 2–3, catalog specs passed every audit; raw HTML did not. | medium |
| Model | Model | Haiku 5.5 with lookup tools for on-system code; Sonnet 5.5 when the output is free-form HTML | In Experiment 1, Haiku with lookups reached 94% clean. In Experiment 3, Sonnet’s raw HTML passed WCAG 94% vs Haiku’s 75%. | medium |
| Differentiator | Differentiator | Measured design-system compliance, where every screen an agent builds is scored against the system’s own contract | The tooling exists (manifests, MCP, DTCG, axe-core) but nobody publishes independent compliance numbers; this lab does it in one page. | bet |

## Layers

| Layer | Example | Maturity | Experiment |
| --- | --- | --- | --- |
| Brand fidelity of generated UI | escaping the generic “AI look”; DESIGN.md, frontend-design skills, VLM judges | emerging | Experiment 5 |
| Context delivery to models | MCP servers, llms.txt, component manifests, DESIGN.md, Storybook manifests | emerging | Experiment 1 |
| Compliance checking | manifest-based prop and token lint, Primer brand review, Open Design System Bench | emerging | Experiment 1 |
| Swappable catalog for generative UI | json-render / A2UI catalogs implemented per system | converging | Experiment 2 |
| Token interchange | DTCG 2025.10 → Style Dictionary 5, Terrazzo → CSS variables, Tailwind v4 @theme | converging | Experiment 4 |
| Accessible primitives | React Aria, Radix, Base UI, Fluent, Carbon, Primer | standardized | Experiment 3 |
| Component libraries | Material, Carbon, Fluent 2, Primer, Spectrum 2, Ant, shadcn/ui | commodity |  |

## Choice: Context delivery: how the system reaches the model

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| Training data | Name the system and trust what the model already knows. | Default in most coding agents | Zero tokens, zero setup. | Stale APIs (Primer’s removed Box and sx); invented props and tokens. |
| Single file | One document in the prompt, such as DESIGN.md, llms.txt or a token guide. | Google DESIGN.md, Primer DESIGN_TOKENS_GUIDE, Ant llms-full.txt, Atlassian DESIGN.md | Portable, works in any agent, versioned with the code. | Paid on every request; Atlassian (vendor) saw +92% tokens and agents rebuilding components with an 80 KB file. |
| Manifest | A machine-generated list of components, props and token names. | Primer generated/components.json, Storybook manifests, shadcn registry | Exact names, generated from source so never stale. | Large for big systems; says what exists, not when to use it. |
| Lookup on demand | The model calls tools (MCP) to list components, read props and search tokens. | Primer MCP, Atlassian ADS MCP, Carbon MCP, shadcn MCP, Figma MCP | Pays only for what it reads; can include usage guidance and validation. | Extra round trips; the model must decide to look things up. |

## Choice: Where the system binds: what the model is allowed to emit

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| Code against the library | The model writes JSX that imports the system’s components and uses its tokens. | Coding agents, v0, Lovable, Figma Make kits | Full flexibility, real product code. | Compliance must be checked after the fact. |
| Spec over a catalog | The model emits a declarative spec; each system implements the catalog. | json-render, A2UI, OpenUI (generative UI track) | On-system by construction; the system can be swapped under the same spec. | Limited to what the catalog offers; adapters per system. |
| Host-themed HTML | The model or server writes HTML; the host passes CSS variables to theme it. | MCP Apps host style variables | Works across hosts. | Only theming is shared, not components or accessibility. |

## Players: the top five (as of 2026-11-18)

Open-source design systems ranked by the breadth and depth of their official agent-facing surfaces (manifest, MCP, single-file context, output checks, tokens, AI UX parts), checked against vendor docs on 2026-11-18. Fluent 2, Material and Spectrum dropped out because none ships an official MCP server for its React or web components.

| Player | Machine-readable contract | Official MCP lookup | Single-file context and skills | Checks on agent output | DTCG token source | Accessibility for agents | Parts for AI products | Published agent evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Primer](https://primer.style/product/getting-started/foundations/mcp) | yes: generated/components.json from source; this lab scored model output against it directly. | leads: @primer/mcp has 19 tools incl. usage and a11y guidelines, patterns, token search, lint_css. | partial: DESIGN_TOKENS_GUIDE.md ships in npm but covers tokens only; 38% clean in Experiment 1. | leads: primer_brand_review flags unknown components, invalid props, hardcoded values; lint_css checks tokens. | leads: @primer/primitives in DTCG; 145 tokens carry org.primer.llm rules; alpha and themes in own extension. | yes: a11y guideline tool and review_alt_text in MCP; zero WCAG violations in Experiment 2. | unclear: No public AI-feature components or patterns found in Primer docs. | no: No GitHub-published agent eval found; this lab’s Experiment 1 is the only measurement seen. |
| [Ant Design](https://ant.design/docs/react/for-agents) | yes: Per-component .md pages; the CLI bundles offline metadata for v4, v5 and v6. | yes: Official `antd mcp` (@ant-design/cli) has 8 tools and 2 prompts. | leads: llms.txt, llms-full (EN and CN), design.md and a SKILL.md; `antd setup` wires them into agents. | yes: `antd lint` flags deprecated APIs and best-practice breaks; `antd usage` maps imports. | partial: Seed/map/alias tokens in JS via ConfigProvider; no DTCG source or export found. | unclear: No agent-facing accessibility tool or published WCAG results found. | yes: Ant Design X provides chat and agent UI components. | no: No published eval of agents using Ant Design found. |
| [Atlassian Design System](https://atlassian.design/get-started/develop/with-ai) | partial: Structured content via a public CLI and MCP; no standalone manifest file found. | partial: @atlaskit/ads-mcp, hosted at mcp.atlassian.com; labelled Early Access. | yes: DESIGN.md and an ADS agent skill; Atlassian found DESIGN.md cost 92% more tokens (vendor). | partial: ADS MCP audits accessibility; no props or token conformance tool found in its docs. | partial: @atlaskit/tokens across apps; DTCG source format not confirmed. | leads: ads_analyze_a11y runs axe-core on React code; ads_suggest_a11y_fixes (npm readme, early access). | unclear: No public AI-feature components found in ADS docs. | leads: MCP vs none was 34% faster, −16% tokens, −11% errors; tasks and n undisclosed (vendor). |
| [shadcn/ui](https://ui.shadcn.com/docs/mcp) | leads: Registry spec used by third-party, private and namespaced registries; components.json per project. | yes: `npx shadcn mcp` browses, searches and installs from any compliant registry. | yes: Official skill reads `shadcn info --json` and enforces composition rules (FieldGroup, ToggleGroup). | no: No checker documented; the skill guides generation but does not audit code. | partial: Theme as CSS variables with Tailwind v4 @theme; not DTCG. | yes: Components built on Radix or Base UI accessible primitives; no agent-side audit tool. | partial: Chat parts come from separate shadcn-format registries (e.g. Vercel AI Elements), not shadcn/ui. | no: No published eval of agents using shadcn found. |
| [Carbon (+ Carbon for AI)](https://carbondesignsystem.com/guidelines/carbon-for-ai/) | partial: code_search returns React and web component examples; no public manifest found. | partial: Hosted Carbon MCP is a public preview; non-IBMers request early access. 4 search tools. | unclear: No llms.txt, DESIGN.md or official skill found. | unclear: A third-party directory lists code_audit; Carbon’s own MCP overview does not. | partial: Tokens in @carbon/themes (JS and Sass); DTCG source not confirmed. | yes: Zero WCAG A/AA violations on 36 specs in this lab’s Experiment 2; no agent audit tool. | leads: AI label, AI chat and AI variants of core components stable; explainability kit in beta. | no: No published eval of agents using Carbon found. |

### Dimensions

| Dimension | State of the art | Our coverage |
| --- | --- | --- |
| Machine-readable contract | A manifest of components, props and install paths generated from source. Primer ships generated/components.json, and shadcn’s registry spec is used by third-party and private registries. | measured: In Experiment 1, a manifest generated from Primer’s components.json reached 81% clean answers vs 19% with no context. |
| Official MCP lookup | A vendor MCP server that answers component, usage, pattern and token queries on demand. Primer’s @primer/mcp exposes 19 tools, from usage guidelines to token search. | measured: In Experiment 1, lab-built MCP-style lookups hit 94% clean at 9.3 s vs 3.1 s. Vendor servers themselves were not run. |
| Single-file context and skills | llms.txt, a full-docs file, a DESIGN.md and an installable agent skill. Ant Design ships all four, Atlassian ships DESIGN.md plus a skill. | measured: In Experiment 1, Primer’s token guide 38% clean. In Experiment 5, a brand DESIGN.md put brand fonts on 16/16 pages. |
| Checks on agent output | A vendor tool that checks generated code against the system. Primer’s primer_brand_review flags unknown components, invalid props and hardcoded values; antd lint flags deprecated APIs. | measured: Experiments 1 and 6 used the lab’s own scorer (exports, props, 1,192 tokens) and 13 tell rules. Vendor checkers were not tested. |
| DTCG token source | Tokens authored in DTCG 2025.10 with model guidance inside. Primer’s primitives carry org.primer.llm rules on 145 tokens and build with standard tools. | measured: In Experiment 4, Terrazzo and Style Dictionary 5 matched 89.4% and 89.8% of Primer’s shipped CSS from its DTCG files. |
| Accessibility for agents | Accessible primitives plus agent-callable audits. Atlassian’s ADS MCP runs axe-core on React code (ads_analyze_a11y) and proposes fixes. | measured: In Experiments 2–3, catalog specs in Primer, Fluent 2, Carbon passed WCAG A/AA 36/36; raw model HTML 75–94%. |
| Parts for AI products | Stable components for AI features. Carbon for AI ships an AI label, explainability popover (beta), AI chat and AI variants of core components. | researched: Carbon for AI, Ant Design X and Fluent Copilot parts are listed in players; none compared or measured. |
| Published agent evidence | Disclosed evals of agents using the system. Figma ran 27 cases on two systems (Code Connect, −29.5% tokens), and Atlassian published MCP and DESIGN.md numbers (vendor). | researched: Atlassian and Microsoft numbers summarised with vendor flags; Figma’s Code Connect eval is not in the track. |

### Why these five

- **Primer** (GitHub, MIT): The deepest machine contract of any system, with a generated manifest, a 19-tool MCP, a review tool and DTCG tokens with model guidance.
- **Ant Design** (Ant Group, MIT): The widest set of agent surfaces in one place, with llms.txt, design.md, a skill, an 8-tool MCP and a lint and migration CLI.
- **Atlassian Design System** (Atlassian, Apache-2.0 (brand assets restricted)): The only system that publishes numbers on its own agent context, and the strongest agent-side accessibility tooling.
- **shadcn/ui** (shadcn (Vercel), MIT): The default component layer of AI app builders, and its registry spec is the de facto format for agent-installable components.
- **Carbon (+ Carbon for AI)** (IBM, Apache-2.0): Leads on components for AI products and runs a hosted MCP; measured accessible in this lab.

### Others

- **Fluent 2**: No official MCP server or manifest for Fluent React; Microsoft’s MCP covers only Fluent UI Blazor, though it was the lightest system in Experiment 2.
- **Material 3 Expressive**: No official MCP or agent file; its AI tie-in is the Material catalog in A2UI.
- **Spectrum 2**: Narrower, with llms.txt and an agent skill on React Aria, but no MCP or output checks.
- **Shopify Polaris**: Out of scope as a catalog. Custom license and Shopify-only surfaces, though Shopify Dev MCP validates Polaris use.
- **Figma MCP + Code Connect**: Different layer. Design-to-code context for any system; Figma’s own 27-case eval found −29.5% tokens with Code Connect (vendor).
- **Storybook MCP**: Different layer. Generates component manifests for any system from stories; still preview.
- **DESIGN.md (Google Stitch)**: A format, not a system; adopted by Atlassian and Ant and measured in Experiment 5.
- **Supernova, zeroheight, Knapsack**: Documentation platforms adding MCP for any system; comparisons so far are vendor-written.
- **SLDS 2**: Narrower. CSS styling hooks and linter skills, no React catalog or MCP.
- **GOV.UK Design System**: No AI surface; brand and fonts restricted.
- **Style Dictionary 5 and Terrazzo**: Token tools, not systems; both measured in Experiment 4.
- **v0 Design Systems**: A prompt-to-app builder that consumes a system; details come only from secondary sources.

### What the track still misses

- The lab tests its own MCP-style lookups and scorer on Primer only; none of the vendors’ real MCP servers (Primer, ADS, Ant, shadcn, Carbon) has been run head to head.
- Vendor output checkers (primer_brand_review, lint_css, antd lint, ads_analyze_a11y) are now a dimension of their own but go unmeasured; the track should score them against its planted-error scorer.
- Ant Design has the widest agent surface and shadcn/ui is the default look of AI builders, yet neither is in any experiment.
- Agent skills (shadcn, Ant, ADS, Spectrum) are a fourth delivery channel missing as an arm in Experiment 1.
- Figma MCP with Code Connect, and Figma’s disclosed 27-case eval (August 2026), are absent from sources and benchmarks.
- Parts for AI products (Carbon for AI label and explainability, Ant Design X, AI Elements) are listed but not compared.
- Agent-driven version migration (antd migrate, Spectrum AI migration) goes uncovered, despite the track’s lead finding on stale APIs.

### Sources for the ranking

- [Primer MCP server](https://primer.style/product/getting-started/foundations/mcp)
- [Primer Brand MCP server](https://primer.style/brand/introduction/mcp/)
- [Ant Design for agents](https://ant.design/docs/react/for-agents)
- [shadcn/ui MCP server](https://ui.shadcn.com/docs/mcp)
- [shadcn/ui skills](https://ui.shadcn.com/docs/skills)
- [Carbon MCP overview](https://raw.githubusercontent.com/carbon-design-system/carbon-website/main/src/pages/developing/carbon-mcp/overview.mdx)
- [Carbon for AI](https://carbondesignsystem.com/guidelines/carbon-for-ai/)
- [@atlaskit/ads-mcp package listing](https://www.pkgstats.com/pkg:@atlaskit/ads-mcp)
- [Teaching AI to speak our design language (Atlassian)](https://www.atlassian.com/blog/ai-at-work/teaching-ai-to-speak-our-design-language)
- [The benefits of Code Connect in MCP (Figma)](https://figma.com/blog/the-benefits-of-code-connect-in-mcp)
- [Microsoft.FluentUI.AspNetCore.McpServer](https://www.nuget.org/packages/Microsoft.FluentUI.AspNetCore.McpServer)

## All players

| Player | Who | Category | Note |
| --- | --- | --- | --- |
| [Primer](https://primer.style/) | GitHub, MIT | system | Ships components.json, an AI token guide in npm, @primer/mcp and a brand-review MCP tool. |
| [Carbon (+ Carbon for AI)](https://carbondesignsystem.com/) | IBM, Apache-2.0 | system | AI label and explainability patterns; hosted Carbon MCP; @carbon/ai-chat. |
| [Fluent 2](https://fluent2.microsoft.design/) | Microsoft, MIT | system | Recommended for M365 Copilot MCP Apps; Copilot components in @fluentui-copilot. |
| [Material 3 Expressive](https://m3.material.io/) | Google, Apache-2.0 | system | Material Web components; A2UI ships a Material catalog. |
| [Spectrum 2](https://react-spectrum.adobe.com/) | Adobe, Apache-2.0 | system | Built on React Aria; publishes llms.txt and an agent skill. |
| [Atlassian Design System](https://atlassian.design/) | Atlassian, Apache-2.0 | system | ADS MCP and DESIGN.md, with published (vendor) benchmarks of both. |
| [shadcn/ui](https://ui.shadcn.com/) | shadcn (Vercel), MIT | system | Copied-in components; registry + MCP; the default look of AI app builders. |
| [Ant Design](https://ant.design/) | Ant Group, MIT | system | Official MCP, llms.txt, Ant Design X for AI chat UI. |
| [Shopify Polaris](https://shopify.dev/docs/api/polaris) | Shopify | system | Moved to web components (GA 2025-10); React package deprecated; Dev MCP validates usage. |
| [DTCG 2025.10](https://www.designtokens.org/tr/2025.10/) | W3C Community Group | standard | First stable design token format, with color and resolver modules. |
| [Style Dictionary 5](https://styledictionary.com/) | Amazon, Apache-2.0 | tokens | Token build tool, DTCG as its base format. |
| [Terrazzo](https://terrazzo.app/) | Open source, MIT | tokens | DTCG-native token parser and CSS plugin. |
| [Figma MCP + Code Connect](https://developers.figma.com/docs/figma-mcp-server/) | Figma | design-to-code | Design context and component mappings for coding agents. |
| [Storybook MCP](https://storybook.js.org/docs/ai) | Storybook, MIT | context | Component manifests from stories and prop types (preview). |
| [DESIGN.md](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/) | Google Labs, Apache-2.0 | context | Portable YAML tokens plus prose rules, from Stitch. |
| [axe-core](https://github.com/dequelabs/axe-core) | Deque, MPL-2.0 | audit | The accessibility engine behind most automated WCAG checks. |

## Benchmark: Accessibility of model-written UI with no a11y prompting

Source: [A11y LLM Eval (Microsoft staff), updated 2026-05](https://microsoft.github.io/a11y-llm-eval-report/) (published by a party with a stake in the result). 8 models × 32 cases × 5 samples, axe-core plus WCAG 2.2 assertions. Microsoft partners with OpenAI; mild flag. A one-line accessibility instruction raised the overall pass rate to 60%.

|  | Pass rate (%), higher is better |
| --- | --- |
| GPT-5.4 Mini | 25 |
| GPT-5.5 | 18 |
| Claude Opus 4.7 | 14 |
| All 8 models | 12 |
| Claude Sonnet 4.6 | 6 |
| Claude Haiku 4.5 | 3 |

## Benchmark: Design-system context for coding agents

Source: [Atlassian engineering blog, 2026-06](https://www.atlassian.com/blog/ai-at-work/teaching-ai-to-speak-our-design-language) (published by a party with a stake in the result). ADS MCP vs no MCP; tasks, models and sample size not disclosed. A second post (login screen) found DESIGN.md used 92% more tokens than no context and called the result inconclusive.

|  | Faster with MCP (%), higher is better | Fewer tokens with MCP (%), higher is better | Fewer errors with MCP (%), higher is better |
| --- | --- | --- | --- |
| ADS MCP vs none | 34 | 16 | 11 |

## Experiments

- **Experiment 1, Context delivery: Context arena** (built). What is the best way to hand a design system to a model, out of nothing, the system’s own guide file, a generated manifest, or lookup tools on demand? https://stackassay.com/labs/design-systems/#context-arena
- **Experiment 2, Swappable catalog: Same spec, many systems** (built). When one generated spec is rendered through Primer, Fluent 2, Carbon and hand-written HTML, what does each system add or cost in accessibility, coverage and size? https://stackassay.com/labs/design-systems/#swap-system
- **Experiment 3, Accessibility: Accessible by default?** (built). Does composing from a design-system catalog produce fewer WCAG violations than letting the model write raw HTML? https://stackassay.com/labs/design-systems/#a11y-default
- **Experiment 4, DTCG interchange: Token pipeline** (built). Do two independent DTCG tools read real design-token files the same way, and do the systems’ own color pairings pass contrast? https://stackassay.com/labs/design-systems/#token-pipeline
- **Experiment 5, Brand fidelity: Slop meter** (built). Does a short anti-generic guide or a brand DESIGN.md move generated pages away from the default AI look and onto the brand? https://stackassay.com/labs/design-systems/#slop-meter
- **Experiment 6, AI design tells: Tell audit** (built). Which catalogued AI design tells survive a brand file, does a banned list remove them, and how many did our own site carry? https://stackassay.com/labs/design-systems/#tell-audit

## Capabilities

| Capability | Maturity | Evidence |
| --- | --- | --- |
| Machine-readable component contract | converging | Primer components.json, Storybook manifests, shadcn registry; this lab scored model output against Primer’s directly. |
| Design-system context over MCP | emerging | Primer, Atlassian, Carbon, Ant, shadcn, Figma MCP servers; one vendor benchmark. |
| Standard token interchange | converging | DTCG 2025.10 stable; Terrazzo and Style Dictionary 5 read every feature and 89–90% of Primer’s real files. |
| Accessible output from a model | converging | In this lab, raw HTML 75–94% WCAG pass with Claude 5.5 models; catalog specs 100%. Microsoft’s eval found 12% for older models. |
| Swapping the system under generated UI | converging | A2UI and json-render catalogs; this lab renders one spec through four systems. |
| Detecting machine-made design | emerging | Krebs’s DOM checks, Impeccable and Hallmark lint rules; this lab’s computed-style rules gate its own site and cut generated tells from 4.8 to 0.8 per page with a banned list. |
| Brand-faithful generated UI | emerging | In this lab, a DESIGN.md put the brand fonts on 16/16 pages and 90% of colors on brand; generic advice traded Inter for Fraunces. |

## Claims we tested

| Claim | Source | Verdict | Our evidence |
| --- | --- | --- | --- |
| Giving a coding agent the design system through MCP lookups makes its UI code more accurate than giving it nothing. | [Teaching AI to speak our design language](https://www.atlassian.com/blog/ai-at-work/teaching-ai-to-speak-our-design-language) | Supported | Primer, 8 briefs × 2 runs, Haiku 5.5. Answers with nothing invented went from 19% with no context to 94% with list/get/find lookup tools; invented components from 75% of answers to none. |
| Design-system lookups over MCP use fewer tokens and less time than working without them. | [Teaching AI to speak our design language](https://www.atlassian.com/blog/ai-at-work/teaching-ai-to-speak-our-design-language) | Mixed | Against a single-file guide, yes on tokens (14.4k vs 18.3k input per answer). Against no context, no, at 14.4k vs 0.26k tokens and 9.3 s vs 3.1 s, because four lookup round trips replace one call. Their baseline was an agent exploring a codebase, ours a single call. |
| A single-file design spec in the prompt costs more tokens than MCP and does not stop agents rebuilding components. | [Teaching AI to speak our design language](https://www.atlassian.com/blog/ai-at-work/teaching-ai-to-speak-our-design-language) | Supported | Primer’s own 48 KB token guide took 18.3k input tokens per answer (vs 14.4k for lookups) and 56% of answers still used a component Primer does not have (Box), because the guide covers tokens and leaves components out. Token share rose from 85% to 95%. |
| Without accessibility prompting, only about one in eight model-written UIs passes automated accessibility checks. | [A11y LLM Eval report](https://microsoft.github.io/a11y-llm-eval-report/) | Mixed | On 8 static product screens with axe-core WCAG 2.2 A/AA rules only, Haiku 5.5 raw HTML passed 75% (12/16) and Sonnet 5.5 94% (15/16); every spec composed from a catalog passed (64/64 across Experiments 2–3). Their cases include interactive widgets and extra WCAG 2.2 assertions, and older models, so the gap is part scope, part model generation. |
| Without guidance, models converge on generic fonts and purple gradients; short design guidance steers them away. | [Improving frontend design through Skills](https://claude.com/blog/improving-frontend-design-through-skills) | Mixed | 4 brands × 2 runs, Haiku 5.5 and Sonnet 5.5. Generic fonts appeared on 7/8 and 4/8 pages with the brief alone, and on 0/16 with four lines of our own guidance. But no page in any arm used violet, and the guidance created a new default, Fraunces on 11 of 16 pages. A brand DESIGN.md did better, with brand fonts on 16/16 and 90% of colors on brand. |

The full ledger: https://stackassay.com/findings.md

## Timeline

- 2024-03: Design2Code benchmark for screenshot-to-code
- 2024-06: Style Dictionary v4 adds DTCG support
- 2024-08: Tokens Studio 2.0 moves to the DTCG format
- 2025-01: Tailwind v4 makes tokens CSS-first @theme variables
- 2025-05: Style Dictionary v5; Material 3 Expressive; Google Stitch; Figma Make
- 2025-06: Figma Dev Mode MCP server beta; Atlassian ADS MCP published
- 2025-08: shadcn CLI 3.0 with MCP; Primer MCP and Storybook MCP first published
- 2025-10-01: Polaris web components GA; Polaris React deprecated
- 2025-10-28: DTCG 2025.10 is the first stable design token format
- 2025-11-12: Anthropic publishes the frontend-design skill on escaping the generic AI look
- 2025-12-15: A2UI launches with catalog-level theming
- 2025-12-16: React Spectrum S2 1.0
- 2026-01-26: MCP Apps becomes an official MCP extension, with host style variables
- 2026-03: Ant Design CLI with official MCP
- 2026-04: Krebs scores 1,590 Show HN sites for AI design patterns, and 22% hit four or more
- 2026-04-21: Google open-sources DESIGN.md
- 2026-05: Microsoft A11y LLM Eval update reports a 12% baseline pass rate
- 2026-06: Atlassian publishes MCP and DESIGN.md benchmarks; v0 Design Systems 2.0
- 2026-08: Primer MCP 1.0
- 2026-10: Design Creativity Bench finds model designs score 0.59 originality against 0.76 for human references

## Risks

- Fast-moving systems (Primer v38, Polaris web components) break what models learned in training.
- Vendor MCP servers and AI guides are new and change often; benchmarks so far are the vendors’ own.
- Automated audits (axe-core) catch roughly a third to half of WCAG issues; semantic problems need people. Our briefs were static screens, not interactive widgets.
- Lookup tools triple latency (four round trips per answer); worth it for coding agents, not for runtime generative UI.
- Brand assets (Atlassian, GOV.UK) and some licenses (Polaris) restrict reuse.

## Open questions

- Does lookup on demand beat a manifest on a stronger model and on bigger, multi-screen tasks?
- How much of a system’s accessibility survives when a model composes it?
- Will DTCG 2025.10 tooling converge on resolver modules and color spaces, or fork?
- Can a VLM judge brand fidelity reliably enough to gate releases, beyond fonts and palette?
- Does generic design advice always collapse onto a new default face (Fraunces here), and does rotating the advice help?
- Does a tell check as an agent stop hook beat a banned list in the prompt, and what does it cost in turns?
- Do people agree with the rules where a screenshot judge does not (fonts, nesting), and can a judge be calibrated so it stops reading cool grey as cream?
- Does banning today’s tells just move models to the next default, as taste advice moved them to Fraunces?

## Sources

- [Design system examples](https://www.figma.com/resource-library/design-system-examples/), Figma (post): Starting list of well-known systems.
- [Design Tokens Format Module 2025.10](https://www.designtokens.org/tr/2025.10/), W3C DTCG (spec): Stable token format; a Community Group report, not a W3C standard.
- [Primer MCP](https://primer.style/product/getting-started/foundations/mcp), GitHub (docs): Tokens, components, patterns and icons over MCP.
- [Carbon for AI](https://carbondesignsystem.com/guidelines/carbon-for-ai/), IBM (docs): AI label and explainability patterns; hosted MCP.
- [Teaching AI to speak our design language](https://www.atlassian.com/blog/ai-at-work/teaching-ai-to-speak-our-design-language), Atlassian (vendor) (post): MCP plus structured content beat unstructured docs.
- [Atlassian’s DESIGN.md is here](https://www.atlassian.com/blog/how-we-build), Atlassian (vendor) (post): A single-file spec cost 92% more tokens; inconclusive.
- [DESIGN.md](https://blog.google/innovation-and-ai/models-and-research/google-labs/stitch-design-md/), Google Labs (post): Portable design spec as YAML tokens plus prose.
- [A2UI theming and catalogs](https://a2ui.org/guides/theming), Google (docs): Theming belongs to the catalog.
- [MCP Apps](https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/), Model Context Protocol (spec): Hosts theme app HTML with CSS variables.
- [Improving frontend design through Skills](https://claude.com/blog/improving-frontend-design-through-skills), Anthropic (vendor) (post): Why models converge on a generic look, and how guidance steers away.
- [Scoring Show HN submissions for AI design patterns](https://adriankrebs.ch/blog/design-slop/), Adrian Krebs (research): Sixteen-plus deterministic DOM checks over 1,590 sites; 22% hit four or more tells, with 5–10% false positives.
- [Impeccable](https://github.com/pbakaus/impeccable), Paul Bakaus, Apache-2.0 (product): A design skill and `impeccable detect`, with 62 deterministic anti-pattern rules on source or a live URL.
- [Hallmark](https://github.com/Nutlope/hallmark), Together AI, MIT (product): Anti-slop skill with theme sampling, a static and rendered lint, and a fresh-context reviewer.
- [frontend-design SKILL.md](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md), Anthropic, Apache-2.0 (docs): Names cream with serif and terracotta, eyebrow labels and the rounded card kit as the newer defaults to avoid.
- [Design Creativity Bench](https://arxiv.org/abs/2610.11539), arXiv 2610.11539 (research): Model designs are more alike than human ones, with originality 0.59 vs 0.76, range 0.58 vs 0.90.
- [Design Theater](https://arxiv.org/abs/2607.22928), arXiv 2607.22928 (research): UIs from five tools converge in look and layout; over a quarter of stated rationales are never built.
- [A11y LLM Eval report](https://microsoft.github.io/a11y-llm-eval-report/), Microsoft staff (benchmark): 12% baseline pass rate; instructions and skills help a lot.
- [A11yn: accessibility-aware UI generation](https://arxiv.org/abs/2510.13914), arXiv 2510.13914 (research): An axe-based reward cuts inaccessible output sharply.
- [Design2Code](https://arxiv.org/abs/2403.03163), Si et al., NAACL 2025 (research): Models miss visual elements and layout on real pages.
- [Open Design System Bench](https://github.com/christophhdesign/open-design-system-bench), Community, MIT (benchmark): Rubric for imports, API fidelity, token discipline and a11y; no published results.
- [Polaris unified web components are stable](https://shopify.dev/changelog/polaris-unified-web-components-are-now-stable), Shopify (docs): A flagship system moved from React to web components.
- [Storybook for AI](https://storybook.js.org/docs/ai), Storybook (docs): Component manifests for agents (preview).
