import type { PlayerComparison } from '@stackassay/lab-kit'

/** Top five players for the generative-ui track, researched 2026-11-18 (scratch research, checked before commit). */
export const generativeUiPlayers: PlayerComparison = {
  "asOf": "2026-11-18",
  "basis": "Breadth across the eight dimensions, backed by primary docs. Each of the five covers at least five dimensions fully. Vendors whose generative UI is a single layer (one format, one host, one renderer) are listed under others.",
  "dimensions": [
    {
      "key": "declarative-catalog",
      "name": "Catalog-constrained generation",
      "sota": "A2UI 1.0 (stable 11 Nov 2026) lets agents place only the components a developer registers, negotiated per client; OpenUI generates its system prompt from your component library.",
      "coverage": {
        "level": "measured",
        "note": "Experiment 1, Format Arena, rendered one brief with real OpenUI, json-render and A2UI renderers; tests parse every sample"
      }
    },
    {
      "key": "streaming-render",
      "name": "Progressive streaming render",
      "sota": "OpenUI Lang’s forward references paint before the response ends; assistant-ui and json-render stream JSON Patch lines; A2UI streams surfaces as the agent works.",
      "coverage": {
        "level": "measured",
        "note": "Experiment 1 timed first paint for three formats at one fixed token rate; OpenUI paints earliest"
      }
    },
    {
      "key": "token-efficiency",
      "name": "Tokens and latency per screen",
      "sota": "OpenUI Lang averages 1,362 output tokens per screen across 46 screens vs 2,823 (A2UI) and 3,258 (json-render), vendor-reported by Thesys.",
      "coverage": {
        "level": "measured",
        "note": "Experiment 1 measured ≈253 / 431 / 807 tokens (chars/4) on one screen; live Claude kept the order. One screen only"
      }
    },
    {
      "key": "cross-platform",
      "name": "Native and cross-platform renderers",
      "sota": "A2UI 1.0 ships renderers for React, Angular, Lit, Flutter and SwiftUI (Jetpack Compose at 0.9.1); OpenUI lists React, Vue, Svelte, Angular, Lynx, React Native and email.",
      "coverage": {
        "level": "none",
        "note": "Lab renders React only; other renderers appear only in player notes"
      }
    },
    {
      "key": "mcp-apps",
      "name": "MCP Apps interop",
      "sota": "One ui:// MCP server renders in Claude, ChatGPT, VS Code, Cursor, GitHub Copilot, Goose and Postman; CopilotKit, assistant-ui and AI SDK act as hosts inside your own app.",
      "coverage": {
        "level": "researched",
        "note": "SEP-1865 studied; Experiment 2 demos the sandboxed iframe + postMessage pattern. No host tested"
      }
    },
    {
      "key": "agent-app-state",
      "name": "Two-way actions, state and approvals",
      "sota": "AG-UI (CopilotKit) gives a typed read-write store shared by agent and app via event-sourced diffs, plus interrupts to pause, approve, edit or retry mid-flow.",
      "coverage": {
        "level": "researched",
        "note": "Arena shows action round trips for all three formats live; no shared-state, interrupt or approval measurement"
      }
    },
    {
      "key": "open-ended-sandbox",
      "name": "Open-ended UI in a sandbox",
      "sota": "Claude’s generative UI runs on MCP Apps sandboxed iframes and Gemini dynamic view builds a custom page per prompt; both ship to consumers.",
      "coverage": {
        "level": "researched",
        "note": "Experiment 2 demos a sandboxed iframe; the 5–10× token cost of open-ended HTML is cited, not measured"
      }
    },
    {
      "key": "agent-operability",
      "name": "Agents operate the UI",
      "sota": "WebMCP is in a Chrome origin trial from Chrome 149 (reported; not on by default) and Vercel’s UI SDK beta exposes snapshot / act / query with confirm gates; nobody ships it at scale.",
      "coverage": {
        "level": "researched",
        "note": "Experiment 4 demos UI SDK snapshot/act with an approval gate, driven by a scripted plan; no model success rate"
      }
    }
  ],
  "top": [
    {
      "name": "CopilotKit",
      "who": "CopilotKit (MIT), maintainer of AG-UI",
      "url": "https://www.copilotkit.ai/blog/the-developer-s-guide-to-generative-ui-in-2026",
      "why": "The broadest integrator. It renders A2UI, Open-JSON-UI and MCP Apps over AG-UI, which has first-party adapters for ADK, Strands, Mastra, LangChain and more.",
      "cells": {
        "declarative-catalog": {
          "level": "yes",
          "note": "Renders A2UI (createA2UIMessageRenderer) and Open-JSON-UI over AG-UI; no catalog format of its own"
        },
        "streaming-render": {
          "level": "yes",
          "note": "AG-UI streams text, tool-call and state-delta events over SSE or WebSocket into the frontend"
        },
        "token-efficiency": {
          "level": "unclear",
          "note": "No published token or latency figures; cost depends on the spec chosen (A2UI, Open-JSON-UI)"
        },
        "cross-platform": {
          "level": "partial",
          "note": "React-first web SDK; AG-UI has community clients in Kotlin, Go, Dart, Java, Rust and .NET"
        },
        "mcp-apps": {
          "level": "yes",
          "note": "MCPAppsMiddleware connects an agent to MCP Apps servers; the tool’s UI renders in chat with no extra frontend code"
        },
        "agent-app-state": {
          "level": "leads",
          "note": "AG-UI shared state (read-only or read-write, event-sourced diffs) and interrupts to pause, approve, edit or retry"
        },
        "open-ended-sandbox": {
          "level": "yes",
          "note": "Maps open-ended UI to MCP Apps resources rendered in a sandboxed iframe inside your app"
        },
        "agent-operability": {
          "level": "partial",
          "note": "Frontend tools let the agent call app functions; no WebMCP or accessibility-tree snapshot found in docs"
        }
      }
    },
    {
      "name": "A2UI",
      "who": "Google (Apache-2.0)",
      "url": "https://developers.googleblog.com/en/a2ui-10-build-delightful-fast-reliable-agentic-experiences/",
      "why": "The only declarative spec at 1.0 with native renderers on five platforms and named production adopters (Gemini, Atlassian, Alation, ByteDance Lynx).",
      "cells": {
        "declarative-catalog": {
          "level": "leads",
          "note": "1.0 stable 11 Nov 2026. Agents place only registered components; Gemini uses its own A2UI gallery"
        },
        "streaming-render": {
          "level": "yes",
          "note": "createSurface / updateComponents / updateDataModel messages stream in as the agent works (vendor)"
        },
        "token-efficiency": {
          "level": "partial",
          "note": "2,823 tokens/screen vs 1,362 for OpenUI (Thesys benchmark); 1.0 adds swappable inference formats, claims lower latency"
        },
        "cross-platform": {
          "level": "leads",
          "note": "Renderers for React, Angular, Lit, Flutter, SwiftUI; Jetpack Compose at 0.9.1, 1.0 “coming soon”"
        },
        "mcp-apps": {
          "level": "yes",
          "note": "Web and Flutter renderers run inside MCP Apps, so A2UI screens show in Claude and Gemini; Alation does this"
        },
        "agent-app-state": {
          "level": "yes",
          "note": "Data model kept apart from structure; 1.0 adds bidirectional function calls; values bound server-side never reach the model"
        },
        "open-ended-sandbox": {
          "level": "no",
          "note": "Declarative only by design, so every app renders with its own native components"
        },
        "agent-operability": {
          "level": "unclear",
          "note": "1.0 adds accessibility support; no agent-side snapshot or act API found"
        }
      }
    },
    {
      "name": "OpenUI",
      "who": "Thesys (MIT framework; OpenUI Cloud, formerly C1 API)",
      "url": "https://www.openui.com/",
      "why": "Most compact format with the earliest paint in vendor and lab tests, wide renderer list, and a managed gateway; ≈14.8k GitHub stars.",
      "cells": {
        "declarative-catalog": {
          "level": "yes",
          "note": "OpenUI Lang over your components; library.prompt() generates the system prompt from the library"
        },
        "streaming-render": {
          "level": "leads",
          "note": "Line-oriented with forward references; painted earliest of three formats in this lab’s arena"
        },
        "token-efficiency": {
          "level": "leads",
          "note": "1,362 output tokens/screen over 46 screens, 52–58% fewer than A2UI and json-render (vendor-reported)"
        },
        "cross-platform": {
          "level": "yes",
          "note": "Site lists React, Vue, Svelte, Angular, Lynx, React Native, email and a plain script tag"
        },
        "mcp-apps": {
          "level": "unclear",
          "note": "Site makes no mention of MCP or MCP Apps"
        },
        "agent-app-state": {
          "level": "partial",
          "note": "@ToAssistant actions round-trip to the model (verified in the arena); no shared-state protocol found"
        },
        "open-ended-sandbox": {
          "level": "unclear",
          "note": "A C1 Artifacts API is listed by third parties; not confirmed on primary pages read"
        },
        "agent-operability": {
          "level": "unclear",
          "note": "No agent-operation API found in docs"
        }
      }
    },
    {
      "name": "MCP Apps",
      "who": "Model Context Protocol (Anthropic, OpenAI, MCP-UI maintainers)",
      "url": "https://modelcontextprotocol.io/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp",
      "why": "The distribution standard, stable since 26 Jan 2026, implemented by ChatGPT, Claude, VS Code, Cursor, Copilot, Goose and Postman, and the base of Claude’s generative UI.",
      "cells": {
        "declarative-catalog": {
          "level": "no",
          "note": "ui:// resources are HTML; a catalog only runs inside one via a renderer such as A2UI’s"
        },
        "streaming-render": {
          "level": "partial",
          "note": "Host sends tool input and result notifications to the iframe; the track found no incremental UI streaming"
        },
        "token-efficiency": {
          "level": "no",
          "note": "No compact format. Pre-built HTML costs no output tokens, but generated HTML is reported at 5–10× a spec"
        },
        "cross-platform": {
          "level": "partial",
          "note": "Runs wherever a host runs (web, desktop, IDEs), always as an iframe, never native components"
        },
        "mcp-apps": {
          "level": "leads",
          "note": "One server renders in 7+ hosts; ChatGPT builds on it and adds window.openai extensions on top"
        },
        "agent-app-state": {
          "level": "yes",
          "note": "ui/* JSON-RPC bridge; clicks route through the host to the model; app-only tools hidden from the model"
        },
        "open-ended-sandbox": {
          "level": "leads",
          "note": "Sandboxed iframe with declared CSP; Claude’s first-party generative UI runs on top of it (AAIF, Apr 2026)"
        },
        "agent-operability": {
          "level": "partial",
          "note": "Working group is exploring “App Tools” so agents act on an existing view, and aims to connect with WebMCP"
        }
      }
    },
    {
      "name": "assistant-ui",
      "who": "assistant-ui (MIT)",
      "url": "https://www.assistant-ui.com/docs/tools/generative-ui",
      "why": "One React chat toolkit that covers static tool UI, its own declarative spec, A2UI surfaces and a native MCP Apps renderer.",
      "cells": {
        "declarative-catalog": {
          "level": "yes",
          "note": "35-component default vocabulary; unknown names dropped, no eval; flat spec mode via toSpecCatalog"
        },
        "streaming-render": {
          "level": "yes",
          "note": "streamProperties passes partial props while the model writes; spec mode streams JSON Patch lines"
        },
        "token-efficiency": {
          "level": "unclear",
          "note": "No published token or latency figures"
        },
        "cross-platform": {
          "level": "partial",
          "note": "React components only in the docs read"
        },
        "mcp-apps": {
          "level": "yes",
          "note": "Native MCP Apps renderer since June 2026, with a sandboxed iframe and a JSON-RPC bridge; acts only on ui:// URIs"
        },
        "agent-app-state": {
          "level": "yes",
          "note": "Action registry, form values as $input, $bindState sync, five-second undo window for risky actions"
        },
        "open-ended-sandbox": {
          "level": "yes",
          "note": "Open-ended UI through the MCP Apps renderer’s sandboxed iframe"
        },
        "agent-operability": {
          "level": "unclear",
          "note": "No agent-operation API found in docs"
        }
      }
    }
  ],
  "others": [
    {
      "name": "json-render (Vercel Labs)",
      "reason": "Narrower. One declarative format with zod catalogs and JSONL patches; still an experimental Labs project with no host story."
    },
    {
      "name": "Vercel AI SDK",
      "reason": "Foundation layer. It has typed tool parts for static UI and MCP Apps host helpers, but its renderer is experimental_MCPAppRenderer and it has no catalog format of its own."
    },
    {
      "name": "AG-UI",
      "reason": "Counted with CopilotKit. It is an event and state protocol under the UI specs and is not itself a UI specification."
    },
    {
      "name": "UI SDK (Vercel Labs)",
      "reason": "Narrower and beta. Behaviors plus a snapshot / act agent bridge, covering only agent operability."
    },
    {
      "name": "OpenAI Apps SDK",
      "reason": "Now a profile of MCP Apps, with the same ui:// bridge plus ChatGPT-only window.openai extensions and an optional component library."
    },
    {
      "name": "Claude generative UI",
      "reason": "Consumer product, not a buildable stack; runs on MCP Apps, which is in the top five."
    },
    {
      "name": "Gemini dynamic view",
      "reason": "Consumer product, not a buildable stack; Gemini renders agent responses with A2UI, which is in the top five."
    },
    {
      "name": "Tambo",
      "reason": "React generative UI toolkit (1.0, Feb 2026), but Tambo Cloud shut down on 31 Oct 2026 and it covers no host or native story."
    },
    {
      "name": "Open-JSON-UI",
      "reason": "Narrower. An open version of OpenAI’s internal declarative schema, rendered mainly through CopilotKit."
    },
    {
      "name": "WebMCP",
      "reason": "A browser API, not a generative UI stack; Chrome origin trial since Chrome 149, with Firefox and Safari uncommitted (reported)."
    },
    {
      "name": "Thesys C1 API",
      "reason": "Renamed OpenUI Cloud and folded into OpenUI."
    },
    {
      "name": "MCP-UI",
      "reason": "Merged into MCP Apps, whose spec its maintainers co-wrote."
    }
  ],
  "sources": [
    {
      "title": "A2UI 1.0: Build delightful, fast, reliable, agentic experiences",
      "url": "https://developers.googleblog.com/en/a2ui-10-build-delightful-fast-reliable-agentic-experiences/"
    },
    {
      "title": "The Developer’s Guide to Generative UI in 2026 (CopilotKit)",
      "url": "https://www.copilotkit.ai/blog/the-developer-s-guide-to-generative-ui-in-2026"
    },
    {
      "title": "AG-UI documentation",
      "url": "https://docs.ag-ui.com/"
    },
    {
      "title": "OpenUI: the open standard for generative UI",
      "url": "https://www.openui.com/"
    },
    {
      "title": "MCP Apps (SEP-1865)",
      "url": "https://modelcontextprotocol.io/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp"
    },
    {
      "title": "MCP Apps: extending the frontier (AAIF)",
      "url": "https://aaif.io/blog/mcp-apps-extending-the-frontier"
    },
    {
      "title": "MCP Apps in ChatGPT (OpenAI Apps SDK)",
      "url": "https://developers.openai.com/apps-sdk/mcp-apps-in-chatgpt"
    },
    {
      "title": "assistant-ui: Generative UI (JSON spec)",
      "url": "https://www.assistant-ui.com/docs/tools/generative-ui"
    },
    {
      "title": "Add MCP Apps to your AI SDK application (Vercel)",
      "url": "https://vercel.com/kb/guide/ai-sdk-mcp-apps"
    },
    {
      "title": "Introducing Tambo 1.0",
      "url": "https://tambo.co/blog/posts/introducing-tambo-generative-ui"
    }
  ],
  "gaps": [
    "A2UI 1.0 shipped on 11 Nov 2026 but the track still calls it a release candidate and the lab pins the v0.9 renderer, so the arena numbers need a 1.0 rerun.",
    "CopilotKit, the broadest integrator of AG-UI, A2UI, Open-JSON-UI and MCP Apps, is missing as a player, as are assistant-ui, Tambo and the OpenAI Apps SDK.",
    "Token and first-paint evidence rests on one screen with a chars/4 estimate; there is no independent multi-screen run to set against Thesys’s 46-screen vendor benchmark.",
    "Native and cross-platform rendering (A2UI on Flutter, SwiftUI and Compose; OpenUI on React Native) is not covered at all.",
    "Output quality is unmeasured, with no requirement coverage, usability or judge scores, though 2026 papers (UIPersonaBench, Design Theater) now offer methods.",
    "Agent operability was shown with a scripted plan in place of a model, and the track’s WebMCP note predates the Chrome 149 origin trial.",
    "MCP Apps host behavior is not tested across hosts (now also Cursor and GitHub Copilot), nor is Claude’s generative UI running on MCP Apps noted.",
    "Open-JSON-UI is absent from the Format Arena, so the format comparison leaves out the OpenAI-derived schema."
  ]
}
