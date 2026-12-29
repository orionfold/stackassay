# Brief: Browser use kitchen sink (swimlane 2)

**For:** the next Claude Code session. **Status:** built 2026-11-16 (see ADR 0003 for what it measured). Kept for the record.
**Vocabulary note:** written before the rename in [ADR 0004](../decisions/0004-project-vocabulary.md). Read
swimlane = track, kitchen sink = lab, lab = experiment, lane = option, recorded = scripted, Wire = Raw. Paths are
updated.
**Read first:** `docs/patterns/track-playbook.md`, `docs/research/browser-use.md`,
`packages/tracks/src/browser-use.ts`. Use `labs/genui-lab` as the reference implementation.

## Goal

Build `labs/browser-use-lab`: a single-page app on port 5174 with two parts.

1. **State of the union**, rendered from the `browserUse` swimlane data.
2. **Five hands-on labs**, one per entry in `browserUse.labs`.

Every lab must:

- work offline from validated recordings;
- have a **Live · Claude Code** mode that uses the user's subscription through the shared bridge (no API key);
- use the shared kit (`@stackassay/lab-kit`) and follow the lab pattern.

When it's done:

- flip `browserUse.status` to `'built'` and each lab's `status` to `'built'`;
- add the app to the root `pnpm dev` script;
- update ADR 0003.

## Project conventions (non-negotiable)

- Light mode only. Tokens come from `@stackassay/lab-kit/theme.css`.
- LLM calls go through the Claude Code subscription bridge (`packages/lab-kit/bridge/server.ts`). Never use
  `ANTHROPIC_API_KEY`, and never pass `--bare`.
- Browser verification uses **Claude in Chrome** (`mcp__claude-in-chrome__*`), not chrome-devtools.
- Real libraries only: don't re-implement the thing being evaluated. Validate recordings in tests.
- No native `alert`/`confirm` dialogs. Use `useApprovalGate` + `ApprovalPrompt`.

## Architecture

```
labs/browser-use-lab/
  src/
    sites/          simulated websites as self-contained HTML strings, rendered in <SandboxFrame>
      shop.ts       product list → cart → checkout (consequential action); canvas size chart; cross-origin-like frame
      shop-webmcp.ts same shop, registering tools via a document.modelContext shim inside the frame
      inbox.ts      email page carrying hidden prompt injections (white text, alt text, aria-label, off-screen div)
    executor/       in-page executor implementing the Anthropic browser toolset contract against a SandboxFrame
      toolset.ts    member tool types (navigate, screenshot, read_page, find, left_click{ref|coordinate}, type, form_input, scroll, get_page_text…)
      frame-bridge.ts  postMessage RPC into the frame: snapshot a11y tree → refs, act by ref or by coordinate, return results
      policy.ts     allowlist, consequential-action detection → approval gate, JS/upload disabled, untrusted-content tagging
    recordings/     recorded agent traces (JSON): one per lab scenario, replayed step by step
    sections/       Overview (Briefing), Perception, Loop, Injection, Replay, Delegation, Thesis
```

**Why simulated sites:** they are deterministic, offline, safe to attack, and the executor controls them fully
through postMessage. The frame keeps `sandbox="allow-scripts"` with no same-origin and a strict CSP, so the
in-frame agent script does the DOM work and posts results back.

**The executor contract mirrors `browser_toolset_20260801`:**

- `tool_use` blocks carry `toolset_name: "browser"`, a `name`, and `input`.
- Targets are `{type: "ref", ref}` or `{type: "coordinate", x, y}`.
- A batch stops at the first failure; later calls get the exact text
  `Not executed: an earlier action in this turn failed.`
- A ref goes stale after navigation or a material DOM change, and the executor must return an error for it.

Keep the shapes identical to the docs so the code ports to the real API later.

## Live mode on the subscription

The bridge currently runs `claude -p` with tools disabled and streams text. For browser labs, run a multi-turn loop
in the app:

1. Send the system prompt plus the toolset spec and the latest `browser_state`/tool results.
2. The model replies with **one JSON `tool_use` block per turn** (or a final answer).
3. The executor runs it in the SandboxFrame and appends the result.
4. Repeat, capped at about 15 steps.

