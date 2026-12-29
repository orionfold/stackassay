import type { PlayerComparison } from '@stackassay/lab-kit'

/** Top five players for the explorables track, researched 2026-11-18 (scratch research, checked before commit). */
export const explorablesPlayers: PlayerComparison = {
  "asOf": "2026-11-18",
  "basis": "The five offerings that make model-made interactive or visual explanations for the most people or publish the most evidence about them. They are the three assistants that draw visuals per question (Claude, Gemini, ChatGPT), the source-grounded study tool (NotebookLM), and the research system that pairs a spec with an automated evaluator (ViviDoc). Chart tools, hand-built courses and single-purpose skills cover fewer dimensions.",
  "dimensions": [
    {
      "key": "per-question",
      "name": "Visual answer per question",
      "sota": "Gemini (interactive simulations, 2026-04, all Workspace 2026-08), ChatGPT (Intelligent UI with GPT-6, 2026-10-07) and Claude (inline visuals, 2026-03-12) draw an interactive visual for an open-ended question in chat.",
      "coverage": {
        "level": "researched",
        "note": "Landscape of Claude, Gemini and ChatGPT runtime visuals; Experiment 5 (runtime vs authored) is planned, not run."
      }
    },
    {
      "key": "interactive-depth",
      "name": "Interaction depth",
      "sota": "Gemini builds rotatable 3D models and physics simulations with sliders from one prompt; ChatGPT’s modules recompute formulas and graphs as the reader changes variables.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 1 every control was tried, with 260/260 live on scene pages vs 71/76 bespoke. Experiment 2 drew five views of one scene."
      }
    },
    {
      "key": "computed-numbers",
      "name": "Computed, consistent numbers",
      "sota": "ChatGPT’s 70+ math and science modules derive values from the formula as inputs change (a triangle’s hypotenuse updates live); open-ended generated visuals publish no consistency check.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 1, 39–47% of pages showed a number that disagrees with their own text; computed numbers (Experiment 3) planned."
      }
    },
    {
      "key": "truth-grounding",
      "name": "Truth and source grounding",
      "sota": "NotebookLM builds overviews from the user’s own sources and cites quotes in chat; Google’s generative UI can call web search but admits “occasional inaccuracies”. No vendor publishes an accuracy rate.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 1 an Opus 5.5 judge scored held-back facts; 85–98% conveyed, none contradicted. No source-grounding arm."
      }
    },
    {
      "key": "auto-verification",
      "name": "Automated quality checks",
      "sota": "ViviDoc’s evaluator agent and 4-dimension scoring (r > 0.84 vs human ratings) and EE-Eval’s state-machine comparison (127 concepts, 6 models) check that interactions work and teach; Gemini adds post-processors.",
      "coverage": {
        "level": "measured",
        "note": "In Experiments 1–2 a headless Chromium probe steps every page and tries every control; it caught 2 crashes and 5 dead controls."
      }
    },
    {
      "key": "accessibility",
      "name": "Accessibility",
      "sota": "No vendor publishes WCAG results for generated visuals; the best evidence is renderer-owned output, where a fixed renderer passes axe-core on every page and 3D views ship a text alternative.",
      "coverage": {
        "level": "measured",
        "note": "In Experiment 1, axe WCAG 2.2 A/AA was clean on 31/31 scene pages vs 24/32 bespoke; in Experiment 2, 124/124 views were clean."
      }
    },
    {
      "key": "durable-authoring",
      "name": "Save, edit and share",
      "sota": "Claude lets a reader save an inline visual as an Artifact to publish or download as HTML; ViviDoc gives authors an editable document spec, style palette and chat edits before anything ships.",
      "coverage": {
        "level": "researched",
        "note": "Choice section compares authoring time and runtime; no experiment on saving, editing or sharing."
      }
    },
    {
      "key": "learning-evidence",
      "name": "Learning evidence",
      "sota": "Google’s pre-registered RCT of Gemini Guided Learning (1,763 students, 8 weeks) reports +0.258 SD in maths, but no one has published a learning trial of interactive visuals themselves.",
      "coverage": {
        "level": "researched",
        "note": "Cites Google’s generative UI preference study (no percentages); Experiment 6 (quiz lift vs text) planned."
      }
    }
  ],
  "top": [
    {
      "name": "Claude inline visuals and Artifacts",
      "who": "Anthropic",
      "url": "https://claude.com/blog/claude-builds-visuals",
      "why": "Draws interactive charts and diagrams in chat on every plan and is the only one of the three assistants that turns a visual into a durable, shareable page.",
      "cells": {
        "per-question": {
          "level": "yes",
          "note": "On by default since 2026-03-12, all plans; Claude decides when a visual helps and revises it as the chat goes (beta)."
        },
        "interactive-depth": {
          "level": "yes",
          "note": "Examples include a compound interest curve you manipulate and a periodic table with clickable elements."
        },
        "computed-numbers": {
          "level": "partial",
          "note": "Visuals are model-written code that can compute in the page; no simulation engine or consistency check described."
        },
        "truth-grounding": {
          "level": "unclear",
          "note": "Anthropic’s post makes no statement on accuracy or on any fact-check step for visuals."
        },
        "auto-verification": {
          "level": "unclear",
          "note": "No published check that controls work or pages render."
        },
        "accessibility": {
          "level": "unclear",
          "note": "No accessibility statement in the announcement."
        },
        "durable-authoring": {
          "level": "leads",
          "note": "Inline visuals are ephemeral but can be saved as Artifacts to publish and share, or downloaded as HTML (press reports)."
        },
        "learning-evidence": {
          "level": "no",
          "note": "No learning study published for visuals."
        }
      }
    },
    {
      "name": "Gemini interactive simulations and dynamic view",
      "who": "Google",
      "url": "https://workspaceupdates.googleblog.com/2026/08/generate-interactive-simulations-and-models-in-the-Gemini-app.html",
      "why": "The broadest set of visual forms (3D models, simulations, custom pages, a library of immersive explorations) and the only vendor with a published preference study and a learning RCT.",
      "cells": {
        "per-question": {
          "level": "yes",
          "note": "“Show me” or “help me visualize” returns a simulation or 3D model; on for all Workspace customers since 2026-08-24."
        },
        "interactive-depth": {
          "level": "leads",
          "note": "Rotatable 3D models, physics simulations with sliders, interactive tables; immersive explorations zoom from planet to atom."
        },
        "computed-numbers": {
          "level": "partial",
          "note": "Simulations run in model-written HTML/JS; Google publishes no check that values match the text."
        },
        "truth-grounding": {
          "level": "partial",
          "note": "Generative UI can call web search; Google’s research post admits “occasional inaccuracies” and gives no rate."
        },
        "auto-verification": {
          "level": "partial",
          "note": "Research system runs post-processors on model output to fix common issues (vendor-described); no published pass rate."
        },
        "accessibility": {
          "level": "unclear",
          "note": "No accessibility statement in the generative UI, simulations or immersive explorations posts."
        },
        "durable-authoring": {
          "level": "partial",
          "note": "Immersive explorations are a fixed library; custom lessons not yet available (2026-10-28). Simulations live in the chat."
        },
        "learning-evidence": {
          "level": "partial",
          "note": "Raters preferred generative UI to text (no %); Guided Learning RCT +0.258 SD is not about visuals. Vendor-run."
        }
      }
    },
    {
      "name": "ChatGPT interactive learning and Intelligent UI",
      "who": "OpenAI",
      "url": "https://techcrunch.com/2026/10/07/chatgpt-is-getting-a-lot-more-visual-with-the-launch-of-a-new-interface/",
      "why": "Largest reach (140M weekly users for maths and science, vendor figure) and two modes, formula-driven modules for 70+ topics and per-request visuals with GPT-6.",
      "cells": {
        "per-question": {
          "level": "yes",
          "note": "Intelligent UI (2026-10-07, GPT-6) spins up diagrams, calculators and editable charts per request; all tiers within days."
        },
        "interactive-depth": {
          "level": "yes",
          "note": "Modules let readers change inputs and watch formulas and graphs update; Intelligent UI adds tappable, editable visuals."
        },
        "computed-numbers": {
          "level": "leads",
          "note": "Module values come from the formula as inputs change (hypotenuse updates live); limited to a fixed list of 70+ topics."
        },
        "truth-grounding": {
          "level": "partial",
          "note": "Fixed topic set narrows what can go wrong (build and review process not published); no check described for per-request visuals."
        },
        "auto-verification": {
          "level": "unclear",
          "note": "No published check that generated visuals render or that controls work."
        },
        "accessibility": {
          "level": "unclear",
          "note": "No accessibility statement in the launch coverage."
        },
        "durable-authoring": {
          "level": "unclear",
          "note": "Launch coverage does not say whether visuals can be saved, edited or shared outside the chat."
        },
        "learning-evidence": {
          "level": "no",
          "note": "No learning-outcome study; 140M weekly users is usage, not understanding (TechCrunch)."
        }
      }
    },
    {
      "name": "NotebookLM Video Overviews and Mind Maps",
      "who": "Google",
      "url": "https://blog.google/innovation-and-ai/products/notebooklm/generate-your-own-cinematic-video-overviews-in-notebooklm/",
      "why": "The main tool that turns a reader’s own sources into visual explanations (narrated and cinematic videos, clickable mind maps), grounded in those sources rather than the open web.",
      "cells": {
        "per-question": {
          "level": "partial",
          "note": "Generates from the notebook’s sources, not from any open question; Cinematic overviews for AI Ultra, 18+, English (2026-03-04)."
        },
        "interactive-depth": {
          "level": "partial",
          "note": "Mind maps zoom and expand concepts on click; video overviews are watched, not manipulated."
        },
        "computed-numbers": {
          "level": "no",
          "note": "No simulation or computed values; videos and maps present source content."
        },
        "truth-grounding": {
          "level": "leads",
          "note": "Built from the user’s sources; chat answers cite and link to the quoted passage. Gemini reviews its own video (vendor)."
        },
        "auto-verification": {
          "level": "unclear",
          "note": "Vendor says Gemini reviews its output for consistency; no published check or rate."
        },
        "accessibility": {
          "level": "unclear",
          "note": "Narration gives an audio channel; no published WCAG or caption evidence found."
        },
        "durable-authoring": {
          "level": "yes",
          "note": "Overviews and mind maps persist in the notebook beside their sources."
        },
        "learning-evidence": {
          "level": "no",
          "note": "No learning study published for video overviews or mind maps."
        }
      }
    },
    {
      "name": "ViviDoc",
      "who": "Tang et al., research paper (arXiv)",
      "url": "https://arxiv.org/abs/2603.27991",
      "why": "The clearest published test of spec-first authoring, a state/render/transition/constraint spec plus an evaluator agent, scored on a 101-topic benchmark against AutoGen, CAMEL and MetaGPT.",
      "cells": {
        "per-question": {
          "level": "partial",
          "note": "Generates a whole interactive document per topic at authoring time, not in a chat."
        },
        "interactive-depth": {
          "level": "yes",
          "note": "8 interaction types; each visual declared as state, render, transition and constraint (SRTC)."
        },
        "computed-numbers": {
          "level": "partial",
          "note": "Visuals are state-driven from the spec; numeric consistency not evaluated."
        },
        "truth-grounding": {
          "level": "unclear",
          "note": "Evaluator checks HTML validity and that all knowledge units were generated; factual accuracy not defined."
        },
        "auto-verification": {
          "level": "leads",
          "note": "Evaluator agent plus 4-dimension scoring, r > 0.84 vs humans; interaction functionality 0.92 with Gemini 3 Flash."
        },
        "accessibility": {
          "level": "unclear",
          "note": "The paper does not discuss accessibility."
        },
        "durable-authoring": {
          "level": "yes",
          "note": "Editable document spec, style palette and chat-based edits; 12-person user study. Code not released."
        },
        "learning-evidence": {
          "level": "no",
          "note": "User study measures authoring, not learning."
        }
      }
    }
  ],
  "others": [
    {
      "name": "designed-to-scale",
      "reason": "Hand-authored course (40 lessons as data, one renderer) with no model at runtime. It is the track’s model for grammars and generates nothing."
    },
    {
      "name": "Interactive explanations (Simon Willison)",
      "reason": "A pattern for using agents to explain agent-written code, not a product."
    },
    {
      "name": "explain-this",
      "reason": "Small, unverified Claude Code plugin with a fact-check skill; no published results."
    },
    {
      "name": "Anthropic skills (frontend-design, algorithmic-art, canvas-design)",
      "reason": "Visual craft skills for agents, folded into Claude’s offering; no truth or interaction checks."
    },
    {
      "name": "AntV mcp-server-chart",
      "reason": "Narrower. It renders 25+ chart types from data, with no steps or narrative."
    },
    {
      "name": "Vega-Lite and Excalidraw MCP servers",
      "reason": "Narrower. These are chart and diagram tool calls, with no explanation."
    },
    {
      "name": "Data Formulator / LIDA",
      "reason": "Research tools for natural-language charting from data, not explanations."
    },
    {
      "name": "Observable Canvases AI",
      "reason": "Narrower. It goes from natural language to SQL to charts for analysts."
    },
    {
      "name": "Manim agent pipelines (TheoremExplainAgent, Code2Video)",
      "reason": "Programmatic video, not interactive; strong published evaluations (TheoremExplainBench, 240 theorems) worth citing."
    },
    {
      "name": "Remotion",
      "reason": "Programmatic video framework with model skills; a rendering layer, not an explainer product."
    },
    {
      "name": "EE-Eval",
      "reason": "An evaluation framework (state machines over 127 concepts, 6 models) and a rival method for the track’s probe. It generates nothing."
    },
    {
      "name": "Copilot Pages interactive visuals (Microsoft)",
      "reason": "On the Microsoft 365 roadmap for April 2026; no confirmation found that it shipped."
    }
  ],
  "sources": [
    {
      "title": "Claude now creates interactive charts, diagrams and visualizations",
      "url": "https://claude.com/blog/claude-builds-visuals"
    },
    {
      "title": "Generative UI: a rich, custom, visual interactive user experience for any prompt",
      "url": "https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/"
    },
    {
      "title": "Generate interactive simulations and models in the Gemini app (Workspace Updates, 2026-08-24)",
      "url": "https://workspaceupdates.googleblog.com/2026/08/generate-interactive-simulations-and-models-in-the-Gemini-app.html"
    },
    {
      "title": "Immersive explorations in the Gemini student hub (2026-10-28)",
      "url": "https://blog.google/innovation-and-ai/products/gemini-app/immersive-explorations-student-hub/"
    },
    {
      "title": "ChatGPT can now create interactive visuals to help you understand math and science concepts (TechCrunch)",
      "url": "https://www.techcrunch.com/2026/03/10/chatgpt-can-now-create-interactive-visuals-to-help-you-understand-math-and-science-concepts"
    },
    {
      "title": "ChatGPT is getting a lot more visual with the launch of a new interface (TechCrunch)",
      "url": "https://techcrunch.com/2026/10/07/chatgpt-is-getting-a-lot-more-visual-with-the-launch-of-a-new-interface/"
    },
    {
      "title": "Generate your own Cinematic Video Overviews in NotebookLM",
      "url": "https://blog.google/innovation-and-ai/products/notebooklm/generate-your-own-cinematic-video-overviews-in-notebooklm/"
    },
    {
      "title": "ViviDoc: Generating Interactive Documents through Human-Agent Collaboration",
      "url": "https://arxiv.org/abs/2603.27991"
    },
    {
      "title": "Evaluating Interactivity: Toward Automated Assessment of AI-Generated Explorable Explanations (EE-Eval)",
      "url": "https://arxiv.org/abs/2606.31012"
    },
    {
      "title": "Measuring the impact of learning with AI in Sierra Leone and beyond",
      "url": "https://deepmind.google/blog/measuring-the-impact-of-learning-with-ai-in-sierra-leone-and-beyond/"
    }
  ],
  "gaps": [
    "The track says no benchmark scores model-made explorables, but EE-Eval (127 concepts, 6 models, 2026-06), ViviBench (101 topics, r > 0.84 vs humans) and EduVisBench (ICLR 2026) now do; cite them and compare the probe and judge against them.",
    "No runtime product has been measured yet. Experiment 5 against Claude, Gemini and ChatGPT with the same briefs and probe is the question buyers will ask first.",
    "The landscape stops in March 2026 and misses Gemini’s interactive simulations (2026-04, Workspace 2026-08), immersive explorations (2026-10-28) and ChatGPT’s Intelligent UI with GPT-6 (2026-10-07).",
    "Source grounding is not a dimension. NotebookLM builds visuals from the user’s own sources, and no arm tests whether grounding reduces false claims.",
    "Learning is unmeasured while Google has set the bar with a pre-registered RCT (+0.258 SD, 1,763 students); Experiment 6 needs a design that can match it.",
    "Spec-first rivals such as ViviDoc’s state/render/transition/constraint spec test the same thesis as the Scene grammar and are not cited or compared.",
    "The Manim agent papers (TheoremExplainAgent, Code2Video, OmniManim) are noted without citations, and the grammar covers only one domain (system design)."
  ]
}
