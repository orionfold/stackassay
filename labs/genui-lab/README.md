# Generative UI lab (track 1)

Built on the lab kit (`@stackassay/lab-kit`); research data lives in `@stackassay/tracks`. See `docs/patterns/track-playbook.md`.

An interactive analysis and demo of generative UI as of November 2026. Every renderer is the real library:
OpenUI Lang, json-render, A2UI and the Vercel UI SDK.

- **Briefing**: findings, the stack layer by layer, approach and transport comparison, benchmark, timeline,
  sources.
- **Experiment 1, Format Arena**: one brief streamed in OpenUI Lang, json-render and A2UI at the same token rate, with token
  count, first paint and UI-action round trips.
- **Experiment 2, Spectrum**: the same intent as static (typed tool part), declarative (catalog) and open-ended
  (sandboxed iframe with a postMessage bridge, the MCP Apps pattern).
- **Experiment 3, Intra-turn**: Feedforward (the plan appears while you type) and Leaving Blanks (fillable slots mid-stream),
  after Bruce Liu's "Beyond Taking Turns".
- **Experiment 4, Agent-operable UI**: UI SDK behaviors, a custom primitive, and an in-page agent using `snapshot`/`act`
  with an approval gate.
- **Recommended stack**: the proposed stack (see `docs/decisions/0002-generative-ui-recommended-stack.md`).

## Run

```sh
pnpm install   # from the repo root (pnpm workspace)
pnpm dev       # this app on :5173 + the model bridge on 127.0.0.1:8787
               # or run `pnpm dev` at the repo root for the hub + all tracks
pnpm test    # validates every recorded sample with each library's own parser
pnpm build
```

Scripted mode works offline. **Live mode uses your Claude Code subscription.** The shared bridge (`packages/lab-kit/bridge/server.ts`) runs
the logged-in `claude` CLI headlessly with tools disabled, so no API key is needed or read. Override the model and
effort with `GENUI_MODEL` and `GENUI_EFFORT` (defaults: `claude-opus-5-5`, `low`). This is for local use only;
anything served to other people must switch to API credentials.

To keep OpenUI's install-time telemetry off, install with `OPENUI_TELEMETRY_DISABLED=1`.
