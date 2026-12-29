---
title: "Agent simulation: the assay"
url: https://stackassay.com/tracks/agent-simulation/
updated: 2026-11-19
publisher: Stack Assay
license: https://creativecommons.org/licenses/by/4.0/
---


# Agent simulation

Simulated users and mocked tools that screen an agent before customers meet it. Research as of 2026-11-19. Lab with every recorded run: https://stackassay.com/labs/simulation/

Text and data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): quote it with a link to the page.

## Framing

Before a support or sales agent meets customers, teams now run it against simulated ones. An LLM plays a customer with a hidden goal, the agent’s tools answer from a mock, and the conversation is scored. Vendors sell the score as a forecast of production. The published evidence says simulated users are kinder than people and that the choice of simulator moves the score by up to 15 points. This track asks what a buyer cares about, which is whether the simulator changes which agent wins and what a trustworthy screen needs.

## Findings

### Our Stack reproduced the lab and declined to call a close race

The agent simulation Stack ran its own assay command on the same 40 retail tasks, with DeepSeek V4.1 Flash and GLM-5.3 Flash as agents, its default simulated users (GLM-5.3 Flash and Claude Haiku 5.5 through the API) and its known-better check. Where the lab had the same cell, the Stack scored within 5 points of it and matched it on 34 to 38 of the 40 tasks. Both agents tied under each simulated user (92.5% under GLM, 77.5% under Haiku), both simulators passed the known-better check by small margins (+2.5 and +5 points), and the Stack reported no winner and asked for a second trial. Haiku scored both agents 15 points lower than GLM did. Which simulator is right needs real users.

### In this lab, every agent won under at least one simulated user, inside the noise

Three cheap agents (Claude Haiku 5.5, DeepSeek V4.1 Flash, GLM-5.3 Flash) met five simulated users on τ²-bench’s 40 retail tasks. Haiku topped two leaderboards, GLM two and DeepSeek one; Kendall τ between two simulators’ orders ran from −1 (reversed) to +1. Each agent’s score moved 12.5 to 17.5 points with the simulator. That is about the size of trial-to-trial noise. In τ²-bench’s own published runs, with agent and simulator fixed, scores swung up to 12.5 points between trials and 11 to 17 of the 40 tasks passed in some trials and failed in others. One simulator and one trial cannot pick between close agents.

### Three of five simulated users failed a known-better check

GLM-5.3 Flash handed each task’s expected actions (τ²-bench’s ground-truth agent) should beat the same model without them. Haiku 5.5 on the Claude Code plan ranked it 10 points higher and GLM 7.5 points higher; DeepSeek tied them, Qwen3.8 Flash put it 5 points lower and GPT-6 Luna 7.5 lower. The plain agent already passed 72.5% to 90% of tasks, so the check had little headroom, and one trial each sits inside the noise.

### An own-vendor simulator and a terse persona moved scores less than the noise

Each agent scored a little higher with its own vendor’s simulated user (Haiku +5 points, DeepSeek +10, GLM +2.5), all within noise. τ²-bench 2.0’s terse persona did not lower scores (DeepSeek 80% both ways, GLM 72.5% to 77.5%) and did not make conversations consistently shorter. The persona prompt did not make the simulators talk like people.

### The same model through a different access path scored 10 points apart

With Haiku 5.5 as the simulated user, the GLM agent passed 82.5% through the API and 72.5% through the Claude Code plan; the two agreed on 30 of 40 tasks, and the plan path took more user turns (8.4 against 7.7). The plan route sends earlier turns as one transcript prompt and has no temperature setting. The access path is part of the simulator and belongs in the report.

### A screened conversation cost 0.64¢

920 conversations and 16,827 model calls cost $5.85 on OpenRouter, exact from the gateway’s records, with no infrastructure errors and 31 minutes of wall time on four parallel workers. The simulator’s side cost 0.04¢ to 0.17¢ a conversation. At these prices a second simulator and repeated trials cost far less than a wrong agent choice.

### Simulated users are an easy mode

