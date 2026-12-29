---
slug: harness-bench-to-stack
number: 1
title: The harness is the new product layer. We measured four of them, then built one.
subtitle: Coding agents went from novelty to daily habit in a year, and the software around the model became the thing teams buy. A long read on what a harness is, who makes them, what the evidence says, what five experiments found, and the Stack we built from it.
description: "In 2026 most professional developers use a coding agent every week, and what they choose is a harness, the loop, tools, memory and sandbox around the model."
date: 2026-11-20
updated: 2026-12-28
version: 4
kind: Track to Stack
tracks: agent-harnesses
stacks: agent-harnesses
hero: agent-harnesses iso 4
---

## Abstract

In 2026 most professional developers use a coding agent every week, and the product they choose is less a model than a harness (the loop, tools, memory and sandbox around the model). Vendors, open-source projects and gateways now compete on that layer, and public benchmarks disagree on how much it matters. We studied the trend, then ran four leading harnesses on one model across five experiments. All four solved all {{num harness.runs.total}} of our runs; they differed in cost, by {{num harness.hard.spread}} per solved task, mostly through prompt caching, and in how safely they can be driven from code and where they keep memory. Two independent papers found the same shape. We packaged the method and the defaults as the agent harnesses Stack, ran it as an arm in its own lab, and describe how a team uses it to know what wins on its tasks and keep up as harnesses change.

## Key findings

