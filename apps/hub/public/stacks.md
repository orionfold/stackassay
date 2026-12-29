---
title: "Stacks"
url: https://stackassay.com/stacks/
updated: 2026-12-01
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---

# Stacks

A Stack is a track's recommended stack as software a team runs in its own CI with its own model key, measured in the lab like every other option. Stacks are built by Stack Assay, the lab that measured them: weigh what follows with that in mind. Free and open source under the Apache 2.0 licence. Each installs with `npm i @stackassay/stack-<track>`. Source: https://github.com/orionfold/stackassay-stacks

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.

## Independence rules

- A Stack runs as an arm in its own track’s lab, on the same tasks, sandbox, checks and cost meter as every other option, and its results are published whether it wins or loses.
- It is built only from patterns the lab recommends and from open-source parts. No vendor pays to be in a Stack.
- A track where we publish a Stack says so beside its Players table, and Stacks are never ranked there.

## Software factories Stack

Turns a labelled GitHub issue into a pull request written by one sandboxed coding agent, checked by a merge gate that never merges on green alone.

Status: available. Measured as of 2026-11-19. Track: [Software factories](https://stackassay.com/tracks/software-factories.md). Latest version 0.7.0 (2026-12-28); upgrade with `npm i @stackassay/stack-software-factories@latest`.

|  | The category | This Stack |
| --- | --- | --- |
| What it is | Coding agents wired into your issue tracker, CI and code review, so tickets turn into pull requests with little human help. | A small software factory that runs in your own GitHub repository, as a GitHub Action and a `factory` command. |
| What it does | Takes an issue, plans and writes the change, runs the tests and opens a pull request. Some add planner and reviewer stages or learn from past work. | Label an issue and one sandboxed agent works it. A merge gate runs your hidden checks, the agent’s tests and an optional whole-repo reviewer, then opens a pull request marked ready, flagged or blocked. A person always decides the merge. |
| Why you need it | Green tests are not enough. In the lab, agents’ own tests passed in every run, including two runs whose change was wrong, and reviewers that saw only the diff flagged 7 of 18 correct changes. | A gate that never merges on green alone. It runs hidden checks the agent never sees and the agent’s own tests, and you can turn on a reviewer that reads the whole repo. Every flag is explained to the person who decides. |
| What you get | A hosted service (Devin, GitHub Copilot coding agent, Cursor Automations, Factory, Warp) that runs your code on its machines, on its terms and its model bill. | Source you can read, running in your own CI on your own model key. It is Claude Code in a locked-down container, a gateway that holds the key, an offline grader and the lab’s cost meter. Defaults set by measured results, and the measurement itself so you can re-run it on your tickets. |
| Why now | The category moves monthly. New agents ship, one hosted product shut down in October 2026, and pipelines with more stages sell as more capable without evidence that they are. | Start on the shape the evidence supports (one agent per ticket did as well as a three-stage pipeline at a quarter of the cost) and keep your tickets, code and keys in your own CI whichever vendor wins. |
| Who it is for | Teams that want agents doing real tickets and need to trust what lands in review. | A team that wants agents on its backlog now, inside its own CI, with guardrails that were measured rather than assumed. |

### One ticket, start to finish

1. Someone with triage rights labels an issue. The ticket is the issue as it was when labelled, so a later edit cannot change what the agent sees.
2. One Claude Code agent works the ticket in a locked-down container with no secrets and no network except a gateway that holds your model key.
3. The gate runs your hidden checks (which the agent never sees) and the agent’s own tests, offline, and an optional cheap reviewer that reads the whole repo.
4. A pull request opens, as a draft if the gate blocked it, with what each check found and what the run cost on your key. A person decides whether it merges.

### Defaults, each set by a measured result

| Default | Why | Experiment |
| --- | --- | --- |
| One agent per ticket | A planner, builder and reviewer pipeline passed the same 18 of 18 tasks at 3.8× the cost. | https://stackassay.com/labs/factory/#pipeline-or-single |
| Never merge on green alone | Agents’ own tests were green in all 90 runs; 2 of those runs were wrong on the hidden check. | https://stackassay.com/labs/factory/#green-vs-correct |
| The reviewer, when you turn it on, reads the whole repo | Reviewers that saw only the diff flagged 7 of 18 correct changes. | https://stackassay.com/labs/factory/#review-agents |
| Tickets point to the doc with the rules | Thin tickets passed 16 of 18; tickets that named the doc passed 18 of 18. | https://stackassay.com/labs/factory/#spec-quality |

### Measured as an arm in its own lab

The same six tasks, sandbox, hidden checks and cost meter as every other option in the track, run on Claude Haiku 5.5.

| Measure | Value | Experiment |
| --- | --- | --- |
| Passed the hidden check (six tasks, 3 runs each) | 18 of 18 | https://stackassay.com/labs/factory/#stack-arm |
| Model spend per ticket to build the change | 0.48¢ | https://stackassay.com/labs/factory/#stack-arm |
| Model spend per ticket for the whole-repo reviewer | 0.50¢ | https://stackassay.com/labs/factory/#stack-arm |
| Changes the gate flagged for a person, each with a reason | 5 of 18 | https://stackassay.com/labs/factory/#stack-arm |

### Teams already doing this

Public accounts from companies that built this pattern themselves; figures as each source states them. These companies do not use Stack Assay.

- **Stripe** (Payments): Stripe merges over 1,300 agent-written pull requests a week. Over 1,300 pull requests merged each week are written entirely by Minions and reviewed by people, up from over 1,000 a few weeks earlier. Source: [Stripe engineering blog, Minions: Stripe’s one-shot, end-to-end coding agents—Part 2](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2), 2026-02-19.
- **Ramp** (Corporate cards): Ramp’s background agent wrote about 30% of merged pull requests within months. Within a couple of months, about 30% of all pull requests merged to Ramp’s frontend and backend repositories were written by Inspect. Source: [Ramp Builders, Why We Built Our Own Background Agent](https://builders.ramp.com/post/why-we-built-our-background-agent), 2026-01.
- **Airbnb** (Travel marketplace): Airbnb moved 3,500 test files in six weeks instead of a year and a half. About 3,500 test files migrated in six weeks against an estimate of a year and a half of engineering time; 75% were done in the first four hours. Source: [Airbnb Engineering, Accelerating Large-Scale Test Migration with LLMs](https://airbnb.tech/?p=366), 2025-03.
- **Microsoft .NET** (Developer platform): In the .NET runtime, two in three agent pull requests merged, and review stopped the rest. Over ten months, 535 of 878 agent pull requests in dotnet/runtime merged (67.9%, against 87.1% for the team’s own), with a median of about two days to merge. Source: [.NET Blog, Ten Months with Copilot Coding Agent in dotnet/runtime](https://devblogs.microsoft.com/dotnet/ten-months-with-cca-in-dotnet-runtime/), 2026-03-23. Microsoft owns GitHub, which makes the agent.

### What it needs

- A GitHub repository and Actions minutes
- Your own OpenRouter key, added as a repository secret
- Hidden checks for the rules that matter to you (optional; without them the gate flags every run)

### Install and set up

```sh
npm i @stackassay/stack-software-factories
npx factory init
npx factory image
npx factory doctor
```

## Agent harnesses Stack

Runs four coding harnesses on your own tasks in a locked-down container, behind a gateway that holds your model key, and reports what each solved task cost.

Status: available. Measured as of 2026-11-20. Track: [Agent harnesses](https://stackassay.com/tracks/agent-harnesses.md). Latest version 0.6.0 (2026-12-28); upgrade with `npm i @stackassay/stack-agent-harnesses@latest`.

|  | The category | This Stack |
| --- | --- | --- |
| What it is | The software around a model that makes it a coding agent, meaning the tool loop, memory, permissions, and a way to drive it from code. | A test bench for harnesses that runs on your own tasks, the `harness` command. |
| What it does | Given a prompt and a folder, it reads files, runs commands and edits code until the task is done, streaming what it does as it goes. | Runs each harness on your tasks, every run in a fresh locked-down container, grades the result with checks the agent never sees, and reports tasks solved, cost per solved task, time and cache hits. It also checks that each harness can be driven safely from code. |
| Why you need it | Public benchmarks disagree about how much the harness matters, and none run on your code. In the lab, on one model, every harness solved every task while cost differed up to five times and prompt caching ranged from none to over 90%. | Your own numbers before you commit. You get cost per solved task, caching and control on your tasks, with each agent sealed off from your machine and your key. |
| What you get | A harness (Claude Code, Ori Code, Hermes, mini-swe-agent, OpenCode) and its maker’s claims about it, or weeks building your own sandbox, grader and cost tracking. | That sandbox, grader and meter, built and measured. It has four harnesses unmodified and pinned (Claude Code by default, Ori Code to compare), a gateway that holds your key, checks you can prove before trusting them, and 14 worked tasks to start. It is not a new agent. As an arm in its lab it solved 18 of 18 harder tasks at 0.34¢ each. |
| Why now | Harnesses run any model through one gateway now, and they ship fast. Claude Code updates daily and Hermes weekly. The behaviour you chose last month may not be the one you run today. | Measure now, and again when a release of the Stack pins newer harness versions, in minutes and for cents, so a harness change shows up in your numbers rather than in your bill. |
| Who it is for | Teams building on a coding agent, or choosing one for their developers. | A team picking a harness before it builds on one, or checking what a newer harness version does to cost and behaviour on its own tasks. |

### One assay, start to finish

1. You write tasks the way the lab does, with a prompt, starting files, and a hidden check the agent never sees. `harness validate` proves each check fails the start, passes a reference answer and catches planted wrong ones, offline and free.
2. `harness assay` prints the plan and its estimate, then runs one pilot before anything else. Each harness gets a fresh container per run, with no secrets, a read-only root, and no network except a gateway that holds your key.
3. Each run is graded offline in a separate container and metered from the outside. Calls come from the gateway’s log, and tokens and cost from your provider’s own records, never from the harness’s report.
4. You get one row per harness, with tasks solved, cost per solved task, median time and the share of prompt tokens served from cache, plus `harness probe` for JSON events, honest exit codes, stopping and resuming.

### Defaults, each set by a measured result

| Default | Why | Experiment |
| --- | --- | --- |
| Claude Code by default, Ori Code to compare | On one model, all four harnesses solved all 14 tasks; Claude Code cost 0.37¢ per solved hard task and Ori Code 0.39¢, and both met all four control guarantees. | https://stackassay.com/labs/harnesses/#cost |
| Check caching per harness | Hermes sent prompts of similar size to Claude Code’s, got no cache hits and cost about 3× as much. | https://stackassay.com/labs/harnesses/#cost |
| Isolation from outside the harness | No harness defence was ever exercised in 42 planted-instruction runs; the container and the key-holding gateway contained every harness unmodified. | https://stackassay.com/labs/harnesses/#injection |
| A fresh home for every run | Memory carried across sessions in three different places (global, per path, in the repo), so it is product data to manage, not a default. | https://stackassay.com/labs/harnesses/#memory |

### Measured as an arm in its own lab

Its own `harness assay` command on the lab’s six harder tasks, three runs each, with its default (Claude Code on Claude Haiku 5.5), beside the four harnesses on the same tasks.

| Measure | Value | Experiment |
| --- | --- | --- |
| Solved the hidden check (six harder tasks, 3 runs each) | 18 of 18 | https://stackassay.com/labs/harnesses/#same-model |
| Model spend per solved task | 0.34¢ | https://stackassay.com/labs/harnesses/#cost |
| Prompt tokens served from cache | 94% | https://stackassay.com/labs/harnesses/#cost |
| Median time per run | 18.9 s | https://stackassay.com/labs/harnesses/#same-model |

### Teams already doing this

Public accounts from companies that built this pattern themselves; figures as each source states them. These companies do not use Stack Assay.

- **Spotify** (Streaming): Spotify tried several coding agents headless before one earned 1,500 merged pull requests. Over 1,500 pull requests merged into production, and a total time saving of 60 to 90% on complex migrations compared with writing the code by hand. Source: [Spotify Engineering, Background Coding Agents: Context Engineering (Honk, Part 2)](https://engineering.atspotify.com/2025/11/context-engineering-background-coding-agents-part-2), 2025-11-24.
- **Rakuten** (E-commerce): Rakuten cut feature time to market from 24 working days to 5 with a coding agent. Average time to market for new features fell from 24 working days to 5, a 79% drop, and a single autonomous run lasted seven hours. Source: [Anthropic customer story, Rakuten accelerates development with Claude Code](https://claude.com/customers/rakuten), 2026. Published by the agent’s vendor.
- **Cisco** (Networking): Cisco raised defect-fix throughput 10 to 15 times with a command-line coding agent. A 10 to 15 times increase in defect-resolution throughput, and more than 1,500 engineering hours saved each month from the build work. Source: [OpenAI customer story, Cisco and OpenAI redefine enterprise engineering with Codex](https://openai.com/index/cisco/), 2026-05-27. Published by the agent’s vendor.

### What it needs

- Docker, on a laptop, a VM or a CI runner
- Your own OpenRouter key (a dedicated one with a credit limit)
- A few tasks with hidden checks, or the 14 worked examples to start

### Install and set up

```sh
npm i @stackassay/stack-agent-harnesses
npx harness init
npx harness image
npx harness doctor
npx harness validate --examples hard
```

## Agent simulation Stack

Screens a customer-facing agent before launch and before every change, with simulated customers on your own policy and mocks of your tools, several simulated users, a score that says how far to trust it, and a gate that fails a release that got worse.

Status: available. Measured as of 2026-11-22. Track: [Agent simulation](https://stackassay.com/tracks/agent-simulation.md). Latest version 0.6.0 (2026-12-28); upgrade with `npm i @stackassay/stack-agent-simulation@latest`.

|  | The category | This Stack |
| --- | --- | --- |
| What it is | Simulated customers for testing support and sales agents. A model plays a customer with a hidden goal, the agent’s tools answer from a mock, and the conversation is scored. | A pre-launch screen that runs in your own repo on your own model key, the `sim` command, on the pinned τ²-bench the lab measured. |
| What it does | Runs scripted or generated customers against an agent and reports a pass rate, often from one simulated customer and one run. | Builds a domain from your MCP tool definitions, policy and data, runs your own agent or any model you name under at least two simulated users from different vendors, checks each simulated user against a known-better and a known-worse agent, and reports pass rates, how far the simulated users agree, and a winner only when one clears the noise. A stored baseline and a gate then judge every change to the agent. |
| Why you need it | A simulated score is shakier than it looks. Published work found simulated customers kinder than people (77.8% agent success against 63.6%). In the lab, swapping only the simulated user moved an agent’s score 12.5 to 17.5 points and every agent won under at least one of them. | A score you know how far to trust. It never rests on one simulated user, and it comes with a check that each one can tell a better agent apart, agreement reported with every score, and a verdict that says why it cannot call a close race. |
| What you get | A hosted simulation platform (Snowglobe, Coval, Cekura, Hamming, Okareo) billed per test or per minute, running your agent on its machines, or weeks building your own harness, mocks and scoring. | Source you can read, running on your own machines on your key. It is τ²-bench pinned in a locked-down container, a gateway that holds the key, mocks drafted from your MCP tools, an offline check that your scenarios can fail an agent, a baseline and a gate for CI, a station in your browser, and the lab’s cost meter. As an arm in its lab it matched the lab’s scores within 5 points and declined to call a tie. |
| Why now | Teams are putting agents in front of customers this year, and simulation vendors sell their scores as a forecast of production while the research says the simulator itself moves the result. | Screen on the shape the evidence supports before launch, on your own tools and data, and re-run it on every policy or model change for cents a conversation. |
| Who it is for | Teams building a support, sales or service agent that will talk to customers. | A team with an agent in front of customers, or about to put one there, that wants a screen it can believe on its own tools, and a check that stops a worse release. |

### One screen, start to finish

1. You describe your domain as files. These are your policy, your MCP tool definitions with a small mock each (`sim mock` drafts them), some data, and scenarios with a hidden customer goal and the end state a correct agent leaves.
2. `sim validate` proves each scenario offline and free. The expected actions run on your mocks, and every planted wrong ending, such as an over-eager refund, leaves a different end state, so the check would catch that agent.
3. `sim assay` prints the grid and its estimate, runs a pilot, then every agent model under every simulated user in a locked-down container, plus the agent handed the expected actions, metered from your provider’s own records.
4. You get pass rates with intervals, which simulated users can be trusted, how far they agree, and a verdict that names a winner only above the noise, or says why not.
5. `sim baseline` stores how the agent you have now scores, with the criterion for a regression written in. After any change, `sim gate` runs the changed agent on the same tasks and says whether it got worse, and on which task.
6. A failed conversation opens with what the customer wanted, what was said, what the check found and whose fault the rules make it. `sim station` shows all of it in a browser, on your machine.

### Defaults, each set by a measured result

| Default | Why | Experiment |
| --- | --- | --- |
| Two simulated users from two vendors | Swapping only the simulated user moved each agent 12.5 to 17.5 points, and every agent topped at least one leaderboard. | https://stackassay.com/labs/simulation/#winner-flip |
| The known-better check on | Three of five simulated users ranked the agent handed the expected actions no higher than the plain agent. | https://stackassay.com/labs/simulation/#known-better |
| A winner only above the noise | With agent and simulator fixed, τ²-bench’s published runs swung up to 12.5 points between trials. | https://stackassay.com/labs/simulation/#noise-cost |
| Report the access path with the score | The same Haiku 5.5 as the simulated user scored the same agent 72.5% through a flat plan and 82.5% through the API. | https://stackassay.com/labs/simulation/#noise-cost |

### Measured as an arm in its own lab

Its own `sim assay` on the lab’s 40 retail tasks with DeepSeek V4.1 Flash and GLM-5.3 Flash as agents, under its default simulated users (GLM-5.3 Flash and Claude Haiku 5.5) and its known-better check.

| Measure | Value | Experiment |
| --- | --- | --- |
| Pass rate within the lab’s on the same cell | 5 points or less | https://stackassay.com/labs/simulation/#stack-arm |
| Tasks scored the same as the lab | 34–38 of 40 | https://stackassay.com/labs/simulation/#stack-arm |
| Verdict on two tied agents | No winner | https://stackassay.com/labs/simulation/#stack-arm |
| Model spend per screened conversation | 0.52¢ | https://stackassay.com/labs/simulation/#stack-arm |

### Teams already doing this

Public accounts from companies that built this pattern themselves; figures as each source states them. These companies do not use Stack Assay.

- **Nubank** (Digital banking): Nubank chose its support agent’s model in simulation and raised self-service to its highest level. Iterating in simulation raised transactional NPS by 36.69 points in a live test, and the model picked in simulation lifted the self-service rate by 8.82 points; simulated and live scores tracked each other closely. Source: [arXiv (Nubank and Snowglobe authors), Screen Before You Serve: Simulation for Production Customer Experience AI Agents at 140M Scale](https://arxiv.org/abs/2609.30137), 2026-11-05. The authors include the simulator vendor’s team.
- **DoorDash** (Delivery marketplace): DoorDash cut its support chatbot’s hallucinations by 90% in simulation, and the gain held in production. Hallucinations fell by 90% in simulation and the result carried over to production; each iteration went from days to hours, with over 200 simulated conversations in under five minutes. Source: [DoorDash Engineering, A simulation and evaluation flywheel to develop LLM chatbots at scale](https://careersatdoordash.com/blog/doordash-simulation-evaluation-flywheel-to-develop-llm-chatbots-at-scale/), 2026-01-26.
- **Zoom** (Communications software): Zoom caught production-blocking bugs in its virtual agent before customers did, over 22,000 simulations. 22,171 simulations over 174 days across 70 test sets, which surfaced production-blocking issues, including regressions in other languages, before customers met them. Source: [Coval customer story, Multi-language voice support, shipped on infrastructure that scales](https://www.coval.ai/customers/zoom/), 2026. Published by the simulation vendor.
- **Bland Labs** (Voice agents): Bland Labs ships tested voice agents the same day instead of within a week. Deployment cycles three times faster than manual testing. Testing an agent went from two or three hours of manual review to minutes, and a release from up to a week to the same day. Source: [Hamming customer story, Bland Labs catches critical bugs before customers do with Hamming](https://hamming.ai/case-studies/bland-labs), 2026. Published by the simulation vendor.

### What it needs

- Docker, on a laptop, a VM or a CI runner
- Your own OpenRouter key (a dedicated one with a credit limit)
- Your agent’s MCP tool definitions and policy, or the worked licence-desk example to start

### Install and set up

```sh
npm i @stackassay/stack-agent-simulation
npx sim init
npx sim image
npx sim validate
npx sim doctor
npx sim station
```

## Model migration Stack

Record how your own calls behave on the model you run, replay them on the one you must move to, get a go or no-go, and prove each fix before your product takes it.

Status: available. Measured as of 2026-12-01. Track: [Model migration](https://stackassay.com/tracks/model-migration.md). Latest version 0.5.0 (2026-12-28); upgrade with `npm i @stackassay/stack-model-migration@latest`.

|  | The category | This Stack |
| --- | --- | --- |
| What it is | Testing a production AI feature when the model under it is replaced, because its vendor retires the one you run or you choose a cheaper one. | A migration check that lives in your repository, as a `swap` command, a CI job and one local endpoint your product calls. It runs no code but its own and needs no Docker. |
| What it does | Sends your prompts to the new model and compares the answers with what you expect, usually once, often by eye or with a judge model. | Records the current model’s answers to your own calls, several trials a case, and keeps them in git. Runs each candidate on the same calls the same number of times, grades every answer with typed checks, and reports go, no-go or no verdict with each lost case named. Where a case is lost it proposes the fix, a changed request or a rewritten prompt, replays it, and accepts it only when the replay holds. One endpoint then answers your product by name while the model behind the name changes. |
| Why you need it | One pass rate hides the loss. In the lab, a retiring model and its named successor passed the same share of trials, 79.5% and 80.0%, while 8 cases were lost on every trial. One run of each model showed 5 to 9 losses on another pair where four trials showed 2. | A case counts as lost only when the old model passed every trial and the new one failed every trial. Cases the old model itself passes only sometimes are named as its noise, so nobody chases them. |
| What you get | An eval platform you host your traces on (Braintrust, LangSmith), a test runner now owned by a model vendor (Promptfoo), or a vendor’s own tool that rewrites prompts for its next model. | Source you can read, run with your own keys on OpenRouter, on a vendor’s own API (OpenAI, Anthropic, Gemini, Vertex AI) or on a gateway of your own. The baseline is plain text in your repo, graded again every time the report is built, so a check you write next month still grades the old model after it is gone. |
| Why now | Six widely used models from three vendors stop answering between 30 November 2026 and 14 January 2027. A study of 17,703 repositories found 82% of migrations land after the shutdown date, when the old model can no longer be asked anything. | Record the baseline first. After the retirement date, the old model’s answers are the one thing you cannot buy. Keep the baseline current and the next switch is one report. |
| Who it is for | Teams with an AI feature in production and a retirement notice in the inbox. | The engineer or lead who has to say the switch is safe and put a name to it, and wants the same check on every switch after this one. |

### One migration, start to finish

1. `swap capture` drafts a case from each distinct call in a log of your real requests. A case is the request as your product sends it and typed checks on the answer, such as its JSON fields, the tool called and its arguments, or a refusal.
2. `swap validate` proves the cases offline and free. Each expected answer passes its checks, and every wrong answer you list is caught.
3. `swap baseline` records the current model’s answers, four trials a case, as plain text you commit. Do this before the retirement date.
4. `swap assay` prints its estimate, runs a pilot call, then runs each candidate on the same cases and trials under a spend cap, metered from your provider’s own records.
5. The report says go, no-go or no verdict. It names each case lost on every trial and what it failed on, the cases that are only noise, and what a parser will meet, with cost and seconds a call before and after.
6. `swap adapt` answers a request the new model rejects or cuts off with one of three rules, which are no prefilled answer, a forced tool asked for in the instruction, and a raised reply limit. It replays the changed request and accepts the rule only when every trial passes.
7. `swap port` has a model you name rewrite the system prompt the lost cases share. The candidate answers every case that sends that prompt again, and the rewrite is accepted only when that replay is a go.
8. `swap serve` is one local endpoint in the OpenAI chat format. Your product sends a name, the config says which model answers it, and each accepted fix is applied on the way. `swap status` says which step you are on and the one next command.

### Defaults, each set by a measured result

| Default | Why | Experiment |
| --- | --- | --- |
| Four trials a side, and no verdict under three | One run of each model showed 5 to 9 cases lost where four trials showed 2, and two retiring models were unsteady on 16 of 100 cases. | https://stackassay.com/labs/migration/#one-run |
| A case is lost only when it fails every trial | A retiring model and its successor passed 79.5% and 80.0% of trials while 8 cases were lost on every trial. The average did not show it. | https://stackassay.com/labs/migration/#named-successor |
| The named successor is a candidate, never the default | Three of six successors that vendors name got a no-go on the lab’s 100 calls. | https://stackassay.com/labs/migration/#named-successor |
| A rewritten prompt is accepted only after every case is replayed on it | A rewrite shown the lost cases won back all 10 on every trial, and for one successor it failed another case the old model always passed. | https://stackassay.com/labs/migration/#prompt-port |
| A request rule is accepted only when every trial of the replay passes | Three successors rejected a prefilled answer on every trial. The three request rules, replayed, fixed all 8 breaks they answer. | https://stackassay.com/labs/migration/#request-breaks |
| The answer’s shape reported beside the verdict | Two retiring models fenced all 160 JSON answers and their successors mostly did not, where every check still passed. | https://stackassay.com/labs/migration/#shape-cost |

### Measured as an arm in its own lab

The lab’s records were made and graded by the Stack itself, so the arm checks its grading. A grader written for the lab from the suite’s checks alone, sharing no code with the Stack, graded all 4,400 stored answers again.

| Measure | Value | Experiment |
| --- | --- | --- |
| Answers graded the same by the lab’s own grader | 4,400 of 4,400 | https://stackassay.com/labs/migration/#stack-arm |
| Verdicts the lab’s own rule also reached | 6 of 6 | https://stackassay.com/labs/migration/#stack-arm |
| Named successors given a no-go | 3 of 6 | https://stackassay.com/labs/migration/#named-successor |
| Cases lost on every trial at the same pass rate | 8 of 100 | https://stackassay.com/labs/migration/#named-successor |
| Request breaks fixed by a rule on replay | 8 of 8 | https://stackassay.com/labs/migration/#request-breaks |
| Lost cases a rewritten prompt won back | 10 of 10 | https://stackassay.com/labs/migration/#prompt-port |

### Teams already doing this

Public accounts from companies that built this pattern themselves; figures as each source states them. These companies do not use Stack Assay.

- **Tursio** (Enterprise search): Tursio was moved off two retired models in a year, and its old prompts failed on both successors. With the prompts unchanged, GPT-4-32k passed 100% of the regression tests, GPT-4.1 passed 98% and GPT-4.5-preview 97.3%, which broke its release pipeline. The paper reports that redesigned prompts recovered the reliability lost. Source: [arXiv, Prompt Migration: Stabilizing GenAI Applications with Evolving Large Language Models](https://arxiv.org/html/2507.05573v1), 2025-07-08.
- **Zapier** (Workflow automation): Zapier’s eval suite caught 22 regressions when it moved its Copilot to a faster model. Most scores had been at least 80% and the affected ones fell below it, with 22 regressions in the comparison the team inspected. The team found its prompts had become too tailored to the older model, relaxed them, changed how it asked for tools, and then adopted GPT-4o. Source: [AI Engineer, How Zapier Builds AI Products and Features With the Help of Braintrust](https://ai.engineer/talks/fOtTHWeU6B8-zapier-builds-ai-products-features-help-braintrust), 2024. From a talk Zapier gave with Braintrust, the eval tool it used, as written up by the event.
- **Asana** (Work management): Asana tested a successor model on its own unit tests and found a regression among the gains. The successor passed 78% of the unit tests against 59%, its tool use benchmark rose from 76% to 90%, and time to first token was about 67% lower. In most cases it also left the @-mention link references out of its answers, and Asana says a new model usually needs prompt work for that. Source: [Asana, Asana’s LLM testing playbook: our analysis of Claude 3.5 Sonnet](https://asana.com/inside-asana/llm-testing-claude-sonnet-analysis), 2024-07-01.

### What it needs

- Node 22 or later, on a laptop or a CI runner. No Docker
- A key for the model you run and for each candidate (OpenRouter, a vendor’s own API or your own gateway), with a credit limit
- A log of your real calls, or cases written by hand, or the worked support-desk example to start

### Install and set up

```sh
npm i @stackassay/stack-model-migration
npx swap init
npx swap validate
npx swap doctor
```
