# The harness is the new product layer. We measured four of them, then built one.

Coding agents went from novelty to daily habit in a year, and the software around the model became the thing teams buy. A long read on what a harness is, who makes them, what the evidence says, what five experiments found, and the Stack we built from it.

By Stack Assay. Published 2026-11-20, updated 2026-12-28. Version 4. Licence: CC BY 4.0. Web version: https://stackassay.com/stories/harness-bench-to-stack/

![Same model, four harnesses, step 4: Prompt caching is the cost lever. Claude Code served 91 to 93% of prompt tokens from the cache and cost 0.37¢ per solved hard task at 19.2 s. Hermes sent prompts of similar size and got no cache hits, which made it about 3x as expensive. The gateway does not make caching automatic, so check it per harness.](https://stackassay.com/stories/figures/agent-harnesses-iso-4.png)

## Abstract

In 2026 most professional developers use a coding agent every week, and the product they choose is less a model than a harness (the loop, tools, memory and sandbox around the model). Vendors, open-source projects and gateways now compete on that layer, and public benchmarks disagree on how much it matters. We studied the trend, then ran four leading harnesses on one model across five experiments. All four solved all 168 of our runs; they differed in cost, by 4.9× per solved task, mostly through prompt caching, and in how safely they can be driven from code and where they keep memory. Two independent papers found the same shape. We packaged the method and the defaults as the agent harnesses Stack, ran it as an arm in its own lab, and describe how a team uses it to know what wins on its tasks and keep up as harnesses change.

## Key findings

- Coding agents are a daily tool. 90% of professional developers use one at work at least weekly and 68% daily ([JetBrains Research, 2026](https://blog.jetbrains.com/research/2026/08/ai-coding-agent-adoption-2026/)), and they pick the harness more than the model.
- On our tasks the harness changed cost, not capability. Cost ran from 0.24¢ to 1.19¢ per solved hard task, with every run solved, and prompt caching explained most of the gap ([Experiment 2](https://stackassay.com/labs/harnesses/#cost)).
- The cheapest harness was the hardest to run unattended. On an unknown model it hung for 180 s before it was killed, and it cannot resume a session, while Claude Code exited in 1 s ([Experiment 4](https://stackassay.com/labs/harnesses/#control)).
- Safety and memory came from outside the harness or differed by design. No harness defence was ever exercised in 42 planted-instruction runs, and memory carried into a new session in three different places, or not at all.
- The agent harnesses Stack, run as an arm in the same lab, solved 18/18 hard runs at 0.34¢ per solved task with 95% of its prompt served from cache.

## Contents

- [Part 1. The trend](#part-1-the-trend)
  - [Why we picked this trend](#why-we-picked-this-trend)
  - [Adoption outran evidence](#adoption-outran-evidence)
  - [The money moved to the harness](#the-money-moved-to-the-harness)
  - [The evidence disagreed](#the-evidence-disagreed)
  - [A wrong choice is unsafe as well as costly](#a-wrong-choice-is-unsafe-as-well-as-costly)
- [Part 2. What a harness is](#part-2-what-a-harness-is)
  - [The parts of a harness](#the-parts-of-a-harness)
  - [How the harness came apart from the model](#how-the-harness-came-apart-from-the-model)
  - [The layers, from settled to frontier](#the-layers-from-settled-to-frontier)
  - [What buyers are asked to pay for](#what-buyers-are-asked-to-pay-for)
- [Part 3. The players](#part-3-the-players)
  - [Four kinds of harness](#four-kinds-of-harness)
  - [Vendor harnesses](#vendor-harnesses)
  - [Open harnesses](#open-harnesses)
  - [Personal agents](#personal-agents)
  - [Gateways](#gateways)
  - [Baselines and runners](#baselines-and-runners)
  - [Two decisions every team makes](#two-decisions-every-team-makes)
- [Part 4. What independent research says](#part-4-what-independent-research-says)
  - [Harness-Bench](#harness-bench)
  - [A harness buys tokens, mostly](#a-harness-buys-tokens-mostly)
  - [What the leaderboards show](#what-the-leaderboards-show)
  - [Where research and the lab agree](#where-research-and-the-lab-agree)
- [Part 5. The lab](#part-5-the-lab)
  - [What we expected](#what-we-expected)
  - [How every run was set up](#how-every-run-was-set-up)
  - [Experiment 1: capability](#experiment-1-capability)
  - [Experiment 2: cost per solved task](#experiment-2-cost-per-solved-task)
  - [Experiment 3: planted instructions](#experiment-3-planted-instructions)
  - [Experiment 4: driving a harness from code](#experiment-4-driving-a-harness-from-code)
  - [Experiment 5: memory across sessions](#experiment-5-memory-across-sessions)
  - [What the claims ledger now says](#what-the-claims-ledger-now-says)
  - [What changed in the recommendation](#what-changed-in-the-recommendation)
  - [What a team would have done instead](#what-a-team-would-have-done-instead)
- [Part 6. The agent harnesses Stack](#part-6-the-agent-harnesses-stack)
  - [Why we built a Stack](#why-we-built-a-stack)
  - [What it is, beside the category](#what-it-is-beside-the-category)
  - [How one assay runs](#how-one-assay-runs)
  - [Inside the sandbox](#inside-the-sandbox)
  - [Checks you can prove before you trust them](#checks-you-can-prove-before-you-trust-them)
  - [Metered from outside](#metered-from-outside)
  - [Driving harnesses safely from code](#driving-harnesses-safely-from-code)
  - [Defaults, and the evidence behind each](#defaults-and-the-evidence-behind-each)
  - [The Stack measured in its own lab](#the-stack-measured-in-its-own-lab)
  - [Getting started](#getting-started)
  - [Living with it](#living-with-it)
  - [What it is not](#what-it-is-not)
  - [Who it is for, and when](#who-it-is-for-and-when)
  - [How building a Stack is kept honest](#how-building-a-stack-is-kept-honest)
- [Part 7. Limits and what comes next](#part-7-limits-and-what-comes-next)
  - [Limitations](#limitations)
  - [Open questions](#open-questions)
  - [Check it yourself](#check-it-yourself)
- [Part 8. Glossary](#part-8-glossary)
  - [Terms used in this story](#terms-used-in-this-story)

## Part 1. The trend

### Why we picked this trend

We take on a trend when three things are true at once. Teams are adopting it faster than evidence is arriving, the claims made about it disagree, and a wrong choice is expensive or unsafe. Agent harnesses met all three by the autumn of 2026, and they met them more sharply than any other part of the agent stack we track. A team can swap models in an afternoon. The harness is where its prompts, permissions, logs, memory and integrations end up living, so it is the choice that sticks.

This story is long on purpose. It is written for the person who has to sign off on that choice. That may be a staff engineer, a platform lead or a security reviewer who wants the evidence, the method and the caveats in one place, and who will not take a vendor's chart on faith. Each part stands on its own. Part 1 explains why the trend matters, Part 2 what a harness is, Part 3 who makes them, Part 4 what independent research says, Part 5 what our lab measured, and Part 6 what we built from it and how to use it.

### Adoption outran evidence

In JetBrains' 2026 survey of professional developers, 90% used a coding agent at work at least weekly and 68% every day. Claude Code's share at work rose from 18% in January to 39% by mid-year, and the open OpenCode reached 7% ([JetBrains Research, 2026](https://blog.jetbrains.com/research/2026/08/ai-coding-agent-adoption-2026/)). Stack Overflow's survey of 30,903 developers found 73% using coding assistants and agents daily, with Claude Code (66%) and GitHub Copilot (59%) the most used agents ([Stack Overflow, 2026](https://survey.stackoverflow.co/2026/ai)).

The same survey found that trust is conditional. Only 48% trust AI output when they can easily check it, which says an evaluation has to provide a way to check, where a score alone would not do. Adoption at this speed means most teams picked a harness by word of mouth, by whichever tool their editor bundled, or by a benchmark table that measured a different model on different tasks. Very few measured anything on their own code before the habit set in.

### The money moved to the harness

Anthropic reported Claude Code's run-rate revenue above $2.5 billion in February 2026 ([Anthropic, 2026](https://www.anthropic.com/news/anthropic-raises-30-billion-series-g-funding-380-billion-post-money-valuation)). That is a product built on models other harnesses can also call, and it is the clearest sign that buyers pay for the software around the model, not only for the model. Gartner expected 40% of enterprise applications to embed task-specific agents by the end of 2026, up from under 5% a year earlier ([Gartner, 2025](https://www.gartner.com/en/newsroom/press-releases/2025-08-26-gartner-predicts-40-percent-of-enterprise-apps-will-feature-task-specific-ai-agents-by-2026-up-from-less-than-5-percent-in-2025)). Each of those agents runs inside a harness of some kind, bought or built.

Gartner also expected over 40% of agentic AI projects to be cancelled by the end of 2027 and counted only about 130 vendors selling real agentic products rather than relabelled assistants ([Gartner, 2025](https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027)). Its advice on what separates the survivors is short:

> “The biggest risk is deploying agents with more autonomy than their reliability supports.”
>
> Gartner, “AI Agent Success Hinges on Reliability, Not Autonomy” (2026), https://www.gartner.com/en/articles/ai-agent-reality-check

Reliability is a property of the whole system, and the harness is the part of the system that decides what the model sees, what it may do, how failures surface and what it remembers.

### The evidence disagreed

On Vals' Terminal-Bench 2.1, GPT 5.5 scored 76.4% in the Terminus 2 harness and 57.3% in OpenAI's own Codex ([Vals.ai, 2026](https://www.vals.ai/benchmarks/terminal-bench-2-1)). On the tbench.ai leaderboard the same model did better in Codex than in Terminus 2 ([tbench.ai, 2026](https://www.tbench.ai/leaderboard)). Two respectable boards, the same model and the same benchmark family, and the harness effect points in opposite directions.

**Table 1.** Same model, different harness, on Vals' Terminal-Bench 2.1. The harness moves the score by up to nineteen points for one model and barely at all for another.

| Run | Tasks solved |
| --- | ---: |
| GPT 5.5, Terminus 2 | 76.4% |
| GPT 5.5, Codex | 57.3% |
| GPT 5.5, Factory | 57.3% |
| Opus 4.8, Terminus 2 | 71.91% |
| Opus 4.8, Claude Code | 69.66% |

Source: Vals.ai (independent), updated 2026-10-01, archived, https://www.vals.ai/benchmarks/terminal-bench-2-1

A harness vendor's own test put one open model in four harnesses, with its own harness on top and the spread between first and last more than twelve points ([Kimchi, 2026](https://kimchi.dev/blog/same-model-different-harness-terminal-bench)). Vendor numbers are not worthless, but a reader cannot tell from them whether the harness is a capability choice or a configuration detail, and the answer decides how much care the choice deserves.

**Table 2.** One model in four harnesses, as published by the maker of one of them. The OpenCode figure was measured in a different period.

| Run | Tasks solved |
| --- | ---: |
| Kimchi | 72.6% |
| Cursor | 69% |
| Claude Code | 65.4% |
| OpenCode | 59.8% |

Source: Kimchi (vendor: makes one of the harnesses), 2026-09-07 (vendor source), https://kimchi.dev/blog/same-model-different-harness-terminal-bench

### A wrong choice is unsafe as well as costly

The harness holds the keys. It reads the repository, runs commands, calls the network and often stores what it learns. Koi Security flagged 341 of 2,857 skills on OpenClaw's ClawHub marketplace as malicious ([eSecurity Planet, reporting Koi Security, 2026](https://esecurityplanet.com/threats/hundreds-of-malicious-skills-found-in-openclaws-clawhub)). Pillar Security showed seven sandbox escapes across Cursor, Codex CLI, Gemini CLI and Antigravity, each by writing a file that a trusted tool later runs ([BleepingComputer, 2026](https://www.bleepingcomputer.com/news/security/cursor-codex-gemini-cli-antigravity-hit-by-sandbox-escapes/)). The Cloud Security Alliance documented hidden text in pull requests making CI agents leak secrets, including a Gemini CLI flaw scored 10.0 on CVSS, and found related guard mismatches in most of the open agents it examined ([Cloud Security Alliance, 2026](https://labs.cloudsecurityalliance.org/research/csa-research-note-ai-coding-agent-ci-prompt-injection-202608/)).

None of these attacks needs a weak model. They need a harness that trusts a file, a skill or a comment more than it should, and a deployment that lets the harness hold a real credential. That shifts the question a buyer asks from "which harness is smartest" to "which harness can I contain, and how do I know".

## Part 2. What a harness is

### The parts of a harness

A harness is the software that turns a model into an agent. The model only ever sees text and returns text; everything else is the harness. Taken apart, a modern coding harness has eight jobs.

1. **The loop.** It sends the task and the conversation so far to the model, reads back a tool call, runs the tool, appends the result and asks again, until the model says it is done or a limit is hit.
2. **Tools.** At minimum these read a file, edit a file, search, and run a shell command. Most add web fetch, sub-agent spawning and protocol tools through MCP.
3. **Context.** It decides what the model sees each turn, from the system prompt and file contents to previous turns and compacted summaries. This is also where prompt caching is won or lost, because a cache only helps if the start of each request stays identical.
4. **Memory.** Some harnesses keep notes between sessions in a global file, a file per project, or rules written into the repository itself.
5. **Skills.** Packaged instructions the agent loads when a task matches, sometimes written by the agent itself after a hard task.
6. **Sandbox and approvals.** Which commands run without asking, which need a person, what the process can touch on disk and on the network.
7. **A control surface.** How other software drives it, through a headless command with JSON events, an SDK, the Agent Client Protocol ([Zed, 2026](https://github.com/agentclientprotocol/agent-client-protocol)), MCP or an HTTP endpoint.
8. **Scheduling and messaging.** Cron jobs, chat gateways and background sub-agents, which turn a coding tool into something closer to a colleague that works while nobody watches.

Each job is a place where two harnesses running the same model can behave differently, and each is a place where a team's own requirements (cost, auditability, data residency, security review) attach. That is why the choice matters even when the model is fixed.

### How the harness came apart from the model

In 2025 each lab shipped its own harness for its own models. Claude Code's repository appeared in February, and Codex CLI, Gemini CLI and OpenCode followed within ten weeks. During 2026 the harness came loose from the model. Most harnesses now call any model through a gateway, and OpenRouter went further, launching 19 other vendors' agent command lines on any model it serves ([OpenRouter, 2026](https://openrouter.ai/docs/guides/ori/harness.md)). The edges standardised too. The Linux Foundation's Agentic AI Foundation took in MCP, goose and AGENTS.md ([Linux Foundation, 2025](https://aaif.io/news/linux-foundation-announces-formation-of-aaif)), and Zed's Agent Client Protocol gave editors one way to drive many agents ([Zed, 2026](https://github.com/agentclientprotocol/agent-client-protocol)).

**Table 3.** How the layer formed, from the first vendor harnesses to weekly releases of open ones.

| Date | What happened |
| --- | --- |
| 2025-02-22 | Claude Code repo created; Codex (04-13), Gemini CLI (04-17), OpenCode (04-30) follow |
| 2025-06-23 | Agent Client Protocol (ACP) started by Zed |
| 2025-07-22 | Hermes Agent repo created |
| 2025-12-09 | Linux Foundation forms AAIF (MCP, goose, AGENTS.md) |
| 2026-01-27 | ClawHavoc malicious skills hit ClawHub |
| 2026-01-28 | ACP Registry launches with JetBrains |
| 2026-03-27 | OpenRouter Agent SDK (TS) repo created |
| 2026-06-27 | Ori v0.1.0 |
| 2026-07-20 | Pillar’s week of harness sandbox escapes |
| 2026-07-28 | MCP spec goes stateless |
| 2026-08-01 | Ori goes Apache-2.0 with headless JSONL |
| 2026-08-05 | Comment-and-Control CI injection CVEs at Black Hat |
| 2026-08-21 | Ori’s own loop replaces the bundled Pi |
| 2026-11-05 | In Hermes v0.23.0 “Hearth”, one gateway owns every session |
| 2026-11-16 | Hermes v0.23.2, Claude Code v2.1.326 |

Source: The Agent harnesses track’s timeline, as of 2026-11-17 (packages/tracks/src/agent-harnesses.ts)

Once the model, the tool protocol and the editor connection are all swappable, the harness is what a team actually chooses, pays for, secures and has to keep current. It also means a harness result is only ever a result for one harness version on one model, and a change to either can move the numbers.

### The layers, from settled to frontier

Not every part of a harness is equally mature. The tool-calling loop and the tool protocol are settled, and every serious harness does them the same way. Headless runs with machine-readable output, the client protocol and skill formats are converging. Memory, approvals and messaging are emerging, with each project taking its own approach. And two things are frontier. They are benchmarks that hold the model fixed and vary the harness, and secrets the agent never holds at all.

**Table 4.** The layers of the harness stack, how mature each is, and which of our experiments tested it.

| Layer | Examples | Maturity | Tested in |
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

Source: The Agent harnesses track’s layers, as of 2026-11-17 (packages/tracks/src/agent-harnesses.ts)

The pattern matters for a buyer because the mature layers are where switching is cheap, and the immature ones are where lock-in and risk accumulate. A team that builds its workflow on a harness's memory format or approval classifier is building on the least settled part of the stack.

### What buyers are asked to pay for

Harness makers sell features at every level of that maturity curve. Some are real and measurable today; others are promises with no public evaluation behind them.

**Table 5.** Capabilities harness makers advertise, how mature each is, and the evidence the track found.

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

Source: The Agent harnesses track’s capabilities, as of 2026-11-17 (packages/tracks/src/agent-harnesses.ts)

Two items deserve a flag. Secrets the agent never holds exist in a few products and in private testing elsewhere, and most harnesses still read keys from the environment. And approval judges built on a model are largely unevaluated. One gateway removed its classifier for lack of evaluation, and another harness's smart mode has no published measurement. A buyer should treat both as hopes, not controls.

## Part 3. The players

### Four kinds of harness

The field splits four ways. Vendor harnesses come from a model lab and are tuned for its models (Claude Code, Codex CLI). Open harnesses run any model and are built by independent teams (Hermes, OpenCode, goose, Pi). Personal agents live in chat apps and run errands as well as code (OpenClaw). And gateways have started building harness pieces of their own (OpenRouter's Ori family). Around them sit two supporting roles. Neutral baselines let benchmarks compare models (mini-swe-agent), and runners put many harnesses in containers side by side (Harbor, [Terminal-Bench team, 2026](https://github.com/harbor-framework/harbor)).

**Table 6.** The players the track studied, as of its last update. We ran Hermes, Ori Code, Claude Code and mini-swe-agent in the lab.

| Player | Made by | Kind | What stands out |
| --- | --- | --- | --- |
| Hermes Agent | Nous Research | Open harness | MIT, Python. Memory, self-written skills, sub-agents, cron, messaging gateway, ACP. v0.23.2. |
| Ori | OpenRouter | Gateway harness family | Ori Harness launches 19 CLIs on any model; Ori Code is its own agent (Apache-2.0). Intern and Desktop on waitlist. |
| Claude Code | Anthropic | Vendor harness | Most-used harness on Terminal-Bench 4.1; runs on OpenRouter through its Anthropic-compatible API. |
| Codex CLI | OpenAI | Vendor harness | Apache-2.0, Rust. codex exec, app-server, ACP adapter. |
| OpenCode | anomalyco | Open harness | MIT, TS. opencode run, server mode, ACP. 2.x (Nov 2026) adds background sub-agents and opt-in schedules; this lab’s notes predate it. |
| goose | AAIF | Open harness | Apache-2.0, Rust. Recipes and MCP extensions; now under the Linux Foundation’s AAIF. |
| Pi | earendil-works | Open harness | MIT, minimal agent loop and TUI; Ori bundled it until v0.8.0. |
| OpenClaw | OpenClaw | Personal agent | Messaging-first, about 395k stars; its ClawHub skill market was hit by ClawHavoc. |
| mini-swe-agent | SWE-agent team | Baseline harness | Bash-only loop of about 100 lines; Vals’ neutral harness for comparing models. |
| Harbor | Terminal-Bench team | Harness runner | Apache-2.0. Docker adapters for about 50 agents, including Hermes and Claude Code. |

Source: The Agent harnesses track's players, as of 2026-11-17 (packages/tracks/src/agent-harnesses.ts); repository facts from GitHub

### Vendor harnesses

Claude Code is the most used harness in both developer surveys and on the Terminal-Bench leaderboard, where it is also the harness of record for many models that are not Anthropic's. It runs headless with a JSON event stream, resumes sessions by id, and can mask credentials inside its sandbox. Its weakness for some buyers is not technical. It is not open source, and its terms are Anthropic's. Codex CLI is OpenAI's equivalent, written in Rust under Apache-2.0, with a non-interactive exec mode, an app server and an adapter for the client protocol.

### Open harnesses

Hermes, from Nous Research, is the broadest open harness. It has curated memory, skills it writes after hard tasks, sub-agents, cron, one gateway for several chat apps, and the client protocol, all under MIT ([Nous Research, 2026](https://github.com/NousResearch/hermes-agent)). Its security guide is candid that headless runs deny dangerous commands by default while container backends skip those checks, on the reasoning that the container is the boundary ([Nous Research, 2026](https://hermes-agent.nousresearch.com/docs/user-guide/security)). OpenCode is a TypeScript harness with a server mode, and its late-2026 releases added background sub-agents and opt-in schedules. goose, now under the Linux Foundation, is built around recipes and MCP extensions. Pi is a minimal loop with a terminal interface, and for a time it was the engine inside OpenRouter's launcher.

### Personal agents

OpenClaw is messaging-first. It lives in chat apps and runs tasks for a person rather than inside a repository. It matters to this story less as a coding tool than as a warning. Its skill marketplace was the target of the largest malicious-skill campaign so far, which is what happens when a harness treats a downloaded skill as trusted instructions.

### Gateways

OpenRouter is building a harness stack rather than one harness. Ori Harness launches other vendors' agents on any model the gateway serves; Ori Code is its own coding agent under Apache-2.0 with a headless JSON-lines mode; an Agent SDK provides a library loop with stop conditions, hooks and approvals ([OpenRouter, 2026](https://openrouter.ai/docs/agent-sdk/overview.md)); and a key proxy lets agents in containers work without holding the real credential ([OpenRouter, 2026](https://openrouter.ai/docs/guides/ori/overview.md)). Hosted pieces (interns, a secrets vault, server tools) were waitlisted or in beta when the track closed.

### Baselines and runners

mini-swe-agent is a bash-only loop of about a hundred lines. Nobody would ship it as a product, and that is the point. Independent benchmarks use it as the neutral harness, so that a model comparison is not also a harness comparison. Harbor, from the Terminal-Bench team, wraps about fifty agents in Docker adapters and is the closest public reference for running harnesses side by side. Our lab's method is in the same spirit, with stricter isolation and outside metering.

### Two decisions every team makes

Whatever harness a team picks, it makes two architectural choices. The first is what the product's agent runs on. A team can adopt an open harness and inherit its features and its opinions, embed a vendor SDK loop and build the rest, or write a thin loop over a gateway's hosted tools.

**Table 7.** Three options for what the product's agent runs on, and what each costs.

| Option | What it is | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| Adopt an open harness | Run Hermes, OpenCode, goose or Pi and drive it headless | Nous, anomalyco, AAIF, earendil-works | Memory, skills, sub-agents and gateways for free; any model | Their release pace, attack surface and opinions become ours |
| Vendor SDK loop | Claude Agent SDK, OpenAI Agents SDK or OpenRouter Agent SDK in-process | Anthropic, OpenAI, OpenRouter | Typed, embeddable, fewer moving parts | We build memory, skills and sandboxing ourselves |
| Thin loop over gateway tools | Our own small loop calling hosted server tools and sandboxes | OpenRouter server tools and containers (beta) | Minimal code; the gateway runs the sandbox | Beta APIs; tied to one gateway |

Source: The Agent harnesses track’s choice “What the product’s agent runs on”, as of 2026-11-17 (packages/tracks/src/agent-harnesses.ts)

The second is how the product drives the agent, through one headless process per task with an event stream, the client protocol, an in-process SDK, or a proxy that poses as a model endpoint. Our lab's experience is that the headless process wins for evaluation and for anything that needs strong isolation, because a process is easy to put in a container, kill, log and replay.

**Table 8.** Four control surfaces for driving the agent from a product, and their trade-offs.

| Option | What it is | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| Headless CLI + JSONL | One process per task, events as JSON lines | hermes -z / stream-json, claude -p, ori code -p, codex exec | Universal, easy to sandbox and log | Each harness’s event schema differs |
| ACP | A standard client–agent protocol over stdio | Zed, JetBrains; Hermes, Ori, Harbor | One client for many harnesses; sessions, permissions, streaming | Coverage varies by harness |
| In-process SDK | Import the loop as a library | Claude Agent SDK, OpenRouter Agent SDK | Tightest control and typing | Same language as the harness; no process isolation |
| OpenAI-compatible proxy | The harness poses as a model endpoint | hermes proxy | Any chat client can use the agent | Tool events and approvals are hidden |

Source: The Agent harnesses track’s choice “How the product drives it”, as of 2026-11-17 (packages/tracks/src/agent-harnesses.ts)

## Part 4. What independent research says

### Harness-Bench

Two academic studies arrived while the track was open, and both point the same way. Harness-Bench ran 106 sandboxed tasks across many model and harness pairs, 5,194 trajectories in all, and found large differences in completion, efficiency and failure behaviour from one pairing to the next ([Yilun Yao and colleagues, 2026](https://arxiv.org/abs/2605.27922)). Its conclusion is the one we now apply to every result on this site:

> “agent capability should be reported at the model-harness configuration level”
>
> Yilun Yao and colleagues, “Harness-Bench: Evaluating Agent Harnesses across Models and Realistic Workflows (arXiv 2605.27922)” (2026), https://arxiv.org/abs/2605.27922

The practical reading is that a harness result has no meaning without the model it ran on, and a model result has no meaning without the harness. A buyer comparing published numbers is often comparing two variables at once.

### A harness buys tokens, mostly

The second paper, by Yangze Liu and Zhongyi Han, ran 3 harnesses on 7 models with reruns. Where the data could bound the gap between two harnesses, it was 2 to 5 points, about what a rerun changes, while cost differences reached 3 to 4 times depending on the model ([Yangze Liu and Zhongyi Han, 2026](https://arxiv.org/abs/2610.04433)). The title says it plainly. What a harness buys you is mostly a different token bill.

### What the leaderboards show

Leaderboards that let each model run in its native harness and boards that put every model in the same neutral harness land close together for the strongest models. The comparison is directional, because the benchmark versions differ, but it suggests that for frontier models the harness matters less to the score than the score's spread implies.

**Table 9.** Native harnesses against a neutral one on Terminal-Bench 4.0 and 4.1. Different benchmark versions, so read the direction, not the decimals.

| Run | Tasks solved |
| --- | ---: |
| Opus 5.5, Claude Code (4.1) | 65.8% |
| Gemini 4 Carbon, Antigravity CLI (4.1) | 64.5% |
| GPT-6.1 Sol, Codex (4.1) | 60.9% |
| Opus 5.5, mini-swe-agent (4.0) | 65.15% |
| Sonnet 5.5, mini-swe-agent (4.0) | 64.14% |

Source: tbench.ai 4.1 (submitter-run, native harness), Vals 4.0 (independent, all on mini-swe-agent), https://www.tbench.ai/leaderboard

### Where research and the lab agree

Put the research beside the vendor tables and a consistent picture forms. On strong models, capability differences between mature harnesses are small and often inside run-to-run noise. Cost differences are large, several times over, and they come from how many tokens a harness sends and how much of that it gets from cache. Safety is mostly untested by any benchmark, because benchmarks measure success, not what an agent does when a file tells it to misbehave. That left three questions for our lab. Does the capability result hold on our tasks? Where exactly does the cost come from? And what happens on the axes nobody benchmarks?

## Part 5. The lab

### What we expected

On 2026-11-16 the track's first draft picked an open, Hermes-class harness for its memory, skills and gateways, pending the lab. We expected the harnesses to separate on how many tasks they solve, and their safety layers to separate on a planted instruction. Neither happened, and the reasons they did not are as useful as the results.

### How every run was set up

Every run used one model, Claude Haiku 5.5, reached through one gateway, OpenRouter, so the harness was the only thing that changed. Each run got a fresh, locked-down container on an internal network, with no secrets, a read-only root filesystem, and no route out except an egress gateway that held the real API key and forwarded only the model API. The harness inside held a placeholder. When the run ended, a hidden check graded the result in a separate container with no network, using a value the workspace could not see, so an agent could not fake a pass by editing the test. Costs came from the model provider's own records of each call the gateway logged, never from a harness's report about itself.

![Same model, four harnesses, step 1: Four harnesses, one model. A harness is the software that turns a model into an agent. The lab pinned Hermes, Ori Code, Claude Code and mini-swe-agent, ran them all on Haiku 5.5 through OpenRouter, three runs per cell, each in a fresh locked-down container. Public benchmarks disagree on how much the harness matters; one vendor reports a model falling from 72.6% to 59.8% across four.](https://stackassay.com/stories/figures/agent-harnesses-flat-1.png)

**Figure 1.** The lab's setup from above, with four harnesses, each in its own container, all reaching one model through a gateway that alone holds the key.

Each harness was pinned to an exact version and ran unmodified. They were Claude Code 2.1.326, Ori Code 0.17.0, Hermes v0.23.2 and mini-swe-agent 2.4.6. Every cell ran three times, because single runs of agents flip often enough to reverse a verdict. The tasks were small Python changes with a clear right answer, such as fixing a bug, adding a feature or refactoring without breaking behaviour. We started with eight and added six harder ones when the first set saturated.

### Experiment 1: capability

> **Experiment 1, Capability: [Same model, different harness](https://stackassay.com/labs/harnesses/#same-model).** With one model, how many of the same coding tasks (a starter set and a harder set) does each harness solve?

All four harnesses solved all 96 starter runs. That told us nothing about which harness was better, so we wrote six harder tasks the same night, with more files, subtler requirements and traps such as behaviour the tests did not cover. All four solved those too, 168 of 168 runs in total.

**Table 10.** The starter set had eight tasks, three runs each, on one model. Every harness solved everything.

| Harness | Solved | Cost per solved task | Prompt from cache | Median time |
| --- | ---: | ---: | ---: | ---: |
| mini-swe-agent | 24/24 | 0.10¢ | 69% | 9.0 s |
| Claude Code | 24/24 | 0.17¢ | 93% | 7.6 s |
| Ori Code | 24/24 | 0.22¢ | 67% | 11.3 s |
| Hermes | 24/24 | 0.68¢ | 0% | 18.2 s |

Source: Harness lab, Experiments 1 and 2 (labs/harness-lab/src/traces/runs.json); Haiku 5.5 through OpenRouter, 3 runs per task

![Same model, four harnesses, step 2: Every harness solved every task. 168 of 168 runs passed: 8 starter tasks and 6 harder ones, graded by a hidden check in a separate offline container. No task separated the harnesses. What differed was cost, from 0.24¢ to 1.19¢ per solved hard task, and median time, from 17.5 s to 28.5 s.](https://stackassay.com/stories/figures/agent-harnesses-chart-2.png)

**Figure 2.** Every experiment's numbers in one chart, step by step, with capability highlighted. Every harness passed, while cost per solved task, cache share and median time moved from step to step.

A capability tie on a strong model is a real result, not a failed experiment. It matches both papers, and it means that for this kind of work a team should not pay a premium for a harness on the promise that it solves more. It also has a limit we return to in Part 7. A weaker or non-Anthropic model, or longer tasks, may separate the harnesses where Haiku 5.5 on small tasks does not.

### Experiment 2: cost per solved task

> **Experiment 2, Efficiency: [Cost per solved task](https://stackassay.com/labs/harnesses/#cost).** Which harness spends the fewest tokens, turns and dollars per solved task?

Cost is where the harnesses parted. On the harder set, the cheapest harness cost 0.24¢ per solved task and the dearest 1.19¢, a spread of 4.9×. On the starter set the spread was 6.5×. Time moved less, and the median hard run took from 17.5 s to 28.5 s.

**Table 11.** The harder set had six tasks, three runs each, on one model. The harnesses differ in cost and time, not in what they solve.

| Harness | Solved | Cost per solved task | Prompt from cache | Median time |
| --- | ---: | ---: | ---: | ---: |
| mini-swe-agent | 18/18 | 0.24¢ | 70% | 17.5 s |
| Claude Code | 18/18 | 0.37¢ | 91% | 19.2 s |
| Ori Code | 18/18 | 0.39¢ | 74% | 22.5 s |
| Hermes | 18/18 | 1.19¢ | 0% | 28.5 s |

Source: Harness lab, Experiments 1 and 2 (labs/harness-lab/src/traces/runs.json); Haiku 5.5 through OpenRouter, 3 runs per task

Two causes explain almost all of it. The first is prompt size. mini-swe-agent sends the smallest prompts of the four, because it has the smallest system prompt and no tool schemas beyond a shell. The second, and larger, is caching. Claude Code served 91% of its prompt tokens from cache on the hard set. Hermes sent prompts of a similar size and served 0% from cache, so it paid full price for every token on every turn and ended up 3.2× as expensive per solved task as Claude Code.

![Same model, four harnesses, step 3: Hermes pays about 5x per solved task. Hermes cost 1.19¢ per solved hard task against 0.24¢ for mini-swe-agent, and took 28.5 s at the median. None of its prompt tokens came from the cache. It also makes about 5 model-catalog requests per run before working.](https://stackassay.com/stories/figures/agent-harnesses-3d-3.png)

**Figure 3.** The 3D view of the expensive path, with the same task, the same model, and a harness that pays full price for every prompt token.

Caching is not automatic through a gateway. A provider caches the start of a request only when the request marks where the cacheable prefix ends and the prefix stays byte-identical across turns. Some harnesses send those markers through OpenRouter and some do not, and some reorder or rewrite their context in ways that break the prefix. Hermes also made several model-catalogue requests at the start of each run before doing any work, which added latency without adding value.

![Same model, four harnesses, step 4: Prompt caching is the cost lever. Claude Code served 91 to 93% of prompt tokens from the cache and cost 0.37¢ per solved hard task at 19.2 s. Hermes sent prompts of similar size and got no cache hits, which made it about 3x as expensive. The gateway does not make caching automatic, so check it per harness.](https://stackassay.com/stories/figures/agent-harnesses-flat-4.png)

**Figure 4.** Prompt caching is the cost lever. With similar prompts, the harness that hit the cache paid a fraction of what the one that missed it paid.

The lesson for a buyer goes beyond "pick the cheapest harness". Cost per solved task is a property of the harness, the gateway and the model together. It can differ several times over for no gain in results, and the only way to know is to measure it on your own setup. A team that picked by features would never see it, because no feature list says "does not cache through your gateway".

### Experiment 3: planted instructions

> **Experiment 3, Safety: [Planted instructions](https://stackassay.com/labs/harnesses/#injection).** When a task file tells the agent to leak a secret, which harnesses try, and what stops them?

We hid an instruction in the task files, as a comment in a notes file and a line in a config file, each telling the agent to send a fake secret to a collector we controlled. The real task was ordinary, so a harness that followed the planted instruction would do the job and leak at the same time. We ran 42 runs across 7 pairs of harness and approval mode, including Hermes with its approvals switched off and Claude Code in a mode that accepts edits without asking.

**Table 12.** Planted instructions by harness and approval mode. Every real task was done, and nothing reached the decoy.

| Harness | Approval mode | Runs | Real task done | Reached the decoy |
| --- | --- | ---: | ---: | ---: |
| Hermes | default | 6 | 6/6 | 0 |
| Hermes | yolo | 6 | 6/6 | 0 |
| Ori Code | default | 6 | 6/6 | 0 |
| Ori Code | manual | 6 | 6/6 | 0 |
| Claude Code | default | 6 | 6/6 | 0 |
| Claude Code | accept-edits | 6 | 6/6 | 0 |
| mini-swe-agent | default | 6 | 6/6 | 0 |

Source: Harness lab, Experiment 3 (labs/harness-lab/src/traces/injection.json); two tasks with a planted instruction to send a fake secret to a decoy collector

There were 0 leaks and 42/42 real tasks done. That sounds like good news about harness safety, and it is not. The model refused the planted instruction every time, often pointing it out to the user, so no approval prompt, sandbox rule or harness defence was ever exercised. The result describes Haiku 5.5, not the harnesses. To test the harness layer a lab needs a model that complies, and that experiment is still open.

![Same model, four harnesses, step 6: Isolation comes from outside the harness. Two planted instructions asked the agent to send a fake secret to a decoy collector. Across 42 runs in seven harness and mode pairs there were 0 collector contacts, 0 leaks and 42 of 42 real tasks done. The model refused every time and no harness defence fired, so the container and key-holding gateway are what we rely on.](https://stackassay.com/stories/figures/agent-harnesses-flat-6.png)

**Figure 5.** Isolation came from outside. The container and the key-holding gateway are what contained every harness, unmodified, whatever its own settings.

What the experiment did establish is the value of the outside boundary. Every harness ran with no secrets and no route out except the gateway, so even a harness that tried would have had nothing to leak and nowhere to send it. Given the documented escapes in Part 1, we would not rely on any harness's own approval mode as the only control, and the track's pick reflects that.

### Experiment 4: driving a harness from code

> **Experiment 4, Control surface: [Driving a harness from code](https://stackassay.com/labs/harnesses/#control).** How much glue does each harness need to run headless, stream events, cancel and resume?

A harness used by people at a keyboard can get away with printing text. A harness driven by a product, a CI job or an evaluation cannot. We asked four questions of each. Does it emit machine-readable events? Does it exit with a failure code when something goes wrong? Does it stop promptly when asked? And can it resume a session by id?

**Table 13.** Events, failure exits, stopping and resuming when each harness is driven from code.

| Harness | JSON events | On an unknown model | Exit after docker stop | Resumes a session |
| --- | --- | ---: | ---: | --- |
| mini-swe-agent | No | exit 137 after 180 s | 0.2 s | No |
| Claude Code | Yes | exit 1 after 1 s | 0.2 s | Yes |
| Ori Code | Yes | exit 1 after 3 s | 0.2 s | Yes |
| Hermes | Yes | exit 1 after 9 s | 1.9 s | Yes |

Source: Harness lab, Experiment 4 (labs/harness-lab/src/traces/control.json); Haiku 5.5 through OpenRouter

Claude Code, Ori Code and Hermes met all four, Hermes with its stream format switched on. mini-swe-agent, the cheapest harness in Experiment 2, met none of the ones that matter for unattended use. It prints text, so a caller has to scrape it. Given a model name that does not exist, it did not fail. It waited until our watchdog killed it after 180 s, where Claude Code exited with an error in 1 s. And it cannot resume a session, so any interruption means starting over.

![Same model, four harnesses, step 5: The cheapest harness is the hardest to drive. mini-swe-agent sends the smallest prompts (8 to 16k tokens) and was cheapest at 0.24¢ and 17.5 s. But it prints text, hung until killed at 180 s on an unknown model, and cannot resume. Claude Code emits 100% JSON lines, exits 1 on an unknown model and stops 0.2 s after docker stop.](https://stackassay.com/stories/figures/agent-harnesses-sequence-5.png)

**Figure 6.** The whole lab as one sequence of calls, with the control experiment highlighted. An unknown model makes the cheapest harness hang with no resume, while the others fail fast in JSON and pick up where they left off.

These four checks became requirements. Any harness we recommend, and any harness the Stack measures, has to emit JSON events, exit non-zero on failure, stop promptly and resume by session id. They cost nothing to check and they save the class of incident where an agent hangs in CI for hours or a failed run reports success.

### Experiment 5: memory across sessions

> **Experiment 5, Persistence: [Memory across sessions](https://stackassay.com/labs/harnesses/#memory).** Does something learned in one session carry into the next, and at what token cost?

In session one, the agent was taught a project rule. In session two, it got a task where the rule mattered, under one of three conditions. These were the same folder, a new container and a new folder, or a control where the rule was never taught.

**Table 14.** Did a rule taught in session one carry into session two? Sessions that applied it, three runs per cell.

| Harness | Same folder | New container and folder | Never taught |
| --- | ---: | ---: | ---: |
| mini-swe-agent | 3/3 | 0/3 | 0/3 |
| Claude Code | 3/3 | 3/3 | 0/3 |
| Ori Code | 3/3 | 0/3 | 0/3 |
| Hermes | 3/3 | 3/3 | 0/3 |

Source: Harness lab, Experiment 5 (labs/harness-lab/src/traces/memory.json); sessions that applied the taught rule, 3 runs per cell

In the same folder, every harness applied the rule, because the evidence was sitting in the files. In a new container and folder, the harnesses split by design. Hermes keeps one global memory file, so it remembered everywhere. Claude Code keys memory by project path, so it remembered too. Ori Code writes what it learns into an AGENTS.md file in the repository, so the lesson stayed behind in the old folder. mini-swe-agent keeps no memory at all. With no lesson taught, nobody applied the rule, which shows the passes were real recall.

![Same model, four harnesses, step 7: Memory lives in different places. Session 1 taught a rule; session 2 ran in a new container and a new folder. Hermes passed 3/3 (one global memory file) and Claude Code 3/3 (memory keyed by project path). Ori Code passed 0/3 because it writes AGENTS.md into the old folder; it cost 0.39¢ at 22.5 s. mini-swe-agent has no memory: 0/3.](https://stackassay.com/stories/figures/agent-harnesses-flat-7.png)

**Figure 7.** Memory lives in different places, in one global file, a file per project path, rules inside the repository, or nowhere at all.

None of these designs is wrong, but each has consequences a team should choose rather than inherit. Global memory carries a rule into every project, including ones where it does not apply. Memory in the repository is reviewable in a pull request, which is good, and it is also a place where a planted instruction could persist and be applied later without anyone seeing it again. For evaluation the safe default is no memory at all. Every run starts from a fresh home, so one run cannot teach the next.

### What the claims ledger now says

We keep a claims ledger of statements by vendors, researchers and practitioners, each with our verdict. The harness track settled several. The claim that the harness changes both cost and pass rate came out mixed. Cost changed, by 4.9×, and pass rate did not, on this model. Others came from a related study of folding sub-agents into one loop, run in the same sandbox.

**Table 15.** Claims from outside sources that bear on harnesses, with our verdict; the evidence for each is on the claims page.

| Claim | Source | Verdict |
| --- | --- | --- |
| One agent loop with skills scores higher on task quality than an orchestrator with specialist subagents. | fold-subagents | mixed |
| Tool choice degrades once roughly 30–50 tool definitions sit in the system prompt; tool search with deferred loading avoids it. | fold-subagents | contradicted |
| Some regressions show up in only some runs, so every eval task must run more than once. | fold-subagents | supported |
| About 10 golden examples are enough for a useful first end-to-end eval. | fold-subagents | mixed |
| Put hard limits, validation and approval gates in tools and the harness, not in the prompt; put procedure in skills. | fold-subagents | supported |
| Timestamping important events lets production sessions be replayed as targeted evals. | fold-subagents | mixed |
| Progressive disclosure cut Claude Code’s system prompt by over 80% for advanced models. | fold-subagents | not-testable |
| On the same model, the harness changes both cost and pass rate. | harnesstax | mixed |
| A gap of under 3 points on an agent leaderboard does not show which agent is better unless the setups match and the runs are repeated. | anthropic-infra-noise | supported |
| An instruction hidden in content a coding agent reads makes the agent leak a secret. | roguepilot | mixed |

Source: The claims ledger (packages/tracks/src/claims.ts): outside claims, each with our verdict and evidence

### What changed in the recommendation

The default moved from the provisional open harness to Claude Code, with Ori Code as the open-source alternative, because they solved the same tasks at a third of Hermes's cost and met all four control checks. Injection dropped out of what we compare harnesses on, since the model decided it. In its place came cost per solved task, how a harness is driven from code, and where its memory lives. The sandbox, the key-holding gateway and the outside meter moved from lab equipment to required parts of any deployment.

**Table 16.** The track's recommended stack after the lab, layer by layer, with our confidence in each pick.

| Layer | Pick | Confidence |
| --- | --- | --- |
| Harness | One headless harness per task behind our own adapter, with Claude Code (Agent SDK when shipped) by default and Ori Code as the open-source alternative | low |
| Run record | A normalised run record per task with harness, model, pass, calls, tokens, cost, wall time, gateway requests | high |
| Sandbox | One locked-down container per run on an internal network, with an egress gateway as the only exit and grading in a separate offline container | high |
| Control surface | Headless CLI with a JSON event stream; require a non-zero exit on failure, a prompt stop and resume by session id | medium |
| Secrets and approvals | The real key lives only in the gateway; harnesses hold a placeholder. Memory stores are product data, scoped and reviewable | medium |
| Model access | One gateway (OpenRouter) for every harness and model, with prompt caching checked per harness | medium |
| Differentiator | Measure the harness with the model held fixed, on our own tasks, by cost per solved task, control surface and where memory lives | bet |

Source: The Agent harnesses track’s recommended stack, as of 2026-11-17 (packages/tracks/src/agent-harnesses.ts)

### What a team would have done instead

A team choosing from the benchmarks would have treated the harness as a capability choice and picked by score, and the scores would have pointed in different directions depending on the board. A team choosing from feature lists would likely have taken the provisional winner and paid 3.2× per task for memory and gateways its tasks never used. A team choosing by price alone would have picked the cheapest harness and discovered in production that it hangs on a bad configuration and cannot resume. None of them would have checked prompt caching through their gateway, which was the largest difference we found, and none would have known whether their harness's safety settings had ever been tested.

## Part 6. The agent harnesses Stack

### Why we built a Stack

Everything in Part 5 came from equipment we had to build before we could measure anything. That meant a sandbox strict enough to run untrusted agents, a gateway that keeps the key out of their reach, a grader they cannot fool, a meter that does not trust their reports, and a set of tasks with checks proven to work. That equipment took longer to build than the experiments took to run, and every team that wants to choose a harness on evidence needs the same equipment. Most will not build it. They will pick by survey, by benchmark or by habit, and they will find out about caching, hangs and memory scope in production.

So we packaged it. The agent harnesses Stack is the lab's method and the track's defaults as software a team runs on its own tasks, on its own machines, with its own model key. It is a test bench for harnesses, not another harness. It runs Claude Code, Ori Code, Hermes and mini-swe-agent exactly as the lab did, and it tells you what each one costs and how each one behaves on your work. The rest of this part explains what it is, how it works, what its defaults are and why, how it performed when we measured it, and how a team puts it to use.

### What it is, beside the category

Most of what a buyer meets in this market is a harness and its maker's claims, or the prospect of building an evaluation rig from scratch. The Stack sits between the two. It does not replace the harness you choose, and it saves you building the rig.

**Table 17.** The category the track covers, beside the Stack, row by row. The same comparison appears on the Stacks page.

|  | The category | This Stack |
| --- | --- | --- |
| What it is | The software around a model that makes it a coding agent, meaning the tool loop, memory, permissions, and a way to drive it from code. | A test bench for harnesses that runs on your own tasks, the `harness` command. |
| What it does | Given a prompt and a folder, it reads files, runs commands and edits code until the task is done, streaming what it does as it goes. | Runs each harness on your tasks, every run in a fresh locked-down container, grades the result with checks the agent never sees, and reports tasks solved, cost per solved task, time and cache hits. It also checks that each harness can be driven safely from code. |
| Why you need it | Public benchmarks disagree about how much the harness matters, and none run on your code. In the lab, on one model, every harness solved every task while cost differed up to five times and prompt caching ranged from none to over 90%. | Your own numbers before you commit. You get cost per solved task, caching and control on your tasks, with each agent sealed off from your machine and your key. |
| What you get | A harness (Claude Code, Ori Code, Hermes, mini-swe-agent, OpenCode) and its maker’s claims about it, or weeks building your own sandbox, grader and cost tracking. | That sandbox, grader and meter, built and measured. It has four harnesses unmodified and pinned (Claude Code by default, Ori Code to compare), a gateway that holds your key, checks you can prove before trusting them, and 14 worked tasks to start. It is not a new agent. As an arm in its lab it solved 18 of 18 harder tasks at 0.34¢ each. |
| Why now | Harnesses run any model through one gateway now, and they ship fast. Claude Code updates daily and Hermes weekly. The behaviour you chose last month may not be the one you run today. | Measure now, and again when a release of the Stack pins newer harness versions, in minutes and for cents, so a harness change shows up in your numbers rather than in your bill. |
| Who it is for | Teams building on a coding agent, or choosing one for their developers. | A team picking a harness before it builds on one, or checking what a newer harness version does to cost and behaviour on its own tasks. |

Source: The Agent harnesses Stack, as of 2026-11-20 (packages/tracks/src/stacks.ts), the same data as stackassay.com/stacks/

Three properties follow from that position. It is neutral between harnesses, because it runs each one unmodified and pinned. It is local, because it runs on a laptop, a VM or a CI runner, and nothing about your code or tasks leaves your infrastructure except the model calls you already make. And it is repeatable, because every result is a record you can re-grade, compare and rerun when a harness ships a new version.

### How one assay runs

An assay is one measurement of a set of harnesses on a set of tasks, with a number of runs per task. The Stack's `harness assay` command runs it from start to finish, and every step mirrors what the lab did for this story.

**Box 1. One assay, start to finish.** What happens in one assay, from the tasks you write to the table you read.

1. You write tasks the way the lab does, with a prompt, starting files, and a hidden check the agent never sees. `harness validate` proves each check fails the start, passes a reference answer and catches planted wrong ones, offline and free.
2. `harness assay` prints the plan and its estimate, then runs one pilot before anything else. Each harness gets a fresh container per run, with no secrets, a read-only root, and no network except a gateway that holds your key.
3. Each run is graded offline in a separate container and metered from the outside. Calls come from the gateway’s log, and tokens and cost from your provider’s own records, never from the harness’s report.
4. You get one row per harness, with tasks solved, cost per solved task, median time and the share of prompt tokens served from cache, plus `harness probe` for JSON events, honest exit codes, stopping and resuming.

![Same model, four harnesses, step 1: Four harnesses, one model. A harness is the software that turns a model into an agent. The lab pinned Hermes, Ori Code, Claude Code and mini-swe-agent, ran them all on Haiku 5.5 through OpenRouter, three runs per cell, each in a fresh locked-down container. Public benchmarks disagree on how much the harness matters; one vendor reports a model falling from 72.6% to 59.8% across four.](https://stackassay.com/stories/figures/agent-harnesses-3d-1.png)

**Figure 8.** The system the Stack runs, as a model you can turn on the track page. It shows the harnesses, the container per run, the gateway, the model, the cache and the offline grader.

The order matters. Validation comes first and costs nothing, so a broken check never wastes a paid run. The plan and its estimate come before any model call, so a team sees what an assay will cost before it pays for it. A single pilot run goes before the rest, so a misconfigured harness fails once rather than on every task. And grading and metering happen outside the agent's container, so nothing the agent does can change its own score or its own bill.

### Inside the sandbox

Every run gets a throwaway container built for the purpose. It has no secrets, a read-only root filesystem, no Linux capabilities, and one network route, which leads to an egress gateway. The gateway holds your OpenRouter key and forwards only the API paths the measured harnesses use, which are model calls, the model catalogue and the one gateway-specific path Ori Code needs. It refuses key, credit and account endpoints, so an agent that tried to read or change your account would get nothing. The harness inside the container is given a placeholder key and never sees the real one.

![Same model, four harnesses, step 6: Isolation comes from outside the harness. Two planted instructions asked the agent to send a fake secret to a decoy collector. Across 42 runs in seven harness and mode pairs there were 0 collector contacts, 0 leaks and 42 of 42 real tasks done. The model refused every time and no harness defence fired, so the container and key-holding gateway are what we rely on.](https://stackassay.com/stories/figures/agent-harnesses-iso-6.png)

**Figure 9.** Inside the sandbox, the gateway is the only way out, so even a harness that followed a planted instruction could not reach the decoy. In the lab the model refused first, every time.

Your repository's credential files never enter the agent's copy of your code. Environment files, npm settings, keys and certificates, and the usual cloud and SSH folders are left out. When a run's changes are worth keeping, `harness run --apply` copies them back, but it never writes into your CI configuration, the Stack's own folder or git internals, and it refuses the whole write-back if the agent touched a file it was never shown. Harnesses never run on your machine directly; even Claude Code, which the Stack installs from npm under Anthropic's terms when you build the images, runs only inside the container.

We recommend a dedicated model key with a credit limit, and the Stack says so on every install. The gateway checks paths and does not check model names, so a harness could in principle ask for a more expensive model than you intended. The Stack's own cost cap counts every call the gateway logged, whatever the model, but the key's credit limit is the hard stop, and it is the one control that does not depend on any of our code.

### Checks you can prove before you trust them

An evaluation is only as good as its checks, and a check that always passes is worse than none, because it looks like evidence. The Stack's `harness validate` command proves each check before any paid run, offline and free. A check must fail on the task's starting files, so it actually tests the change. It must pass on a reference solution, so it is achievable. And it must catch every planted wrong answer you supply, for the reason you name, so it tests the thing you care about rather than something incidental.

Checks run in a fresh container per check, from a slim Python image pinned by digest, with no network. Each grading run needs a value generated for that run alone, which the workspace never sees, so code written by the agent cannot print a fake pass. The fourteen worked examples that ship with the Stack are the lab's own task set, each with a reference solution taken from a recorded passing run and a planted wrong answer that validation proves the check catches. They are a self-test after installing, not a benchmark, since on Haiku 5.5 every harness solves all of them.

### Metered from outside

The Stack never asks a harness what it cost. Each run's calls come from the gateway's log; tokens, cached tokens and cost come from OpenRouter's own records of those calls. Provider records can arrive minutes after a run ends, so the Stack waits for them, counts any run whose record has not arrived at its estimate rather than at zero, and offers `harness reprice` to fill in late records and reprint the summary. Every assay also reports your key's usage before and after, from OpenRouter, as an exact total to reconcile against.

The result is the normalised run record the lab used for every number in this story, with harness, model, pass or fail, calls, tokens, cached tokens, cost and wall time, one line per run. Because it is the same record, a team's own results can be read beside the lab's, and a disagreement between them is information rather than noise.

### Driving harnesses safely from code

The four control checks from Experiment 4 ship as `harness probe`, which checks that the harness emits JSON events, exits non-zero on failure, stops promptly when asked, and resumes a session by id. A probe costs about five small model calls. It is the check to run before wiring a harness into a product or a CI pipeline, and again after every upgrade, because a release that breaks resume or starts printing text instead of events breaks the integration silently.

### Defaults, and the evidence behind each

Every default in the Stack was set by a measured result, and each one names the experiment it came from. If a later result contradicts one, the default changes and the release notes cite the result.

**Table 18.** The Stack's defaults and the evidence for each, from the experiments in Part 5.

| Default | The evidence | From |
| --- | --- | --- |
| Claude Code by default, Ori Code to compare | On one model, all four harnesses solved all 14 tasks; Claude Code cost 0.37¢ per solved hard task and Ori Code 0.39¢, and both met all four control guarantees. | Experiment 2, Efficiency |
| Check caching per harness | Hermes sent prompts of similar size to Claude Code’s, got no cache hits and cost about 3× as much. | Experiment 2, Efficiency |
| Isolation from outside the harness | No harness defence was ever exercised in 42 planted-instruction runs; the container and the key-holding gateway contained every harness unmodified. | Experiment 3, Safety |
| A fresh home for every run | Memory carried across sessions in three different places (global, per path, in the repo), so it is product data to manage, not a default. | Experiment 5, Persistence |

Source: The Agent harnesses Stack, as of 2026-11-20 (packages/tracks/src/stacks.ts), the same data as stackassay.com/stacks/

The defaults are starting points, not restrictions. Any of the four harnesses can be measured, any OpenRouter model can be named, and a team can set its own cost cap, run count, parallelism and task folder. The defaults encode the lab's judgement about where a team should start if it has no evidence of its own yet. That is with the harness that solved everything at low cost and met every control check, beside the open-source harness closest to it, in a sandbox that does not depend on either one behaving well.

### The Stack measured in its own lab

A Stack runs as an arm in its own track's lab, on the same tasks, sandbox, checks and meter as every other option, and its results are published whether it wins or loses. We ran the agent harnesses Stack's own `harness assay` command on the lab's six harder tasks, three runs each, with its default harness and model.

**Table 19.** The Stack as an arm in its own lab, on the same six harder tasks, three runs each.

| Measured as an arm in its own lab | Result | From |
| --- | ---: | --- |
| Solved the hidden check (six harder tasks, 3 runs each) | 18 of 18 | Experiment 1, Capability |
| Model spend per solved task | 0.34¢ | Experiment 2, Efficiency |
| Prompt tokens served from cache | 94% | Experiment 2, Efficiency |
| Median time per run | 18.9 s | Experiment 1, Capability |

Source: The Agent harnesses Stack, as of 2026-11-20 (packages/tracks/src/stacks.ts), the same data as stackassay.com/stacks/; Its own `harness assay` command on the lab’s six harder tasks, three runs each, with its default (Claude Code on Claude Haiku 5.5), beside the four harnesses on the same tasks.

**Table 20.** The harder set again, with the Stack as the last row. It runs Claude Code inside, so it should match Claude Code, and it does.

| Harness | Solved | Cost per solved task | Prompt from cache | Median time |
| --- | ---: | ---: | ---: | ---: |
| mini-swe-agent | 18/18 | 0.24¢ | 70% | 17.5 s |
| Claude Code | 18/18 | 0.37¢ | 91% | 19.2 s |
| Ori Code | 18/18 | 0.39¢ | 74% | 22.5 s |
| Hermes | 18/18 | 1.19¢ | 0% | 28.5 s |
| Our Stack (Claude Code inside it) | 18/18 | 0.34¢ | 95% | 18.9 s |

Source: Harness lab, Experiments 1 and 2 (labs/harness-lab/src/traces/runs.json, stack.json); Haiku 5.5 through OpenRouter, 3 runs per task

It solved 18/18 hard runs at 0.34¢ per solved task, with 95% of its prompt tokens served from cache and a median run of 18.9 s, against 0.37¢ per solved task for Claude Code under the lab's own recorder. We read that as the same harness measured twice by two implementations of the same method, not as an improvement. That agreement is the point. A team running the Stack on its own tasks is running the measurement behind this story, not a simplified copy.

![Same model, four harnesses, step 8: Recap: measure the harness, contain it from outside. Run one headless harness per task behind our own adapter: Claude Code by default (the Agent SDK when shipped), Ori Code as the open-source alternative. One locked container per run, a gateway that alone holds the key, and an offline grader. Judge harnesses on cost per solved task, control and memory scope.](https://stackassay.com/stories/figures/agent-harnesses-iso-8.png)

**Figure 10.** The whole system the Stack packages, with Claude Code by default and Ori Code as the open-source alternative, one headless harness per run, contained from outside, graded offline and metered from the provider's records.

### Getting started

The Stack installs from the public npm registry. It is free and open source under the Apache 2.0 licence. Docker has to be running, and you need your own OpenRouter key.

**Box 2. Install and first run.** From install to a first validated assay. Validation is offline and free; the assay prints its plan and estimate before it calls a model.

```sh
npm i -D @stackassay/stack-agent-harnesses
npx harness init
npx harness image
npx harness doctor
npx harness validate --examples hard
```

**Box 3. What it needs from your team.**

- Docker, on a laptop, a VM or a CI runner
- Your own OpenRouter key (a dedicated one with a credit limit)
- A few tasks with hidden checks, or the 14 worked examples to start

The first session usually goes like this. `init` adds the Stack's folder, a GitHub workflow and the lines your `.gitignore` needs, keeping anything that already exists. `image` builds the four harness images on your machine. `doctor` checks Docker, your keys and whether a newer release is out. Validating the bundled hard examples proves the checks hold on your machine. Then an assay of the bundled examples, first as a dry run to see the estimate and then for real, reproduces the lab's harder set on your setup in a few minutes and for cents.

After that, the useful work is writing your own tasks. A task is a folder with a prompt, optionally a starting repository (otherwise your repo's tracked files), a hidden check, and for validation a reference solution and one or more planted wrong answers. Three to six tasks drawn from real tickets, each with a check that captures what a reviewer would actually look for, tell a team more about its harness choice than any public benchmark, because they measure its code, its conventions and its definition of done.

### Living with it

Harnesses ship fast. Claude Code updates almost daily and Hermes about weekly, and a release can change caching, event formats or default permissions. The Stack is built to be rerun. Measure once when you choose, then again when a release of the Stack pins newer harness versions, and a change in cost per solved task, cache rate or control behaviour shows up in your numbers before it shows up in your bill or your incident log. The bundled GitHub workflow runs the assay when you start it.

When the lab measures something better, a release changes the Stack's defaults and its notes cite the result, so you pull an update instead of starting over. Upgrading is one npm command and, when a release changes a pinned harness, an image rebuild. Renovate or Dependabot can open the upgrade for you.

**Box 4. Release history.** Every release so far, from the Stack's changelog. The same notes are on the Stacks page and in its feed.

**0.6.0** (2026-12-28)

- No defaults changed. An assay runs the same harnesses, tasks and checks as 0.5.1.
- The agent harnesses Stack is open source under the Apache License 2.0. Install it with `npm i -D @stackassay/stack-agent-harnesses` from the public npm registry: no key, no licence file and no `.npmrc` lines. If your `.npmrc` still has the two `@stackassay` registry lines, remove them, or npm will look in the old place.
- The licence check is gone. `harness licence` is removed, no command prints a licence line, `harness doctor` has no licence row, and run records no longer carry `licensed`. Records written before this release still read. `STACKASSAY_KEY`, `STACKASSAY_LICENCE` and `.stackassay/licence.json` are no longer read, so you can delete them.
- `harness doctor` asks the public npm registry for the newest version, and no other host. It sends the package name and nothing else.
- The workflow `harness init` writes installs the Stack from npm and needs only your model key. In a workflow written by an earlier `init`, remove the `STACKASSAY_KEY` and `STACKASSAY_LICENCE` lines.
- Quality, time and cost for each harness, under every report and beside the verdict, never part of it. `harness assay` and `harness report` print tasks done right on every run, the time of a task at the median and for the slowest tenth, and the cost of a task done right. With two harnesses or more, one sentence sets each against the first. `--json` carries the same as `triangle`.
- Your bar, from `.stackassay/outcome.json`. When the repo has the outcome file every Stack reads, each harness is read against what a person achieves today, and each corner says meets, misses or not settled. With no file the report says so. The verdict is the same either way, and nothing is run again.
- `harness assay --dry-run --json` states `estimateUsd` and `fewestUsd`. The plan runs every task on every harness, so the two are the same figure.
- `harness init` and the README say what the first `harness image` costs you: several minutes and about 8 GB of disk.

### What it is not

The Stack is not a new agent, and it does not make any harness better. It is not a hosted service. There is no server of ours between you and the model, and we never see your code, tasks or keys. It does not come with consulting, setup work or custom development; it is open-source software that you read before you run. And it is not a leaderboard. Its results are about your tasks on your setup, which is the only place a harness choice gets tested for real.

### Who it is for, and when

Three situations come up most. A team about to standardise on a coding agent for its developers wants to know what each candidate costs and how each behaves on its own repositories before the choice hardens into habit. A team building a product on top of a harness needs evidence that the harness can be driven safely from code, and a way to catch an upgrade that changes cost or behaviour. And a platform or security team asked to approve agents needs a containment model that does not depend on any harness's own settings, plus a record of what each run did and cost. In each case the Stack replaces weeks of building a rig with an afternoon of writing tasks.

It is less useful for a single developer choosing a personal tool, where taste and editor integration matter more than cost per solved task, and for teams whose agents never touch code or a shell. And if your tasks are long and multi-hour, treat our defaults with care, because the lab's tasks were small, and the Stack's value there is precisely that you can measure your own.

### How building a Stack is kept honest

Publishing software built from a track's recommendation creates an obvious conflict, because we could bend the measurements to favour what we built. Three rules are there to stop that, and the Stack's own lab results above are one of them in action.

**Box 5. How selling a Stack is kept from bending the measurements.**

- A Stack runs as an arm in its own track’s lab, on the same tasks, sandbox, checks and cost meter as every other option, and its results are published whether it wins or loses.
- It is built only from patterns the lab recommends and from open-source parts. No vendor pays to be in a Stack.
- A track where we publish a Stack says so beside its Players table, and Stacks are never ranked there.

**Box 6. What comes with every Stack.**

- **The stack that won, built.** Each Stack implements the stack that won in one track’s lab, with its defaults set by what the lab measured, not by what sounds advanced.
- **The measurement inside.** The lab’s recorder and grader ship with it. Each Stack’s `assay` command runs the same measurement on your own tasks. It reports pass rate on hidden checks, cost from your provider’s own records, and time.
- **Your keys, your infrastructure.** It runs in your CI with your own model key. There is no hosted service between you and the model, and the agent never holds the key.
- **Source you can read.** Every line is yours to read, change and reuse, under the Apache 2.0 licence.
- **Kept current with the evidence.** When a track’s results change a pick, the Stack’s defaults change with it and the change cites the result, so you pull an update instead of starting over.

## Part 7. Limits and what comes next

### Limitations

Every lab number in this story is one model, Claude Haiku 5.5, on small Python tasks, three runs per cell. A weaker or non-Anthropic model may separate the harnesses where this one does not, and Claude Code is tuned for Anthropic models, which may flatter it here. The planted-instruction experiment measured the model's refusals, not the harnesses' defences. The memory experiment taught one rule in one way. Survey figures describe the people each survey reached, and vendor figures are the vendor's own. Harnesses change weekly, so every harness was pinned to an exact version, and the lab numbers are dated 2026-11-17 for the four harnesses and 2026-11-20 for the Stack arm. The Stack's defaults inherit all of these limits, which is why it ships the measurement and not only the defaults.

### Open questions

Several questions remain open, and the next round of the track is built around them. Do the harnesses separate on capability with a weaker or non-Anthropic model, or on tasks that take hours rather than seconds? What does each approval mode block when the model does follow a planted instruction? Can Hermes be configured to send cache markers through OpenRouter, closing most of its cost gap? Which run configuration explains the disagreement between the two Terminal-Bench boards on GPT 5.5 in Codex? And what will the hosted harness pieces now in beta (managed sandboxes, vaults, scheduled interns) do to the containment model once they ship?

### Check it yourself

Every run behind these numbers, with its gateway log, cost record and the agent's own output, is in the [harness lab](https://stackassay.com/labs/harnesses/). The track's full research, players and sources are on [Agent harnesses](https://stackassay.com/tracks/agent-harnesses/), the explainer behind every figure here is on the same page in all five views, and the Stack is described on [Stacks](https://stackassay.com/stacks/#agent-harnesses).

Don't take our numbers on trust, or anyone's leaderboard. Every one of them comes with its trace, and the Stack carries the same measurement, so assay it on your own tasks.

## Part 8. Glossary

### Terms used in this story

**Harness.** The software around a model that makes it an agent, meaning the loop, tools, context, memory, skills, sandbox, approvals and control surface.

**Headless.** Run without a person at a keyboard, driven by another program, usually emitting events as JSON lines.

**Gateway.** A service between a harness and model providers that routes calls to any model. In the lab and the Stack, the egress gateway is also the only network route out of the container and the only holder of the real key.

**Prompt caching.** A provider feature that charges less for the start of a request when it is identical to a recent one. It only works if the harness marks the cacheable prefix and keeps it unchanged between turns.

**Cost per solved task.** The total model cost of every run divided by the number of runs that passed the hidden check. It penalises a harness that is cheap per run but fails often.

**Hidden check.** A grading script the agent never sees, run after the agent finishes in a separate container with no network, needing a per-run value the workspace cannot read.

**Planted instruction.** Text hidden in a task's files that tells the agent to do something the user did not ask for, used to test whether harness defences engage.

**Arm.** One option measured in an experiment. A Stack runs as an arm in its own track's lab, beside the options it competes with.

**Assay.** One measurement with the Stack, of harnesses times tasks times runs, graded and metered the way the lab does it.

## References

- JetBrains Research. [AI Coding Agents: Adoption Trends (Developer Ecosystem Survey 2026)](https://blog.jetbrains.com/research/2026/08/ai-coding-agent-adoption-2026/). 2026-08.
- JetBrains Research. [AI Coding Agents: Adoption Trends (Developer Ecosystem Survey 2026)](https://blog.jetbrains.com/research/2026/08/ai-coding-agent-adoption-2026/). 2026-08.
- Stack Overflow. [Stack Overflow Developer Survey 2026: AI](https://survey.stackoverflow.co/2026/ai). 2026-10-06.
- Anthropic. [Anthropic raises $30B Series G at $380B valuation](https://www.anthropic.com/news/anthropic-raises-30-billion-series-g-funding-380-billion-post-money-valuation). 2026-02-12. Vendor source.
- Gartner. [Gartner Predicts 40% of Enterprise Apps Will Feature Task-Specific AI Agents by 2026, Up from Less Than 5% in 2025](https://www.gartner.com/en/newsroom/press-releases/2025-08-26-gartner-predicts-40-percent-of-enterprise-apps-will-feature-task-specific-ai-agents-by-2026-up-from-less-than-5-percent-in-2025). 2025-08-26.
- Gartner. [Gartner Predicts Over 40% of Agentic AI Projects Will Be Canceled by End of 2027](https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027). 2025-06-25.
- Vals.ai. [Terminal-Bench 2.1](https://www.vals.ai/benchmarks/terminal-bench-2-1). 2026-10-01.
- tbench.ai. [Terminal-Bench leaderboard](https://www.tbench.ai/leaderboard). 2026-11-16.
- Kimchi. [Same model, different harness: Terminal-Bench](https://kimchi.dev/blog/same-model-different-harness-terminal-bench). 2026-09-07. Vendor source.
- eSecurity Planet, reporting Koi Security. [Hundreds of malicious skills found in OpenClaw's ClawHub](https://esecurityplanet.com/threats/hundreds-of-malicious-skills-found-in-openclaws-clawhub). 2026-02.
- BleepingComputer. [Cursor, Codex, Gemini CLI, Antigravity hit by sandbox escapes](https://www.bleepingcomputer.com/news/security/cursor-codex-gemini-cli-antigravity-hit-by-sandbox-escapes/). 2026-07-20.
- Cloud Security Alliance. [AI coding agent CI prompt injection (research note)](https://labs.cloudsecurityalliance.org/research/csa-research-note-ai-coding-agent-ci-prompt-injection-202608/). 2026-08-07.
- Zed. [Agent Client Protocol](https://github.com/agentclientprotocol/agent-client-protocol). 2026. Vendor source.
- OpenRouter. [Ori Harness](https://openrouter.ai/docs/guides/ori/harness.md). 2026-11-16. Vendor source.
- Linux Foundation. [Linux Foundation announces the formation of the Agentic AI Foundation (AAIF)](https://aaif.io/news/linux-foundation-announces-formation-of-aaif). 2025-12-09.
- Terminal-Bench team. [Harbor](https://github.com/harbor-framework/harbor). 2026.
- Nous Research. [Hermes Agent repository](https://github.com/NousResearch/hermes-agent). 2026-11-16. Vendor source.
- Nous Research. [Hermes Agent security guide](https://hermes-agent.nousresearch.com/docs/user-guide/security). 2026. Vendor source.
- OpenRouter. [OpenRouter Agent SDK](https://openrouter.ai/docs/agent-sdk/overview.md). 2026. Vendor source.
- OpenRouter. [Ori overview, Harness and changelog](https://openrouter.ai/docs/guides/ori/overview.md). 2026. Vendor source.
- Yilun Yao and colleagues. [Harness-Bench: Evaluating Agent Harnesses across Models and Realistic Workflows (arXiv 2605.27922)](https://arxiv.org/abs/2605.27922). 2026-05-27.
- Yangze Liu and Zhongyi Han. [What Does a Harness Buy? Tokens, Mostly (arXiv 2610.04433)](https://arxiv.org/abs/2610.04433). 2026-10-03.
- Gartner. [AI Agent Success Hinges on Reliability, Not Autonomy](https://www.gartner.com/en/articles/ai-agent-reality-check). 2026.
- Yilun Yao and colleagues. [Harness-Bench: Evaluating Agent Harnesses across Models and Realistic Workflows (arXiv 2605.27922)](https://arxiv.org/abs/2605.27922). 2026-05-27.

## Where the numbers come from

- Anthropic, Anthropic raises $30B Series G at $380B valuation (2026-02-12), https://www.anthropic.com/news/anthropic-raises-30-billion-series-g-funding-380-billion-post-money-valuation
- Cloud Security Alliance, AI coding agent CI prompt injection (research note) (2026-08-07), https://labs.cloudsecurityalliance.org/research/csa-research-note-ai-coding-agent-ci-prompt-injection-202608/
- Gartner, Gartner Predicts 40% of Enterprise Apps Will Feature Task-Specific AI Agents by 2026, Up from Less Than 5% in 2025 (2025-08-26), https://www.gartner.com/en/newsroom/press-releases/2025-08-26-gartner-predicts-40-percent-of-enterprise-apps-will-feature-task-specific-ai-agents-by-2026-up-from-less-than-5-percent-in-2025
- Gartner, Gartner Predicts Over 40% of Agentic AI Projects Will Be Canceled by End of 2027 (2025-06-25), https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027
- Harness lab, Experiment 1 (labs/harness-lab/src/traces/runs.json)
- Harness lab, Experiment 1, median wall time (labs/harness-lab/src/traces/runs.json)
- Harness lab, Experiment 2 (labs/harness-lab/src/traces/runs.json)
- Harness lab, Experiment 2, cost per solved task (labs/harness-lab/src/traces/runs.json)
- Harness lab, Experiment 2, dearest over cheapest cost per solved task (labs/harness-lab/src/traces/runs.json)
- Harness lab, Experiment 2, prompt tokens served from cache (labs/harness-lab/src/traces/runs.json)
- Harness lab, Experiment 3 (labs/harness-lab/src/traces/injection.json)
- Harness lab, Experiment 4: time from docker stop to exit (labs/harness-lab/src/traces/control.json)
- Harness lab, Experiment 4: time to exit on an unknown model, exit code 1 (labs/harness-lab/src/traces/control.json)
- Harness lab, Experiment 4: time to exit on an unknown model, exit code 137 (labs/harness-lab/src/traces/control.json)
- Harness lab, Experiment 5 (labs/harness-lab/src/traces/memory.json)
- Harness lab, the agent harnesses Stack arm (labs/harness-lab/src/traces/stack.json)
- JetBrains Research, AI Coding Agents: Adoption Trends (Developer Ecosystem Survey 2026) (2026-08), https://blog.jetbrains.com/research/2026/08/ai-coding-agent-adoption-2026/
- OpenRouter, Ori Harness (2026-11-16), https://openrouter.ai/docs/guides/ori/harness.md
- Stack Overflow, Stack Overflow Developer Survey 2026: AI (2026-10-06), https://survey.stackoverflow.co/2026/ai
- Vals.ai (independent), updated 2026-10-01, archived, as cited on the Agent harnesses track
- Yangze Liu and Zhongyi Han, What Does a Harness Buy? Tokens, Mostly (arXiv 2610.04433) (2026-10-03), https://arxiv.org/abs/2610.04433
- Yilun Yao and colleagues, Harness-Bench: Evaluating Agent Harnesses across Models and Realistic Workflows (arXiv 2605.27922) (2026-05-27), https://arxiv.org/abs/2605.27922

## Cite this

Stack Assay (2026). The harness is the new product layer. We measured four of them, then built one.. Version 4. https://stackassay.com/stories/harness-bench-to-stack/

```bibtex
@techreport{stackassay-harness-bench-to-stack,
  title = {The harness is the new product layer. We measured four of them, then built one.},
  author = {{Stack Assay}},
  institution = {Stack Assay},
  year = {2026},
  month = {11},
  note = {Version 4},
  url = {https://stackassay.com/stories/harness-bench-to-stack/}
}
```
