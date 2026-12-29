# 0002. Generative UI recommended stack

- **Status:** Proposed
- **Date:** 2026-11-16

## Context

First of several research spikes on agent and AI-app trends, run to form a technical recommended stack. This one covers
generative UI: interface an LLM composes at runtime, in chat or in-app, in response to user actions or prompts.
Research notes: [`docs/research/generative-ui.md`](../research/generative-ui.md). Working demo and evidence:
[`labs/genui-lab`](../../labs/genui-lab).

## Options considered

The approaches split along two independent key choices:

1. **Generation style**
   - Static: a typed tool call renders a pre-built component.
   - Declarative: a spec is rendered over a catalog, as in OpenUI Lang, json-render or A2UI.
   - Open-ended: model-written HTML runs in a sandbox.
2. **Transport**
   - AG-UI events stream into an app we control.
   - MCP Apps `ui://` resources render inside hosts we don't control.

## Decision (proposed)

| Layer | Pick | Confidence |
| --- | --- | --- |
| UI runtime | React 19 + TypeScript, Vite SPA (add SSR only when it earns its keep) | high |
| Catalog | zod schemas as the single source of truth: prompt, validation, registry, agent tools | high |
| Wire format | OpenUI Lang primary, json-render alternate, behind a format adapter | medium |
| Escape hatch | Sandboxed iframe GeneratedView (CSP, no same-origin, postMessage), MCP Apps-compatible | high |
| Transport | AG-UI-shaped events in-app; MCP Apps for distribution | medium |
| Behaviors | Headless agent-operable primitives (Vercel UI SDK, beta, still to evaluate) | low |
| Model access | Claude via the Claude Code subscription locally; API or Agent SDK for anything shipped | high |
| Differentiator | Intra-turn interaction: feedforward and leaving blanks | bet |

## Consequences

- The catalog becomes the core asset. Wire formats stay swappable.
- Need to pin exact versions: UI SDK is beta, json-render is experimental, A2UI is pre-1.0.
- A2UI (zod 3) and json-render (zod 4) can coexist only with peer warnings and a type cast.
- Feedforward means a model call on every typing pause. That needs a fast model, caching and cancellation before
  production.
- Before accepting this ADR, compare it against the other trend spikes still to come.