Across 165 τ-bench tasks, agents succeeded 63.6% of the time with 451 real people and up to 77.8% with LLM simulators, which the authors call “excessively cooperative” (Sim2Real, March 2026). Simulated users ask twice as many questions and are twice as polite as people (Lost in Simulation, January 2026). A stronger model was not a more faithful user. GPT-5 scored below DeepSeek-V3.1.

### Only two studies tie a simulator to production, one co-written by the simulator’s maker

Nubank screened customer-service agents with Guardrails AI’s Snowglobe. Versions ranked in simulation tracked production at Pearson r = 0.74, against −0.09 for a naive simulator, but over two agents at one company with the simulator vendor as co-author. A November 2026 study found rank agreement with real users of 0.44 to 0.67 across simulators. No simulation vendor publishes a correlation with production.

## Recommended stack

| Dimension | Layer | Pick | Why | Confidence |
| --- | --- | --- | --- | --- |
| Runtime | Simulation harness | τ²-bench 2.0 (MIT) or a harness with the same shape, meaning a hidden-goal user, stateful tools and end-state scoring | The only open harness every paper reports against; ran here with one config line changed, to route its assertion judge. | medium |
| Contract | Task format | Tasks as a hidden user goal plus the expected end state and actions | End-state scoring needs no judge, so a simulator change cannot hide in judge drift. | medium |
| Execution | Where it runs | One locked-down container per batch, model calls through a gateway that holds the key and logs every call | Exact cost per cell, and the harness never holds a credential. | high |
| Protocol | Model access | Any OpenAI-compatible endpoint through LiteLLM, so agent and simulator models can be swapped freely | Swapping the simulator is the main experiment a buyer needs to run. | high |
| Safety | Trusting the score | Never pick an agent from one simulator or one trial; check the simulator ranks a known-better agent first | Here every agent won under some simulator, 3 of 5 simulators failed the known-better check, and published trials of one agent swing 12.5 points. | medium |
| Model | Simulator model | GLM-5.3 Flash as the everyday simulator, plus a second vendor’s simulator and repeated trials before any decision | Only GLM and Haiku on the plan ranked the known-better agent first, and they agreed on the agents’ order (τ = 0.82); GLM’s side cost 0.04¢ a conversation. One check on 40 tasks. | low |
| Differentiator | Differentiator | Report agreement between simulators and a tester check with every simulation score | No vendor publishes either. | bet |

