---
title: "Agent simulation Stack"
url: https://stackassay.com/stacks/agent-simulation/
updated: 2026-11-22
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---

# Agent simulation Stack

Built by Stack Assay, the lab that measured it: weigh what follows with that in mind. Free and open source under the Apache 2.0 licence. Install with `npm i @stackassay/stack-agent-simulation`. Source: https://github.com/orionfold/stackassay-stacks

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.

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
