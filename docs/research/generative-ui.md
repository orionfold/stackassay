# Research: Generative UI (briefing, November 2026)

Compiled 2026-11-16. Interactive version: [`labs/genui-lab`](../../labs/genui-lab). Decision record:
[ADR 0002](../decisions/0002-generative-ui-recommended-stack.md).

## Sources studied

| Source | What it is | Key takeaway |
| --- | --- | --- |
| [UI SDK docs](https://ui-sdk.dev/docs) | Vercel Labs, beta. `@ui-sdk/core` plus React/Vue/Svelte/Solid/WC adapters | Not a renderer. A library of *behaviors* (focus, keys, selection, popups, drag-and-drop) that an agent composes into accessible components. Ships an agent bridge (`snapshot` / `act` / `query`), WebMCP `registerTools`, and `data-agent-confirm` for consequential actions. |
| [OpenUI](https://www.openui.com/) | Thesys, MIT. OpenUI Lang plus renderers | Line-oriented DSL with positional args and forward references. The system prompt is generated from the component library. Vendor benchmark: 1,362 output tokens/screen vs 2,823 (A2UI) and 3,258 (json-render); structural validity 96.9% / 95.6% / 82.8%. |
| [Liu, *Beyond Taking Turns in Human-AI Interaction*](https://escholarship.org/content/qt28d8b7wd/qt28d8b7wd.pdf?v=lg) | UCLA PhD dissertation, Jan 2026 | Turn-taking is an unexamined design constraint. Three alternatives, each built and evaluated: **parallel** communication (Visual Captions), **proactive** participation (Inner Thoughts), **persistent** shared space (Doki). Future work: combine them; make AI intent legible; adjustable autonomy. |
| [Liu on X](https://x.com/liu_xingyu/status/2121015724374397183) | Post, Nov 12 2026 (≈8.4k likes, ≈780k views when captured) | "AI interfaces nowadays are still pretty much turn-based." Introduces intra-turn interaction. |
| [Intra-turn demo](https://demos.liubruce.me/intra-turn/) | Interactive essay | "Chat is still a walkie-talkie." **Feedforward**: show the plan while the user types. **Leaving Blanks**: leave a blank instead of guessing, and keep going. |
| [State of Generative UI 2026](https://www.openui.com/blog/state-of-generative-ui-report) | Vendor report (Thesys) | Transport and generation are separate decisions. Declarative is the production default; open-ended HTML belongs in a sandboxed escape hatch. |
| [A2UI v0.9](https://a2ui.org/specification/v0.9-a2ui/) | Google, Apache-2.0 | JSON messages (`createSurface`, `updateComponents`, `updateDataModel`) against a negotiated catalog; structure is separate from data. v0.9.1 is current, v1.0 is at release-candidate. |
| [MCP Apps, SEP-1865](https://modelcontextprotocol.io/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp) | MCP extension, stable 2026-01-26 | `ui://` HTML resources rendered in sandboxed iframes by Claude, ChatGPT, VS Code and Goose. This is the distribution channel. |

## Findings

1. **Two decisions, not one.** Transport (your app vs. someone else's host) and generation style (static / declarative /
   open-ended) are independent.
2. **Declarative won the middle.** Catalog-constrained specs keep the design system yours and the layout the model's.
   The formats are functionally similar; streaming behavior and token cost are what differ.
3. **Tokens are latency.** On the arena's single screen (≈ chars/4): OpenUI Lang ≈253, json-render ≈431,
   A2UI ≈807 tokens. Live Claude output showed the same ordering (≈349–451 / ≈465 / ≈1,114).
4. **UI is becoming an agent surface.** Components exposed as tools, with confirmation gates (UI SDK, WebMCP).
5. **The frontier is interaction, not rendering.** Feedforward and leaving blanks only work with streamable,
   structured output that the user can act on mid-turn.

## Library notes (verified 2026-11-16)

- `@openuidev/react-lang` 1.1.1 + `@openuidev/react-ui` 0.18.9
  - `<Renderer response library isStreaming onAction>`, `createLibrary`, `defineComponent`, `library.prompt()`.
  - Arguments are positional only.
  - Auto-mounts a dev "Inspect" widget with a deploy upsell. Disable it with
    `globalThis[Symbol.for('openui.devtools.autoMount')] = true`.
  - The install step sends telemetry. Disable it with `OPENUI_TELEMETRY_DISABLED=1`.
- `@json-render/core` + `@json-render/react` 0.23.1
  - `defineCatalog(schema, …)`, `catalog.prompt()`, `createSpecStreamCompiler`, `defineRegistry`, `<Renderer>`
    inside `<JSONUIProvider>`.
  - A line applies only after its newline arrives.
  - The root id can arrive before any elements, so guard against that.
- `@a2ui/react` + `@a2ui/web_core` 0.15.0
  - Import from `/v0_9`: `MessageProcessor`, `basicCatalog`, `<A2uiSurface>`.
  - `web_core` brings zod 3, which causes a type-only clash with zod 4.
- `@ui-sdk/react` 0.1.0-beta.5
  - Per-component entries (`@ui-sdk/react/select`, …), unstyled, styled via `data-*` attributes.
  - `definePrimitive` / `createParts` for custom primitives.
  - `createAgent({ allow })`, where `allow` may return a `Promise<boolean>` for in-page approval UI.