Stack Assay sells a Stack built on this recommended stack: [Agent simulation Stack](https://stackassay.com/stacks/agent-simulation/). It runs as an arm in this track's lab and its results are published whether it wins or loses.

## Layers

| Layer | Example | Maturity | Experiment |
| --- | --- | --- | --- |
| Agreement with production | Nubank r = 0.74 (two agents); no vendor publishes one | frontier |  |
| Simulator fidelity checks | Sim2Real User-Sim Index, tester checks with a known-better agent | frontier | Experiment 4 |
| Personas and difficult users | τ²-bench 2.0 persona block, NCUser non-collaborative behaviours | emerging | Experiment 3 |
| Choice of simulator model | GPT-4.1 (τ²-bench 1.x default), any chat model | emerging | Experiment 1 |
| Voice simulation | τ-Voice, Coval, Cekura, Hamming, ADK llm_audio | emerging |  |
| Mocked tools and stateful sandboxes | τ²-bench domain databases, Snowglobe tool-boundary mocks, Veris, Collinear | converging |  |
| Outcome scoring | Database end state plus required actions; pass^k | converging | Experiment 5 |

## Choice: Who plays the customer

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| A prompted general model | A chat model with the task’s hidden instructions and a persona | τ²-bench, Google ADK, LangSmith, DeepEval | Cheap, any domain, no data needed | Too cooperative; the model choice moves scores |
| A model trained to act like users | Fine-tuned on real conversations (UserLM, HumanLM, MIMESIS) | Research groups | Closer phrasing to people | Weaker at following the task; scored below the human baseline in Sim2Real |
| Personas built from your logs | Scenarios and personas derived from real conversations | Nubank with Snowglobe, CUE, Cekura (from live calls) | The only route with production evidence | Needs logs, privacy work and schema matching |

## Choice: What answers the agent’s tools

| Approach | What | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| A stateful mock database | A domain database reset per run, scored by end state | τ²-bench | Deterministic scoring without a judge | Someone has to build the domain |
| Mocks at the tool boundary | Synthetic responses shaped like production tool output | Nubank with Snowglobe, Vapi and Retell tool mocks | Tests the real agent unchanged | Side effects, latency and persistent state go untested |
| A copy of your systems | Stateful sandboxes of CRM, ticketing and data | Veris, Collinear, Toloka | Realistic failures | Sales-led and costly; no public evidence |

## Players: the top five (as of 2026-11-19)

Breadth across the seven dimensions on shipped, documented features as of November 2026, favouring tools that simulate the user, the tools and the scoring together, and weighting published evidence that simulation matches real users. Voice and chat specialists count equally.

Stack Assay publishes software in this category. It is a Stack, a free, open-source (Apache 2.0) reference implementation of the recommended stack on this page. We do not rank it here. It runs as an arm in this track’s lab (Experiment 6, on the same 40 retail tasks), and we publish its results whether it wins or loses.

| Player | Simulated users and personas | Mocked tools and environments | Scoring | Simulator fidelity | Voice and channel realism | Scale, CI gates and reproducibility | Link to production |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [τ²-bench](https://github.com/sierra-research/tau2-bench) | leads: Hidden-goal users with a persona block (2.0), dual control in telecom, terse persona option. | yes: Stateful domain databases (retail, airline, telecom, banking) reset per run. | leads: End-state database match plus required actions; pass^k for consistency. | partial: Hand audit found simulator errors in 16 to 47% of traces; an LLM reviewer can blame user or agent. | yes: τ-Voice has 278 tasks with accents, noise and turn-taking. | partial: A CLI with seeds and concurrency; not a CI product. 2.0 scores are not comparable with 1.x. | no: Public synthetic domains only. |
| [Google ADK user simulator](https://adk.dev/evaluate/user-sim) | yes: Goal-driven users with personas; scenarios generated from the agent’s definition. | partial: Runs against the agent’s real or stubbed tools; no shared stateful domains. | yes: ADK eval criteria cover trajectory and response scoring, with LLM-judged options. | no: No published comparison with real users found. | yes: llm_audio mode speaks the user’s turns (ADK 2.6+). | yes: Runs from adk eval and pytest; releases near daily. | no: None documented. |
| [Snowglobe](https://guardrailsai.com/snowglobe) | yes: Persona generation at scale, on-policy conversations. | yes: Synthetic mock layer at the tool boundary, per the Nubank paper. | partial: Judge-based scoring in the Nubank paper (GPT-4.1-Mini judge). | leads: At Nubank, Pearson 0.74, Kendall 0.67 with production version scores (co-authored by Guardrails). | unclear: Not documented on the product page. | partial: “Hundreds of conversations in minutes” (vendor); no public CI integration found. | yes: Nubank matched simulation schemas to production telemetry; 8,000 real conversations for checks. |
| [Coval](https://coval.ai) | yes: Simulated callers and chat users with scenarios. | partial: Tests the deployed agent end to end; tool mocking not documented. | yes: Metrics and LLM judges per scenario. | partial: Scored 48.9 on realism in a study run by a rival vendor (Evalion). | leads: Voice first, with calls, latency and turn-taking, from $100 a month for 100 minutes. | yes: “<15m to first simulation via CLI” (vendor); scheduled and CI runs. | unclear: Production monitoring is marketed; how it feeds simulations was not checked. |
| [Cekura](https://cekura.ai) | yes: Branching personas and edge-case generation. | partial: Tests the deployed agent; tool mocking not documented. | yes: LLM judges tuned to reach “95-100% human agreement in 4 to 6 iterations” (vendor). | partial: Scored 43.0 on realism in a study run by a rival vendor (Evalion). | yes: Voice and chat QA at $0.25 per test minute. | yes: API and scheduled runs; publishes Cekura Bench (PolyAI 87.8% pass³, vendor). | yes: Monitors live calls at $0.05 each and turns failures into tests. |

### Dimensions

| Dimension | State of the art | Our coverage |
| --- | --- | --- |
| Simulated users and personas | Goal-driven LLM users with hidden instructions and a persona block (τ²-bench 2.0), personas generated from the agent’s definition (Google ADK), and users who also hold tools (τ²-bench dual control). | measured: Experiments 1 to 3 ran five simulator models and the terse persona on the same 40 retail tasks. |
| Mocked tools and environments | Stateful tool databases reset per run (τ²-bench), mocks at the tool boundary built from production schemas (Nubank with Snowglobe), and enterprise sandboxes copying Jira or ServiceNow (Collinear, Veris). | researched: Used τ²-bench’s retail database as is; mock fidelity against real backends not measured. |
| Scoring | Database end-state checks plus required actions (τ²-bench), assertion-based checks without expected trajectories (AWS AgentCore), and LLM judges with rubrics (most vendors). | measured: τ²-bench reward (end state and actions) for every run; LLM judges not compared. |
| Simulator fidelity | Comparing simulator-driven scores with real users. Sim2Real ran 451 people against 31 simulators, and Nubank and arXiv 2611.24892 report rank agreement with production of 0.44 to 0.74. | measured: No real users here. Experiment 1 checks agreement between simulators, Experiment 4 a known-better agent. |
| Voice and channel realism | Spoken simulated callers with accents, noise and turn-taking (τ-Voice, Coval, Cekura, Hamming), and ADK’s llm_audio user mode. | researched: Out of scope for now; the voice track covers turn-taking. |
| Scale, CI gates and reproducibility | Thousands of parallel conversations, a failing score that blocks a merge, and seed-pinned reruns (Veris, Coval CLI, Okareo). | measured: Experiment 5 measured trial-to-trial noise and cost per conversation, seed fixed, one sandbox per cell. |
| Link to production | Scenarios and personas built from real conversations and checked against them (Nubank used 8,000 real conversations; CUE builds personas from session embeddings). | none: We have no production logs; the track cannot measure sim-to-production agreement directly. |

### Why these five

- **τ²-bench** (Sierra (MIT)): The shared yardstick for simulated users with tools. Every paper and many vendors report against it, and 2.0 adds personas, six languages and voice.
- **Google ADK user simulator** (Google (Apache-2.0)): The most-adopted open-source simulator (adk-python has 22k stars), with generated scenarios, personas and a spoken user.
- **Snowglobe** (Guardrails AI (acquired by Harvey, 9 Sep 2026)): The only simulator with a published production result. Nubank screened agents with it, rank-correlated r = 0.74 with production. Its future after the Harvey deal is unstated.
- **Coval** (Coval): The best-funded voice-agent simulation specialist ($28M Series A, June 2026), with public pricing and a CLI.
- **Cekura** (Cekura (YC)): Cheap usage pricing and its own cross-platform benchmark of voice vendors, which makes it partly a rival measurement lab.

### Others

- **AWS Strands Evals and AgentCore**: ActorSimulator (Apache-2.0) and AgentCore user simulation (preview) are strong for teams on AWS, but narrower than ADK.
- **Hamming**: Voice QA with a testable “95%+” human-agreement claim; quote-only pricing and little public detail.
- **Okareo**: Chat and voice simulation (“Drivers”) from $199 a month; less published evidence than the top five.
- **IntellAgent (Plurai)**: A policy-graph simulator paper (ICML 2025) with one release; effectively a reference implementation.
- **ArkSim (Arklex)**: Small open-source simulator over Chat Completions or A2A, 236 stars.
- **LangSmith, DeepEval, Opik, Maxim, Microsoft Foundry**: Simulated users as one feature inside a broader eval or observability product.
- **Veris AI, Collinear, Toloka**: Enterprise sandboxes and digital twins, sales-led with no public evidence.
- **Prime Intellect Environments Hub, OpenReward, HUD, Plato, Scale**: Environments sold mainly to labs for RL training rather than pre-deployment testing.
- **Vapi and Retell**: Voice platforms with built-in simulations and tool mocks, tied to their own runtime.
- **Lyzr, Moxo, Redpanda, SmartRole, rSTAR**: From the founder’s sources. These are governance or human-training products, or a landscape list, and none is an agent simulator.

### What the track still misses

- There are no real users. The lab compares simulators with each other and with a known-better agent, so it cannot say which simulator is closest to customers.
- One domain (retail) and one benchmark harness (τ²-bench); airline, telecom dual control and banking are not run.
- Voice simulation is researched only.
- Commercial simulators (Snowglobe, Coval, Cekura, Hamming, Okareo) are not run here; their fidelity claims stay vendor numbers.
- Mocked tools are τ²-bench’s own database; how far a mock drifts from a real backend is not measured.

### Sources for the ranking

- [τ²-bench repository and 2.0.0 release](https://github.com/sierra-research/tau2-bench)
- [Screen Before You Serve (Nubank and Guardrails AI)](https://arxiv.org/html/2609.30137v2)
- [Mind the Sim2Real Gap in User Simulation for Agentic Tasks](https://arxiv.org/html/2603.11245v2)
- [On Evaluating User Simulators for Interactive Agents](https://arxiv.org/html/2611.24892)
- [Google ADK user simulation](https://adk.dev/evaluate/user-sim)
- [Coval pricing](https://coval.ai/pricing)
- [Cekura pricing](https://cekura.ai/pricing)
- [Testing the Testers (Evalion)](https://arxiv.org/abs/2511.04133)
- [Harvey: Guardrails AI joins Harvey](https://harvey.ai/blog/guardrails-ai-joins-harvey)

## All players

| Player | Who | Category | Note |
| --- | --- | --- | --- |
| [τ²-bench](https://github.com/sierra-research/tau2-bench) | Sierra | Benchmark and harness | The shared yardstick, with hidden-goal users, stateful domains, pass^k; 2.0 (19 Oct 2026) adds personas, six languages and voice. |
| [Google ADK user simulator](https://adk.dev/evaluate/user-sim) | Google | Open-source framework | Goal-driven personas, generated scenarios, a spoken user mode. |
| [Snowglobe](https://guardrailsai.com/snowglobe) | Guardrails AI (Harvey) | Commercial simulator | Used in Nubank’s production study; Harvey bought Guardrails AI on 9 Sep 2026. |
| [Coval](https://coval.ai) | Coval | Voice and chat simulation | $28M Series A in June 2026; from $100 a month. |
| [Cekura](https://cekura.ai) | Cekura | Voice and chat QA | $0.25 per test minute; publishes its own benchmark of voice platforms. |
| [Strands Evals and AgentCore](https://strandsagents.com/docs/user-guide/evals-sdk/simulators/user_simulation) | AWS | Open-source and managed | ActorSimulator; AgentCore user simulation in preview. |
| [Hamming](https://hamming.ai) | Hamming | Voice QA | Claims “95%+” agreement with human evaluators. |
| [Okareo](https://okareo.com) | Okareo | Chat and voice simulation | Simulated users from $199 a month for 125 simulations. |
| [IntellAgent](https://github.com/plurai-ai/intellagent) | Plurai | Research simulator | Policy graph to events to simulated users; one release. |
| [Veris AI](https://veris.ai) | Veris | Enterprise sandboxes | Simulated copies of systems, data and users; “reproducible and seed-pinned” (vendor). |

## Benchmark: Agent success with real people and with LLM simulators

Source: [Mind the Sim2Real Gap, Zhou, Neubig, Sap et al. (independent), March 2026](https://arxiv.org/html/2603.11245v2). 165 τ-bench tasks; 451 people and 31 simulators.

|  | Agent success (%), higher is better |
| --- | --- |
| Real people | 63.6 |
| Most generous LLM simulator | 77.8 |

## Benchmark: Simulator agreement with real users

Source: [Sim2Real (independent), March 2026](https://arxiv.org/html/2603.11245v2). User-Sim Index; the ceiling is agreement between human annotators.

|  | User-Sim Index, higher is better |
| --- | --- |
| Human–human agreement | 92.7 |
| DeepSeek-V3.1 (best) | 76 |
| GPT-5.1 | 73.5 |
| GPT-5 | 72.4 |

## Benchmark: Simulator errors in τ²-bench’s own traces

Source: [τ²-bench paper, Table 2 (Sierra, the benchmark’s maker), June 2025](https://arxiv.org/html/2506.07982). Hand audit of GPT-4.1 simulator traces. These failures count against the agent.

|  | Traces with a simulator error (%), lower is better |
| --- | --- |
| Airline | 47 |
| Retail | 40 |
| Telecom | 16 |

## Benchmark: Simulation realism, as scored by one vendor

Source: [Testing the Testers (authors from Evalion, a vendor in the comparison), 2025–26](https://arxiv.org/abs/2511.04133) (published by a party with a stake in the result).

|  | Realism score, higher is better |
| --- | --- |
| Evalion | 61 |
| Coval | 48.9 |
| Cekura | 43 |

## Experiments

- **Experiment 1, Simulator choice: Does the winner flip?** (built). With the same agents, tasks and scoring, does swapping the simulated user change which agent wins? https://stackassay.com/labs/simulation/#winner-flip
- **Experiment 2, Bias: Same-vendor simulators** (built). Does an agent score higher when the simulated user comes from its own vendor? https://stackassay.com/labs/simulation/#same-family
- **Experiment 3, Persona: A terse user** (built). When the simulated user says less, do all agents drop together, or does the order change? https://stackassay.com/labs/simulation/#terse-user
- **Experiment 4, Validation: A known-better agent** (built). Does every simulated user rank an agent given the expected actions above the same agent without them? https://stackassay.com/labs/simulation/#known-better
- **Experiment 5, Reliability: Noise and cost** (built). How much does a score move between identical trials, does the access path to the simulator matter, and what does a screened conversation cost? https://stackassay.com/labs/simulation/#noise-cost
- **Experiment 6, Independence: Our Stack as an arm** (built). Run on the same 40 tasks, does the Stack we built reproduce this lab’s scores, and does its verdict refuse to call a winner between two close agents? https://stackassay.com/labs/simulation/#stack-arm

## Capabilities

| Capability | Maturity | Evidence |
| --- | --- | --- |
| Simulated users with hidden goals | converging | τ²-bench, ADK, Strands, LangSmith, DeepEval and every commercial tool ship one. |
| Outcome scoring without a judge | converging | τ²-bench scores database end state and required actions; vendors mostly use LLM judges. |
| Personas and difficult users | emerging | τ²-bench 2.0 persona block, NCUser; measured here in Experiment 3. |
| Choosing a simulator that ranks agents correctly | frontier | Swapping simulators moves scores up to 15 points; here every agent topped at least one simulator and 3 of 5 failed a known-better check (Experiments 1 and 4). |
| Predicting production from simulation | frontier | One company’s two agents (r = 0.74); no vendor publishes a correlation. |

## Claims we tested

| Claim | Source | Verdict | Our evidence |
| --- | --- | --- | --- |
| A gap of under 3 points on an agent leaderboard does not show which agent is better unless the setups match and the runs are repeated. | [Quantifying infrastructure noise in agentic coding evals](https://www.anthropic.com/engineering/infrastructure-noise) | Supported | In our own repeat trials (Claude Haiku 5.5, DeepSeek V4.1 Flash and GLM-5.3 Flash as the agent, four trials each on τ²-bench’s 40 retail tasks, same simulated user), 11 to 16 of the 40 tasks passed in one trial and failed in another with nothing changed. Across the six switches between those models, one trial of each showed 0 to 7 tasks lost, and none failed on all four trials after passing all four. The scope is a customer service benchmark rather than a coding one; on coding tickets a single repeat would have flipped two verdicts (ADR 0010). |

The full ledger: https://stackassay.com/findings.md

## Timeline

- 2024-02: Balog and Zhai’s AAAI tutorial says simulators need to rank systems, not mirror people
- 2024-06: τ-bench brings simulated customers, tool databases and pass^k
- 2025-06: τ²-bench adds dual control, users with tools of their own
- 2025-08-14: Snowglobe launches
- 2025-11: Google ADK ships a user simulator
- 2026-01: Lost in Simulation finds simulated users mis-blame agents
- 2026-03: Sim2Real runs 451 people against 31 simulators
- 2026-06-24: Coval raises a $28M Series A
- 2026-09-09: Harvey acquires Guardrails AI, Snowglobe’s maker
- 2026-10-19: τ²-bench 2.0 adds personas, six languages, voice; not comparable with 1.x
- 2026-11-05: At Nubank, simulation tracks production at r = 0.74 over two agents
- 2026-11-19: This lab runs five simulated users against three agents on τ²-bench retail

## Risks

- There are no real users. The lab measures simulators against each other and a known-better agent, and never against people.
- One domain (retail) and 40 tasks, so a 12.5-point difference between two cells is within noise.
- One trial per cell. The noise estimate comes from τ²-bench’s published runs with GPT-4.1 as the user, and none of it from these simulators.
- The known-better check had little headroom, since the plain GLM agent already passed 72.5% to 90%.
- Haiku as the simulated user mostly ran through the Claude Code plan, which scored differently from the API (Experiment 5); those cells are not API results.
- All five simulators are small, cheap models; GPT-4.1, τ²-bench’s 1.x default user, was not run.

## Open questions

- Which simulator ranks agents closest to real customers? Only a study with real users can say.
- How many simulator-caused failures are counted as agent failures with current models (τ²-bench’s audit used GPT-4.1)?
- Does a known-better check with more headroom (a weaker agent, harder tasks) separate simulators more clearly?
- How many trials does a simulator’s leaderboard need before agents 5 points apart stop swapping places?

## Sources

- [τ²-bench](https://github.com/sierra-research/tau2-bench), Sierra (benchmark): Hidden-goal simulated users, stateful domains and end-state scoring; 2.0 released 19 Oct 2026.
- [Screen Before You Serve](https://arxiv.org/html/2609.30137v2), Nubank and Guardrails AI (research): Simulation-screened agents; r = 0.74 with production over two agents.
- [Mind the Sim2Real Gap in User Simulation for Agentic Tasks](https://arxiv.org/html/2603.11245v2), Zhou, Neubig, Sap et al. (research): Simulators inflate success (77.8% against 63.6% with people).
- [Lost in Simulation](https://arxiv.org/html/2601.17087v2), Seshadri et al. (research): Simulated users are chattier, politer and blame agents twice as often.
- [UserProxyBench](https://arxiv.org/abs/2609.38043v1), Jain and Sandhu (research): Swapping only the simulator moved mean reward 15.2 points.
- [On Evaluating User Simulators for Interactive Agents](https://arxiv.org/html/2611.24892), Zhou, Angelopoulos, Chiang, Stoica et al. (research): Rank agreement with real users of 0.44 to 0.67 across simulators.
- [Can LLM agents simulate customers to evaluate shopping assistants?](https://arxiv.org/html/2509.21501v1), Sun et al. (research): Twins match buy-or-not (F1 0.9) but rarely the product (about 2%).
- [User Simulation for Evaluating Interactive Systems](https://usersim.ai/files/aaai2024-tutorial.pdf), Balog and Zhai (AAAI 2024 tutorial) (docs): Simulators must rank systems correctly; tester checks with a known-better system.
- [Best tools for AI agent simulation and testing](https://www.lyzr.ai/blog/best-tools-for-ai-agent-simulation-and-testing/), Lyzr (vendor) (post): A landscape list of nine tools, ranked by the publisher.
- [Why simulated environments are the new frontier](https://toloka.ai/blog/agent-evaluation-why-simulated-environments-are-the-new-frontier-for-data/), Toloka (vendor) (post): Environment quality bounds agent quality; digital twins of companies.
