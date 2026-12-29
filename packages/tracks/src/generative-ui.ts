import type { Track } from '@stackassay/lab-kit'
import { generativeUiPlayers } from './players/generative-ui'

/** Format identity colors (validated categorical palette; also used by the genUI app's tracks). */
export const GENUI_FORMAT_COLORS = {
  openui: { color: '#2a78d6', name: 'OpenUI Lang' },
  jsonrender: { color: '#eb6834', name: 'json-render' },
  a2ui: { color: '#1baf7a', name: 'A2UI' },
} as const

export const generativeUi: Track = {
  id: 'generative-ui',
  title: 'Generative UI',
  tagline: 'Interface the model composes at runtime',
  asOf: '2026-11-16',
  status: 'built',
  appUrl: 'http://localhost:5173/',
  accent: '#2a78d6',
  framing:
    'Generative UI is interface the model composes at runtime, in chat or in-app, in response to what the user does. A year ago it meant “the model writes some HTML.” Today it is a layered stack with real standards, and the interesting question has moved from how do we render it to how should the conversation itself work.',
  findings: [
    {
      title: 'Two decisions, not one',
      body: 'Where UI appears (the transport, your app vs. someone else’s host) and what the model emits (generation style) are independent. Most “which library” debates dissolve once you separate them.',
    },
    {
      title: 'Declarative won the middle',
      body: 'Catalog-constrained specs keep the design system yours and the layout the model’s. The three formats are functionally similar; streaming behavior and token cost are the real differentiators.',
    },
    {
      title: 'Tokens are latency',
      body: 'Format syntax is paid on every screen. At a fixed model speed, a format with half the tokens renders in half the time, as the Format Arena measures live.',
    },
    {
      title: 'The UI is becoming an agent surface',
      body: 'UI SDK and WebMCP expose components as tools (snapshot / act / query). Generated UI is no longer only for humans to read. Agents operate it too, behind confirmation gates.',
    },
    {
      title: 'The frontier is interaction, not rendering',
      body: 'Rendering is converging. The open question is the conversation model itself, with feedforward, leaving blanks, parallel and proactive channels, and interaction that does not wait for the turn to end.',
    },
  ],
  layers: [
    { name: 'Interaction model', eg: 'turn-based chat → feedforward, leaving blanks, parallel and proactive channels', maturity: 'frontier', experiment: 'Experiment 3' },
    { name: 'Agent operability', eg: 'UI SDK agent bridge, WebMCP snapshot / act / query', maturity: 'emerging', experiment: 'Experiment 4' },
    { name: 'Transport', eg: 'AG-UI events in your app, MCP Apps ui:// in others’ hosts', maturity: 'standardized' },
    { name: 'Generation format', eg: 'OpenUI Lang, json-render, A2UI, sandboxed HTML', maturity: 'converging', experiment: 'Experiments 1–2' },
    { name: 'Catalog / design system', eg: 'zod-typed components the model may use', maturity: 'converging' },
    { name: 'Behaviors & renderer', eg: 'React, Vue, Svelte, Flutter, native; accessible primitives', maturity: 'commodity' },
    { name: 'Model', eg: 'Claude, Gemini, GPT, open weights; all now emit structured UI reliably', maturity: 'commodity' },
  ],
  choices: [
    {
      title: 'Generation style: what the model emits',
      items: [
        {
          key: 'static',
          name: 'Static',
          what: 'The model calls a typed tool; the app renders a pre-built component for that tool.',
          who: 'Vercel AI SDK typed tool parts, assistant-ui Tool UI, CopilotKit actions',
          strengths: 'Pixel-perfect, fully tested, cheapest tokens.',
          costs: 'Every new answer shape is new engineering work.',
        },
        {
          key: 'declarative',
          name: 'Declarative',
          what: 'The model emits a spec over a developer-defined catalog; a renderer maps it onto your components.',
          who: 'OpenUI Lang, json-render, A2UI',
          strengths: 'Your design system, the model’s layout. Streams progressively. Validated.',
          costs: 'Catalog design is the hard part; format syntax is overhead on every response.',
        },
        {
          key: 'open',
          name: 'Open-ended',
          what: 'The model writes HTML/CSS/JS that runs in a sandboxed iframe.',
          who: 'Claude inline visuals, Gemini dynamic view, artifacts; MCP Apps resources (usually pre-built)',
          strengths: 'Anything is possible, from simulations to bespoke visualizations.',
          costs: 'Reported at 5–10× the tokens of a declarative spec; off-brand; high run-to-run variance.',
        },
      ],
    },
    {
      title: 'Transport: where the UI shows up',
      items: [
        {
          key: 'agui',
          name: 'AG-UI',
          what: '~16 standard event types (text, tool calls, state deltas) over SSE / WebSocket between agent and your frontend.',
          who: 'CopilotKit; adapters for LangGraph, CrewAI, Mastra, Google ADK, Claude Agent SDK, …',
          strengths: 'Bidirectional, framework-neutral, carries any payload (A2UI travels over it).',
          costs: 'You own the frontend; it is not a distribution channel.',
        },
        {
          key: 'mcpapps',
          name: 'MCP Apps',
          what: 'ui:// HTML resources linked to MCP tools, rendered by the host in a sandboxed iframe.',
          who: 'Claude, ChatGPT Apps, VS Code Copilot, Goose, Postman',
          strengths: 'Reach, with one server for many hosts. Strong isolation by default.',
          costs: 'Sandbox overhead, no shared design system, no incremental streaming.',
        },
      ],
    },
  ],
  comparison: generativeUiPlayers,
  players: [
    { name: 'OpenUI', who: 'Thesys, MIT', category: 'format', url: 'https://www.openui.com/', note: 'OpenUI Lang DSL + renderers for React/Vue/Svelte/RN; cloud gateway repairs output mid-stream.' },
    { name: 'json-render', who: 'Vercel Labs, Apache-2.0', category: 'format', url: 'https://github.com/vercel-labs/json-render', note: 'zod catalog → JSONL RFC 6902 patches; renders to React, PDF, email, terminal.' },
    { name: 'A2UI', who: 'Google, Apache-2.0', category: 'protocol', url: 'https://a2ui.org/', note: 'Declarative JSON messages over a negotiated catalog; v1.0 at release-candidate.' },
    { name: 'MCP Apps', who: 'Model Context Protocol', category: 'protocol', url: 'https://modelcontextprotocol.io/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp', note: 'ui:// resources rendered by Claude, ChatGPT, VS Code, Goose in sandboxed iframes.' },
    { name: 'AG-UI', who: 'CopilotKit, MIT', category: 'protocol', url: 'https://docs.ag-ui.com/', note: 'Agent↔frontend event protocol with adapters for most agent frameworks.' },
    { name: 'UI SDK', who: 'Vercel Labs, beta', category: 'behaviors', url: 'https://ui-sdk.dev/docs', note: 'Behaviors an agent composes into accessible components; agent bridge + WebMCP.' },
    { name: 'Vercel AI SDK', who: 'Vercel', category: 'framework', url: 'https://ai-sdk.dev/', note: 'Typed tool parts for static generative UI in useChat.' },
    { name: 'Claude inline visuals', who: 'Anthropic', category: 'product', url: 'https://claude.ai/', note: 'Inline interactive HTML/SVG in chat for all users since March 2026.' },
    { name: 'Gemini dynamic view', who: 'Google', category: 'product', url: 'https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/', note: 'Open-ended custom UI per prompt in the Gemini app and AI Mode.' },
  ],
  benchmarks: [
    {
      title: 'Format cost: the vendor benchmark',
      source: 'openui.com/benchmarks (Thesys)',
      sourceUrl: 'https://www.openui.com/benchmarks',
      vendor: true,
      note: '46 screens × 6 models. The Format Arena checks the direction on one screen.',
      metrics: [
        { key: 'output', label: 'Output tokens / screen', better: 'lower', hint: 'Lower is faster and cheaper' },
        { key: 'system', label: 'System prompt tokens', better: 'lower', hint: 'Paid on every request (cacheable)' },
        { key: 'validity', label: 'Structural validity', unit: '%', better: 'higher', hint: 'Structure only, not requirement coverage' },
      ],
      rows: [
        { label: 'OpenUI Lang', color: GENUI_FORMAT_COLORS.openui.color, values: { output: 1362, system: 5031, validity: 96.9 } },
        { label: 'A2UI', color: GENUI_FORMAT_COLORS.a2ui.color, values: { output: 2823, system: 12610, validity: 95.6 } },
        { label: 'json-render', color: GENUI_FORMAT_COLORS.jsonrender.color, values: { output: 3258, system: 7651, validity: 82.8 } },
      ],
    },
  ],
  timeline: [
    { date: '2025-11', label: 'Gemini 3 “dynamic view” + Google Research “Generative UI” paper, with open-ended UI per prompt' },
    { date: '2026-01', label: 'Liu dissertation “Beyond Taking Turns” published (UCLA)' },
    { date: '2026-01', label: 'MCP Apps (SEP-1865) stable, the first official MCP extension' },
    { date: '2026-03', label: 'Claude custom visuals in chat, inline interactive HTML/SVG for all users' },
    { date: '2026-06', label: 'A2UI v0.9.1; v1.0 at release-candidate' },
    { date: '2026-11-11', label: 'A2UI 1.0, the first stable release (this lab ran v0.9)' },
    { date: '2026-11', label: 'Intra-turn interaction demo; UI SDK (behaviors for agents) in beta' },
  ],
  sources: [
    { id: 'a2ui-1', title: 'A2UI 1.0: build delightful, fast, reliable, agentic experiences', who: 'Google, 11 Nov 2026', url: 'https://developers.googleblog.com/en/a2ui-10-build-delightful-fast-reliable-agentic-experiences/', kind: 'post', takeaway: 'The first stable A2UI release; the Format Arena here ran v0.9 and needs a 1.0 rerun.' },
    { id: 'uisdk', title: 'UI SDK docs', who: 'Vercel Labs, beta', url: 'https://ui-sdk.dev/docs', kind: 'docs', takeaway: 'A library of behaviors that an agent composes into accessible components, plus an agent bridge (snapshot / act / query) and WebMCP registration. It is not a renderer.' },
    { id: 'openui', title: 'OpenUI: the open standard for generative UI', who: 'Thesys, MIT', url: 'https://www.openui.com/', kind: 'docs', takeaway: 'OpenUI Lang is line-oriented and positional, with forward references; system prompt generated from your library. Vendor benchmark claims 52–58% fewer output tokens.' },
    { id: 'thesis', title: 'Beyond Taking Turns in Human-AI Interaction', who: 'Bruce Liu, UCLA dissertation, Jan 2026', url: 'https://escholarship.org/content/qt28d8b7wd/qt28d8b7wd.pdf?v=lg', kind: 'research', takeaway: 'Turn-taking is an unexamined constraint. Parallel (Visual Captions), proactive (Inner Thoughts), persistent (Doki) alternatives, each built and evaluated.' },
    { id: 'post', title: '“AI interfaces nowadays are still pretty much turn-based”', who: 'Bruce Liu on X, Nov 12 2026', url: 'https://x.com/liu_xingyu/status/2121015724374397183', kind: 'post', takeaway: 'Introduces intra-turn interaction; widely shared (≈8.4k likes, ≈780k views).' },
    { id: 'demo', title: 'Beyond Taking Turns: two experiments mid-turn', who: 'demos.liubruce.me', url: 'https://demos.liubruce.me/intra-turn/', kind: 'demo', takeaway: 'Feedforward shows the plan while you type; Leaving Blanks leaves a blank instead of a guess and goes on.' },
    { id: 'report', title: 'State of Generative UI 2026', who: 'OpenUI blog (Thesys), vendor report', url: 'https://www.openui.com/blog/state-of-generative-ui-report', kind: 'report', takeaway: 'Transport vs generation style; declarative is the production default; open-ended belongs in a sandbox.' },
    { id: 'a2ui', title: 'A2UI specification v0.9', who: 'Google, Apache-2.0', url: 'https://a2ui.org/specification/v0.9-a2ui/', kind: 'spec', takeaway: 'createSurface / updateComponents / updateDataModel against a negotiated catalog.' },
    { id: 'mcpapps', title: 'MCP Apps (SEP-1865)', who: 'Model Context Protocol, stable 2026-01-26', url: 'https://modelcontextprotocol.io/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp', kind: 'spec', takeaway: 'ui:// HTML resources rendered by hosts in sandboxed iframes with a postMessage bridge.' },
  ],
  capabilities: [
    { name: 'Render model-chosen layouts from your design system', maturity: 'converging', evidence: 'Three real libraries render the same brief here; vendor benchmark shows 83–97% structural validity.' },
    { name: 'Progressive streaming render', maturity: 'converging', evidence: 'All three formats paint before the response completes; OpenUI’s forward references paint earliest.' },
    { name: 'UI actions round-trip to the model', maturity: 'standardized', evidence: '@ToAssistant, json-render actions and A2UI events all verified in the arena.' },
    { name: 'Bespoke widgets in a sandbox', maturity: 'standardized', evidence: 'MCP Apps stable; Claude and Gemini ship open-ended UI to consumers.' },
    { name: 'Agents operate generated UI', maturity: 'emerging', evidence: 'UI SDK agent bridge works with data-agent-confirm gates; WebMCP browser support still limited.' },
    { name: 'Intra-turn interaction (feedforward, blanks)', maturity: 'frontier', evidence: 'Research demos and this lab; no shipping product yet.' },
  ],
  stack: [
    { dimension: 'runtime', layer: 'UI runtime', pick: 'React 19 + TypeScript, Vite SPA', why: 'Every generative-UI library studied ships React first. Add a server framework only when SSR or RSC streaming earns its keep.', confidence: 'high' },
    { dimension: 'contract', layer: 'Catalog', pick: 'zod schemas as the single source of truth', why: 'One definition generates the system prompt, validates model output, types the renderer registry, and can be exposed as agent tools.', confidence: 'high' },
    { dimension: 'execution', layer: 'Wire format', pick: 'OpenUI Lang primary, json-render alternate', why: 'Roughly half the tokens and earliest paint, in the vendor benchmark and in this arena. json-render when one spec must also render to email or PDF. Both behind a format adapter.', confidence: 'medium' },
    { dimension: 'safety', layer: 'Escape hatch', pick: 'Sandboxed GeneratedView (iframe + CSP + postMessage)', why: 'For bespoke widgets. Same contract as MCP Apps, so app widgets also ship into Claude, ChatGPT and VS Code.', confidence: 'high' },
    { dimension: 'protocol', layer: 'Transport', pick: 'AG-UI-shaped events in-app, MCP Apps for distribution', why: 'They are complementary. AG-UI streams into the product we control and MCP Apps reaches hosts we do not.', confidence: 'medium' },
    { dimension: 'model', layer: 'Model access', pick: 'Claude, through the Claude Code subscription locally and the API or Agent SDK when shipped', why: 'Local labs drive the logged-in claude CLI (no keys in the repo). Low effort keeps UI latency down.', confidence: 'high' },
    { dimension: 'differentiator', layer: 'Differentiator', pick: 'Intra-turn interaction', why: 'Rendering is converging; the conversation model is not. Feedforward and blanks need streaming partial parsing, cancellable generation and structured slot returns.', confidence: 'bet' },
  ],
  risks: [
    'The benchmark numbers are vendor-published (Thesys makes OpenUI). The arena confirms the direction on one screen, not at scale.',
    'APIs churn. UI SDK is beta, json-render is experimental Labs, A2UI is pre-1.0. Pin exact versions and wrap each behind an adapter.',
    'Dependencies clash. A2UI expects zod 3 while json-render needs zod 4. It works today with peer warnings.',
    'Feedforward makes a model call on every pause in typing. It needs a small fast model, caching and cancellation to be affordable.',
    'Open-ended HTML is a security boundary. Always sandbox without allow-same-origin, with a strict CSP and message-only I/O.',
  ],
  openQuestions: [
    'Can one catalog definition feed OpenUI, json-render and agent tools without drift?',
    'What does a feedforward loop cost per user-hour on a small model, with caching?',
    'Will MCP Apps hosts adopt a shared declarative catalog (native-looking third-party UI)?',
  ],
  experiments: [
    { id: 'arena', title: 'Format Arena', kicker: 'Experiment 1, Declarative formats', question: 'How much does the wire format cost in tokens and time-to-first-paint for the same UI?', status: 'built' },
    { id: 'spectrum', title: 'The spectrum', kicker: 'Experiment 2, Generation styles', question: 'What do you trade moving from static to declarative to open-ended?', status: 'built' },
    { id: 'intra-turn', title: 'Intra-turn interaction', kicker: 'Experiment 3, Interaction model', question: 'What changes when the user can act during the model’s turn?', status: 'built' },
    { id: 'behaviors', title: 'Agent-operable UI', kicker: 'Experiment 4, Agent operability', question: 'Can an agent safely operate the UI a model generated?', status: 'built' },
  ],
}
