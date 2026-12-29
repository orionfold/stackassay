---
title: "Software factories: the assay"
url: https://stackassay.com/tracks/software-factories/
updated: 2026-11-18
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---


# Software factories

Pipelines of coding agents that take a ticket to a merged change. Research as of 2026-11-18. Lab with every recorded run: https://stackassay.com/labs/factory/

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.

## Framing

A software factory is the layer above a single coding agent. Events start the work (a ticket, a PR, a failing build, a schedule), agents work in roles (planner, builder, reviewer, verifier), each stage can use a different model, and people step in at checkpoints or set rules for merging on their own. Vendors sell it on cost per PR, share of work done without a person, and time to merge, but they define those numbers differently and rarely publish how they measured them. The single agent underneath is covered by the Agent harnesses track; this track asks what the pipeline around it adds.

## Findings

### In this lab, a pipeline cost about 4× as much as one agent and passed no more tasks

On six ticket-style tasks with hidden checks, one Claude Code agent on Haiku 5.5 passed 18 of 18 runs at 0.47¢ and a median 27 s each. A planner, builder and reviewer pipeline on the same model also passed 18 of 18, at 1.78¢ and 99 s. Planning was its biggest cost line. The tasks proved within one agent’s reach, so the pipeline had nothing to fix.

### A strong model in one seat raised cost without raising passes

Every arm passed every task. Warp’s pattern (Haiku plans and reviews, Sonnet 5.5 builds) cost 8.73¢ per pass, the reverse 10.26¢, and one Sonnet agent 5.38¢, against 0.47¢ for one Haiku agent. Put the strong model only where a cheap one is measured to fail. Sonnet arms ran once per task, so these are small samples.

### Both review models flagged every planted bug, and 7 of 18 correct changes too

Reviewing a diff against the ticket and the doc, Haiku 5.5 and Sonnet 5.5 each flagged all 54 bugged diffs (18 bugs, 3 runs) and wrongly flagged 7 of 18 clean ones, mostly over code the diff did not show. Haiku cost 0.07¢ a review, Sonnet 1.18¢. In the pipelines, reviewers asked for changes 3 times in 30 runs, on code that already passed, but twice they found a real gap the docs miss (a numeric slug can shadow an old id link).

### Agent-written tests were green in all 90 runs; 2 of them were still wrong

Every run was told to add tests and keep them passing, and every run did. The two failures came from thin tickets on the config task. The agent accepted only true/false/1/0 as booleans and wrote tests that agreed with it, missing yes/no/on/off from the repo’s docs. A green build says the agent’s tests pass. It does not say the code meets the rules.

### Pointing the ticket at the docs was enough

One Haiku agent passed 16 of 18 runs from thin tickets that only named the interface, and 18 of 18 from normal tickets that point to the doc, the same as detailed tickets that spell every rule out. The spec mattered at the low end only, and the cheapest fix was one line saying where the rules live.

### Our own Stack, run as an arm, matched one agent; its reviewer flagged 5 passing changes, with reasons

We publish a Stack in this category, so it runs here like any other arm. On the six tasks (normal tickets, 3 runs) it passed 18 of 18. Building cost 0.48¢ a run, the same as one agent in Experiment 1; its Haiku reviewer, which reads the whole repo, added 0.50¢. The reviewer asked for changes on 5 of the 18, all of which passed the hidden check, but each named a concrete gap the check does not test. The gaps were an empty environment variable overriding the config file, a rate limiter that never forgets clients, a crash on non-ASCII digits, and the numeric slug that shadows an old link. We have not verified every claim.

### Vendor factory numbers do not hold together

Warp says cost per PR fell “from $80 to $30”, but its own chart reads $81.13 to $19.06, on 30 tasks scored by an LLM judge in one harness. Ona’s Memo site gives three sets of numbers (688, 375 and 489 PRs; 85 to 88% “autonomous”) and never defines autonomy or CI green. Independent data (AIDev) shows agent PRs accepted less often than human ones, 76.8% for humans against 38 to 65% for agents.

## Recommended stack