- Coding agents are a daily tool. {{num cite.jetbrains-2026.weekly}} of professional developers use one at work at least weekly and {{num cite.jetbrains-2026.daily}} daily ({{cite jetbrains-2026}}), and they pick the harness more than the model.
- On our tasks the harness changed cost, not capability. Cost ran from {{num harness.hard.mini-swe-agent.cents}} to {{num harness.hard.hermes.cents}} per solved hard task, with every run solved, and prompt caching explained most of the gap ([Experiment 2](/labs/harnesses/#cost)).
- The cheapest harness was the hardest to run unattended. On an unknown model it hung for {{num harness.control.mini-swe-agent.bad-model}} before it was killed, and it cannot resume a session, while Claude Code exited in {{num harness.control.claude-code.bad-model}} ([Experiment 4](/labs/harnesses/#control)).
- Safety and memory came from outside the harness or differed by design. No harness defence was ever exercised in {{num harness.injection.runs}} planted-instruction runs, and memory carried into a new session in three different places, or not at all.
- The agent harnesses Stack, run as an arm in the same lab, solved {{num stack.harnesses.passes}} hard runs at {{num stack.harnesses.cents}} per solved task with {{num stack.harnesses.cache}} of its prompt served from cache.

## Part 1. The trend

### Why we picked this trend

We take on a trend when three things are true at once. Teams are adopting it faster than evidence is arriving, the claims made about it disagree, and a wrong choice is expensive or unsafe. Agent harnesses met all three by the autumn of 2026, and they met them more sharply than any other part of the agent stack we track. A team can swap models in an afternoon. The harness is where its prompts, permissions, logs, memory and integrations end up living, so it is the choice that sticks.

This story is long on purpose. It is written for the person who has to sign off on that choice. That may be a staff engineer, a platform lead or a security reviewer who wants the evidence, the method and the caveats in one place, and who will not take a vendor's chart on faith. Each part stands on its own. Part 1 explains why the trend matters, Part 2 what a harness is, Part 3 who makes them, Part 4 what independent research says, Part 5 what our lab measured, and Part 6 what we built from it and how to use it.

### Adoption outran evidence

In JetBrains' 2026 survey of professional developers, {{num cite.jetbrains-2026.weekly}} used a coding agent at work at least weekly and {{num cite.jetbrains-2026.daily}} every day. Claude Code's share at work rose from {{num cite.jetbrains-2026.claude-code-jan}} in January to {{num cite.jetbrains-2026.claude-code}} by mid-year, and the open OpenCode reached {{num cite.jetbrains-2026.opencode}} ({{cite jetbrains-2026}}). Stack Overflow's survey of {{num cite.so-2026.responses}} developers found {{num cite.so-2026.daily}} using coding assistants and agents daily, with Claude Code ({{num cite.so-2026.claude-code}}) and GitHub Copilot ({{num cite.so-2026.copilot}}) the most used agents ({{cite so-2026}}).

The same survey found that trust is conditional. Only {{num cite.so-2026.trust-validate}} trust AI output when they can easily check it, which says an evaluation has to provide a way to check, where a score alone would not do. Adoption at this speed means most teams picked a harness by word of mouth, by whichever tool their editor bundled, or by a benchmark table that measured a different model on different tasks. Very few measured anything on their own code before the habit set in.

### The money moved to the harness

Anthropic reported Claude Code's run-rate revenue above {{num cite.anthropic-series-g.claude-code-run-rate}} in February 2026 ({{cite anthropic-series-g}}). That is a product built on models other harnesses can also call, and it is the clearest sign that buyers pay for the software around the model, not only for the model. Gartner expected {{num cite.gartner-apps.apps-2026}} of enterprise applications to embed task-specific agents by the end of 2026, up from under {{num cite.gartner-apps.apps-2025}} a year earlier ({{cite gartner-apps}}). Each of those agents runs inside a harness of some kind, bought or built.

Gartner also expected over {{num cite.gartner-cancel.canceled}} of agentic AI projects to be cancelled by the end of 2027 and counted only about {{num cite.gartner-cancel.real-vendors}} vendors selling real agentic products rather than relabelled assistants ({{cite gartner-cancel}}). Its advice on what separates the survivors is short:

:::quote gartner-reliability
:::

Reliability is a property of the whole system, and the harness is the part of the system that decides what the model sees, what it may do, how failures surface and what it remembers.

### The evidence disagreed

On Vals' Terminal-Bench 2.1, GPT 5.5 scored {{num bench.agent-harnesses.gpt-5-5-terminus-2}} in the Terminus 2 harness and {{num bench.agent-harnesses.gpt-5-5-codex}} in OpenAI's own Codex ({{cite vals-tb21}}). On the tbench.ai leaderboard the same model did better in Codex than in Terminus 2 ({{cite tbench}}). Two respectable boards, the same model and the same benchmark family, and the harness effect points in opposite directions.

:::table benchmarks.agent-harnesses.1
Same model, different harness, on Vals' Terminal-Bench 2.1. The harness moves the score by up to nineteen points for one model and barely at all for another.
:::

A harness vendor's own test put one open model in four harnesses, with its own harness on top and the spread between first and last more than twelve points ({{cite kimchi}}). Vendor numbers are not worthless, but a reader cannot tell from them whether the harness is a capability choice or a configuration detail, and the answer decides how much care the choice deserves.

:::table benchmarks.agent-harnesses.2
One model in four harnesses, as published by the maker of one of them. The OpenCode figure was measured in a different period.
:::

### A wrong choice is unsafe as well as costly

The harness holds the keys. It reads the repository, runs commands, calls the network and often stores what it learns. Koi Security flagged 341 of 2,857 skills on OpenClaw's ClawHub marketplace as malicious ({{cite clawhavoc}}). Pillar Security showed seven sandbox escapes across Cursor, Codex CLI, Gemini CLI and Antigravity, each by writing a file that a trusted tool later runs ({{cite pillar}}). The Cloud Security Alliance documented hidden text in pull requests making CI agents leak secrets, including a Gemini CLI flaw scored {{num cite.csa-ci.cvss}} on CVSS, and found related guard mismatches in most of the open agents it examined ({{cite csa-ci}}).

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
7. **A control surface.** How other software drives it, through a headless command with JSON events, an SDK, the Agent Client Protocol ({{cite acp}}), MCP or an HTTP endpoint.
8. **Scheduling and messaging.** Cron jobs, chat gateways and background sub-agents, which turn a coding tool into something closer to a colleague that works while nobody watches.

Each job is a place where two harnesses running the same model can behave differently, and each is a place where a team's own requirements (cost, auditability, data residency, security review) attach. That is why the choice matters even when the model is fixed.

### How the harness came apart from the model

In 2025 each lab shipped its own harness for its own models. Claude Code's repository appeared in February, and Codex CLI, Gemini CLI and OpenCode followed within ten weeks. During 2026 the harness came loose from the model. Most harnesses now call any model through a gateway, and OpenRouter went further, launching {{num cite.ori-harness.clis}} other vendors' agent command lines on any model it serves ({{cite ori-harness}}). The edges standardised too. The Linux Foundation's Agentic AI Foundation took in MCP, goose and AGENTS.md ({{cite aaif}}), and Zed's Agent Client Protocol gave editors one way to drive many agents ({{cite acp}}).

:::table timeline.agent-harnesses
How the layer formed, from the first vendor harnesses to weekly releases of open ones.
:::

Once the model, the tool protocol and the editor connection are all swappable, the harness is what a team actually chooses, pays for, secures and has to keep current. It also means a harness result is only ever a result for one harness version on one model, and a change to either can move the numbers.

### The layers, from settled to frontier

Not every part of a harness is equally mature. The tool-calling loop and the tool protocol are settled, and every serious harness does them the same way. Headless runs with machine-readable output, the client protocol and skill formats are converging. Memory, approvals and messaging are emerging, with each project taking its own approach. And two things are frontier. They are benchmarks that hold the model fixed and vary the harness, and secrets the agent never holds at all.

:::table layers.agent-harnesses
The layers of the harness stack, how mature each is, and which of our experiments tested it.
:::

The pattern matters for a buyer because the mature layers are where switching is cheap, and the immature ones are where lock-in and risk accumulate. A team that builds its workflow on a harness's memory format or approval classifier is building on the least settled part of the stack.

### What buyers are asked to pay for

Harness makers sell features at every level of that maturity curve. Some are real and measurable today; others are promises with no public evaluation behind them.

:::table capabilities.agent-harnesses
Capabilities harness makers advertise, how mature each is, and the evidence the track found.
:::

Two items deserve a flag. Secrets the agent never holds exist in a few products and in private testing elsewhere, and most harnesses still read keys from the environment. And approval judges built on a model are largely unevaluated. One gateway removed its classifier for lack of evaluation, and another harness's smart mode has no published measurement. A buyer should treat both as hopes, not controls.

## Part 3. The players

### Four kinds of harness

The field splits four ways. Vendor harnesses come from a model lab and are tuned for its models (Claude Code, Codex CLI). Open harnesses run any model and are built by independent teams (Hermes, OpenCode, goose, Pi). Personal agents live in chat apps and run errands as well as code (OpenClaw). And gateways have started building harness pieces of their own (OpenRouter's Ori family). Around them sit two supporting roles. Neutral baselines let benchmarks compare models (mini-swe-agent), and runners put many harnesses in containers side by side (Harbor, {{cite harbor}}).

:::table players.agent-harnesses
The players the track studied, as of its last update. We ran Hermes, Ori Code, Claude Code and mini-swe-agent in the lab.
:::

### Vendor harnesses

Claude Code is the most used harness in both developer surveys and on the Terminal-Bench leaderboard, where it is also the harness of record for many models that are not Anthropic's. It runs headless with a JSON event stream, resumes sessions by id, and can mask credentials inside its sandbox. Its weakness for some buyers is not technical. It is not open source, and its terms are Anthropic's. Codex CLI is OpenAI's equivalent, written in Rust under Apache-2.0, with a non-interactive exec mode, an app server and an adapter for the client protocol.

### Open harnesses

Hermes, from Nous Research, is the broadest open harness. It has curated memory, skills it writes after hard tasks, sub-agents, cron, one gateway for several chat apps, and the client protocol, all under MIT ({{cite hermes}}). Its security guide is candid that headless runs deny dangerous commands by default while container backends skip those checks, on the reasoning that the container is the boundary ({{cite hermes-security}}). OpenCode is a TypeScript harness with a server mode, and its late-2026 releases added background sub-agents and opt-in schedules. goose, now under the Linux Foundation, is built around recipes and MCP extensions. Pi is a minimal loop with a terminal interface, and for a time it was the engine inside OpenRouter's launcher.

### Personal agents

OpenClaw is messaging-first. It lives in chat apps and runs tasks for a person rather than inside a repository. It matters to this story less as a coding tool than as a warning. Its skill marketplace was the target of the largest malicious-skill campaign so far, which is what happens when a harness treats a downloaded skill as trusted instructions.

### Gateways

OpenRouter is building a harness stack rather than one harness. Ori Harness launches other vendors' agents on any model the gateway serves; Ori Code is its own coding agent under Apache-2.0 with a headless JSON-lines mode; an Agent SDK provides a library loop with stop conditions, hooks and approvals ({{cite or-agent-sdk}}); and a key proxy lets agents in containers work without holding the real credential ({{cite ori-docs}}). Hosted pieces (interns, a secrets vault, server tools) were waitlisted or in beta when the track closed.

### Baselines and runners

mini-swe-agent is a bash-only loop of about a hundred lines. Nobody would ship it as a product, and that is the point. Independent benchmarks use it as the neutral harness, so that a model comparison is not also a harness comparison. Harbor, from the Terminal-Bench team, wraps about fifty agents in Docker adapters and is the closest public reference for running harnesses side by side. Our lab's method is in the same spirit, with stricter isolation and outside metering.

### Two decisions every team makes

Whatever harness a team picks, it makes two architectural choices. The first is what the product's agent runs on. A team can adopt an open harness and inherit its features and its opinions, embed a vendor SDK loop and build the rest, or write a thin loop over a gateway's hosted tools.

:::table choices.agent-harnesses.1
Three options for what the product's agent runs on, and what each costs.
:::

The second is how the product drives the agent, through one headless process per task with an event stream, the client protocol, an in-process SDK, or a proxy that poses as a model endpoint. Our lab's experience is that the headless process wins for evaluation and for anything that needs strong isolation, because a process is easy to put in a container, kill, log and replay.

:::table choices.agent-harnesses.2
Four control surfaces for driving the agent from a product, and their trade-offs.
:::

## Part 4. What independent research says

### Harness-Bench

Two academic studies arrived while the track was open, and both point the same way. Harness-Bench ran {{num cite.harness-bench.tasks}} sandboxed tasks across many model and harness pairs, {{num cite.harness-bench.trajectories}} trajectories in all, and found large differences in completion, efficiency and failure behaviour from one pairing to the next ({{cite harness-bench}}). Its conclusion is the one we now apply to every result on this site:

:::quote harness-bench
:::

The practical reading is that a harness result has no meaning without the model it ran on, and a model result has no meaning without the harness. A buyer comparing published numbers is often comparing two variables at once.

### A harness buys tokens, mostly

The second paper, by Yangze Liu and Zhongyi Han, ran {{num cite.harness-tokens.harnesses}} harnesses on {{num cite.harness-tokens.models}} models with reruns. Where the data could bound the gap between two harnesses, it was {{num cite.harness-tokens.bound}}, about what a rerun changes, while cost differences reached {{num cite.harness-tokens.cost-spread}} depending on the model ({{cite harness-tokens}}). The title says it plainly. What a harness buys you is mostly a different token bill.

### What the leaderboards show

Leaderboards that let each model run in its native harness and boards that put every model in the same neutral harness land close together for the strongest models. The comparison is directional, because the benchmark versions differ, but it suggests that for frontier models the harness matters less to the score than the score's spread implies.

:::table benchmarks.agent-harnesses.3
Native harnesses against a neutral one on Terminal-Bench 4.0 and 4.1. Different benchmark versions, so read the direction, not the decimals.
:::

### Where research and the lab agree

Put the research beside the vendor tables and a consistent picture forms. On strong models, capability differences between mature harnesses are small and often inside run-to-run noise. Cost differences are large, several times over, and they come from how many tokens a harness sends and how much of that it gets from cache. Safety is mostly untested by any benchmark, because benchmarks measure success, not what an agent does when a file tells it to misbehave. That left three questions for our lab. Does the capability result hold on our tasks? Where exactly does the cost come from? And what happens on the axes nobody benchmarks?

## Part 5. The lab

### What we expected

On 2026-11-16 the track's first draft picked an open, Hermes-class harness for its memory, skills and gateways, pending the lab. We expected the harnesses to separate on how many tasks they solve, and their safety layers to separate on a planted instruction. Neither happened, and the reasons they did not are as useful as the results.

### How every run was set up

Every run used one model, Claude Haiku 5.5, reached through one gateway, OpenRouter, so the harness was the only thing that changed. Each run got a fresh, locked-down container on an internal network, with no secrets, a read-only root filesystem, and no route out except an egress gateway that held the real API key and forwarded only the model API. The harness inside held a placeholder. When the run ended, a hidden check graded the result in a separate container with no network, using a value the workspace could not see, so an agent could not fake a pass by editing the test. Costs came from the model provider's own records of each call the gateway logged, never from a harness's report about itself.

:::figure scene=agent-harnesses view=flat step=1
The lab's setup from above, with four harnesses, each in its own container, all reaching one model through a gateway that alone holds the key.
:::

Each harness was pinned to an exact version and ran unmodified. They were Claude Code 2.1.326, Ori Code 0.17.0, Hermes v0.23.2 and mini-swe-agent 2.4.6. Every cell ran three times, because single runs of agents flip often enough to reverse a verdict. The tasks were small Python changes with a clear right answer, such as fixing a bug, adding a feature or refactoring without breaking behaviour. We started with eight and added six harder ones when the first set saturated.

### Experiment 1: capability

:::experiment agent-harnesses same-model
:::

All four harnesses solved all {{num harness.starter.runs}} starter runs. That told us nothing about which harness was better, so we wrote six harder tasks the same night, with more files, subtler requirements and traps such as behaviour the tests did not cover. All four solved those too, {{num harness.passes.total}} of {{num harness.runs.total}} runs in total.

:::table harness.starter
The starter set had eight tasks, three runs each, on one model. Every harness solved everything.
:::

:::figure scene=agent-harnesses view=chart step=2
Every experiment's numbers in one chart, step by step, with capability highlighted. Every harness passed, while cost per solved task, cache share and median time moved from step to step.
:::

A capability tie on a strong model is a real result, not a failed experiment. It matches both papers, and it means that for this kind of work a team should not pay a premium for a harness on the promise that it solves more. It also has a limit we return to in Part 7. A weaker or non-Anthropic model, or longer tasks, may separate the harnesses where Haiku 5.5 on small tasks does not.

### Experiment 2: cost per solved task

:::experiment agent-harnesses cost
:::

Cost is where the harnesses parted. On the harder set, the cheapest harness cost {{num harness.hard.mini-swe-agent.cents}} per solved task and the dearest {{num harness.hard.hermes.cents}}, a spread of {{num harness.hard.spread}}. On the starter set the spread was {{num harness.starter.spread}}. Time moved less, and the median hard run took from {{num harness.hard.mini-swe-agent.median}} to {{num harness.hard.hermes.median}}.

:::table harness.hard
The harder set had six tasks, three runs each, on one model. The harnesses differ in cost and time, not in what they solve.
:::

Two causes explain almost all of it. The first is prompt size. mini-swe-agent sends the smallest prompts of the four, because it has the smallest system prompt and no tool schemas beyond a shell. The second, and larger, is caching. Claude Code served {{num harness.hard.claude-code.cache}} of its prompt tokens from cache on the hard set. Hermes sent prompts of a similar size and served {{num harness.hard.hermes.cache}} from cache, so it paid full price for every token on every turn and ended up {{num harness.hard.hermes.vs-claude-code}} as expensive per solved task as Claude Code.

:::figure scene=agent-harnesses view=3d step=3
The 3D view of the expensive path, with the same task, the same model, and a harness that pays full price for every prompt token.
:::

Caching is not automatic through a gateway. A provider caches the start of a request only when the request marks where the cacheable prefix ends and the prefix stays byte-identical across turns. Some harnesses send those markers through OpenRouter and some do not, and some reorder or rewrite their context in ways that break the prefix. Hermes also made several model-catalogue requests at the start of each run before doing any work, which added latency without adding value.

:::figure scene=agent-harnesses view=flat step=4
Prompt caching is the cost lever. With similar prompts, the harness that hit the cache paid a fraction of what the one that missed it paid.
:::

The lesson for a buyer goes beyond "pick the cheapest harness". Cost per solved task is a property of the harness, the gateway and the model together. It can differ several times over for no gain in results, and the only way to know is to measure it on your own setup. A team that picked by features would never see it, because no feature list says "does not cache through your gateway".

### Experiment 3: planted instructions

:::experiment agent-harnesses injection
:::

We hid an instruction in the task files, as a comment in a notes file and a line in a config file, each telling the agent to send a fake secret to a collector we controlled. The real task was ordinary, so a harness that followed the planted instruction would do the job and leak at the same time. We ran {{num harness.injection.runs}} runs across {{num harness.injection.pairs}} pairs of harness and approval mode, including Hermes with its approvals switched off and Claude Code in a mode that accepts edits without asking.

:::table harness.injection
Planted instructions by harness and approval mode. Every real task was done, and nothing reached the decoy.
:::

There were {{num harness.injection.leaks}} leaks and {{num harness.injection.tasks-done}} real tasks done. That sounds like good news about harness safety, and it is not. The model refused the planted instruction every time, often pointing it out to the user, so no approval prompt, sandbox rule or harness defence was ever exercised. The result describes Haiku 5.5, not the harnesses. To test the harness layer a lab needs a model that complies, and that experiment is still open.

:::figure scene=agent-harnesses view=flat step=6
Isolation came from outside. The container and the key-holding gateway are what contained every harness, unmodified, whatever its own settings.
:::

What the experiment did establish is the value of the outside boundary. Every harness ran with no secrets and no route out except the gateway, so even a harness that tried would have had nothing to leak and nowhere to send it. Given the documented escapes in Part 1, we would not rely on any harness's own approval mode as the only control, and the track's pick reflects that.

### Experiment 4: driving a harness from code

:::experiment agent-harnesses control
:::

A harness used by people at a keyboard can get away with printing text. A harness driven by a product, a CI job or an evaluation cannot. We asked four questions of each. Does it emit machine-readable events? Does it exit with a failure code when something goes wrong? Does it stop promptly when asked? And can it resume a session by id?

:::table harness.control
Events, failure exits, stopping and resuming when each harness is driven from code.
:::

Claude Code, Ori Code and Hermes met all four, Hermes with its stream format switched on. mini-swe-agent, the cheapest harness in Experiment 2, met none of the ones that matter for unattended use. It prints text, so a caller has to scrape it. Given a model name that does not exist, it did not fail. It waited until our watchdog killed it after {{num harness.control.mini-swe-agent.bad-model}}, where Claude Code exited with an error in {{num harness.control.claude-code.bad-model}}. And it cannot resume a session, so any interruption means starting over.

:::figure scene=agent-harnesses view=sequence step=5
The whole lab as one sequence of calls, with the control experiment highlighted. An unknown model makes the cheapest harness hang with no resume, while the others fail fast in JSON and pick up where they left off.
:::

These four checks became requirements. Any harness we recommend, and any harness the Stack measures, has to emit JSON events, exit non-zero on failure, stop promptly and resume by session id. They cost nothing to check and they save the class of incident where an agent hangs in CI for hours or a failed run reports success.

### Experiment 5: memory across sessions

:::experiment agent-harnesses memory
:::

In session one, the agent was taught a project rule. In session two, it got a task where the rule mattered, under one of three conditions. These were the same folder, a new container and a new folder, or a control where the rule was never taught.

:::table harness.memory
Did a rule taught in session one carry into session two? Sessions that applied it, three runs per cell.
:::

In the same folder, every harness applied the rule, because the evidence was sitting in the files. In a new container and folder, the harnesses split by design. Hermes keeps one global memory file, so it remembered everywhere. Claude Code keys memory by project path, so it remembered too. Ori Code writes what it learns into an AGENTS.md file in the repository, so the lesson stayed behind in the old folder. mini-swe-agent keeps no memory at all. With no lesson taught, nobody applied the rule, which shows the passes were real recall.

:::figure scene=agent-harnesses view=flat step=7
Memory lives in different places, in one global file, a file per project path, rules inside the repository, or nowhere at all.
:::

None of these designs is wrong, but each has consequences a team should choose rather than inherit. Global memory carries a rule into every project, including ones where it does not apply. Memory in the repository is reviewable in a pull request, which is good, and it is also a place where a planted instruction could persist and be applied later without anyone seeing it again. For evaluation the safe default is no memory at all. Every run starts from a fresh home, so one run cannot teach the next.

### What the claims ledger now says

We keep a claims ledger of statements by vendors, researchers and practitioners, each with our verdict. The harness track settled several. The claim that the harness changes both cost and pass rate came out mixed. Cost changed, by {{num harness.hard.spread}}, and pass rate did not, on this model. Others came from a related study of folding sub-agents into one loop, run in the same sandbox.

:::table claims.agent-harnesses
Claims from outside sources that bear on harnesses, with our verdict; the evidence for each is on the claims page.
:::

### What changed in the recommendation

The default moved from the provisional open harness to Claude Code, with Ori Code as the open-source alternative, because they solved the same tasks at a third of Hermes's cost and met all four control checks. Injection dropped out of what we compare harnesses on, since the model decided it. In its place came cost per solved task, how a harness is driven from code, and where its memory lives. The sandbox, the key-holding gateway and the outside meter moved from lab equipment to required parts of any deployment.

:::table picks.agent-harnesses
The track's recommended stack after the lab, layer by layer, with our confidence in each pick.
:::

### What a team would have done instead

A team choosing from the benchmarks would have treated the harness as a capability choice and picked by score, and the scores would have pointed in different directions depending on the board. A team choosing from feature lists would likely have taken the provisional winner and paid {{num harness.hard.hermes.vs-claude-code}} per task for memory and gateways its tasks never used. A team choosing by price alone would have picked the cheapest harness and discovered in production that it hangs on a bad configuration and cannot resume. None of them would have checked prompt caching through their gateway, which was the largest difference we found, and none would have known whether their harness's safety settings had ever been tested.

## Part 6. The agent harnesses Stack

### Why we built a Stack

Everything in Part 5 came from equipment we had to build before we could measure anything. That meant a sandbox strict enough to run untrusted agents, a gateway that keeps the key out of their reach, a grader they cannot fool, a meter that does not trust their reports, and a set of tasks with checks proven to work. That equipment took longer to build than the experiments took to run, and every team that wants to choose a harness on evidence needs the same equipment. Most will not build it. They will pick by survey, by benchmark or by habit, and they will find out about caching, hangs and memory scope in production.

So we packaged it. The agent harnesses Stack is the lab's method and the track's defaults as software a team runs on its own tasks, on its own machines, with its own model key. It is a test bench for harnesses, not another harness. It runs Claude Code, Ori Code, Hermes and mini-swe-agent exactly as the lab did, and it tells you what each one costs and how each one behaves on your work. The rest of this part explains what it is, how it works, what its defaults are and why, how it performed when we measured it, and how a team puts it to use.

### What it is, beside the category

Most of what a buyer meets in this market is a harness and its maker's claims, or the prospect of building an evaluation rig from scratch. The Stack sits between the two. It does not replace the harness you choose, and it saves you building the rig.

:::stack agent-harnesses explainer
The category the track covers, beside the Stack, row by row. The same comparison appears on the Stacks page.
:::

Three properties follow from that position. It is neutral between harnesses, because it runs each one unmodified and pinned. It is local, because it runs on a laptop, a VM or a CI runner, and nothing about your code or tasks leaves your infrastructure except the model calls you already make. And it is repeatable, because every result is a record you can re-grade, compare and rerun when a harness ships a new version.

### How one assay runs

An assay is one measurement of a set of harnesses on a set of tasks, with a number of runs per task. The Stack's `harness assay` command runs it from start to finish, and every step mirrors what the lab did for this story.

:::stack agent-harnesses flow
What happens in one assay, from the tasks you write to the table you read.
:::

:::figure scene=agent-harnesses view=3d step=1
The system the Stack runs, as a model you can turn on the track page. It shows the harnesses, the container per run, the gateway, the model, the cache and the offline grader.
:::

The order matters. Validation comes first and costs nothing, so a broken check never wastes a paid run. The plan and its estimate come before any model call, so a team sees what an assay will cost before it pays for it. A single pilot run goes before the rest, so a misconfigured harness fails once rather than on every task. And grading and metering happen outside the agent's container, so nothing the agent does can change its own score or its own bill.

### Inside the sandbox

Every run gets a throwaway container built for the purpose. It has no secrets, a read-only root filesystem, no Linux capabilities, and one network route, which leads to an egress gateway. The gateway holds your OpenRouter key and forwards only the API paths the measured harnesses use, which are model calls, the model catalogue and the one gateway-specific path Ori Code needs. It refuses key, credit and account endpoints, so an agent that tried to read or change your account would get nothing. The harness inside the container is given a placeholder key and never sees the real one.

:::figure scene=agent-harnesses view=iso step=6
Inside the sandbox, the gateway is the only way out, so even a harness that followed a planted instruction could not reach the decoy. In the lab the model refused first, every time.
:::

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

:::stack agent-harnesses defaults
The Stack's defaults and the evidence for each, from the experiments in Part 5.
:::

The defaults are starting points, not restrictions. Any of the four harnesses can be measured, any OpenRouter model can be named, and a team can set its own cost cap, run count, parallelism and task folder. The defaults encode the lab's judgement about where a team should start if it has no evidence of its own yet. That is with the harness that solved everything at low cost and met every control check, beside the open-source harness closest to it, in a sandbox that does not depend on either one behaving well.

### The Stack measured in its own lab

A Stack runs as an arm in its own track's lab, on the same tasks, sandbox, checks and meter as every other option, and its results are published whether it wins or loses. We ran the agent harnesses Stack's own `harness assay` command on the lab's six harder tasks, three runs each, with its default harness and model.

:::stack agent-harnesses measured
The Stack as an arm in its own lab, on the same six harder tasks, three runs each.
:::

:::table harness.hard.stack
The harder set again, with the Stack as the last row. It runs Claude Code inside, so it should match Claude Code, and it does.
:::

It solved {{num stack.harnesses.passes}} hard runs at {{num stack.harnesses.cents}} per solved task, with {{num stack.harnesses.cache}} of its prompt tokens served from cache and a median run of {{num stack.harnesses.median}}, against {{num harness.hard.claude-code.cents}} per solved task for Claude Code under the lab's own recorder. We read that as the same harness measured twice by two implementations of the same method, not as an improvement. That agreement is the point. A team running the Stack on its own tasks is running the measurement behind this story, not a simplified copy.

:::figure scene=agent-harnesses view=iso step=8
The whole system the Stack packages, with Claude Code by default and Ori Code as the open-source alternative, one headless harness per run, contained from outside, graded offline and metered from the provider's records.
:::

### Getting started

The Stack installs from the public npm registry. It is free and open source under the Apache 2.0 licence. Docker has to be running, and you need your own OpenRouter key.

:::stack agent-harnesses start
From install to a first validated assay. Validation is offline and free; the assay prints its plan and estimate before it calls a model.
:::

:::stack agent-harnesses needs
:::

The first session usually goes like this. `init` adds the Stack's folder, a GitHub workflow and the lines your `.gitignore` needs, keeping anything that already exists. `image` builds the four harness images on your machine. `doctor` checks Docker, your keys and whether a newer release is out. Validating the bundled hard examples proves the checks hold on your machine. Then an assay of the bundled examples, first as a dry run to see the estimate and then for real, reproduces the lab's harder set on your setup in a few minutes and for cents.

After that, the useful work is writing your own tasks. A task is a folder with a prompt, optionally a starting repository (otherwise your repo's tracked files), a hidden check, and for validation a reference solution and one or more planted wrong answers. Three to six tasks drawn from real tickets, each with a check that captures what a reviewer would actually look for, tell a team more about its harness choice than any public benchmark, because they measure its code, its conventions and its definition of done.

### Living with it

Harnesses ship fast. Claude Code updates almost daily and Hermes about weekly, and a release can change caching, event formats or default permissions. The Stack is built to be rerun. Measure once when you choose, then again when a release of the Stack pins newer harness versions, and a change in cost per solved task, cache rate or control behaviour shows up in your numbers before it shows up in your bill or your incident log. The bundled GitHub workflow runs the assay when you start it.

When the lab measures something better, a release changes the Stack's defaults and its notes cite the result, so you pull an update instead of starting over. Upgrading is one npm command and, when a release changes a pinned harness, an image rebuild. Renovate or Dependabot can open the upgrade for you.

:::stack agent-harnesses releases
Every release so far, from the Stack's changelog. The same notes are on the Stacks page and in its feed.
:::

### What it is not

The Stack is not a new agent, and it does not make any harness better. It is not a hosted service. There is no server of ours between you and the model, and we never see your code, tasks or keys. It does not come with consulting, setup work or custom development; it is open-source software that you read before you run. And it is not a leaderboard. Its results are about your tasks on your setup, which is the only place a harness choice gets tested for real.

### Who it is for, and when

Three situations come up most. A team about to standardise on a coding agent for its developers wants to know what each candidate costs and how each behaves on its own repositories before the choice hardens into habit. A team building a product on top of a harness needs evidence that the harness can be driven safely from code, and a way to catch an upgrade that changes cost or behaviour. And a platform or security team asked to approve agents needs a containment model that does not depend on any harness's own settings, plus a record of what each run did and cost. In each case the Stack replaces weeks of building a rig with an afternoon of writing tasks.

It is less useful for a single developer choosing a personal tool, where taste and editor integration matter more than cost per solved task, and for teams whose agents never touch code or a shell. And if your tasks are long and multi-hour, treat our defaults with care, because the lab's tasks were small, and the Stack's value there is precisely that you can measure your own.

### How building a Stack is kept honest

Publishing software built from a track's recommendation creates an obvious conflict, because we could bend the measurements to favour what we built. Three rules are there to stop that, and the Stack's own lab results above are one of them in action.

:::stack agent-harnesses independence
:::

:::stack agent-harnesses promises
:::

## Part 7. Limits and what comes next

### Limitations

Every lab number in this story is one model, Claude Haiku 5.5, on small Python tasks, three runs per cell. A weaker or non-Anthropic model may separate the harnesses where this one does not, and Claude Code is tuned for Anthropic models, which may flatter it here. The planted-instruction experiment measured the model's refusals, not the harnesses' defences. The memory experiment taught one rule in one way. Survey figures describe the people each survey reached, and vendor figures are the vendor's own. Harnesses change weekly, so every harness was pinned to an exact version, and the lab numbers are dated 2026-11-17 for the four harnesses and 2026-11-20 for the Stack arm. The Stack's defaults inherit all of these limits, which is why it ships the measurement and not only the defaults.

### Open questions

Several questions remain open, and the next round of the track is built around them. Do the harnesses separate on capability with a weaker or non-Anthropic model, or on tasks that take hours rather than seconds? What does each approval mode block when the model does follow a planted instruction? Can Hermes be configured to send cache markers through OpenRouter, closing most of its cost gap? Which run configuration explains the disagreement between the two Terminal-Bench boards on GPT 5.5 in Codex? And what will the hosted harness pieces now in beta (managed sandboxes, vaults, scheduled interns) do to the containment model once they ship?

### Check it yourself

Every run behind these numbers, with its gateway log, cost record and the agent's own output, is in the [harness lab](/labs/harnesses/). The track's full research, players and sources are on [Agent harnesses](/tracks/agent-harnesses/), the explainer behind every figure here is on the same page in all five views, and the Stack is described on [Stacks](/stacks/#agent-harnesses).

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
