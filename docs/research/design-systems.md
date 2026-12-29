# Design systems for AI-built and AI-generated UI

**Track 7.** Researched 2026-11-17. Lab: `labs/design-systems-lab` (:5179). Track data: `packages/tracks/src/design-systems.ts`.
Recommended stack: [ADR 0012](../decisions/0012-design-systems-recommended-stack.md).

Two kinds of machine now read a design system: coding agents writing product UI against it, and generative UI
composing screens from it at runtime (the [generative UI track](generative-ui.md)'s "catalog" layer). This note covers
which systems are worth building on, and what has been published about making models stay on-system.

**Method.** Primary sources (vendor docs, changelogs, arXiv, official blogs) where reachable; npm versions and
licenses checked with `npm view` on 2026-11-17. **[V]** marks numbers published by a party with a stake in the result.
**[unverified]** marks claims seen only in secondary sources. Starting list: Figma's
[design system examples](https://www.figma.com/resource-library/design-system-examples/).

## 1. The systems

| System | Owner | License | Implementation (version) | AI surface | Usable as our catalog? |
| --- | --- | --- | --- | --- | --- |
| Material 3 / M3 Expressive | Google | Apache-2.0 | `@material/web` 2.5 (Lit web components); MUI 9.5 is third-party | A2UI ships a Material catalog; no official MCP | Yes (web components) |
| Apple HIG / Liquid Glass | Apple | Proprietary guidance | SwiftUI/UIKit only | HIG "Generative AI" guidance | No (reference) |
| Carbon (+ Carbon for AI) | IBM | Apache-2.0 | `@carbon/react` 1.120, `@carbon/web-components`, `@carbon/ai-chat` | AI label + explainability patterns; hosted Carbon MCP (IBMid; access details partly unverified) | Yes |
| Polaris | Shopify | Custom; React package deprecated | Web components from Shopify's CDN (GA 2025-10-01) | Shopify Dev MCP validates Polaris usage | No (Shopify surfaces, license) |
| Atlassian Design System | Atlassian | Apache-2.0 (`@atlaskit/*`) | React; `@atlaskit/tokens` | ADS MCP, ADS skill, DESIGN.md; published benchmarks **[V]** | Technically; brand restrictions |
| Primer | GitHub | MIT | `@primer/react` 38.46, `@primer/primitives` 11.10 | `@primer/mcp`, a brand-review MCP tool, `generated/components.json`, an AI token guide shipped in npm, `org.primer.llm` guidance inside token files | Yes |
| SLDS 2 | Salesforce | BSD-3 | CSS + LWC, `--slds-g-*` styling hooks | SLDS Linter skills for agents | Partly (CSS only) |
| Fluent 2 | Microsoft | MIT | `@fluentui/react-components` 9.75, web components 3.2 | Recommended for M365 Copilot MCP Apps; HAX guidelines | Yes |
| Spectrum 2 | Adobe | Apache-2.0 | `@react-spectrum/s2` 1.8 (on React Aria) | llms.txt, an agent skill, AI-assisted migration | Yes |
| GOV.UK Design System | UK GDS | MIT (crown/fonts restricted) | Nunjucks/HTML/Sass | none | As HTML/CSS |
| shadcn/ui + Radix | shadcn (Vercel), Radix (WorkOS) | MIT | Copied-in source on Radix or Base UI, Tailwind v4 | Official MCP, registry schema; default look of v0/Lovable | Yes |
| Base Web | Uber | MIT | React (Styletron) | none | Yes (slowing, unverified) |
| Ant Design | Ant Group | MIT | `antd` 6.7; Ant Design X for chat UI | Official MCP (`antd mcp`), llms.txt, agent skill | Yes |
| Paste | Twilio | MIT | React | AI chat log components | Yes |
| Canvas | Workday | Apache-2.0 | React | none verified | Yes |
| Mailchimp | Intuit | — | — | Known for its content style guide | No (reference) |

## 2. Where design systems meet AI

- **Token standard.** DTCG Format **2025.10** (2025-10-28) is the first stable version, with format, color and resolver
  modules. It is a W3C *Community Group* report, not a Recommendation. Style Dictionary 5 (2025-05) and Terrazzo read
  it; Tokens Studio moved to it in 2024-08; Tailwind v4 (2025-01) made tokens CSS-first `@theme` variables.
- **Context for coding agents.** MCP servers from Primer, Atlassian, Carbon, Ant, shadcn, Shopify, Figma (Dev Mode
  MCP beta 2025-06), Storybook (manifests, preview), Supernova, Knapsack and zeroheight. Single-file context: Google's
  **DESIGN.md** (open-sourced 2026-04-21: YAML tokens + prose), llms.txt (Spectrum, Ant), Primer's
  `DESIGN_TOKENS_GUIDE.md`/`SPEC.md` inside `@primer/primitives`.
- **Prompt-to-app with your system.** Figma Make kits, v0 Design Systems 2.0 (~2026-06, secondary sources), Lovable
  (plan availability conflicts), Google Stitch.
- **Generative UI protocols.** A2UI (2025-12-15; theming belongs to the catalog; a Material catalog exists) and MCP
  Apps (official 2026-01-26; hosts pass CSS variables to theme app HTML).
- **Aesthetics.** Anthropic's frontend-design skill post (2025-11-12) names "distributional convergence": Inter-class
  fonts, purple gradients on white.

## 3. Published numbers

| Study | Numbers | Flag |
| --- | --- | --- |
| Atlassian ADS MCP vs none (2026-06-02) | +4.9% accurate code, −11% errors, 34% faster, −16% tokens; tasks, models and n not disclosed | **[V]** |
| Atlassian DESIGN.md vs MCP vs skill, one login screen (2026-06-15) | DESIGN.md +92% tokens vs none, agents rebuilt components; authors call it inconclusive | **[V]** |
| Microsoft A11y LLM Eval (2026-05) | 8 models × 32 cases × 5 samples: 12% pass with no a11y prompting; a one-line instruction → 60% | Microsoft staff; mild flag |
| A11yn (arXiv 2510.13914) | axe-based RL reward cuts inaccessible output 87.5% / 58.1% | Academic |
| LLM a11y remediation (arXiv 2605.27716) | violations 3.98 → 1.7 per file | Academic |
| Design-system-compliant UI with LLM agents (ACM 10.1145/3772363.3798616) | pre-built registry components most reliable; numbers not retrieved | **[unverified]** |
| Design2Code (NAACL 2025), ArtifactsBench (MLLM judge 94.4% agreement, Tencent), FullFront, WebGen-Bench | UI-generation benchmarks | Academic / mild flag |
| Material 3 Expressive | key elements found "up to 4× faster" | **[V]**, leaked post |
| Open Design System Bench (MIT, v1.5 2026-10) | a compliance rubric; no published results | — |

## 4. Timeline

2024-03 Design2Code · 2024-06 Style Dictionary 4 (DTCG) · 2024-08 Tokens Studio 2.0 (DTCG) · 2025-01 Tailwind v4 ·
2025-05 Style Dictionary 5, M3 Expressive, Stitch, Figma Make · 2025-06 Figma Dev Mode MCP beta, ADS MCP ·
2025-08 shadcn CLI 3 with MCP, Primer MCP, Storybook MCP · 2025-10-01 Polaris web components GA ·
2025-10-28 DTCG 2025.10 · 2025-11-12 frontend-design skill post · 2025-12-15 A2UI · 2025-12-16 Spectrum S2 1.0 ·
2026-01-26 MCP Apps official · 2026-03 Ant Design MCP · 2026-04-21 DESIGN.md open-sourced · 2026-05 Microsoft eval
update · 2026-06 Atlassian benchmarks, v0 DS 2.0 · 2026-08 Primer MCP 1.0.

## 5. Uncertain or conflicting

- Figma MCP: fully GA or partly beta; which Config 2026 features are GA, and when Config was held.
- Carbon MCP auth (IBMid vs OAuth) and whether non-IBM users can reach it.
- Lovable Design Systems plan availability; v0 DS 2.0 details come only from aggregators.
- MCP Apps: one source says it was folded into a 2026-07-28 extensions framework (unverified).
- A2UI: v0.9.1 is production, v1.0 an RC; catalog IDs differ between versions.
- Fluent 2 has no AI section on its own site; Copilot guidance lives on Microsoft Learn.
- The Microsoft eval's large model gaps may reflect harness defaults (no temperature set).
- Licensing: Atlassian and GOV.UK brand assets are restricted; Polaris has a custom license. `@google/design.md` on npm
  exists but is not confirmed official.

## 6. What the lab measures

Five experiments, all on real libraries (see the lab and ADR 0012 for results):

1. **Context arena.** Primer handed to Haiku 5.5 four ways (nothing, Primer's own guide file, a manifest generated from
   `components.json`, MCP-style lookup tools), scored against Primer's real exports, props and 1,192 tokens.
2. **Same spec, many systems.** One json-render catalog implemented with Primer, Fluent 2, Carbon and hand-written
   HTML; axe-core audits and bundle cost per system.
3. **Accessible by default?** Model-written HTML vs a model-composed spec rendered with Primer, axe-core audited.
4. **Token pipeline.** A DTCG 2025.10 fixture and Primer's real token sources through Terrazzo and Style Dictionary 5,
   compared with GitHub's shipped CSS; contrast of the pairings Primer's AI guide prescribes.
5. **Slop meter.** Landing pages for four invented brands: brief only, plus anti-generic guidance, plus a DESIGN.md.
