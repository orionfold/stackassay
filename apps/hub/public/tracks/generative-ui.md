---
title: "Generative UI: the assay"
url: https://stackassay.com/tracks/generative-ui/
updated: 2026-11-16
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---


# Generative UI

Interface the model composes at runtime. Research as of 2026-11-16. Lab with every recorded run: https://stackassay.com/labs/genui/

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.

## Framing

Generative UI is interface the model composes at runtime, in chat or in-app, in response to what the user does. A year ago it meant “the model writes some HTML.” Today it is a layered stack with real standards, and the interesting question has moved from how do we render it to how should the conversation itself work.

## Findings

### Two decisions, not one

Where UI appears (the transport, your app vs. someone else’s host) and what the model emits (generation style) are independent. Most “which library” debates dissolve once you separate them.

### Declarative won the middle

Catalog-constrained specs keep the design system yours and the layout the model’s. The three formats are functionally similar; streaming behavior and token cost are the real differentiators.

### Tokens are latency

Format syntax is paid on every screen. At a fixed model speed, a format with half the tokens renders in half the time, as the Format Arena measures live.

### The UI is becoming an agent surface

UI SDK and WebMCP expose components as tools (snapshot / act / query). Generated UI is no longer only for humans to read. Agents operate it too, behind confirmation gates.

### The frontier is interaction, not rendering

Rendering is converging. The open question is the conversation model itself, with feedforward, leaving blanks, parallel and proactive channels, and interaction that does not wait for the turn to end.

## Recommended stack

| Dimension | Layer | Pick | Why | Confidence |
| --- | --- | --- | --- | --- |
| Runtime | UI runtime | React 19 + TypeScript, Vite SPA | Every generative-UI library studied ships React first. Add a server framework only when SSR or RSC streaming earns its keep. | high |
| Contract | Catalog | zod schemas as the single source of truth | One definition generates the system prompt, validates model output, types the renderer registry, and can be exposed as agent tools. | high |
| Execution | Wire format | OpenUI Lang primary, json-render alternate | Roughly half the tokens and earliest paint, in the vendor benchmark and in this arena. json-render when one spec must also render to email or PDF. Both behind a format adapter. | medium |
| Safety | Escape hatch | Sandboxed GeneratedView (iframe + CSP + postMessage) | For bespoke widgets. Same contract as MCP Apps, so app widgets also ship into Claude, ChatGPT and VS Code. | high |
| Protocol | Transport | AG-UI-shaped events in-app, MCP Apps for distribution | They are complementary. AG-UI streams into the product we control and MCP Apps reaches hosts we do not. | medium |
| Model | Model access | Claude, through the Claude Code subscription locally and the API or Agent SDK when shipped | Local labs drive the logged-in claude CLI (no keys in the repo). Low effort keeps UI latency down. | high |
| Differentiator | Differentiator | Intra-turn interaction | Rendering is converging; the conversation model is not. Feedforward and blanks need streaming partial parsing, cancellable generation and structured slot returns. | bet |

## Layers

| Layer | Example | Maturity | Experiment |
| --- | --- | --- | --- |
| Interaction model | turn-based chat → feedforward, leaving blanks, parallel and proactive channels | frontier | Experiment 3 |
| Agent operability | UI SDK agent bridge, WebMCP snapshot / act / query | emerging | Experiment 4 |
| Transport | AG-UI events in your app, MCP Apps ui:// in others’ hosts | standardized |  |
| Generation format | OpenUI Lang, json-render, A2UI, sandboxed HTML | converging | Experiments 1–2 |
| Catalog / design system | zod-typed components the model may use | converging |  |
| Behaviors & renderer | React, Vue, Svelte, Flutter, native; accessible primitives | commodity |  |
| Model | Claude, Gemini, GPT, open weights; all now emit structured UI reliably | commodity |  |

## Choice: Generation style: what the model emits

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| Static | The model calls a typed tool; the app renders a pre-built component for that tool. | Vercel AI SDK typed tool parts, assistant-ui Tool UI, CopilotKit actions | Pixel-perfect, fully tested, cheapest tokens. | Every new answer shape is new engineering work. |
| Declarative | The model emits a spec over a developer-defined catalog; a renderer maps it onto your components. | OpenUI Lang, json-render, A2UI | Your design system, the model’s layout. Streams progressively. Validated. | Catalog design is the hard part; format syntax is overhead on every response. |
| Open-ended | The model writes HTML/CSS/JS that runs in a sandboxed iframe. | Claude inline visuals, Gemini dynamic view, artifacts; MCP Apps resources (usually pre-built) | Anything is possible, from simulations to bespoke visualizations. | Reported at 5–10× the tokens of a declarative spec; off-brand; high run-to-run variance. |

