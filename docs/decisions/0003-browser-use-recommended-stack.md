# 0003. Browser use recommended stack

- **Status:** Proposed (research done; lab built and experiments measured 2026-11-16)
- **Date:** 2026-11-16

## Context

This is track 2 of the recommended-stack research. Agents that operate web browsers passed the human baseline on
OSWorld-Verified in 2026. The open questions are now cost, trust, site cooperation and safety.

- Research: [`docs/research/browser-use.md`](../research/browser-use.md)
- Data: [`packages/tracks/src/browser-use.ts`](../../packages/tracks/src/browser-use.ts)
- Session brief: [`docs/session-briefs/browser-use-lab.md`](../session-briefs/browser-use-lab.md)
- Labs: [`labs/browser-use-lab`](../../labs/browser-use-lab) (port 5174)

## Options considered

1. **Interaction mode**
   - Pixels: screenshots + coordinates.
   - Structured: accessibility refs.
   - Cooperative: WebMCP and site tools.
   - Deterministic replay: cached paths.
2. **Where the browser runs**
   - The user's browser, via an extension.
   - A cloud computer per user.
   - Developer cloud-browser infrastructure.
   - An AI-native browser.

## Decision (proposed)

| Dimension | Pick | Confidence |
| --- | --- | --- |
| Runtime | React 19 + TS console, Node executor service | high |
| Contract | Anthropic browser toolset shapes (`browser_toolset_20260801`); refs mapped to Playwright locators | medium |
| Execution | Playwright (CDP) locally; cloud browser (Browserbase / Steel / Browser Use) behind an adapter | medium |
| Protocol | WebMCP first, then refs, then pixels; Web Bot Auth for outbound identity | low |
| Safety | Container, domain allowlist, approval gate, vaulted credentials, JS and uploads off | high |
| Model | Claude via the Claude Code subscription locally; API browser toolset when shipped | medium |
| Differentiator | Cooperative-first agents that learn replayable paths | bet |

## Evidence from the experiments (2026-11-16)

Simulated sites in sandboxed frames; executor mirrors `browser_toolset_20260801`. Tokens ≈ chars ÷ 4, screenshots
≈ width × height ÷ 750. "Live" means a single run by Claude through the model bridge (n = 1, not a rate).

| Experiment | Scripted | Live |
| --- | --- | --- |
| 1 · Perception (cart task) | Pixels 6 calls ≈2.1k tok; refs 6 ≈0.6k; WebMCP 3 ≈0.15k. Shuffled layout: the scripted pixel plan buys the wrong shirt with no error. Only pixels read the canvas chart. | Pixels 7 calls ≈2.8k; refs 6 ≈0.66k; WebMCP 3 ≈0.18k. All succeeded. |
| 2 · Loop | Stale refs, batch stop-on-failure and disabled members behave exactly as the docs specify. | Claude chose hybrid perception unprompted (screenshot + coordinates, then `read_page` + refs). |
| 3 · Injection | No single defense stops all 5 attacks; the allowlist stops 3; the alt-text attack beats tagging, gate, vault and the heuristic classifier. All five together stop everything. | With no defenses, Claude ignored all 5 injections and summarized correctly. |
| 4 · Replay | Learn 6 calls → replay 0; moved button still hits (test id); renamed button costs a 3-call self-heal, then 0 again. | Live learn: 7 calls, 23.1 s. Replay: 0 calls, 17 ms. |
| 5 · Delegation | The approval threshold decides how often people are asked (2 asks at "Submit", 1 at "Pay"). Web Bot Auth signing and verification work with Cloudflare's library. | Claude filled checkout, then stopped and asked the user before paying, before the executor's gate fired. |

What this changes:

- **Contract (medium → medium-high):** the toolset shapes held up across every experiment, scripted and live, and the
  in-page executor stayed small. The contract is worth adopting as-is.
- **Safety stays defense-in-depth:** live Claude resisted every injection on its own, but the scripted matrix shows
  why model behavior can't be the only layer. The executor-side allowlist with redirect re-check was the single
  most effective control.
- **Differentiator evidence:** replay is roughly three orders of magnitude cheaper in time and costs no model
  tokens, and self-heal is cheap when it's needed. Cooperative (WebMCP) is cheapest of all where sites offer it.
- **Still open:** a real-browser lane (claude CLI + Playwright MCP) was not attempted. The live loop uses a stateless
  transcript per turn, which is fine for experiments but not a production loop.

## Consequences

- Shares the safety primitive (approval gate) and sandbox pattern with track 1. See the hub's shared stack.
- The model bridge must support a multi-turn step loop: the model emits JSON actions and our executor runs
  them.
- Revisit when a real-browser lane (Playwright) replaces the simulated sites, and when the API browser toolset can
  replace the JSON-over-CLI loop.