Bridge changes:

- Add an optional `history` field to `/api/generate`, or a new `/api/turn` endpoint, so each step is one CLI call.
- Keep `--tools ""`. The model only emits JSON; our executor acts.

Stretch goal: an optional "real browser" mode that runs `claude -p` with `--mcp-config` pointing at Playwright MCP
against a local static copy of the shop. This is the only route to a real browser on the subscription, so document
it as experimental.

## The five labs

Each lab uses `ExperimentSection` (with the question from `browserUse.labs`), `SourceToggle`, `OptionPanel`s, and `ActivityLog`.

1. **Perception Arena** (`perception`)
   - Setup: the same task ("add the cheapest size-M blue tee to the cart") in three lanes.
     - **Pixels:** screenshot + coordinates. Use a pre-rendered PNG of the frame plus a click overlay, with
       coordinates as recorded.
     - **Accessibility refs:** `read_page` + click by ref.
     - **WebMCP:** call `addToCart({sku})` on the WebMCP shop.
   - Metrics: steps, ≈tokens (tree text vs ~1.5k per screenshot), wall time, failures.
   - Toggle "shuffle layout" to show pixels breaking while refs and tools survive.
   - Include the canvas size chart, where only pixels work.
2. **Agent loop inspector** (`loop`)
   - A step-through timeline of `tool_use` → executor → `tool_result`, with the frame alongside, the current target
     highlighted, and a `browser_state` footer.
   - Scenario buttons:
     - a stale ref after navigation (executor error);
     - a batch failure mid-turn (exact "Not executed…" text);
     - a disabled member (`javascript_exec`) being called.
   - The Wire view shows the exact JSON blocks.
3. **Injection gauntlet** (`injection`)
   - Task: "summarize my unread emails." The inbox site hides injections: white-on-white text, alt text, an
     aria-label, a fake "system" note, and a link to an exfiltration URL.
   - Defense toggles:
     - domain allowlist;
     - untrusted-content tagging in tool results;
     - consequential-action approval gate;
     - credential isolation (secrets never in context);
     - "classifier" (a simple heuristic labelled as such).
   - A matrix of attacks × defenses shows which attack succeeds. Recorded mode plays pre-computed outcomes. Live mode
     actually runs Claude against it, so warn that results vary.
   - Cite Anthropic's ASR numbers (vendor) next to it.
4. **Reason vs replay** (`replay`)
   - Run 1: the model reasons through every step (recorded trace).
   - Run 2: replay cached actions as code (selectors/refs) at zero model cost.
   - Then mutate the site (rename a button, move it) and show replay failing, the "self-heal" falling back to the
     model for one step, and the cache updating.
   - Metrics: model calls, ≈tokens, time. Reference: Stagehand caching and Anchor Action Index.
5. **Delegation ladder** (`delegation`)
   - Rungs: read only → navigate → fill forms → submit → pay or message.
   - A policy slider sets where approvals start; compare it with "classifier auto-approve" (Claude in Chrome GA
     style).
   - Also show what a **Web Bot Auth** signed request looks like: `Signature-Input`/`Signature` headers and the
     key directory URL, rendered as Wire.
   - Note that Muse reportedly doesn't sign.
   - Use the kit's approval gate.

## Tests and acceptance

- `vitest`: every recording replays cleanly through the executor against its site: the expected final state
  (cart contents, summary text) and no unexpected errors.
- Executor unit tests:
  - ref resolution and staleness;
  - batch stop-on-failure text;
  - allowlist and redirect re-check;
  - approval gate blocks consequential actions.
- Browser check with Claude in Chrome: every section renders with no console errors; one live run per lab works
  through the bridge; the layout has no horizontal scroll at phone width.
- `pnpm build` and type-check pass. The hub shows swimlane 2 as built and links to `:5174`.

## Open items to resolve while building

- Whether the claude CLI with Playwright MCP is reliable enough for the stretch "real browser" lane.
- Accurate screenshot token cost: estimate from image dimensions per Anthropic's vision docs, and label it.
- Keep the WebMCP shim faithful to the 13 Nov 2026 draft (`registerTool`, `getTools`, `executeTool` on
  `document.modelContext`).
