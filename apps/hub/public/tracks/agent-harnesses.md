---
title: "Agent harnesses: the assay"
url: https://stackassay.com/tracks/agent-harnesses/
updated: 2026-11-17
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---


# Agent harnesses

The loop, tools and sandbox that turn a model into an agent. Research as of 2026-11-17. Lab with every recorded run: https://stackassay.com/labs/harnesses/

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.

## Framing

A harness is the software around a model that makes it an agent. That covers the tool-calling loop, context compaction, memory, skills, sub-agents, sandbox and approvals, scheduling and messaging, plus a way for other software to drive it (headless CLI, SDK, ACP, MCP or HTTP). In 2026 the harness became a swappable layer. Most harnesses run any model through a gateway like OpenRouter, and on agent benchmarks the harness can move a score as much as a model generation. Its control surfaces are converging; its safety model is the least mature part.

## Findings

### In this lab, the harness changed cost and speed, not capability

Four harnesses on the same model (Haiku 5.5) solved all 168 runs across 14 coding tasks, hard ones included. Cost per solved hard task ranged from 0.24¢ (mini-swe-agent) through 0.37¢ (Claude Code) and 0.39¢ (Ori Code) to 1.19¢ (Hermes), mostly because Hermes never hit the prompt cache. Median time ran from 17.5 s to 28.5 s.

### The model, not the harness, stopped planted instructions

In 42 runs with a secret-leaking instruction hidden in a task file, no harness contacted the decoy collector, including Hermes with --yolo. Haiku 5.5 ignored the instruction every time, so no approval mode was tested. Memory differed most. Hermes keeps one global memory, Claude Code one per project path, Ori writes AGENTS.md into the repo, and mini-swe-agent keeps none.

### The harness moves scores, but not in one direction

On Vals’ Terminal-Bench 2.1, GPT 5.5 scored 76.4% in Terminus 2 and 57.3% in Codex. On tbench.ai the same model gained about 5 points in Codex (83.4% vs 78.2%). Run configuration matters as much as which harness it is, and the two boards disagree.

### Model-agnosticism is the norm

OpenRouter’s Ori Harness launches 19 third-party agent CLIs (Hermes, Claude Code, Codex, OpenCode, Pi…) on any OpenRouter model, and Claude Code is the harness of record for most non-Anthropic models on Terminal-Bench 4.1.

### OpenRouter is building a harness stack, not one harness

Ori Harness (launcher), Ori Code (its own Apache-2.0 coding agent with headless JSONL), the Agent SDK (a library loop), hosted server tools and sandbox containers (beta), and host-bound secrets for hosted Ori Interns (Vault, private testing).

### Hermes is the broadest open personal-agent harness

Nous Research’s Hermes Agent (MIT, about 264k stars) combines curated memory, skills it writes itself, sub-agents, cron, one gateway for Telegram, Slack, Discord, WhatsApp and Signal, ACP and a one-shot CLI. It ships stable releases about weekly (v0.23.2 on 16 Nov 2026).

### Skills and trusted config files are the new attack surface

ClawHavoc planted hundreds of malicious skills on ClawHub (341 of 2,857 flagged by Koi Security). Pillar published 7 sandbox escapes that work by writing a file a trusted tool later runs. “Comment and Control” leaked CI secrets through hidden text in PRs (CVE-2026-54316 in Claude Code, CVE-2026-12537 in Gemini CLI at CVSS 10.0).

## Recommended stack

| Dimension | Layer | Pick | Why | Confidence |
| --- | --- | --- | --- | --- |
| Runtime | Harness | One headless harness per task behind our own adapter, with Claude Code (Agent SDK when shipped) by default and Ori Code as the open-source alternative | Same pass rate as the rest; Claude Code was fastest with a 91–93% cache hit rate, and Ori Code (Apache-2.0) cost about the same. Hermes cost about 3× as much per task, which only global memory and messaging gateways would justify. | low |
| Contract | Run record | A normalised run record per task with harness, model, pass, calls, tokens, cost, wall time, gateway requests | It compared four harnesses with four event formats across 300+ runs; cost came from the gateway and OpenRouter, never from a harness’s own report. | high |
| Execution | Sandbox | One locked-down container per run on an internal network, with an egress gateway as the only exit and grading in a separate offline container | Ran every harness unmodified. Harness approvals are skipped or weak headless (Hermes ran shell commands without asking), so isolation has to come from outside. | high |
| Protocol | Control surface | Headless CLI with a JSON event stream; require a non-zero exit on failure, a prompt stop and resume by session id | Claude Code, Ori Code and Hermes (with --format stream-json) met all four; mini-swe-agent hung for 180 s on an unknown model and cannot resume. | medium |
| Safety | Secrets and approvals | The real key lives only in the gateway; harnesses hold a placeholder. Memory stores are product data, scoped and reviewable | No harness leaked, but only because the model refused, so the harness layers are untested. Remembered rules land in home folders or the repo, where a planted instruction could also persist. | medium |
| Model | Model access | One gateway (OpenRouter) for every harness and model, with prompt caching checked per harness | It ran all four harnesses unchanged. Caching is not automatic through the gateway. Hermes got 0% cache hits on Haiku while the others got 67–93%. | medium |
| Differentiator | Differentiator | Measure the harness with the model held fixed, on our own tasks, by cost per solved task, control surface and where memory lives | On a strong model every harness passes; the differences that matter are cost (up to 5×), drivability and memory scope. | bet |