## Choice: Transport: where the UI shows up

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| AG-UI | ~16 standard event types (text, tool calls, state deltas) over SSE / WebSocket between agent and your frontend. | CopilotKit; adapters for LangGraph, CrewAI, Mastra, Google ADK, Claude Agent SDK, … | Bidirectional, framework-neutral, carries any payload (A2UI travels over it). | You own the frontend; it is not a distribution channel. |
| MCP Apps | ui:// HTML resources linked to MCP tools, rendered by the host in a sandboxed iframe. | Claude, ChatGPT Apps, VS Code Copilot, Goose, Postman | Reach, with one server for many hosts. Strong isolation by default. | Sandbox overhead, no shared design system, no incremental streaming. |

## Players: the top five (as of 2026-11-18)

Breadth across the eight dimensions, backed by primary docs. Each of the five covers at least five dimensions fully. Vendors whose generative UI is a single layer (one format, one host, one renderer) are listed under others.

| Player | Catalog-constrained generation | Progressive streaming render | Tokens and latency per screen | Native and cross-platform renderers | MCP Apps interop | Two-way actions, state and approvals | Open-ended UI in a sandbox | Agents operate the UI |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [CopilotKit](https://www.copilotkit.ai/blog/the-developer-s-guide-to-generative-ui-in-2026) | yes: Renders A2UI (createA2UIMessageRenderer) and Open-JSON-UI over AG-UI; no catalog format of its own | yes: AG-UI streams text, tool-call and state-delta events over SSE or WebSocket into the frontend | unclear: No published token or latency figures; cost depends on the spec chosen (A2UI, Open-JSON-UI) | partial: React-first web SDK; AG-UI has community clients in Kotlin, Go, Dart, Java, Rust and .NET | yes: MCPAppsMiddleware connects an agent to MCP Apps servers; the tool’s UI renders in chat with no extra frontend code | leads: AG-UI shared state (read-only or read-write, event-sourced diffs) and interrupts to pause, approve, edit or retry | yes: Maps open-ended UI to MCP Apps resources rendered in a sandboxed iframe inside your app | partial: Frontend tools let the agent call app functions; no WebMCP or accessibility-tree snapshot found in docs |
| [A2UI](https://developers.googleblog.com/en/a2ui-10-build-delightful-fast-reliable-agentic-experiences/) | leads: 1.0 stable 11 Nov 2026. Agents place only registered components; Gemini uses its own A2UI gallery | yes: createSurface / updateComponents / updateDataModel messages stream in as the agent works (vendor) | partial: 2,823 tokens/screen vs 1,362 for OpenUI (Thesys benchmark); 1.0 adds swappable inference formats, claims lower latency | leads: Renderers for React, Angular, Lit, Flutter, SwiftUI; Jetpack Compose at 0.9.1, 1.0 “coming soon” | yes: Web and Flutter renderers run inside MCP Apps, so A2UI screens show in Claude and Gemini; Alation does this | yes: Data model kept apart from structure; 1.0 adds bidirectional function calls; values bound server-side never reach the model | no: Declarative only by design, so every app renders with its own native components | unclear: 1.0 adds accessibility support; no agent-side snapshot or act API found |
| [OpenUI](https://www.openui.com/) | yes: OpenUI Lang over your components; library.prompt() generates the system prompt from the library | leads: Line-oriented with forward references; painted earliest of three formats in this lab’s arena | leads: 1,362 output tokens/screen over 46 screens, 52–58% fewer than A2UI and json-render (vendor-reported) | yes: Site lists React, Vue, Svelte, Angular, Lynx, React Native, email and a plain script tag | unclear: Site makes no mention of MCP or MCP Apps | partial: @ToAssistant actions round-trip to the model (verified in the arena); no shared-state protocol found | unclear: A C1 Artifacts API is listed by third parties; not confirmed on primary pages read | unclear: No agent-operation API found in docs |
| [MCP Apps](https://modelcontextprotocol.io/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp) | no: ui:// resources are HTML; a catalog only runs inside one via a renderer such as A2UI’s | partial: Host sends tool input and result notifications to the iframe; the track found no incremental UI streaming | no: No compact format. Pre-built HTML costs no output tokens, but generated HTML is reported at 5–10× a spec | partial: Runs wherever a host runs (web, desktop, IDEs), always as an iframe, never native components | leads: One server renders in 7+ hosts; ChatGPT builds on it and adds window.openai extensions on top | yes: ui/* JSON-RPC bridge; clicks route through the host to the model; app-only tools hidden from the model | leads: Sandboxed iframe with declared CSP; Claude’s first-party generative UI runs on top of it (AAIF, Apr 2026) | partial: Working group is exploring “App Tools” so agents act on an existing view, and aims to connect with WebMCP |
| [assistant-ui](https://www.assistant-ui.com/docs/tools/generative-ui) | yes: 35-component default vocabulary; unknown names dropped, no eval; flat spec mode via toSpecCatalog | yes: streamProperties passes partial props while the model writes; spec mode streams JSON Patch lines | unclear: No published token or latency figures | partial: React components only in the docs read | yes: Native MCP Apps renderer since June 2026, with a sandboxed iframe and a JSON-RPC bridge; acts only on ui:// URIs | yes: Action registry, form values as $input, $bindState sync, five-second undo window for risky actions | yes: Open-ended UI through the MCP Apps renderer’s sandboxed iframe | unclear: No agent-operation API found in docs |

### Dimensions

| Dimension | State of the art | Our coverage |
| --- | --- | --- |
| Catalog-constrained generation | A2UI 1.0 (stable 11 Nov 2026) lets agents place only the components a developer registers, negotiated per client; OpenUI generates its system prompt from your component library. | measured: Experiment 1, Format Arena, rendered one brief with real OpenUI, json-render and A2UI renderers; tests parse every sample |
| Progressive streaming render | OpenUI Lang’s forward references paint before the response ends; assistant-ui and json-render stream JSON Patch lines; A2UI streams surfaces as the agent works. | measured: Experiment 1 timed first paint for three formats at one fixed token rate; OpenUI paints earliest |
| Tokens and latency per screen | OpenUI Lang averages 1,362 output tokens per screen across 46 screens vs 2,823 (A2UI) and 3,258 (json-render), vendor-reported by Thesys. | measured: Experiment 1 measured ≈253 / 431 / 807 tokens (chars/4) on one screen; live Claude kept the order. One screen only |
| Native and cross-platform renderers | A2UI 1.0 ships renderers for React, Angular, Lit, Flutter and SwiftUI (Jetpack Compose at 0.9.1); OpenUI lists React, Vue, Svelte, Angular, Lynx, React Native and email. | none: Lab renders React only; other renderers appear only in player notes |
| MCP Apps interop | One ui:// MCP server renders in Claude, ChatGPT, VS Code, Cursor, GitHub Copilot, Goose and Postman; CopilotKit, assistant-ui and AI SDK act as hosts inside your own app. | researched: SEP-1865 studied; Experiment 2 demos the sandboxed iframe + postMessage pattern. No host tested |
| Two-way actions, state and approvals | AG-UI (CopilotKit) gives a typed read-write store shared by agent and app via event-sourced diffs, plus interrupts to pause, approve, edit or retry mid-flow. | researched: Arena shows action round trips for all three formats live; no shared-state, interrupt or approval measurement |
| Open-ended UI in a sandbox | Claude’s generative UI runs on MCP Apps sandboxed iframes and Gemini dynamic view builds a custom page per prompt; both ship to consumers. | researched: Experiment 2 demos a sandboxed iframe; the 5–10× token cost of open-ended HTML is cited, not measured |
| Agents operate the UI | WebMCP is in a Chrome origin trial from Chrome 149 (reported; not on by default) and Vercel’s UI SDK beta exposes snapshot / act / query with confirm gates; nobody ships it at scale. | researched: Experiment 4 demos UI SDK snapshot/act with an approval gate, driven by a scripted plan; no model success rate |

### Why these five

- **CopilotKit** (CopilotKit (MIT), maintainer of AG-UI): The broadest integrator. It renders A2UI, Open-JSON-UI and MCP Apps over AG-UI, which has first-party adapters for ADK, Strands, Mastra, LangChain and more.
- **A2UI** (Google (Apache-2.0)): The only declarative spec at 1.0 with native renderers on five platforms and named production adopters (Gemini, Atlassian, Alation, ByteDance Lynx).
- **OpenUI** (Thesys (MIT framework; OpenUI Cloud, formerly C1 API)): Most compact format with the earliest paint in vendor and lab tests, wide renderer list, and a managed gateway; ≈14.8k GitHub stars.
- **MCP Apps** (Model Context Protocol (Anthropic, OpenAI, MCP-UI maintainers)): The distribution standard, stable since 26 Jan 2026, implemented by ChatGPT, Claude, VS Code, Cursor, Copilot, Goose and Postman, and the base of Claude’s generative UI.
- **assistant-ui** (assistant-ui (MIT)): One React chat toolkit that covers static tool UI, its own declarative spec, A2UI surfaces and a native MCP Apps renderer.

### Others

- **json-render (Vercel Labs)**: Narrower. One declarative format with zod catalogs and JSONL patches; still an experimental Labs project with no host story.
- **Vercel AI SDK**: Foundation layer. It has typed tool parts for static UI and MCP Apps host helpers, but its renderer is experimental_MCPAppRenderer and it has no catalog format of its own.
- **AG-UI**: Counted with CopilotKit. It is an event and state protocol under the UI specs and is not itself a UI specification.
- **UI SDK (Vercel Labs)**: Narrower and beta. Behaviors plus a snapshot / act agent bridge, covering only agent operability.
- **OpenAI Apps SDK**: Now a profile of MCP Apps, with the same ui:// bridge plus ChatGPT-only window.openai extensions and an optional component library.
- **Claude generative UI**: Consumer product, not a buildable stack; runs on MCP Apps, which is in the top five.
- **Gemini dynamic view**: Consumer product, not a buildable stack; Gemini renders agent responses with A2UI, which is in the top five.
- **Tambo**: React generative UI toolkit (1.0, Feb 2026), but Tambo Cloud shut down on 31 Oct 2026 and it covers no host or native story.
- **Open-JSON-UI**: Narrower. An open version of OpenAI’s internal declarative schema, rendered mainly through CopilotKit.
- **WebMCP**: A browser API, not a generative UI stack; Chrome origin trial since Chrome 149, with Firefox and Safari uncommitted (reported).
- **Thesys C1 API**: Renamed OpenUI Cloud and folded into OpenUI.
- **MCP-UI**: Merged into MCP Apps, whose spec its maintainers co-wrote.

### What the track still misses

- A2UI 1.0 shipped on 11 Nov 2026 but the track still calls it a release candidate and the lab pins the v0.9 renderer, so the arena numbers need a 1.0 rerun.
- CopilotKit, the broadest integrator of AG-UI, A2UI, Open-JSON-UI and MCP Apps, is missing as a player, as are assistant-ui, Tambo and the OpenAI Apps SDK.
- Token and first-paint evidence rests on one screen with a chars/4 estimate; there is no independent multi-screen run to set against Thesys’s 46-screen vendor benchmark.
- Native and cross-platform rendering (A2UI on Flutter, SwiftUI and Compose; OpenUI on React Native) is not covered at all.
- Output quality is unmeasured, with no requirement coverage, usability or judge scores, though 2026 papers (UIPersonaBench, Design Theater) now offer methods.
- Agent operability was shown with a scripted plan in place of a model, and the track’s WebMCP note predates the Chrome 149 origin trial.
- MCP Apps host behavior is not tested across hosts (now also Cursor and GitHub Copilot), nor is Claude’s generative UI running on MCP Apps noted.
- Open-JSON-UI is absent from the Format Arena, so the format comparison leaves out the OpenAI-derived schema.

### Sources for the ranking

- [A2UI 1.0: Build delightful, fast, reliable, agentic experiences](https://developers.googleblog.com/en/a2ui-10-build-delightful-fast-reliable-agentic-experiences/)
- [The Developer’s Guide to Generative UI in 2026 (CopilotKit)](https://www.copilotkit.ai/blog/the-developer-s-guide-to-generative-ui-in-2026)
- [AG-UI documentation](https://docs.ag-ui.com/)
- [OpenUI: the open standard for generative UI](https://www.openui.com/)
- [MCP Apps (SEP-1865)](https://modelcontextprotocol.io/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp)
- [MCP Apps: extending the frontier (AAIF)](https://aaif.io/blog/mcp-apps-extending-the-frontier)
- [MCP Apps in ChatGPT (OpenAI Apps SDK)](https://developers.openai.com/apps-sdk/mcp-apps-in-chatgpt)
- [assistant-ui: Generative UI (JSON spec)](https://www.assistant-ui.com/docs/tools/generative-ui)
- [Add MCP Apps to your AI SDK application (Vercel)](https://vercel.com/kb/guide/ai-sdk-mcp-apps)
- [Introducing Tambo 1.0](https://tambo.co/blog/posts/introducing-tambo-generative-ui)

## All players

| Player | Who | Category | Note |
| --- | --- | --- | --- |
| [OpenUI](https://www.openui.com/) | Thesys, MIT | format | OpenUI Lang DSL + renderers for React/Vue/Svelte/RN; cloud gateway repairs output mid-stream. |
| [json-render](https://github.com/vercel-labs/json-render) | Vercel Labs, Apache-2.0 | format | zod catalog → JSONL RFC 6902 patches; renders to React, PDF, email, terminal. |
| [A2UI](https://a2ui.org/) | Google, Apache-2.0 | protocol | Declarative JSON messages over a negotiated catalog; v1.0 at release-candidate. |
| [MCP Apps](https://modelcontextprotocol.io/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp) | Model Context Protocol | protocol | ui:// resources rendered by Claude, ChatGPT, VS Code, Goose in sandboxed iframes. |
| [AG-UI](https://docs.ag-ui.com/) | CopilotKit, MIT | protocol | Agent↔frontend event protocol with adapters for most agent frameworks. |
| [UI SDK](https://ui-sdk.dev/docs) | Vercel Labs, beta | behaviors | Behaviors an agent composes into accessible components; agent bridge + WebMCP. |
| [Vercel AI SDK](https://ai-sdk.dev/) | Vercel | framework | Typed tool parts for static generative UI in useChat. |
| [Claude inline visuals](https://claude.ai/) | Anthropic | product | Inline interactive HTML/SVG in chat for all users since March 2026. |
| [Gemini dynamic view](https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/) | Google | product | Open-ended custom UI per prompt in the Gemini app and AI Mode. |

## Benchmark: Format cost: the vendor benchmark

Source: [openui.com/benchmarks (Thesys)](https://www.openui.com/benchmarks) (published by a party with a stake in the result). 46 screens × 6 models. The Format Arena checks the direction on one screen.

|  | Output tokens / screen, lower is better | System prompt tokens, lower is better | Structural validity (%), higher is better |
| --- | --- | --- | --- |
| OpenUI Lang | 1362 | 5031 | 96.9 |
| A2UI | 2823 | 12610 | 95.6 |
| json-render | 3258 | 7651 | 82.8 |

## Experiments

- **Experiment 1, Declarative formats: Format Arena** (built). How much does the wire format cost in tokens and time-to-first-paint for the same UI? https://stackassay.com/labs/genui/#arena
- **Experiment 2, Generation styles: The spectrum** (built). What do you trade moving from static to declarative to open-ended? https://stackassay.com/labs/genui/#spectrum
- **Experiment 3, Interaction model: Intra-turn interaction** (built). What changes when the user can act during the model’s turn? https://stackassay.com/labs/genui/#intra-turn
- **Experiment 4, Agent operability: Agent-operable UI** (built). Can an agent safely operate the UI a model generated? https://stackassay.com/labs/genui/#behaviors

## Capabilities

| Capability | Maturity | Evidence |
| --- | --- | --- |
| Render model-chosen layouts from your design system | converging | Three real libraries render the same brief here; vendor benchmark shows 83–97% structural validity. |
| Progressive streaming render | converging | All three formats paint before the response completes; OpenUI’s forward references paint earliest. |
| UI actions round-trip to the model | standardized | @ToAssistant, json-render actions and A2UI events all verified in the arena. |
| Bespoke widgets in a sandbox | standardized | MCP Apps stable; Claude and Gemini ship open-ended UI to consumers. |
| Agents operate generated UI | emerging | UI SDK agent bridge works with data-agent-confirm gates; WebMCP browser support still limited. |
| Intra-turn interaction (feedforward, blanks) | frontier | Research demos and this lab; no shipping product yet. |

## Claims we tested

| Claim | Source | Verdict | Our evidence |
| --- | --- | --- | --- |
| Without accessibility prompting, only about one in eight model-written UIs passes automated accessibility checks. | [A11y LLM Eval report](https://microsoft.github.io/a11y-llm-eval-report/) | Mixed | On 8 static product screens with axe-core WCAG 2.2 A/AA rules only, Haiku 5.5 raw HTML passed 75% (12/16) and Sonnet 5.5 94% (15/16); every spec composed from a catalog passed (64/64 across Experiments 2–3). Their cases include interactive widgets and extra WCAG 2.2 assertions, and older models, so the gap is part scope, part model generation. |
| Without guidance, models converge on generic fonts and purple gradients; short design guidance steers them away. | [Improving frontend design through Skills](https://claude.com/blog/improving-frontend-design-through-skills) | Mixed | 4 brands × 2 runs, Haiku 5.5 and Sonnet 5.5. Generic fonts appeared on 7/8 and 4/8 pages with the brief alone, and on 0/16 with four lines of our own guidance. But no page in any arm used violet, and the guidance created a new default, Fraunces on 11 of 16 pages. A brand DESIGN.md did better, with brand fonts on 16/16 and 90% of colors on brand. |

The full ledger: https://stackassay.com/findings.md

## Timeline

- 2025-11: Gemini 3 “dynamic view” + Google Research “Generative UI” paper, with open-ended UI per prompt
- 2026-01: Liu dissertation “Beyond Taking Turns” published (UCLA)
- 2026-01: MCP Apps (SEP-1865) stable, the first official MCP extension
- 2026-03: Claude custom visuals in chat, inline interactive HTML/SVG for all users
- 2026-06: A2UI v0.9.1; v1.0 at release-candidate
- 2026-11-11: A2UI 1.0, the first stable release (this lab ran v0.9)
- 2026-11: Intra-turn interaction demo; UI SDK (behaviors for agents) in beta

## Risks

- The benchmark numbers are vendor-published (Thesys makes OpenUI). The arena confirms the direction on one screen, not at scale.
- APIs churn. UI SDK is beta, json-render is experimental Labs, A2UI is pre-1.0. Pin exact versions and wrap each behind an adapter.
- Dependencies clash. A2UI expects zod 3 while json-render needs zod 4. It works today with peer warnings.
- Feedforward makes a model call on every pause in typing. It needs a small fast model, caching and cancellation to be affordable.
- Open-ended HTML is a security boundary. Always sandbox without allow-same-origin, with a strict CSP and message-only I/O.

## Open questions

- Can one catalog definition feed OpenUI, json-render and agent tools without drift?
- What does a feedforward loop cost per user-hour on a small model, with caching?
- Will MCP Apps hosts adopt a shared declarative catalog (native-looking third-party UI)?

## Sources

- [A2UI 1.0: build delightful, fast, reliable, agentic experiences](https://developers.googleblog.com/en/a2ui-10-build-delightful-fast-reliable-agentic-experiences/), Google, 11 Nov 2026 (post): The first stable A2UI release; the Format Arena here ran v0.9 and needs a 1.0 rerun.
- [UI SDK docs](https://ui-sdk.dev/docs), Vercel Labs, beta (docs): A library of behaviors that an agent composes into accessible components, plus an agent bridge (snapshot / act / query) and WebMCP registration. It is not a renderer.
- [OpenUI: the open standard for generative UI](https://www.openui.com/), Thesys, MIT (docs): OpenUI Lang is line-oriented and positional, with forward references; system prompt generated from your library. Vendor benchmark claims 52–58% fewer output tokens.
- [Beyond Taking Turns in Human-AI Interaction](https://escholarship.org/content/qt28d8b7wd/qt28d8b7wd.pdf?v=lg), Bruce Liu, UCLA dissertation, Jan 2026 (research): Turn-taking is an unexamined constraint. Parallel (Visual Captions), proactive (Inner Thoughts), persistent (Doki) alternatives, each built and evaluated.
- [“AI interfaces nowadays are still pretty much turn-based”](https://x.com/liu_xingyu/status/2121015724374397183), Bruce Liu on X, Nov 12 2026 (post): Introduces intra-turn interaction; widely shared (≈8.4k likes, ≈780k views).
- [Beyond Taking Turns: two experiments mid-turn](https://demos.liubruce.me/intra-turn/), demos.liubruce.me (demo): Feedforward shows the plan while you type; Leaving Blanks leaves a blank instead of a guess and goes on.
- [State of Generative UI 2026](https://www.openui.com/blog/state-of-generative-ui-report), OpenUI blog (Thesys), vendor report (report): Transport vs generation style; declarative is the production default; open-ended belongs in a sandbox.
- [A2UI specification v0.9](https://a2ui.org/specification/v0.9-a2ui/), Google, Apache-2.0 (spec): createSurface / updateComponents / updateDataModel against a negotiated catalog.
- [MCP Apps (SEP-1865)](https://modelcontextprotocol.io/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp), Model Context Protocol, stable 2026-01-26 (spec): ui:// HTML resources rendered by hosts in sandboxed iframes with a postMessage bridge.
