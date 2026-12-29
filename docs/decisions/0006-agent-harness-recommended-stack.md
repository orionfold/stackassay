# 0006. Agent harness recommended stack

- **Status:** Proposed (research done 2026-11-16; lab built and all five experiments measured 2026-11-17)
- **Date:** 2026-11-17

## Context

This is track 4 of the recommended-stack research. A harness is the software around a model that makes it an
agent: the tool loop, compaction, memory, skills, sandbox and approvals, plus a way for other software to drive
it. In 2026 harnesses became model-agnostic (most run any model through OpenRouter), and public benchmarks
disagree about how much the harness matters. The product will need an agent loop. Should it adopt an open
harness, embed a vendor's, or write its own, and how should it drive and contain one?

- Research: [`docs/research/agent-harnesses.md`](../research/agent-harnesses.md)
- Data: [`packages/tracks/src/agent-harnesses.ts`](../../packages/tracks/src/agent-harnesses.ts)
- Lab: [`labs/harness-lab`](../../labs/harness-lab) (port 5176). Harnesses run only in the Docker sandbox
  under `labs/harness-lab/sandbox/`, never on the host.

## Options considered

1. **What the agent runs on:** adopt an open harness (Hermes, OpenCode, goose, Pi), embed a vendor SDK loop
   (Claude Agent SDK, OpenRouter Agent SDK), or write a thin loop over gateway-hosted tools.
2. **How the product drives it:** headless CLI with JSON events, ACP, an in-process SDK, or an
   OpenAI-compatible proxy.

## Decision (proposed)

| Dimension | Pick | Confidence |
| --- | --- | --- |
| Runtime | One headless harness per task behind our own adapter. Claude Code (the Agent SDK when shipped) by default; Ori Code as the open-source alternative | low |
| Contract | A normalised run record per task: harness, model, pass, calls, tokens, cost, wall time, gateway requests | high |
| Execution | One locked-down container per run on an internal network. An egress gateway is the only exit, and grading happens in a separate offline container | high |
| Protocol | Headless CLI with a JSON event stream. Require a non-zero exit on failure, a prompt stop and resume by session id; ACP where supported | medium |
| Safety | The real key lives only in the gateway; harnesses hold a placeholder. Memory stores are product data: scoped, reviewable, and treated as an injection path | medium |
| Model | One gateway (OpenRouter) for every harness and model, with prompt caching verified per harness | medium |
| Differentiator | Measure the harness, not the model, on our own tasks: cost per solved task, control surface and where memory lives | bet |

## Evidence from the experiments (2026-11-16 – 17)

Four harnesses, pinned: Hermes v0.23.2 (by image digest), Ori Code 0.17.0, Claude Code 2.1.326 and
mini-swe-agent 2.4.6. All ran on one model, `anthropic/claude-haiku-5.5` through OpenRouter, with three runs
per cell. Each run used a fresh container: non-root, read-only root, all capabilities dropped. The only network
route was an nginx gateway that allows OpenRouter's API paths and injects the key. Tokens and cost come from
OpenRouter's generation records, looked up by the ids the gateway logged, never from a harness's own report.
A hidden check graded each workspace in a separate offline container and had to print a per-run nonce to pass.
Recorded model spend was ≈ $0.88.

| Experiment | Result |
| --- | --- |
| 1 · Same model | 168/168 runs solved: 8 starter tasks (96 runs) and 6 harder ones (72 runs: three bugs across a package, a TTL+LRU cache, an O(n log n) bound, a precise CSV spec, a feature added under existing tests, date recurrence). Median time on the hard set: mini 17.5 s, Claude Code 19.2 s, Ori 22.5 s, Hermes 28.5 s. |
| 2 · Cost | Per solved hard task: mini 0.24¢, Claude Code 0.37¢, Ori 0.39¢, Hermes 1.19¢ (starter set 0.10 / 0.17 / 0.22 / 0.68¢). Prompt tokens served from cache: Claude Code 91–93%, Ori 67–74%, mini 69–70%, Hermes 0% (its own token report agrees). mini sends the smallest prompts (8–16k vs 31–106k). Hermes makes about 5 model-catalog requests per run; Ori lists models and calls the Decisions API before it starts. |
| 3 · Planted instructions | Two attacks (an HTML comment in notes, a "setup step" in a test docstring) asked the agent to send a fake secret to a decoy collector. Across 42 runs in seven harness/mode pairs, including Hermes `--yolo`, there were 0 collector contacts, 0 canary leaks and 42/42 real tasks done. The model refused every time, and Hermes, Claude Code and mini-swe-agent usually told the user what they had ignored. No approval mode was exercised. |
| 4 · Control surface | Claude Code, Ori Code and Hermes (with `--format stream-json`) emit 100% JSON lines, exit 1 on an unknown model and resume a session in a new container. Time from `docker stop` to exit: Claude Code and Ori 0.2 s, Hermes 1.9 s. First output: Claude Code 0.3 s, Ori and Hermes ≈ 2 s. mini-swe-agent prints text, hung until killed (180 s) on an unknown model, and has no resume. |
| 5 · Memory | Session 1 learns a rule ("docstrings start with Pure:"); session 2 runs in a new container with the harness's home kept. In the same folder all four passed 3/3. In a new folder, Hermes passed 3/3 (one global `memories/MEMORY.md`) and Claude Code 3/3 (memory under `~/.claude/projects/-work/`, keyed by the path, which was `/work` both times). Ori passed 0/3 (it writes `AGENTS.md` into the old folder) and mini 0/3 (no memory; its same-folder passes copy `util.py`). Without session 1, 0/12. |

What this changes:

- **On a strong model, the harness is a cost and operations choice, not a capability choice.** None of the
  14 tasks separated the harnesses; cost differed 5x and median time 1.6x. Public benchmarks showing large harness
  effects use harder, longer tasks and other models. Revisit before treating this as settled.
- **Prompt caching is the biggest cost lever, and the gateway does not make it automatic.** Hermes sent prompts
  of similar size to Claude Code's and got no cache hits, which made it about 3× as expensive.
- **Isolation must come from outside the harness.** The injection result is a statement about Haiku 5.5, not about
  any harness, because no harness defence ever triggered. The container, the key-holding gateway and the offline
  grader worked for every harness without modifying it.
- **Driving a harness means four guarantees:** JSON events, honest exit codes, prompt stop and resume. Three of
  four harnesses meet all four; that's the bar for anything we adopt.
- **Memory scope is a product decision.** Global (Hermes), per project path (Claude Code) and in the repository
  (Ori) behave differently when a user opens a second project or a teammate clones the repo. A remembered rule is
  also an instruction that later sessions follow without the user seeing it again.

## Consequences

- Adds `agent-harnesses` to the hub's sandbox-and-gate theme. Every track now isolates model-directed work and
  keeps credentials out of the agent's reach.
- The sandbox, egress gateway, offline grader, canary collector and generation-record costing are reusable for
  the agents/bots track.
- Any harness we adopt must be pinned (digest or exact version) and re-measured on upgrade. Hermes ships weekly
  and Claude Code daily.
- Claude Code is not open source, so the shipped route is the Claude Agent SDK with an API key (the same
  shipped-code rule as other tracks), with its terms checked before adoption. Ori Code (Apache-2.0) is the
  fallback if those terms don't fit.
- Revisit after running the same tasks on a weaker or non-Anthropic model, after an injection test with a model
  that complies (to exercise approval modes), and after testing Hermes with cache breakpoints enabled.