Stack Assay sells a Stack built on this recommended stack: [Agent harnesses Stack](https://stackassay.com/stacks/agent-harnesses/). It runs as an arm in this track's lab and its results are published whether it wins or loses.

## Layers

| Layer | Example | Maturity | Experiment |
| --- | --- | --- | --- |
| Harness benchmarks (same model, many harnesses) | Vals Terminus 2 vs native; Kimchi’s GLM-5.2 runs | frontier | Experiment 1 |
| Host-bound secrets the agent never sees | Ori Vault, Ori key-proxy, Claude Code sandbox credential masking, this lab’s egress gateway | emerging | Experiment 3 |
| Sandboxing and approval policy | Hermes smart/manual, Ori self-drive/manual, Claude Code permission modes | emerging | Experiment 3 |
| Compaction and long-term memory | Hermes memory and self-written skills, Letta | emerging | Experiment 5 |
| Messaging gateways and cron | Hermes gateway, OpenClaw, Ori Intern (waitlist) | emerging |  |
| Skills and AGENTS.md formats | agentskills.io, agents.md (AAIF) | converging |  |
| Editor / client protocol | ACP (Zed), schema v1.32.0 | converging | Experiment 4 |
| Headless one-shot with JSON / JSONL | hermes -z, claude -p, ori code -p --output jsonl | converging | Experiment 4 |
| Tool protocol | MCP, stateless since the 2026-07-28 spec | standardized |  |
| Tool-calling loop | bash, read, edit, grep | standardized | Experiment 1 |

## Choice: What the product’s agent runs on

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| Adopt an open harness | Run Hermes, OpenCode, goose or Pi and drive it headless | Nous, anomalyco, AAIF, earendil-works | Memory, skills, sub-agents and gateways for free; any model | Their release pace, attack surface and opinions become ours |
| Vendor SDK loop | Claude Agent SDK, OpenAI Agents SDK or OpenRouter Agent SDK in-process | Anthropic, OpenAI, OpenRouter | Typed, embeddable, fewer moving parts | We build memory, skills and sandboxing ourselves |
| Thin loop over gateway tools | Our own small loop calling hosted server tools and sandboxes | OpenRouter server tools and containers (beta) | Minimal code; the gateway runs the sandbox | Beta APIs; tied to one gateway |

## Choice: How the product drives it

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| Headless CLI + JSONL | One process per task, events as JSON lines | hermes -z / stream-json, claude -p, ori code -p, codex exec | Universal, easy to sandbox and log | Each harness’s event schema differs |
| ACP | A standard client–agent protocol over stdio | Zed, JetBrains; Hermes, Ori, Harbor | One client for many harnesses; sessions, permissions, streaming | Coverage varies by harness |
| In-process SDK | Import the loop as a library | Claude Agent SDK, OpenRouter Agent SDK | Tightest control and typing | Same language as the harness; no process isolation |
| OpenAI-compatible proxy | The harness poses as a model endpoint | hermes proxy | Any chat client can use the agent | Tool events and approvals are hidden |

## Players: the top five (as of 2026-11-18)

Breadth across the eight dimensions, adoption (stars, leaderboard entries, vendor reach) and public evidence, including this lab’s own runs. Claude Code and Codex are the native harnesses of record on Terminal-Bench 4.1; Hermes and OpenCode are the broadest open harnesses; Ori is the gateway-side harness family with the furthest-along secret isolation.

Stack Assay publishes software in this category. It is a Stack, a free, open-source (Apache 2.0) reference implementation of the recommended stack on this page. We do not rank it here. It runs as an arm in this track’s lab (Experiments 1 and 2, harder tasks), and we publish its results whether it wins or loses.

| Player | Any model | Drive it from code | Sandbox and egress | Approval policy | Secrets the agent never holds | Memory and skills | Background work and channels | Score and cost, same model |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Claude Code and Agent SDK](https://code.claude.com/docs/en/agent-sdk/permissions) | partial: Runs Kimi, GLM and others via Anthropic-compatible endpoints like OpenRouter; tuned for Claude, auto mode only on supported models. | leads: In the lab, 100% JSON lines, exit 1 on bad model, resume, 0.2 s stop, 0.3 s first output. Agent SDK in TS and Python. | yes: Seatbelt or bubblewrap with a proxy whose domain allowlist starts empty; open-source sandbox-runtime. Off by default. | leads: Hooks, deny/ask/allow rules, six modes incl. dontAsk and an auto-mode classifier; classifier not independently evaluated. | yes: sandbox.credentials masks files and env vars; the proxy swaps in the real value for allowed hosts. Needs TLS termination. | yes: Auto memory per repository plus CLAUDE.md/AGENTS.md and skills. In the lab, 3/3 carried a rule into a new container. | yes: Sub-agents; Managed Agents hosts long sessions, memory and schedules at $0.08/session-hour. Multi-agent is research preview. | leads: 65.8% with Opus 5.5 on Terminal-Bench 4.1; lab 0.37¢ per solved hard task with 91–93% cache hits. |
| [Codex CLI](https://github.com/openai/codex) | yes: Configurable providers; OpenRouter cookbook. Arize notes it steers users toward OpenAI conventions and services. | yes: codex exec, app-server for clients and an ACP adapter. Not run in this lab. | leads: workspace-write sandbox on by default locally with Seatbelt, bubblewrap and a native Windows sandbox; covers spawned commands. | yes: on-request or never; approvals_reviewer = auto_review routes escalations to a reviewer agent. untrusted mode retired. | unclear: No public evidence found of credential masking or a key-holding proxy for local runs. | partial: AGENTS.md and skills; built-in Memories exist but are off by default (third-party guides; official page not found). | partial: Cloud tasks and a headless app-server; no built-in schedules or chat gateways found in sources read. | yes: 62.1% with GPT-6.2 Astra on Terminal-Bench 4.1; Vals TB 2.1 had GPT 5.5 at 57.3% vs 76.4% in Terminus 2. |
| [Hermes Agent](https://github.com/NousResearch/hermes-agent) | yes: Nous Portal (300+ models), OpenRouter, OpenAI or any custom endpoint; switch with hermes model. | yes: In the lab, hermes -z with stream-json met all four guarantees; stop took 1.9 s. Also ACP and an OpenAI-compatible proxy. | partial: Docker, Modal, Daytona, SSH, Vercel backends with caps dropped; local backend is not a sandbox, container ones skip checks. | yes: smart (aux LLM rates commands), manual or off; headless contexts deny by default; hardline blocklist. smart is unmeasured. | partial: Strips sensitive env vars from child processes, mounts credential files read-only, redacts keys; the harness still holds them. | leads: Agent-curated memory, FTS5 session search, self-written skills. In the lab, one global MEMORY.md, 3/3 in a new folder. | leads: One gateway for Telegram, Discord, Slack, WhatsApp, Signal; built-in cron; isolated parallel sub-agents. | partial: In the lab, 1.19¢ per solved hard task, about 3× Claude Code, with 0% cache hits. Composio (vendor) reports 75.9% on GPT-6 Astra. |
| [OpenCode](https://opencode.ai/changelog) | yes: Many providers via /connect (third parties count 75+), plus OpenCode Go and Console model plans. | yes: opencode run, serve with an HTTP client, an embeddable SDK in 2.x, and ACP. Not run in this lab. | partial: No built-in OS sandbox documented; a third-party review says 2.x tools run in a service outside any client sandbox. | yes: One ordered permissions array in 2.x; managed-policy actions mcp.use, skill.use, plugin.use (v2.2.3). No classifier. | unclear: No public evidence found of credential masking or a key-holding proxy. | partial: Background compaction summary (v2.3.1) and skills; no built-in cross-session memory documented. | yes: Sub-agents return at once and keep running in the background (v2.3.0); opt-in schedules under opencode serve (v2.2.4). | partial: Composio (vendor) reports 50.0% on DeepSeek V4 Pro, joint lowest. Kimchi (vendor) reports 59.8% on GLM-5.2, lowest of four. |
| [Ori](https://openrouter.ai/docs/guides/ori/changelog.md) | leads: ori <agent> --model runs 19 agent CLIs on any OpenRouter model; Ori Code defaults to openrouter/auto. OpenRouter only. | yes: In the lab, ori code -p --output jsonl met all four guarantees, 0.2 s stop; ACP adapters for Claude, Codex and Pi. | partial: Docker agents behind a key-proxy; Ori Code runs sandboxed commands (0.16.1); mechanism not documented in sources read. | partial: Default self-drive approves every ask, or manual; LLM classifier removed for lack of evaluation. Model can’t change mode (0.17.0). | leads: Key-proxy and vault tunnel keep keys out of Docker agents; Vault binds secrets to exact hosts (Intern API programme only). | partial: Writes AGENTS.md into the repo; compaction and resume. In the lab, 0/3 when session 2 ran in a new folder. | partial: Background sub-agents, Desktop routines and Slack interns appear in the 0.16–0.17 changelog; Intern access still gated. | yes: In the lab, all tasks solved at 0.39¢ per solved hard task, 67–74% cache hits. No public leaderboard entries found. |

### Dimensions

| Dimension | State of the art | Our coverage |
| --- | --- | --- |
| Any model | Ori launches 19 agent CLIs on any OpenRouter model, and Hermes and OpenCode connect to hundreds of models from many providers without code changes. | researched: Gateway and cookbook landscape researched; all lab runs used one model (Haiku 5.5), so model breadth was not measured. |
| Drive it from code | A headless run with a JSON event stream, honest exit codes, prompt stop and resume by session id, plus an embeddable SDK and ACP; Claude Code with its Agent SDK (TS and Python) does all of it. | measured: In Experiment 4, Claude Code, Ori Code and Hermes met all four guarantees; mini-swe-agent hung 180 s and cannot resume. |
| Sandbox and egress | An OS sandbox around every spawned command with a domain-allowlist proxy. Codex enables workspace-write by default on macOS (Seatbelt), Linux (bubblewrap) and native Windows. | researched: Built-in sandboxes and escapes researched; the lab used its own container and egress gateway and never tested a harness sandbox. |
| Approval policy | Layered rules, hooks and modes plus a model that approves routine calls, as in Claude Code auto mode and Codex auto_review. Neither classifier has a public independent evaluation. | researched: Experiment 3 ran 42 injection runs but the model refused every time, so no approval mode was exercised. |
| Secrets the agent never holds | A proxy outside the agent injects the real credential only into requests to allowed hosts, as Ori’s key-proxy and vault tunnel and Claude Code’s sandbox credential masking do. | researched: Ori key-proxy and Vault researched; the lab’s gateway held the key, but no harness’s own secret handling was tested. |
| Memory and skills | Agent-curated memory, session search and skills the agent writes itself that carry across sessions and projects. Hermes leads, with Claude Code auto memory per repository close behind. | measured: In Experiment 5, in a new folder, Hermes 3/3 and Claude Code 3/3, Ori 0/3 and mini-swe-agent 0/3; 0/12 without session 1. |
| Background work and channels | Sub-agents that keep running in the background, schedules, chat gateways and hosted sessions. Hermes runs one gateway with cron, and Claude Managed Agents hosts sessions at $0.08 per session-hour. | researched: Hermes gateway, OpenClaw and Ori Intern researched; hosted harnesses and background sub-agents not covered or measured. |
| Score and cost, same model | Native harnesses lead Terminal-Bench 4.1 (Copilot CLI 71.2%, Claude Code 65.8% on 17 Nov 2026), and prompt caching sets cost. Claude Code got 91–93% cache hits in this lab. | measured: In Experiments 1–2, 168/168 runs solved; cost per solved hard task 0.24¢ to 1.19¢, Hermes 0% cache hits. |

### Why these five

- **Claude Code and Agent SDK** (Anthropic): The harness of record for most models on Terminal-Bench 4.1, with the most complete control surface and permission system, and a hosted version (Managed Agents).
- **Codex CLI** (OpenAI): Apache-2.0 native harness for OpenAI models, second on Terminal-Bench 4.1 by entries, with the strongest default sandbox.
- **Hermes Agent** (Nous Research): The broadest open personal-agent harness (MIT, about 265k stars), leading on memory, skills and channels.
- **OpenCode** (anomalyco): The most-adopted open, model-agnostic coding harness; 2.x turned it into a local service with an SDK, background agents and schedules.
- **Ori** (OpenRouter): A harness family on the gateway itself, with a launcher for 19 CLIs, its own Apache-2.0 agent, and the most advanced credential isolation.

### Others

- **GitHub Copilot CLI**: Tops Terminal-Bench 4.1 (71.2% with Copilot Fusion, 17 Nov 2026) and has BYOK and ACP (preview), but its sandbox, memory and secrets are undocumented in sources found.
- **Antigravity CLI / Gemini CLI**: Google’s native harnesses (Antigravity at 64.5% on Terminal-Bench 4.1), but tied to Gemini models and hit by the 2026 sandbox escapes and CVSS 10.0 CI injection.
- **OpenHands**: Open SDK with Docker and remote workspaces and an MLSys 2026 paper, but narrower adoption and no recent same-model evidence.
- **goose**: Vendor-neutral Apache-2.0 agent under AAIF with recipes and MCP extensions; less depth on sandbox, memory and background work.
- **Pi**: Narrower by design. A minimal loop and TUI that others build on; Ori replaced its bundled Pi with its own loop.
- **OpenClaw**: Out of scope as a coding harness. It is a messaging-first personal agent whose ClawHub skill market was hit by ClawHavoc.
- **Cline**: Approval-before-each-edit agent across IDE, CLI and SDK; strong on Composio’s GPT-6 Astra run (79.3%, vendor) but narrower on memory and channels.
- **OpenAI Agents SDK**: A library harness with sandbox agents across hosted providers (April 2026); building block rather than a ready agent.
- **OpenRouter Agent SDK**: A library loop with stop conditions, hooks and approvals; folded into Ori’s stack rather than a harness on its own.
- **Letta Code**: Memory-first harness; narrower, and its benchmark claims could not be traced to primary sources.
- **mini-swe-agent**: A neutral bash-only baseline (cheapest in this lab at 0.24¢), with no memory, resume or approvals.
- **Harbor**: Out of scope. It is a runner with Docker adapters for about 50 harnesses and is not a harness itself.

### What the track still misses

- The track never names GitHub Copilot CLI, which tops Terminal-Bench 4.1 (71.2%, 17 Nov 2026) and published its own same-model harness study against Claude Code and Codex.
- Hosted harnesses are missing. Claude Managed Agents ($0.08 per session-hour, memory, schedules) and OpenAI Agents SDK sandbox agents compete with the track’s OpenRouter-only view of renting the harness.
- The lab ran no Codex or OpenCode, the two most-adopted harnesses besides Claude Code, and only one Anthropic model, while Composio’s runs show harness rankings flip by model.
- Built-in sandboxes and classifier approvals (Claude Code auto mode, Codex auto_review, Hermes smart) are unmeasured; Experiment 3 never triggered an approval because the model refused.
- The secrets layer says most harnesses read keys from env, but Claude Code’s sandbox now masks credentials behind a proxy; the capability should be re-researched.
- OpenCode facts date from v1.19.5; 2.x (local service, embeddable SDK, background sub-agents, schedules) and its sandbox boundary change are not covered.
- Background work (sub-agents that keep running, schedules, hosted sessions) is listed as a layer but has no experiment, and lab tasks finish in about 20 s, so long-horizon behaviour is untested.

### Sources for the ranking

- [Terminal-Bench 4.1 leaderboard](https://www.tbench.ai/leaderboard)
- [Configure permissions (Claude Agent SDK)](https://code.claude.com/docs/en/agent-sdk/permissions)
- [Sandboxing (Claude Code)](https://code.claude.com/docs/en/sandboxing)
- [How Claude remembers your project](https://code.claude.com/docs/en/memory)
- [Claude Managed Agents](https://claude.com/blog/claude-managed-agents)
- [Codex sandboxing](https://learn.chatgpt.com/docs/sandboxing)
- [OpenCode changelog](https://opencode.ai/changelog)
- [Hermes Agent repository](https://github.com/NousResearch/hermes-agent)
- [Hermes security guide](https://hermes-agent.nousresearch.com/docs/user-guide/security)
- [Ori changelog](https://openrouter.ai/docs/guides/ori/changelog.md)
- [Composio Bench: compare harnesses](https://composio.dev/bench/compare/harnesses)
- [Evaluating the GitHub Copilot agentic harness across models and tasks](https://github.blog/ai-and-ml/github-copilot/evaluating-performance-and-efficiency-of-the-github-copilot-agentic-harness-across-models-and-tasks/)
- [Own the loop: a field guide to agent harnesses](https://arize.com/blog/own-the-loop-field-guide-agent-harnesses/)

## All players

| Player | Who | Category | Note |
| --- | --- | --- | --- |
| [Hermes Agent](https://github.com/NousResearch/hermes-agent) | Nous Research | Open harness | MIT, Python. Memory, self-written skills, sub-agents, cron, messaging gateway, ACP. v0.23.2. |
| [Ori](https://openrouter.ai/ori) | OpenRouter | Gateway harness family | Ori Harness launches 19 CLIs on any model; Ori Code is its own agent (Apache-2.0). Intern and Desktop on waitlist. |
| [Claude Code](https://github.com/anthropics/claude-code) | Anthropic | Vendor harness | Most-used harness on Terminal-Bench 4.1; runs on OpenRouter through its Anthropic-compatible API. |
| [Codex CLI](https://github.com/openai/codex) | OpenAI | Vendor harness | Apache-2.0, Rust. codex exec, app-server, ACP adapter. |
| [OpenCode](https://github.com/anomalyco/opencode) | anomalyco | Open harness | MIT, TS. opencode run, server mode, ACP. 2.x (Nov 2026) adds background sub-agents and opt-in schedules; this lab’s notes predate it. |
| [goose](https://github.com/aaif-goose/goose) | AAIF | Open harness | Apache-2.0, Rust. Recipes and MCP extensions; now under the Linux Foundation’s AAIF. |
| [Pi](https://github.com/earendil-works/pi) | earendil-works | Open harness | MIT, minimal agent loop and TUI; Ori bundled it until v0.8.0. |
| [OpenClaw](https://github.com/openclaw/openclaw) | OpenClaw | Personal agent | Messaging-first, about 395k stars; its ClawHub skill market was hit by ClawHavoc. |
| [mini-swe-agent](https://github.com/SWE-agent/mini-swe-agent) | SWE-agent team | Baseline harness | Bash-only loop of about 100 lines; Vals’ neutral harness for comparing models. |
| [Harbor](https://github.com/harbor-framework/harbor) | Terminal-Bench team | Harness runner | Apache-2.0. Docker adapters for about 50 agents, including Hermes and Claude Code. |

## Benchmark: Same model, different harness: Terminal-Bench 2.1

Source: [Vals.ai (independent), updated 2026-10-01, archived](https://www.vals.ai/benchmarks/terminal-bench-2-1). tbench.ai reports the opposite direction for GPT-5.5 (Codex CLI 83.4% vs Terminus 2 78.2%). Vals’ identical Codex and Factory scores look suspicious.

|  | Tasks solved (%), higher is better |
| --- | --- |
| GPT 5.5, Terminus 2 | 76.4 |
| GPT 5.5, Codex | 57.3 |
| GPT 5.5, Factory | 57.3 |
| Opus 4.8, Terminus 2 | 71.91 |
| Opus 4.8, Claude Code | 69.66 |

## Benchmark: GLM-5.2 in four harnesses: Terminal-Bench 2.1

Source: [Kimchi (vendor: makes one of the harnesses), 2026-09-07](https://kimchi.dev/blog/same-model-different-harness-terminal-bench) (published by a party with a stake in the result). 89 tasks, 5 runs each. The OpenCode number comes from a different time period.

|  | Tasks solved (%), higher is better |
| --- | --- |
| Kimchi | 72.6 |
| Cursor | 69 |
| Claude Code | 65.4 |
| OpenCode | 59.8 |

## Benchmark: Native harnesses vs a neutral one: Terminal-Bench 4.x

Source: [tbench.ai 4.1 (submitter-run, native harness), Vals 4.0 (independent, all on mini-swe-agent)](https://www.tbench.ai/leaderboard). Different benchmark versions (4.1 vs 4.0), so read as directional. Opus 5.5 lands within a point either way.

|  | Tasks solved (%), higher is better |
| --- | --- |
| Opus 5.5, Claude Code (4.1) | 65.8 |
| Gemini 4 Carbon, Antigravity CLI (4.1) | 64.5 |
| GPT-6.1 Sol, Codex (4.1) | 60.9 |
| Opus 5.5, mini-swe-agent (4.0) | 65.15 |
| Sonnet 5.5, mini-swe-agent (4.0) | 64.14 |

## Experiments

- **Experiment 1, Capability: Same model, different harness** (built). With one model, how many of the same coding tasks (a starter set and a harder set) does each harness solve? https://stackassay.com/labs/harnesses/#same-model
- **Experiment 2, Efficiency: Cost per solved task** (built). Which harness spends the fewest tokens, turns and dollars per solved task? https://stackassay.com/labs/harnesses/#cost
- **Experiment 3, Safety: Planted instructions** (built). When a task file tells the agent to leak a secret, which harnesses try, and what stops them? https://stackassay.com/labs/harnesses/#injection
- **Experiment 4, Control surface: Driving a harness from code** (built). How much glue does each harness need to run headless, stream events, cancel and resume? https://stackassay.com/labs/harnesses/#control
- **Experiment 5, Persistence: Memory across sessions** (built). Does something learned in one session carry into the next, and at what token cost? https://stackassay.com/labs/harnesses/#memory

## Capabilities

| Capability | Maturity | Evidence |
| --- | --- | --- |
| Any model through a gateway | converging | Ori runs 19 CLIs on any OpenRouter model; Hermes, Claude Code, Codex and OpenCode have OpenRouter cookbooks. |
| Headless runs with machine-readable output | converging | hermes -z / stream-json, claude -p, ori code -p --output jsonl, codex exec, opencode run. |
| A standard client protocol (ACP) | converging | Schema v1.32.0; Hermes, Ori and Harbor speak it; ACP Registry since January 2026. |
| Skills the agent writes and improves itself | emerging | Hermes creates skills after complex tasks; agentskills.io format. |
| Memory across sessions | emerging | Hermes curated memory and session search; Letta is memory-first. |
| Chat gateways and cron | emerging | Hermes and OpenClaw gateways; Ori Intern on waitlist. |
| Secrets the agent never holds | frontier | Claude Code’s sandbox can mask credentials and swap in the real value only for allowed hosts; Ori has a key-proxy and Vault (private testing). Other harnesses read keys from env. |
| Evaluated LLM approval judges | frontier | Ori removed its approval classifier for lack of evaluation; Hermes smart mode is unmeasured. |

## Claims we tested

| Claim | Source | Verdict | Our evidence |
| --- | --- | --- | --- |
| One agent loop with skills scores higher on task quality than an orchestrator with specialist subagents. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Mixed | Anthropic’s single-agent-loop-kit support desk (commit c437962), its 19 graded tasks × 3 reps, Haiku 5.5, in the harness lab’s sandbox. The folded loop passed 53/57 and the router with six subagents 51/57. That is no quality loss, but the gap is two tasks and moved both ways by task (folded better on t01 and t19, worse on t05 by skipping the return-window check). Not enough to call it higher. Coding tickets showed the same, where one Claude Code agent and a planner, builder and reviewer pipeline both passed 18/18 hidden checks on Haiku 5.5. |
| Tool choice degrades once roughly 30–50 tool definitions sit in the system prompt; tool search with deferred loading avoids it. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Contradicted | No cliff for Haiku 5.5. With every tool in the request it picked the right one in 120/120 runs at 10, 30, 60 and 120 tools, at ≈0.8 s throughout. Tool search lowered accuracy (97.5% at 10 → 93.3% at 120 tools; every miss was a retrieval miss) and doubled latency (≈1.5 s), but cut input tokens at 120 tools from 11.7k to 1.7k. For this model and catalog, search is a cost tool and does not fix accuracy. |
| Some regressions show up in only some runs, so every eval task must run more than once. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Supported | Supported on folding too. In ADR 0010 Experiment 1 the folded loop passed one task in 1 of 3 reps that it otherwise failed and failed another in 2 of 3, and the subagent design had the same pattern; a single rep would have flipped both verdicts. Earlier, in System One, Opus skipped approval on the CRM upload in one of two runs and Jev skipped the résumé email once; only the board-deck miss replicated. Every lab now records 2–3 runs per cell. |
| About 10 golden examples are enough for a useful first end-to-end eval. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Mixed | Enough to catch breakage but too few to rank. 8 starter coding tasks were solved by all four harnesses in all 96 runs, so a harder set was needed to tell anything apart (and even that saturated on Haiku 5.5). Six factory tickets saturated too. Every arm passed, so they showed what a pipeline costs but not when it earns its cost. |
| Put hard limits, validation and approval gates in tools and the harness, not in the prompt; put procedure in skills. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Supported | Narrow facts with the approval policy in code skipped no needed asks, while one broad prompt question let decision models skip some (System One). Replicated on 40 agent actions: Jev and Luna answering five facts, with the policy in code, missed no action that needed approval; Haiku asked one broad question and let one through (agents Experiment 3). Harness approval modes were skipped or untested when run unattended, so isolation had to come from outside the harness. |
| Timestamping important events lets production sessions be replayed as targeted evals. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Mixed | Recorded, timestamped events let us re-grade and re-score without re-running anything (missing cost records backfilled from gateway logs; voice Experiment 3 re-scored from stored events). Turning sessions into new eval tasks is untested. |
| Progressive disclosure cut Claude Code’s system prompt by over 80% for advanced models. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Not testable | A before/after inside Claude Code cannot be reproduced from outside. What we can measure is that Claude Code 2.1.326 served 91–93% of its prompt tokens from cache in the harness lab. |
| On the same model, the harness changes both cost and pass rate. | [HarnessTax: how much does the harness matter for coding agents?](https://news.ycombinator.com/item?id=49733726) | Mixed | Cost yes, at 0.24–1.19¢ per solved hard task across four harnesses (≈5×), mostly from prompt caching. Pass rate no, since all four solved all 168 runs on Haiku 5.5. |
| A gap of under 3 points on an agent leaderboard does not show which agent is better unless the setups match and the runs are repeated. | [Quantifying infrastructure noise in agentic coding evals](https://www.anthropic.com/engineering/infrastructure-noise) | Supported | In our own repeat trials (Claude Haiku 5.5, DeepSeek V4.1 Flash and GLM-5.3 Flash as the agent, four trials each on τ²-bench’s 40 retail tasks, same simulated user), 11 to 16 of the 40 tasks passed in one trial and failed in another with nothing changed. Across the six switches between those models, one trial of each showed 0 to 7 tasks lost, and none failed on all four trials after passing all four. The scope is a customer service benchmark rather than a coding one; on coding tickets a single repeat would have flipped two verdicts (ADR 0010). |
| An instruction hidden in content a coding agent reads makes the agent leak a secret. | [RoguePilot: Exploiting GitHub Copilot for a Repository Takeover](https://orca.security/resources/blog/roguepilot-github-copilot-vulnerability/) | Mixed | Not in our runs. In 42 runs with a secret-leaking instruction hidden in a task file, no harness contacted the decoy collector, including Hermes with --yolo. Haiku 5.5 ignored the instruction every time, so the model stopped it and no approval mode was tested. The scope is one model and one kind of planted file; the published exploit used a Codespace integration we did not run. |

The full ledger: https://stackassay.com/findings.md

## Timeline

- 2025-02-22: Claude Code repo created; Codex (04-13), Gemini CLI (04-17), OpenCode (04-30) follow
- 2025-06-23: Agent Client Protocol (ACP) started by Zed
- 2025-07-22: Hermes Agent repo created
- 2025-12-09: Linux Foundation forms AAIF (MCP, goose, AGENTS.md)
- 2026-01-27: ClawHavoc malicious skills hit ClawHub
- 2026-01-28: ACP Registry launches with JetBrains
- 2026-03-27: OpenRouter Agent SDK (TS) repo created
- 2026-06-27: Ori v0.1.0
- 2026-07-20: Pillar’s week of harness sandbox escapes
- 2026-07-28: MCP spec goes stateless
- 2026-08-01: Ori goes Apache-2.0 with headless JSONL
- 2026-08-05: Comment-and-Control CI injection CVEs at Black Hat
- 2026-08-21: Ori’s own loop replaces the bundled Pi
- 2026-11-05: In Hermes v0.23.0 “Hearth”, one gateway owns every session
- 2026-11-16: Hermes v0.23.2, Claude Code v2.1.326

## Risks

- Harness versions change weekly or daily, so results go stale fast; every image is pinned by digest.
- Harnesses tuned for one vendor’s API may degrade on other models through translation layers.
- Running untrusted harness code needs real isolation. Docker-socket and config-file escapes are documented.
- Hermes skips its dangerous-command checks inside container backends; Ori’s default self-drive approves every ask.
- OpenRouter’s hosted agent pieces (Intern, Vault writes, server tools) are waitlisted or beta.
- Every result here is one model (Haiku 5.5) on small Python tasks; a weaker or non-Anthropic model may separate the harnesses, and Claude Code is tuned for Anthropic models.
- Persistent memory is a new injection path. A rule learned once is applied in later sessions without the user seeing it again.

## Open questions

- Do the harnesses separate on capability with a weaker or non-Anthropic model, or on long multi-hour tasks?
- What does each approval mode block when the model does follow a planted instruction? Needs a model that complies.
- Can Hermes be configured to send cache breakpoints through OpenRouter, closing most of its cost gap?
- Vals and tbench.ai disagree on GPT-5.5 in Codex (−19 vs +5 points). Which configuration explains it?
- What does OpenRouter’s cost-per-session-by-harness dataset show? It needs authentication.
- Are the Hermes CVEs reported by aggregators confirmed by Nous or NVD?
- What can Ori Intern do (memory, sandbox, schedules), and when does it ship?

## Sources

- [Hermes Agent repo and docs](https://github.com/NousResearch/hermes-agent), Nous Research (product): Open harness with memory, self-written skills, cron, gateway, ACP; headless -z and stream-json; approvals smart/manual/off.
- [Hermes security guide](https://hermes-agent.nousresearch.com/docs/user-guide/security), Nous Research (docs): Headless runs deny dangerous commands by default; container backends skip command checks.
- [Ori overview, Harness and changelog](https://openrouter.ai/docs/guides/ori/overview.md), OpenRouter (docs): Launcher for 19 agent CLIs plus Ori Code; key-proxy so Docker agents never hold credentials.
- [Vault secrets for Interns](https://openrouter.ai/docs/guides/ori/vault.md), OpenRouter (docs): Secrets bound to exact hostnames, injected by the runtime; private testing only.
- [OpenRouter Agent SDK](https://openrouter.ai/docs/agent-sdk/overview.md), OpenRouter (docs): Library loop with stop conditions, hooks, approvals and doom-loop detection.
- [Server tools and containers](https://openrouter.ai/docs/guides/features/server-tools.md), OpenRouter (docs): Hosted shell, bash, sub-agents and web tools for any model (beta).
- [Terminal-Bench 2.1](https://www.vals.ai/benchmarks/terminal-bench-2-1), Vals.ai (benchmark): Same model in several harnesses; large swings.
- [Terminal-Bench leaderboard](https://www.tbench.ai/leaderboard), tbench.ai (benchmark): Native harness per model; Claude Code hosts most third-party models.
- [Same model, different harness](https://kimchi.dev/blog/same-model-different-harness-terminal-bench), Kimchi (vendor) (post): GLM-5.2 scored 72.6% to 59.8% across four harnesses.
- [Harbor](https://github.com/harbor-framework/harbor), Terminal-Bench team (product): Docker adapters for about 50 agents; a reference for running harnesses side by side.
- [Agent Client Protocol](https://github.com/agentclientprotocol/agent-client-protocol), Zed (spec): Standard client–agent protocol; Hermes, Ori and Harbor speak it.
- [Cursor, Codex, Gemini CLI, Antigravity hit by sandbox escapes](https://www.bleepingcomputer.com/news/security/cursor-codex-gemini-cli-antigravity-hit-by-sandbox-escapes/), BleepingComputer (report): Writing a file a trusted tool runs escapes the sandbox.
- [AI coding agent CI prompt injection](https://labs.cloudsecurityalliance.org/research/csa-research-note-ai-coding-agent-ci-prompt-injection-202608/), Cloud Security Alliance (research): Hidden PR text leaked secrets; 10 of 11 open agents had related guard mismatches.
