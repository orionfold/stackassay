import type { PlayerComparison } from '@stackassay/lab-kit'

/** Top five players for the design-systems track, researched 2026-11-18 (scratch research, checked before commit). */
export const designSystemsPlayers: PlayerComparison = {
  "asOf": "2026-11-18",
  "basis": "Open-source design systems ranked by the breadth and depth of their official agent-facing surfaces (manifest, MCP, single-file context, output checks, tokens, AI UX parts), checked against vendor docs on 2026-11-18. Fluent 2, Material and Spectrum dropped out because none ships an official MCP server for its React or web components.",
  "dimensions": [
    {
      "key": "component-contract",
      "name": "Machine-readable contract",
      "sota": "A manifest of components, props and install paths generated from source. Primer ships generated/components.json, and shadcn’s registry spec is used by third-party and private registries.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 1, a manifest generated from Primer’s components.json reached 81% clean answers vs 19% with no context."
      }
    },
    {
      "key": "mcp-lookup",
      "name": "Official MCP lookup",
      "sota": "A vendor MCP server that answers component, usage, pattern and token queries on demand. Primer’s @primer/mcp exposes 19 tools, from usage guidelines to token search.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 1, lab-built MCP-style lookups hit 94% clean at 9.3 s vs 3.1 s. Vendor servers themselves were not run."
      }
    },
    {
      "key": "single-file-context",
      "name": "Single-file context and skills",
      "sota": "llms.txt, a full-docs file, a DESIGN.md and an installable agent skill. Ant Design ships all four, Atlassian ships DESIGN.md plus a skill.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 1, Primer’s token guide 38% clean. In Experiment 5, a brand DESIGN.md put brand fonts on 16/16 pages."
      }
    },
    {
      "key": "output-compliance",
      "name": "Checks on agent output",
      "sota": "A vendor tool that checks generated code against the system. Primer’s primer_brand_review flags unknown components, invalid props and hardcoded values; antd lint flags deprecated APIs.",
      "coverage": {
        "level": "measured",
        "note": "Experiments 1 and 6 used the lab’s own scorer (exports, props, 1,192 tokens) and 13 tell rules. Vendor checkers were not tested."
      }
    },
    {
      "key": "token-interchange",
      "name": "DTCG token source",
      "sota": "Tokens authored in DTCG 2025.10 with model guidance inside. Primer’s primitives carry org.primer.llm rules on 145 tokens and build with standard tools.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 4, Terrazzo and Style Dictionary 5 matched 89.4% and 89.8% of Primer’s shipped CSS from its DTCG files."
      }
    },
    {
      "key": "accessible-output",
      "name": "Accessibility for agents",
      "sota": "Accessible primitives plus agent-callable audits. Atlassian’s ADS MCP runs axe-core on React code (ads_analyze_a11y) and proposes fixes.",
      "coverage": {
        "level": "measured",
        "note": "In Experiments 2–3, catalog specs in Primer, Fluent 2, Carbon passed WCAG A/AA 36/36; raw model HTML 75–94%."
      }
    },
    {
      "key": "ai-ux-patterns",
      "name": "Parts for AI products",
      "sota": "Stable components for AI features. Carbon for AI ships an AI label, explainability popover (beta), AI chat and AI variants of core components.",
      "coverage": {
        "level": "researched",
        "note": "Carbon for AI, Ant Design X and Fluent Copilot parts are listed in players; none compared or measured."
      }
    },
    {
      "key": "published-evidence",
      "name": "Published agent evidence",
      "sota": "Disclosed evals of agents using the system. Figma ran 27 cases on two systems (Code Connect, −29.5% tokens), and Atlassian published MCP and DESIGN.md numbers (vendor).",
      "coverage": {
        "level": "researched",
        "note": "Atlassian and Microsoft numbers summarised with vendor flags; Figma’s Code Connect eval is not in the track."
      }
    }
  ],
  "top": [
    {
      "name": "Primer",
      "who": "GitHub, MIT",
      "url": "https://primer.style/product/getting-started/foundations/mcp",
      "why": "The deepest machine contract of any system, with a generated manifest, a 19-tool MCP, a review tool and DTCG tokens with model guidance.",
      "cells": {
        "component-contract": {
          "level": "yes",
          "note": "generated/components.json from source; this lab scored model output against it directly."
        },
        "mcp-lookup": {
          "level": "leads",
          "note": "@primer/mcp has 19 tools incl. usage and a11y guidelines, patterns, token search, lint_css."
        },
        "single-file-context": {
          "level": "partial",
          "note": "DESIGN_TOKENS_GUIDE.md ships in npm but covers tokens only; 38% clean in Experiment 1."
        },
        "output-compliance": {
          "level": "leads",
          "note": "primer_brand_review flags unknown components, invalid props, hardcoded values; lint_css checks tokens."
        },
        "token-interchange": {
          "level": "leads",
          "note": "@primer/primitives in DTCG; 145 tokens carry org.primer.llm rules; alpha and themes in own extension."
        },
        "accessible-output": {
          "level": "yes",
          "note": "a11y guideline tool and review_alt_text in MCP; zero WCAG violations in Experiment 2."
        },
        "ai-ux-patterns": {
          "level": "unclear",
          "note": "No public AI-feature components or patterns found in Primer docs."
        },
        "published-evidence": {
          "level": "no",
          "note": "No GitHub-published agent eval found; this lab’s Experiment 1 is the only measurement seen."
        }
      }
    },
    {
      "name": "Ant Design",
      "who": "Ant Group, MIT",
      "url": "https://ant.design/docs/react/for-agents",
      "why": "The widest set of agent surfaces in one place, with llms.txt, design.md, a skill, an 8-tool MCP and a lint and migration CLI.",
      "cells": {
        "component-contract": {
          "level": "yes",
          "note": "Per-component .md pages; the CLI bundles offline metadata for v4, v5 and v6."
        },
        "mcp-lookup": {
          "level": "yes",
          "note": "Official `antd mcp` (@ant-design/cli) has 8 tools and 2 prompts."
        },
        "single-file-context": {
          "level": "leads",
          "note": "llms.txt, llms-full (EN and CN), design.md and a SKILL.md; `antd setup` wires them into agents."
        },
        "output-compliance": {
          "level": "yes",
          "note": "`antd lint` flags deprecated APIs and best-practice breaks; `antd usage` maps imports."
        },
        "token-interchange": {
          "level": "partial",
          "note": "Seed/map/alias tokens in JS via ConfigProvider; no DTCG source or export found."
        },
        "accessible-output": {
          "level": "unclear",
          "note": "No agent-facing accessibility tool or published WCAG results found."
        },
        "ai-ux-patterns": {
          "level": "yes",
          "note": "Ant Design X provides chat and agent UI components."
        },
        "published-evidence": {
          "level": "no",
          "note": "No published eval of agents using Ant Design found."
        }
      }
    },
    {
      "name": "Atlassian Design System",
      "who": "Atlassian, Apache-2.0 (brand assets restricted)",
      "url": "https://atlassian.design/get-started/develop/with-ai",
      "why": "The only system that publishes numbers on its own agent context, and the strongest agent-side accessibility tooling.",
      "cells": {
        "component-contract": {
          "level": "partial",
          "note": "Structured content via a public CLI and MCP; no standalone manifest file found."
        },
        "mcp-lookup": {
          "level": "partial",
          "note": "@atlaskit/ads-mcp, hosted at mcp.atlassian.com; labelled Early Access."
        },
        "single-file-context": {
          "level": "yes",
          "note": "DESIGN.md and an ADS agent skill; Atlassian found DESIGN.md cost 92% more tokens (vendor)."
        },
        "output-compliance": {
          "level": "partial",
          "note": "ADS MCP audits accessibility; no props or token conformance tool found in its docs."
        },
        "token-interchange": {
          "level": "partial",
          "note": "@atlaskit/tokens across apps; DTCG source format not confirmed."
        },
        "accessible-output": {
          "level": "leads",
          "note": "ads_analyze_a11y runs axe-core on React code; ads_suggest_a11y_fixes (npm readme, early access)."
        },
        "ai-ux-patterns": {
          "level": "unclear",
          "note": "No public AI-feature components found in ADS docs."
        },
        "published-evidence": {
          "level": "leads",
          "note": "MCP vs none was 34% faster, −16% tokens, −11% errors; tasks and n undisclosed (vendor)."
        }
      }
    },
    {
      "name": "shadcn/ui",
      "who": "shadcn (Vercel), MIT",
      "url": "https://ui.shadcn.com/docs/mcp",
      "why": "The default component layer of AI app builders, and its registry spec is the de facto format for agent-installable components.",
      "cells": {
        "component-contract": {
          "level": "leads",
          "note": "Registry spec used by third-party, private and namespaced registries; components.json per project."
        },
        "mcp-lookup": {
          "level": "yes",
          "note": "`npx shadcn mcp` browses, searches and installs from any compliant registry."
        },
        "single-file-context": {
          "level": "yes",
          "note": "Official skill reads `shadcn info --json` and enforces composition rules (FieldGroup, ToggleGroup)."
        },
        "output-compliance": {
          "level": "no",
          "note": "No checker documented; the skill guides generation but does not audit code."
        },
        "token-interchange": {
          "level": "partial",
          "note": "Theme as CSS variables with Tailwind v4 @theme; not DTCG."
        },
        "accessible-output": {
          "level": "yes",
          "note": "Components built on Radix or Base UI accessible primitives; no agent-side audit tool."
        },
        "ai-ux-patterns": {
          "level": "partial",
          "note": "Chat parts come from separate shadcn-format registries (e.g. Vercel AI Elements), not shadcn/ui."
        },
        "published-evidence": {
          "level": "no",
          "note": "No published eval of agents using shadcn found."
        }
      }
    },
    {
      "name": "Carbon (+ Carbon for AI)",
      "who": "IBM, Apache-2.0",
      "url": "https://carbondesignsystem.com/guidelines/carbon-for-ai/",
      "why": "Leads on components for AI products and runs a hosted MCP; measured accessible in this lab.",
      "cells": {
        "component-contract": {
          "level": "partial",
          "note": "code_search returns React and web component examples; no public manifest found."
        },
        "mcp-lookup": {
          "level": "partial",
          "note": "Hosted Carbon MCP is a public preview; non-IBMers request early access. 4 search tools."
        },
        "single-file-context": {
          "level": "unclear",
          "note": "No llms.txt, DESIGN.md or official skill found."
        },
        "output-compliance": {
          "level": "unclear",
          "note": "A third-party directory lists code_audit; Carbon’s own MCP overview does not."
        },
        "token-interchange": {
          "level": "partial",
          "note": "Tokens in @carbon/themes (JS and Sass); DTCG source not confirmed."
        },
        "accessible-output": {
          "level": "yes",
          "note": "Zero WCAG A/AA violations on 36 specs in this lab’s Experiment 2; no agent audit tool."
        },
        "ai-ux-patterns": {
          "level": "leads",
          "note": "AI label, AI chat and AI variants of core components stable; explainability kit in beta."
        },
        "published-evidence": {
          "level": "no",
          "note": "No published eval of agents using Carbon found."
        }
      }
    }
  ],
  "others": [
    {
      "name": "Fluent 2",
      "reason": "No official MCP server or manifest for Fluent React; Microsoft’s MCP covers only Fluent UI Blazor, though it was the lightest system in Experiment 2."
    },
    {
      "name": "Material 3 Expressive",
      "reason": "No official MCP or agent file; its AI tie-in is the Material catalog in A2UI."
    },
    {
      "name": "Spectrum 2",
      "reason": "Narrower, with llms.txt and an agent skill on React Aria, but no MCP or output checks."
    },
    {
      "name": "Shopify Polaris",
      "reason": "Out of scope as a catalog. Custom license and Shopify-only surfaces, though Shopify Dev MCP validates Polaris use."
    },
    {
      "name": "Figma MCP + Code Connect",
      "reason": "Different layer. Design-to-code context for any system; Figma’s own 27-case eval found −29.5% tokens with Code Connect (vendor)."
    },
    {
      "name": "Storybook MCP",
      "reason": "Different layer. Generates component manifests for any system from stories; still preview."
    },
    {
      "name": "DESIGN.md (Google Stitch)",
      "reason": "A format, not a system; adopted by Atlassian and Ant and measured in Experiment 5."
    },
    {
      "name": "Supernova, zeroheight, Knapsack",
      "reason": "Documentation platforms adding MCP for any system; comparisons so far are vendor-written."
    },
    {
      "name": "SLDS 2",
      "reason": "Narrower. CSS styling hooks and linter skills, no React catalog or MCP."
    },
    {
      "name": "GOV.UK Design System",
      "reason": "No AI surface; brand and fonts restricted."
    },
    {
      "name": "Style Dictionary 5 and Terrazzo",
      "reason": "Token tools, not systems; both measured in Experiment 4."
    },
    {
      "name": "v0 Design Systems",
      "reason": "A prompt-to-app builder that consumes a system; details come only from secondary sources."
    }
  ],
  "sources": [
    {
      "title": "Primer MCP server",
      "url": "https://primer.style/product/getting-started/foundations/mcp"
    },
    {
      "title": "Primer Brand MCP server",
      "url": "https://primer.style/brand/introduction/mcp/"
    },
    {
      "title": "Ant Design for agents",
      "url": "https://ant.design/docs/react/for-agents"
    },
    {
      "title": "shadcn/ui MCP server",
      "url": "https://ui.shadcn.com/docs/mcp"
    },
    {
      "title": "shadcn/ui skills",
      "url": "https://ui.shadcn.com/docs/skills"
    },
    {
      "title": "Carbon MCP overview",
      "url": "https://raw.githubusercontent.com/carbon-design-system/carbon-website/main/src/pages/developing/carbon-mcp/overview.mdx"
    },
    {
      "title": "Carbon for AI",
      "url": "https://carbondesignsystem.com/guidelines/carbon-for-ai/"
    },
    {
      "title": "@atlaskit/ads-mcp package listing",
      "url": "https://www.pkgstats.com/pkg:@atlaskit/ads-mcp"
    },
    {
      "title": "Teaching AI to speak our design language (Atlassian)",
      "url": "https://www.atlassian.com/blog/ai-at-work/teaching-ai-to-speak-our-design-language"
    },
    {
      "title": "The benefits of Code Connect in MCP (Figma)",
      "url": "https://figma.com/blog/the-benefits-of-code-connect-in-mcp"
    },
    {
      "title": "Microsoft.FluentUI.AspNetCore.McpServer",
      "url": "https://www.nuget.org/packages/Microsoft.FluentUI.AspNetCore.McpServer"
    }
  ],
  "gaps": [
    "The lab tests its own MCP-style lookups and scorer on Primer only; none of the vendors’ real MCP servers (Primer, ADS, Ant, shadcn, Carbon) has been run head to head.",
    "Vendor output checkers (primer_brand_review, lint_css, antd lint, ads_analyze_a11y) are now a dimension of their own but go unmeasured; the track should score them against its planted-error scorer.",
    "Ant Design has the widest agent surface and shadcn/ui is the default look of AI builders, yet neither is in any experiment.",
    "Agent skills (shadcn, Ant, ADS, Spectrum) are a fourth delivery channel missing as an arm in Experiment 1.",
    "Figma MCP with Code Connect, and Figma’s disclosed 27-case eval (August 2026), are absent from sources and benchmarks.",
    "Parts for AI products (Carbon for AI label and explainability, Ant Design X, AI Elements) are listed but not compared.",
    "Agent-driven version migration (antd migrate, Spectrum AI migration) goes uncovered, despite the track’s lead finding on stale APIs."
  ]
}