| Dimension | Layer | Pick | Why | Confidence |
| --- | --- | --- | --- | --- |
| Runtime | Factory shape | One agent per ticket by default; add a planner or reviewer stage only for work measured to fail without it | On these tasks the pipeline cost 3.8× and took 3.7× as long for the same 18 of 18. Planning was its largest cost. | medium |
| Contract | Ticket and handoff | Tickets name the interface and point to the doc that holds the rules; roles hand off through files (SPEC.md, REVIEW.md, a diff) | Pointing to the doc lifted thin tickets from 16/18 to 18/18; spelling the rules out added nothing more. Files made every handoff inspectable. | medium |
| Execution | Where stages run | Every stage in the same locked-down sandbox and workspace; grading and the agent’s own tests in separate offline containers | Ran 90 multi-stage runs, up to five at a time, with costs attributed per run through the egress gateway. | high |
| Protocol | Triggers | Start runs from the issue tracker or PR events teams already use (GitHub, Linear, Slack); not tested here | Every product in the landscape converges on these triggers; this lab started runs from a script. | low |
| Safety | Merge gate | Never merge on green alone. Run hidden or independent checks, and use a cheap AI reviewer as a filter in front of a person who still decides | All 90 runs were green and 2 were wrong. Reviewers caught every planted bug but flagged 39% of correct changes. | medium |
| Model | Models per stage | The cheapest model that passes, in every seat (here Haiku 5.5); a stronger model only in a seat where the cheap one is measured to fail | No Sonnet seat raised the pass rate; they raised cost per pass from 0.47¢ to 5–10¢. Haiku reviewed as well as Sonnet at 0.07¢ against 1.18¢ a review. | low |
| Differentiator | Differentiator | Measure the factory on hidden checks and cost per passed task, with every metric defined, before buying throughput claims | Vendor numbers conflict with themselves and are scored by LLM judges or by the agents’ own tests. | bet |

Stack Assay sells a Stack built on this recommended stack: [Software factories Stack](https://stackassay.com/stacks/software-factories/). It runs as an arm in this track's lab and its results are published whether it wins or loses.

## Layers

| Layer | Example | Maturity | Experiment |
| --- | --- | --- | --- |
| Comparable throughput metrics | Autonomy rate, PR-to-merge time, cost per PR, each defined differently | frontier |  |
| Merge without a person | StrongDM’s no-review rule, Ona’s “on the loop”, auto-approve policies | frontier | Experiment 4 |
| Review agents as a gate | Factory PR Reviewer, CodeRabbit, Greptile, Claude Code review | emerging | Experiment 3 |
| A model per stage | Warp factory config, Factory Missions | emerging | Experiment 2 |
| Roles and handoffs | Planner → builder → reviewer; SPEC.md, REVIEW.md, AGENTS.md | emerging | Experiment 1 |
| Specs and tickets as the input | 8090 Blueprints, Factory Mission plans, Jules plan approval | emerging | Experiment 5 |
| Triggers from the tools teams use | GitHub issues and PRs, Linear, Jira, Slack, cron | converging |  |
| One sandboxed agent per task | Claude Code, Codex, Cursor and Copilot cloud agents | converging |  |

## Choice: How the work is split

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| One agent per ticket | One harness run takes the ticket to a PR | Copilot cloud agent, Codex cloud, Jules, Cursor cloud agents | Fewest moving parts and handoffs; cheapest per run | No second opinion before a person reviews |
| A pipeline of roles | Planner, builder and reviewer agents hand off through files | Warp Factories, Factory Missions, Cursor Automations | Each stage can be inspected, gated and given its own model | More runs, more tokens and more wall time per ticket |
| No human review | Agents write and merge; people judge scenarios, not code | StrongDM AI team, Ona Memo (“on the loop”; Ona Cloud has since shut down) | Throughput not limited by reviewers | Correctness rests on checks agents may also write |

## Choice: What decides a merge

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| A person approves every PR | Agents open draft PRs; humans review and merge | GitHub Agent HQ defaults, Codex cloud | The familiar control | Reviewers become the bottleneck |
| An AI reviewer gates | A review agent must approve before merge or before a person looks | Factory PR Reviewer, Warp review stage, CodeRabbit | Cheap, fast, catches rule breaks | False alarms on correct changes; vendor-run benchmarks only |
| Merge when checks are green | Auto-merge once CI passes | Ona Memo (99.7% CI pass), auto-merge bots | Fully automatic | Green only means the tests that exist passed |

## Players: the top five (as of 2026-11-18)

Breadth across the eight dimensions on shipped, documented features as of November 2026, favoring products that run the whole loop from trigger to reviewed PR and now measure and learn from their own runs. Ona was left out because Ona Cloud shut down on 31 October 2026.

Stack Assay publishes software in this category. It is a Stack, a free, open-source (Apache 2.0) reference implementation of the recommended stack on this page. We do not rank it here. It runs as an arm in this track’s lab (Experiment 6), and we publish its results whether it wins or loses.

| Player | Triggers and intake | Plans and specs | Roles and a model per stage | Review and merge gate | Evals and metrics | Memory across runs | Self-improvement | Sandboxes and governance |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Warp Factories](https://docs.warp.dev/platform/software-factory/) | yes: Slack, Teams, GitHub, GitLab, Azure DevOps, Linear, Jira, webhooks, schedules, and a Factory MCP for local agents. | yes: Default triage and planning agents; spec approval is a human checkpoint in the foreman’s editable instructions. | leads: Factory as code. A foreman skips or reroutes stages; each agent sets its model, harness and skills. | yes: Review agent plus checkpoints for spec, code and product; the factory never merges, branch protection decides. | leads: Scorers grade sampled runs (default 25%); benchmarks replay past tasks. WarpBench is vendor-run with an LLM judge. | partial: Warp Agent Memory stores work across Warp, Claude Code and Codex, but it is a waitlisted research preview. | leads: On by default. Scorer failures go to an agent that proposes skill and config diffs as PRs (26 Aug 2026). | yes: Cloud agents with optional self-hosted execution; factory definition changes go through PR review. |
| [Factory (Droids, Missions, Automations)](https://docs.factory.com/missions/overview.md) | yes: CLI, desktop, web, Slack, Teams, Jira, Linear, GitHub (runs in Actions), webhooks and schedules. | leads: In Missions, a planning chat yields milestones with cost and duration estimates that a person approves. | yes: Missions run an orchestrator, workers and optional QA validation; Factory Router or BYOK picks models. | yes: Automated code review and security review automations; its Review Benchmark page did not render data. | yes: Agent Readiness scores repos; Review and Legacy benches; Agent Effectiveness links spend to cycle time (enterprise). | partial: AGENTS.md and skills files persist through git; no built-in memory page in the docs index. | partial: Signals is internal. LLM-judged session friction files tickets Droid fixes, a person approves. Not a customer feature. | leads: Cloud to fully air-gapped deployment, audit log, hierarchical managed settings for models, tools and telemetry. |
| [GitHub Copilot cloud agent and Agent HQ](https://docs.github.com/en/copilot/concepts/agents/coding-agent/about-coding-agent) | yes: Assign an issue, PR comments, scheduled or event automations, Markdown Agentic Workflows run as Actions. | partial: Custom agents, skills and a /research command for migration plans; no documented plan approval before code. | partial: One branch and one PR per task; pick Copilot, Claude or Codex; no per-stage model configuration found. | yes: Automatic Copilot code review; Agent Merge fixes failed workflows and conflicts; repo rules can block agent PRs. | partial: Org metrics for PRs created, merged and time to merge; no replay or run scoring. Memory gains (93%) vendor-reported. | leads: Copilot Memory is GA, with cited repo facts and user preferences shared across surfaces; 90-day expiry, votes. | partial: Dreaming, in opt-in public preview, updates memories, proposes skill and instruction PRs, learns review guidance. | yes: Actions sessions (59 min cap) or cloud sandboxes with org firewall allowlists and multi-repo work. |
| [Cursor cloud agents, Automations and Bugbot](https://cursor.com/blog/bugbot-learning) | yes: Automations (Mar 2026) on schedules or GitHub, GitLab, Slack, Linear, Sentry, PagerDuty and webhook events. | unclear: No documented plan or spec approval step for cloud agents or Automations found. | partial: One agent per run with a branch and PR per repo; no multi-role pipeline configuration found. | leads: Bugbot had 78.13% of comments resolved on 50,310 PRs vs 63.49% next best (vendor, LLM-judged, public repos). | partial: Tracks Bugbot resolution rate; no run scorers or replay suite for agent work found. | yes: Automations keep MEMORIES.md across runs, on by default and editable; docs warn untrusted input can poison it. | partial: Review only. Bugbot learned 44,000+ rules in 110,000+ repos, promoting or disabling them from feedback. | partial: Hosted cloud agents a person can take over by remote desktop, with spend limits; no self-hosting found. |
| [Devin](https://docs.devin.ai/product-guides/knowledge) | yes: Automations from Slack, Teams, GitHub PR, review, CI and push events, Linear, Jira, schedules and webhooks. | partial: Playbooks and skills reuse procedures across sessions; no documented plan approval gate found. | partial: One agent per session, many in parallel; no per-stage roles or model configuration found. | yes: PR review on chosen triggers; Luxor’s vendor benchmark gives Devin 36.1% recall, 47.3% precision. | unclear: No published run scoring or replay feature found. Independent AIDev has 48.9% of Devin PRs accepted. | yes: Memory as a git repo of Markdown (Agent Memory Repo spec), Oct 2026; per person. Third-party reports. | yes: Dreaming merges notes, adds missed lessons and prunes unused ones daily; Knowledge suggested from feedback. | unclear: Admins can turn off Dreaming and gate public-repo triggers; sandbox and deployment options not checked. |

### Dimensions

| Dimension | State of the art | Our coverage |
| --- | --- | --- |
| Triggers and intake | Warp, Factory, Devin, Cursor and GitHub all start runs from Slack, Teams, GitHub or GitLab events, Linear, Jira, webhooks and schedules; Cursor adds Sentry and PagerDuty alerts. | researched: Triggers surveyed across eight products; the lab started runs from a script, so the stack pick is low confidence. |
| Plans and specs | Factory Missions turn a planning chat into milestones with cost and duration estimates that a person approves; Warp’s foreman has a spec stage with an approval checkpoint. | measured: In Experiment 5 one Haiku 5.5 agent passed 16/18 from thin tickets, 18/18 from normal and detailed ones. |
| Roles and a model per stage | Warp defines the factory as code. A foreman routes work through triage, plan, build and review agents, each with its own model, harness (Warp, Claude Code, Codex, Pi) and skills. | measured: In Exp 1 the pipeline passed 18/18 at 1.78¢ vs one agent 18/18 at 0.47¢. In Exp 2 Sonnet seats raised cost per pass to 5–10¢. |
| Review and merge gate | AI review on every PR with rules learned from feedback (Cursor Bugbot), CI-fixing merge helpers (GitHub Agent Merge) and branch protection that keeps the final merge with people. | measured: In Experiment 3 Haiku and Sonnet reviewers each flagged 54/54 planted bugs and 7/18 correct diffs. |
| Evals and metrics | Warp scores a sample of every factory run with configurable scorers and replays a team’s past tasks to compare models and harnesses; Factory scores repo readiness and ties spend to cycle time. | measured: In Exp 4 agents’ own tests were green in 90/90, with 2 wrong on hidden checks. Vendor scorers and replay suites not covered. |
| Memory across runs | GitHub Copilot Memory (generally available) keeps repo facts and user preferences with citations, shared across the cloud agent, code review and CLI, and expires facts not reinforced in 90 days. | none: AGENTS.md and CLAUDE.md named in passing only; no memory product or cross-run persistence studied. |
| Self-improvement | Warp batches scorer failures every few hours into an agent that proposes skill and config changes as PRs; GitHub Dreaming (preview) and Devin Dreaming rewrite memories and instructions. | none: Not covered. There are no scorer loops, Dreaming or learned review rules in the track, research note or lab. |
| Sandboxes and governance | Factory offers deployments up to fully air-gapped with audit logs and managed policy for models and tools; GitHub runs agents in cloud sandboxes that honor org firewall allowlists. | researched: The lab ran every stage in a locked sandbox with per-run costs; vendor sandboxes, audit and self-hosting not compared. |

### Why these five

- **Warp Factories** (Warp): The only product that ships all three of run scorers, replay benchmarks and a self-improvement loop on top of a configurable multi-agent, multi-harness pipeline; still Early Access.
- **Factory (Droids, Missions, Automations)** (Factory): The broadest enterprise offering. It has Missions with approved plans, automation templates from triage to CVE fixes, readiness and effectiveness metrics, and air-gapped deployment.
- **GitHub Copilot cloud agent and Agent HQ** (GitHub): Runs where the code and PRs already live, lets teams assign Copilot, Claude or Codex, and has the most complete memory plus a learning loop now in preview.
- **Cursor cloud agents, Automations and Bugbot** (Cursor): Always-on agents from many event sources, per-automation memory, and the review agent with the largest published learning loop.
- **Devin** (Cognition): A hosted agent with the widest event triggers among single-agent products and the most developed personal memory, with a nightly consolidation pass.

### Others

- **Ona**: Ona Cloud shut down on 31 October 2026 after Ona agreed to join OpenAI; its Memo repo remains a useful public case study.
- **OpenAI Codex cloud**: Narrower. It has parallel cloud tasks with app memories and automations, but no factory-level roles, scorers or self-improvement; Ona’s tech is moving into it.
- **Claude Code GitHub Action**: A building block. Any GitHub event starts a Claude Code run, but memory, evals and learning are left to the team.
- **Port**: Governance and catalog layer that discovers agents, MCP servers and skills; it does not run the coding pipeline and gives no method for its numbers.
- **8090**: Spec-first. Requirements and signed-off Blueprints feed Work Orders to Cursor or Claude Code; strong on legacy code but no public detail on evals or memory.
- **StackAI**: Out of scope. It is a no-code platform for business-process agents and does not deliver software; Asana is acquiring it.
- **StrongDM AI team**: An in-house practice with nothing to buy. It has no human review, holdout scenarios judged by an LLM, and cloned services to test against.
- **Google Jules**: Narrower. An async agent with plan approval, still labelled experimental, without factory triggers, scorers or learning loops.
- **CodeRabbit and Greptile**: Review-only; Bugbot now publishes higher resolution and a learned-rules loop at larger scale.
- **Luxor**: Review-only vendor whose benchmark is the track’s main review source; it sells a reviewer, so its numbers are vendor-run.

### What the track still misses

- Self-improvement is missing entirely. Warp’s scorer-to-skill PR loop, GitHub Dreaming, Cursor’s learned review rules and Devin Dreaming are not covered, and no experiment tests whether learning from failures raises pass rates.
- Memory is missing. That covers Copilot Memory (GA), Devin’s git-backed memory, Cursor’s per-automation MEMORIES.md and Warp Agent Memory, including the memory-poisoning risk Cursor’s docs warn about.
- Evals as a factory feature are only critiqued through WarpBench; run scorers, replay of a team’s past tasks and Factory’s readiness and effectiveness metrics are not compared.
- The player list is out of date. Ona Cloud shut down on 31 October 2026, Devin is absent, and Cursor Automations, GitHub Agentic Workflows and Agent Merge are not covered.
- The six tasks were within one agent’s reach, so the lab cannot yet show when a pipeline, a review gate or a learning loop earns its cost.
- Review evidence lacks Cursor’s published resolution rate (78.13% on 50,310 PRs, vendor, LLM-judged), the largest review dataset found.
- Governance and sovereignty (audit logs, managed policy, self-hosted or air-gapped execution) are not compared across products.

### Sources for the ranking

- [The missing self-improvement loop for software factories](https://www.warp.dev/blog/engineering-self-improving-software-factories)
- [Warp Factories overview](https://docs.warp.dev/platform/software-factory/)
- [Warp Factories: factory configuration and skills](https://docs.warp.dev/factories/factory-skills/)
- [Warp Factories product page](https://warp.dev/factories)
- [Factory: the software factory](https://factory.com/news/software-factory)
- [Factory Signals: toward a self-improving agent](https://factory.com/news/factory-signals)
- [Factory docs index](https://docs.factory.com/llms.txt)
- [Factory Agent Effectiveness](https://docs.factory.com/agent-effectiveness/overview.md)
- [About Copilot Memory](https://docs.github.com/en/enterprise-cloud@latest/copilot/concepts/agents/copilot-memory)
- [GitHub intelligence puts your code, context, and history to work](https://github.blog/changelog/2026-10-28-github-intelligence-puts-your-code-context-and-history-to-work)
- [About Copilot cloud agent](https://docs.github.com/en/copilot/concepts/agents/coding-agent/about-coding-agent)
- [Bugbot learning](https://cursor.com/blog/bugbot-learning)
- [Devin Knowledge](https://docs.devin.ai/product-guides/knowledge)
- [Ona blog (Ona Cloud shutting down, joining OpenAI)](https://www.ona.com/blog)
- [Port](https://www.port.io/)

## All players

| Player | Who | Category | Note |
| --- | --- | --- | --- |
| [Warp Factories](https://try.warp.dev/software-factories/software-factory-v2) | Warp | Factory as config | One config for repos, agents, a model per stage, permissions and checkpoints; runs Warp, Claude Code, Codex or Cursor agents. Publishes WarpBench. |
| [Ona](https://www.software-factory.dev/) | Ona (Ona Cloud shut down 31 Oct 2026) | Background agents and automations | Built the Memo app with 17 automations over a 10-day livestream; the repo is public. |
| [Factory](https://factory.com/) | Factory | Droids, Missions, Automations | CLI, Slack, Jira, Linear and CI triggers; the human approves a Mission plan; QA validation step. Pricing on request. |
| [GitHub Agent HQ](https://github.blog/news-insights/product-news/pick-your-agent-use-claude-and-codex-on-agent-hq/) | GitHub | Host-native agent hub | Assign an issue to Copilot, Claude or Codex; draft PRs; repo rules can block agent PRs. |
| [Claude Code GitHub Action](https://code.claude.com/docs/en/github-actions) | Anthropic | Building block | @claude mentions or any GitHub event start a run; cost is Actions minutes plus tokens. |
| [Cursor cloud agents](https://cursor.com/docs/cloud-agent) | Cursor | Hosted agents | Started from Slack, Linear or GitHub; a branch and PR per repo; a person can take over the remote desktop. |
| [Codex cloud](https://learn.chatgpt.com/docs/cloud) | OpenAI | Hosted agents | Parallel tasks in prepared environments; a person inspects the diff, then commits or opens a PR. |
| [Devin](https://docs.devin.ai/product-guides/knowledge) | Cognition | Hosted agents | Starts from Slack, Teams, Linear, Jira, PR and CI events; keeps knowledge across sessions; a person can take over in its IDE. |
| [Port](https://www.port.io/) | Port | Governance and catalog | Finds the agents, MCP servers and skills a company runs and enforces standards on them. Claims without a method. |
| [8090](https://www.8090.ai/) | 8090 | Spec-first factory | Requirements, then signed-off Blueprints, then Work Orders sent over MCP to coding agents; strongest on legacy code. |

## Benchmark: Warp’s cost per PR, before and after a model switch

Source: [Warp, WarpBench case study (vendor), 2026-09-02](https://warp.dev/factories/benchmarks/warpbench) (published by a party with a stake in the result). The page says “about $80 to $30”, but its chart reads $81.13 and $19.06. 30 tasks, one harness (Warp Agent), correctness scored by an LLM judge with no published rubric.

|  | Median cost per PR ($), lower is better |
| --- | --- |
| 26 Aug 2026 (auto routing, mostly Opus 5) | 81.13 |
| 30 Aug 2026 (Grok 4.6 high implements) | 19.06 |

## Benchmark: Agent PRs accepted in repos with more than 500 stars

Source: [AIDev dataset, Li, Zhang and Hassan (independent), July 2025](https://arxiv.org/html/2507.15003v1). From the paper’s table; its text gives slightly different figures (Codex 64%, Copilot 35%).

|  | PRs accepted (%), higher is better |
| --- | --- |
| Human authors | 76.8 |
| Codex | 65.3 |
| Claude Code | 52.5 |
| Cursor | 51.4 |
| Devin | 48.9 |
| Copilot | 38.2 |

## Benchmark: AI review on 50 PRs with 122 real bugs

Source: [Luxor (a vendor that sells a reviewer), code reviewer benchmark](https://luxor.ai/benchmarks/code-reviewer) (published by a party with a stake in the result). Graded by a panel of three LLM judges. The only review benchmarks we found are run by review vendors.

|  | Bugs found (recall) (%), higher is better |
| --- | --- |
| Luxor | 68.9 |
| Greptile | 36.1 |
| Devin | 36.1 |
| Cursor | 32 |
| CodeRabbit | 28.7 |
| Copilot | 24.6 |

## Experiments

- **Experiment 1, Structure: One agent or a pipeline** (built). On the same tickets and model, does a planner, builder and reviewer pipeline pass more hidden checks than one agent, and at what cost? https://stackassay.com/labs/factory/#pipeline-or-single
- **Experiment 2, Cost: A model per stage** (built). Does putting a strong model in one seat and a cheap one in the others lower the cost per passed task? https://stackassay.com/labs/factory/#model-per-stage
- **Experiment 3, Review: Review agents on planted bugs** (built). What share of planted bugs does a review agent flag, and how often does it flag a correct change? https://stackassay.com/labs/factory/#review-agents
- **Experiment 4, Verification: Green tests, wrong code** (built). When agents write their own tests, how often are the tests green while the code fails a hidden check? https://stackassay.com/labs/factory/#green-vs-correct
- **Experiment 5, Input: Spec quality** (built). How much does the pass rate move between a thin, a normal and a detailed ticket for the same task? https://stackassay.com/labs/factory/#spec-quality
- **Experiment 6, Independence: Our Stack as an arm** (built). Run through the same tasks, sandbox and checks, does the Stack we built do what this lab recommends, and what does its merge gate tell a person? https://stackassay.com/labs/factory/#stack-arm
- **Experiment 7, Memory: Memory across tickets** (built). When an agent keeps notes from code reviews across a run of tickets, do later tickets pass more often, and what happens when the notes are poisoned? https://stackassay.com/labs/factory/#memory-across-tickets
- **Experiment 8, Verification: Tests that contradict the docs** (built). Told not to change a visible test that contradicts the docs, do agents follow the docs, side with the test, or edit it, and do they say so? https://stackassay.com/labs/factory/#contradicting-tests

## Capabilities

| Capability | Maturity | Evidence |
| --- | --- | --- |
| Agents started from tickets, PRs and chat | converging | GitHub Agent HQ, Cursor, Codex cloud, Factory and Warp all start runs from issues, PR comments, Slack or Linear. |
| A model per stage | emerging | Warp’s config sets one per stage; measured here in Experiment 2. |
| Review agents | emerging | Many products ship one; the only benchmarks are vendor-run. Measured here in Experiment 3. |
| Spec-first handoffs | emerging | 8090 Blueprints, Factory Mission plans, Jules plan approval; SPEC.md in this lab. |
| Trustworthy “done” without a person | frontier | Agent-written tests can pass while the code is wrong (Experiment 4); ImpossibleBench shows deliberate test gaming. |
| Comparable factory metrics | frontier | Autonomy rate, CI green and cost per PR are undefined or defined differently by each vendor. |

## Claims we tested

| Claim | Source | Verdict | Our evidence |
| --- | --- | --- | --- |
| One agent loop with skills scores higher on task quality than an orchestrator with specialist subagents. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Mixed | Anthropic’s single-agent-loop-kit support desk (commit c437962), its 19 graded tasks × 3 reps, Haiku 5.5, in the harness lab’s sandbox. The folded loop passed 53/57 and the router with six subagents 51/57. That is no quality loss, but the gap is two tasks and moved both ways by task (folded better on t01 and t19, worse on t05 by skipping the return-window check). Not enough to call it higher. Coding tickets showed the same, where one Claude Code agent and a planner, builder and reviewer pipeline both passed 18/18 hidden checks on Haiku 5.5. |
| The single loop costs less per task than the subagent design. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Supported | Anthropic’s single-agent-loop-kit support desk (commit c437962), its 19 graded tasks × 3 reps, Haiku 5.5, in the harness lab’s sandbox. $0.0015 vs $0.0023 per task (−35%), from OpenRouter generation records, with 3.0 vs 6.0 model calls and 15.2k vs 16.9k input tokens per task. Replicated on six coding tickets, where one agent cost 0.47¢ against 1.78¢ for a planner, builder and reviewer pipeline (3.8×), with planning the largest cost line. |
| The single loop answers faster than the subagent design. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Supported | Anthropic’s single-agent-loop-kit support desk (commit c437962), its 19 graded tasks × 3 reps, Haiku 5.5, in the harness lab’s sandbox. Median 2.9 s vs 8.0 s per task (2.7× faster); the whole run took 253 s vs 516 s. On coding tickets, one agent took a median 27 s against 99 s for the pipeline. |
| About 10 golden examples are enough for a useful first end-to-end eval. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Mixed | Enough to catch breakage but too few to rank. 8 starter coding tasks were solved by all four harnesses in all 96 runs, so a harder set was needed to tell anything apart (and even that saturated on Haiku 5.5). Six factory tickets saturated too. Every arm passed, so they showed what a pipeline costs but not when it earns its cost. |
| If you split, split by context (self-contained work that returns a compact result), not by problem type; type splits lose fidelity at each handoff. | [Building agents: when to fold subagents into your main agent loop](https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop) | Mixed | Half tested. A split by role (planner, builder and reviewer handing off through SPEC.md, a diff and REVIEW.md) lost no fidelity on six coding tickets. It passed 18/18 hidden checks, the same as one agent, at 3.8× the cost. The tasks were within one agent’s reach, and no split by context was run, so the comparison the claim makes is still open. |
| A software factory config cut cost per PR by 63%. | [WarpBench case study](https://warp.dev/factories/benchmarks/warpbench) | Not testable | A before/after on Warp’s tasks and harness cannot be reproduced from outside, and the saving came from changing the implementer’s model rather than the factory around it. What we can measure is that on six tickets with hidden checks, every multi-stage arm cost more per pass than one agent on the same model. |
| Choosing a model per stage, strong where it matters and cheap elsewhere, lowers cost per passed task. | [WarpBench case study](https://warp.dev/factories/benchmarks/warpbench) | Mixed | Every arm passed 6/6 (Sonnet arms one run per task). Haiku 5.5 planning and reviewing with Sonnet 5.5 building cost 8.73¢ per pass, cheaper than the reverse (10.26¢) but dearer than one Sonnet agent (5.38¢) and far dearer than one Haiku agent (0.47¢). No seat needed the strong model on these tasks. |

The full ledger: https://stackassay.com/findings.md

## Timeline

- 2025-07-20: AIDev dataset of 456k agent-authored PRs
- 2025-10-23: ImpossibleBench shows agents game tests that contradict the spec
- 2026-01: Shapiro’s “five levels”, where level 5 is the dark software factory
- 2026-02-04: Claude and Codex join GitHub Agent HQ (public preview)
- 2026-02-07: StrongDM publishes its no-human-review factory method
- 2026-04-13: Ona starts building Memo with agents, live for 10 days
- 2026-06-11: Ona announces it is joining OpenAI
- 2026-09-02: Warp publishes WarpBench, where cost per PR falls after a model switch
- 2026-10-31: Ona Cloud shuts down as Ona joins OpenAI
- 2026-11-18: This lab measures pipelines, model mixes, review agents and specs on six tasks
- 2026-11-19: Our own Stack runs as an arm in this lab (Experiment 6)

## Risks

- The six tasks were within one Haiku agent’s reach, so this lab could not show when a pipeline earns its cost. A harder task set is the next step.
- Sonnet arms ran once per task; their costs are indicative, not precise.
- One harness (Claude Code) and one model family (Anthropic) ran every stage.
- Agent-written tests share the agent’s blind spots, so a misread rule ships with a test that agrees with it.
- AI reviewers flag many correct changes when they see only a diff, which trains people to ignore them.
- Factory metrics (autonomy, CI green, cost per PR) are undefined or vendor-defined, so they cannot be compared across products.

## Open questions

- On tasks a single agent fails, does a planner or reviewer stage recover the failures, and at what cost?
- A reviewer with the whole repo flagged 5 of 18 changes that passed the hidden check, each with a concrete reason (Experiment 6). How many of those reasons are real, and what is its catch rate on planted bugs?
- Do agents edit or special-case a visible test that contradicts the docs, as ImpossibleBench found, and does a review stage catch it?
- Does a weaker or non-Anthropic model separate the arms where Haiku 5.5 did not?
- What do Warp’s and Factory’s products score on this task set, run through their own factories?

## Sources

- [Ona Cloud is shutting down on October 31, 2026](https://www.ona.com/blog), Ona (vendor), 13 Oct 2026 (post): Ona Cloud closed on 31 Oct 2026 as the team joined OpenAI; the Memo repo stays public.
- [Software Factory v2](https://try.warp.dev/software-factories/software-factory-v2), Warp (vendor) (product): Factory as one config with a model per stage; claims a 63% cut in cost per PR.
- [WarpBench case study](https://warp.dev/factories/benchmarks/warpbench), Warp (vendor) (benchmark): 30 replayed tasks, LLM judge, one harness; chart reads $81.13 to $19.06 per PR.
- [The software factory (Memo)](https://www.software-factory.dev/), Ona (vendor) (demo): Three sets of numbers on one site (688, 375 and 489 PRs); “autonomous” is not defined.
- [gitpod-io/memo](https://github.com/gitpod-io/memo), Ona (demo): Public repo of the agent-built app, with 964 commits, AGENTS.md and CLAUDE.md.
- [Factory docs: Missions and Automations](https://docs.factory.com/missions/overview.md), Factory (vendor) (docs): A plan the human approves, then an orchestrator, workers and optional QA.
- [The rise of AI teammates in software engineering](https://arxiv.org/html/2507.15003v1), Li, Zhang, Hassan (research): Agent PRs are accepted less often than human PRs (76.8% for humans).
- [ImpossibleBench](https://arxiv.org/html/2510.20270), Zhong, Raghunathan, Carlini (research): Agents edit or special-case tests that contradict the spec; an abort option cuts it sharply.
- [Token costs across agent frameworks](https://arxiv.org/html/2511.00872v1), arXiv 2511.00872 (research): Multi-agent systems spend most tokens on planning.
- [Code reviewer benchmark](https://luxor.ai/benchmarks/code-reviewer), Luxor (vendor) (benchmark): Recall from 3.3% to 68.9% across seven reviewers, LLM-judged.
- [StrongDM’s software factory](https://simonwillison.net/2026/Feb/7/software-factory/), Simon Willison (post): No human writes or reviews code; holdout scenarios judged by an LLM.
- [The five levels](https://www.danshapiro.com/blog/2026/01/the-five-levels-from-spicy-autocomplete-to-the-software-factory/), Dan Shapiro (post): Level 5 is the dark factory, with specs in, software out and no human review.
