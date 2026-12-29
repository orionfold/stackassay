# Simulated customers disagree on the best agent. We measured five, then built a screen that says so.

Teams now test support and sales agents against simulated customers before launch, and vendors sell the score as a forecast of production. A long read on how agent simulation works, who sells it, what the research found, what six experiments showed, and the Stack we built from them.

By Stack Assay. Published 2026-11-23, updated 2026-12-28. Version 3. Licence: CC BY 4.0. Web version: https://stackassay.com/stories/simulated-customers-to-stack/

![Can a simulated customer pick your agent?, step 4: The winner flipped with the simulator. Haiku topped the leaderboard under Haiku on the plan (87.5%) and under GLM (90%). GLM topped it under GPT-6 Luna (87.5%) and Qwen (90%). DeepSeek topped it under its own DeepSeek simulator (92.5%). Two simulators’ orders ranged from the same (Kendall τ = 1) to reversed (τ = −1).](https://stackassay.com/stories/figures/agent-simulation-iso-4.png)

## Abstract

Before a customer-facing agent goes live, teams now test it on simulated customers. A model plays a person with a hidden goal, the tools answer from mocks, and the conversation is scored. Published research finds these simulated customers easier to serve than people, and finds that the choice of simulator moves scores by up to 15.2 points. We put 3 agents in front of 5 simulated customers on 40 retail tasks. Every agent came first under at least one of them, by margins no larger than trial-to-trial noise, and only 2 of the 5 ranked a known-better agent first. We built the method into the agent simulation Stack, a pre-launch screen that runs on a team's own tools, never trusts one simulated customer, and names a winner only above the noise. In its own lab it matched our scores and declined to call a tie. It runs on your tools.

## Key findings

- Simulated customers are an easier crowd than people. Agents succeeded 63.6% of the time with 451 real participants and up to 77.8% with model simulators ([Xuhui Zhou, Graham Neubig, Maarten Sap et al., 2026](https://arxiv.org/html/2603.11245v2)), and changing only the simulator moved mean reward by 15.2 points in another study ([Ashish Jain and Armaan Sandhu, 2026](https://arxiv.org/abs/2609.38043v1)).
- In our lab the winner depended on who played the customer. Each of 3 agents topped at least one of 5 leaderboards, and each agent's score moved 12.5 points to 17.5 points with the simulator, about as much as one agent moves between identical trials ([Experiment 1](https://stackassay.com/labs/simulation/#winner-flip)).
- Most simulated customers could not tell a better agent from a worse one. Only 2 of 5 ranked an agent handed the expected actions above the same model without them, and the same simulator model reached by a different route scored one agent 10 points apart ([Experiments 4 and 5](https://stackassay.com/labs/simulation/#known-better)).
- The agent simulation Stack, run as an arm in the same lab, scored within 5 points of our cells, scored 34 to 38 of 40 tasks the same way, and reported no winner between two tied agents.

## Contents

- [Part 1. The trend](#part-1-the-trend)
  - [Why we picked this trend](#why-we-picked-this-trend)
  - [Agents are moving to the front desk](#agents-are-moving-to-the-front-desk)
  - [The money followed](#the-money-followed)
  - [The evidence disagreed](#the-evidence-disagreed)
  - [A wrong call is quiet, then public](#a-wrong-call-is-quiet-then-public)
- [Part 2. What agent simulation is](#part-2-what-agent-simulation-is)
  - [The parts of a simulation](#the-parts-of-a-simulation)
  - [How the layer formed](#how-the-layer-formed)
  - [The layers, from settled to frontier](#the-layers-from-settled-to-frontier)
  - [What buyers are asked to pay for](#what-buyers-are-asked-to-pay-for)
- [Part 3. The players](#part-3-the-players)
  - [Five kinds of player](#five-kinds-of-player)
  - [The shared benchmark](#the-shared-benchmark)
  - [Open frameworks](#open-frameworks)
  - [Commercial simulators](#commercial-simulators)
  - [Enterprise sandboxes](#enterprise-sandboxes)
  - [Two decisions every team makes](#two-decisions-every-team-makes)
- [Part 4. What independent research says](#part-4-what-independent-research-says)
  - [Simulated users are kinder than people](#simulated-users-are-kinder-than-people)
  - [They talk differently and blame differently](#they-talk-differently-and-blame-differently)
  - [The simulator moves the score](#the-simulator-moves-the-score)
  - [Two studies against production](#two-studies-against-production)
  - [Vendor and independent measurements](#vendor-and-independent-measurements)
  - [Where the research agrees](#where-the-research-agrees)
- [Part 5. The lab](#part-5-the-lab)
  - [What we expected](#what-we-expected)
  - [How every run was set up](#how-every-run-was-set-up)
  - [Experiment 1: does the winner flip?](#experiment-1-does-the-winner-flip)
  - [Experiment 2: same-vendor simulators](#experiment-2-same-vendor-simulators)
  - [Experiment 3: a terse customer](#experiment-3-a-terse-customer)
  - [Experiment 4: a known-better agent](#experiment-4-a-known-better-agent)
  - [Experiment 5: noise, access path and cost](#experiment-5-noise-access-path-and-cost)
  - [What changed in the recommendation](#what-changed-in-the-recommendation)
  - [What a team would have done instead](#what-a-team-would-have-done-instead)
- [Part 6. The agent simulation Stack and its station](#part-6-the-agent-simulation-stack-and-its-station)
  - [Why we built a Stack, and a station](#why-we-built-a-stack-and-a-station)
  - [What it is, beside the category](#what-it-is-beside-the-category)
  - [How one screen runs](#how-one-screen-runs)
  - [Your domain, from your own tools](#your-domain-from-your-own-tools)
  - [Proving scenarios before you trust them](#proving-scenarios-before-you-trust-them)
  - [Several simulated customers, never one](#several-simulated-customers-never-one)
  - [Your own agent, behind its own address](#your-own-agent-behind-its-own-address)
  - [A baseline, and a gate for every change](#a-baseline-and-a-gate-for-every-change)
  - [The station, screen by screen](#the-station-screen-by-screen)
  - [Reading a failure before blaming the agent](#reading-a-failure-before-blaming-the-agent)
  - [Against real conversations](#against-real-conversations)
  - [Locked down and metered from outside](#locked-down-and-metered-from-outside)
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

We take on a trend when three things are true at once. Teams are adopting it faster than evidence arrives, the claims about it disagree, and a wrong choice is expensive or unsafe. Agent simulation met all three in the second half of 2026. Companies that once tested a chatbot by clicking through it now run thousands of conversations against model-played customers before every release. Vendors raised money on the promise that a simulation score forecasts how an agent will do with people. And the published research said, fairly consistently, that the score depends on details most buyers never see.

This story is written for the person who has to approve an agent before it talks to customers. That may be a support platform lead, a staff engineer on the conversational team, or a risk reviewer who has been shown a pass rate and asked to sign. Each part stands on its own. Part 1 explains why the trend matters. Part 2 takes a simulation apart. Part 3 covers who sells the pieces. Part 4 reads the independent research. Part 5 reports our six experiments, and Part 6 describes the Stack we built from them and how a team would use it.

### Agents are moving to the front desk

Customer service is where agents meet the public first and in the largest numbers. Gartner expects agentic AI to resolve 80% of common customer service issues without a person by 2029 ([Gartner, 2025](https://www.gartner.com/en/newsroom/press-releases/2025-03-05-gartner-predicts-agentic-ai-will-autonomously-resolve-80-percent-of-common-customer-service-issues-without-human-intervention-by-20290)). Forecasts like that are cheap to make, but the companies already doing it have started to publish how they test, and simulation sits at the centre of every account.

Nubank, one of the largest digital banks, screens new versions of its card support agent in simulation before any of them reach a live test. Its engineers and the makers of the Snowglobe simulator ran more than 16,000 simulated conversations to choose between open-weight model configurations, and the version picked in simulation raised the self-service rate by 8.82 percentage points in production ([Edesio Alcobaça, Kevin Rossell, Shreya Rajpal, Rohan Ramanath et al. (Nubank and Snowglobe), 2026](https://arxiv.org/html/2609.30137v2)). DoorDash built its own simulator, seeded with customer intents and personalities drawn from past support transcripts, and used it to cut hallucinations in its support chatbot by 90% in simulation, a gain its engineers say carried over to live traffic ([DoorDash Engineering (Lewis Warne, Chenran Gong, Aditi Bamba, Matt Gode), 2026](https://careersatdoordash.com/blog/doordash-simulation-evaluation-flywheel-to-develop-llm-chatbots-at-scale/)). Their stated reason is the one most teams give:

> “without sacrificing quality or using customers as test cases”
>
> DoorDash Engineering (Lewis Warne, Chenran Gong, Aditi Bamba, Matt Gode), “A simulation and evaluation flywheel to develop LLM chatbots at scale” (2026), https://careersatdoordash.com/blog/doordash-simulation-evaluation-flywheel-to-develop-llm-chatbots-at-scale/

Vendors publish similar stories. Coval reports that Zoom ran 22,171 simulations over 174 days across 70 test sets in eight or more locales ([Coval, 2026](https://www.coval.ai/customers/zoom/)), and Hamming reports that Bland Labs runs 100 to 200 simulated calls with difficult personas before a customer tries a new voice agent, shipping 3x faster than with manual testing ([Hamming, 2026](https://hamming.ai/case-studies/bland-labs)). Both figures come from the simulation vendor rather than the customer, and we report them as published.

### The money followed

A market formed around those habits within two years. Coval raised a $28 million Series A in June 2026 to build simulation and monitoring for voice and chat agents ([Coval, 2026](https://www.coval.ai/blog/coval-series-a)). In September the legal AI company Harvey bought the maker of Snowglobe, the simulator behind the Nubank study, and has not said what becomes of it as a product. Cekura charges by the test minute, Okareo by the batch of simulations, and most of the rest by quote. Open-source frameworks from Google and AWS ship a simulated user as a standard feature, and evaluation suites that started as prompt testers added one too.

All of them sell some version of the same promise, that if you run your agent against their simulated customers, the score tells you how it will do with real ones. That promise is the thing this track set out to test.

### The evidence disagreed

The most careful study of simulated users so far put 451 people and 31 model simulators through the same 165 customer service tasks ([Xuhui Zhou, Graham Neubig, Maarten Sap et al., 2026](https://arxiv.org/html/2603.11245v2)). Agents succeeded 63.6% of the time with people. With most simulators they did better, up to 77.8%. A simulated customer, in other words, is an easier customer.

**Table 1.** Agent success on the same tasks with real people and with the most generous model simulator. Every simulator in the study is a single number here; most landed between the two.

| Run | Agent success |
| --- | ---: |
| Real people | 63.6% |
| Most generous LLM simulator | 77.8% |

Source: Mind the Sim2Real Gap, Zhou, Neubig, Sap et al. (independent), March 2026, https://arxiv.org/html/2603.11245v2

That would be manageable if every simulator were easier by the same amount, because a buyer comparing two agents only needs the order to hold. It does not hold reliably. With the agent fixed, changing only the simulated user moved mean reward by 15.2 points across 375 enterprise tasks in UserProxyBench ([Ashish Jain and Armaan Sandhu, 2026](https://arxiv.org/abs/2609.38043v1)). In Lost in Simulation, swapping one Claude model for a newer one as the user moved the same agent from 67.0% to 75.9% ([Preethi Seshadri, Samuel Cahyawijaya, Ayomide Odumakinde, Sameer Singh and Seraphina Goldfarb-Tarrant, 2026](https://arxiv.org/html/2601.17087v2)). A buyer who sees an agent move ten or fifteen points between two vendors' demos cannot tell whether the agent changed or the customer did.

![Can a simulated customer pick your agent?, step 2: Simulated users are kinder than people. On 165 τ-bench tasks, agents passed 63.6% of the time with 451 real people and up to 77.8% with LLM simulators. Swapping only the simulator moved mean reward by 15.2 points in another study. Teams still pick agents by one simulator’s score. Does the choice of simulator change which agent wins?](https://stackassay.com/stories/figures/agent-simulation-flat-2.png)

**Figure 1.** The problem from above. A simulated customer that cooperates too readily makes every agent look better than it will with people.

### A wrong call is quiet, then public

A failed coding agent breaks a build. A failed support agent tells a real customer something false about their money, refuses a refund it owed, or grants one it should not have, and nobody notices until the complaints arrive. Simulation is supposed to catch those failures first, which makes a simulator that hides them worse than none, because it turns a guess into a number with a decimal point.

The errors run in both directions. Simulated users are too cooperative, so they flatter agents. They also make mistakes of their own that are scored as the agent's. When τ²-bench's authors audited their own traces by hand, the simulated user had erred in 40% of retail conversations, and in 12% the error made the task impossible ([Victor Barres, Honghua Dong, Soham Ray, Xujie Si and Karthik Narasimhan (Sierra), 2025](https://arxiv.org/html/2506.07982)). A simulator can therefore pass a weak agent and fail a good one in the same run, and the pass rate alone shows neither.

**Table 2.** How often the simulated user itself went wrong in τ²-bench's hand audit, by domain. These failures count against the agent.

| Run | Traces with a simulator error |
| --- | ---: |
| Airline | 47% |
| Retail | 40% |
| Telecom | 16% |

Source: τ²-bench paper, Table 2 (Sierra, the benchmark’s maker), June 2025, https://arxiv.org/html/2506.07982

## Part 2. What agent simulation is

### The parts of a simulation

Take a simulated conversation apart and there are seven pieces, each one a choice that changes the score.

1. **A task with a hidden goal.** The simulated customer gets private instructions about who they are, what they want, what they know and what they don't. "You bought the wrong seat last week and want a refund; you don't know your licence number." The agent never sees these.
2. **The simulated user.** A language model that plays the customer from those instructions, sometimes with a persona that tells it how to talk, such as terse, impatient or confused.
3. **The agent under test.** The system prompt, policy and model the team plans to ship.
4. **Tools.** The functions the agent can call to look things up and change them, such as finding an order, issuing a refund, transferring a licence or handing off to a person.
5. **Something behind the tools.** A mock that returns plausible replies, a stateful database reset for every run, or a copy of the team's real systems.
6. **Scoring.** A model judge reading the transcript, a check of the database's final state and the actions taken, or both.
7. **Trials.** How many times each task runs. Agents and simulators both sample, so one run of a task is one draw.

The cheapest versions of each piece are a prompted model as the customer, mocks that return canned replies, a model judge and a single trial. Each is defensible on its own, and together they produce a number that depends on four unmeasured choices.

### How the layer formed

The idea is older than language models. Information retrieval researchers simulated users to compare search engines for years, and their conclusion carried over. A simulator has to rank systems the way people would, and it can do that without talking like a person. Balog and Zhai's tutorial on the subject set that test out plainly in 2024. Sierra's τ-bench brought simulated customers, tool databases and repeated trials to agents the same year, and τ²-bench added users who hold tools of their own. Commercial simulators followed in 2025, and in 2026 the research caught up with a run of papers measuring how far simulated users sit from people.

**Table 3.** How agent simulation formed, from user-simulation research to a funded market and the first production evidence.

| Date | What happened |
| --- | --- |
| 2024-02 | Balog and Zhai’s AAAI tutorial says simulators need to rank systems, not mirror people |
| 2024-06 | τ-bench brings simulated customers, tool databases and pass^k |
| 2025-06 | τ²-bench adds dual control, users with tools of their own |
| 2025-08-14 | Snowglobe launches |
| 2025-11 | Google ADK ships a user simulator |
| 2026-01 | Lost in Simulation finds simulated users mis-blame agents |
| 2026-03 | Sim2Real runs 451 people against 31 simulators |
| 2026-06-24 | Coval raises a $28M Series A |
| 2026-09-09 | Harvey acquires Guardrails AI, Snowglobe’s maker |
| 2026-10-19 | τ²-bench 2.0 adds personas, six languages, voice; not comparable with 1.x |
| 2026-11-05 | At Nubank, simulation tracks production at r = 0.74 over two agents |
| 2026-11-19 | This lab runs five simulated users against three agents on τ²-bench retail |

Source: The Agent simulation track’s timeline, as of 2026-11-19 (packages/tracks/src/agent-simulation.ts)

The release that matters most for anyone comparing numbers came in October 2026. τ²-bench 2.0.0 changed its communication checks, judging and prompts, and its maintainers were blunt about older results ([Sierra, 2026](https://github.com/sierra-research/tau2-bench/releases/tag/v2.0.0)):

> “Re-run rather than compare 1.x results with 2.0 numbers.”
>
> Sierra, “τ-bench 2.0.0: Multilingual and Voice (release notes)” (2026), https://github.com/sierra-research/tau2-bench/releases/tag/v2.0.0

A benchmark that warns its own leaderboard has moved is being honest. It is also a reminder that a simulation score is a property of one harness version, one simulator and one prompt, and that it can change when any of them does.

### The layers, from settled to frontier

Not every part of the stack is equally mature. Scoring by end state and mocked tools are converging on common shapes. Personas, voice and the choice of simulator model are emerging, with each project doing it differently. Two layers sit at the frontier. They are checking that a simulator is fit to rank agents at all, and showing that simulation agrees with production.

**Table 4.** The layers of agent simulation, how mature each is, and which of our experiments tested it.

| Layer | Examples | Maturity | Tested in |
| --- | --- | --- | --- |
| Agreement with production | Nubank r = 0.74 (two agents); no vendor publishes one | frontier |  |
| Simulator fidelity checks | Sim2Real User-Sim Index, tester checks with a known-better agent | frontier | Experiment 4 |
| Personas and difficult users | τ²-bench 2.0 persona block, NCUser non-collaborative behaviours | emerging | Experiment 3 |
| Choice of simulator model | GPT-4.1 (τ²-bench 1.x default), any chat model | emerging | Experiment 1 |
| Voice simulation | τ-Voice, Coval, Cekura, Hamming, ADK llm_audio | emerging |  |
| Mocked tools and stateful sandboxes | τ²-bench domain databases, Snowglobe tool-boundary mocks, Veris, Collinear | converging |  |
| Outcome scoring | Database end state plus required actions; pass^k | converging | Experiment 5 |

Source: The Agent simulation track’s layers, as of 2026-11-19 (packages/tracks/src/agent-simulation.ts)

The frontier layers are the ones a buyer most needs. A team buys simulation to predict what customers will experience, and its agent's pass rate against a model is only a step toward that. Those are the layers with the least public evidence and the most marketing.

### What buyers are asked to pay for

Simulation vendors advertise capabilities across that whole range, and the evidence behind them varies from solid to absent.

**Table 5.** Capabilities sold in this market, how mature each is, and what evidence the track found.

| Capability | Maturity | Evidence |
| --- | --- | --- |
| Simulated users with hidden goals | converging | τ²-bench, ADK, Strands, LangSmith, DeepEval and every commercial tool ship one. |
| Outcome scoring without a judge | converging | τ²-bench scores database end state and required actions; vendors mostly use LLM judges. |
| Personas and difficult users | emerging | τ²-bench 2.0 persona block, NCUser; measured here in Experiment 3. |
| Choosing a simulator that ranks agents correctly | frontier | Swapping simulators moves scores up to 15 points; here every agent topped at least one simulator and 3 of 5 failed a known-better check (Experiments 1 and 4). |
| Predicting production from simulation | frontier | One company’s two agents (r = 0.74); no vendor publishes a correlation. |

Source: The Agent simulation track’s capabilities, as of 2026-11-19 (packages/tracks/src/agent-simulation.ts)

Two claims deserve a flag. Agreement with human evaluators, which some vendors quote as a percentage, measures whether a judge reads transcripts the way a person does; it says nothing about whether the simulated customer behaves like one. And forecasting production from simulation is the headline promise of the category, yet when the track closed no simulation vendor had published a correlation between its scores and live outcomes. The two studies that have are in Part 4.

## Part 3. The players

### Five kinds of player

The field splits five ways. A shared benchmark, τ²-bench, defines the shape most research uses. Open-source frameworks add a simulated user to a broader agent toolkit. Commercial simulators sell personas at scale, often with voice. Enterprise sandboxes build stateful copies of a company's systems. And a long tail of evaluation suites include a simulated user as one feature among many.

**Table 6.** The players the track studied, as of its last update. The lab ran τ²-bench; the others were studied from their documentation and published results.

| Player | Made by | Kind | What stands out |
| --- | --- | --- | --- |
| τ²-bench | Sierra | Benchmark and harness | The shared yardstick, with hidden-goal users, stateful domains, pass^k; 2.0 (19 Oct 2026) adds personas, six languages and voice. |
| Google ADK user simulator | Google | Open-source framework | Goal-driven personas, generated scenarios, a spoken user mode. |
| Snowglobe | Guardrails AI (Harvey) | Commercial simulator | Used in Nubank’s production study; Harvey bought Guardrails AI on 9 Sep 2026. |
| Coval | Coval | Voice and chat simulation | $28M Series A in June 2026; from $100 a month. |
| Cekura | Cekura | Voice and chat QA | $0.25 per test minute; publishes its own benchmark of voice platforms. |
| Strands Evals and AgentCore | AWS | Open-source and managed | ActorSimulator; AgentCore user simulation in preview. |
| Hamming | Hamming | Voice QA | Claims “95%+” agreement with human evaluators. |
| Okareo | Okareo | Chat and voice simulation | Simulated users from $199 a month for 125 simulations. |
| IntellAgent | Plurai | Research simulator | Policy graph to events to simulated users; one release. |
| Veris AI | Veris | Enterprise sandboxes | Simulated copies of systems, data and users; “reproducible and seed-pinned” (vendor). |

Source: The Agent simulation track's players, as of 2026-11-19 (packages/tracks/src/agent-simulation.ts); repository facts from GitHub

### The shared benchmark

τ²-bench, from Sierra under the MIT licence, is the yardstick nearly every paper reports against. A simulated customer with hidden instructions talks to an agent that holds a policy and tools over a domain database, and the run passes when the database ends in the right state and the agent took the required actions. Its retail, airline, telecom and banking domains are synthetic but detailed, and its pass^k measure, the chance that every one of k trials passes, rewards consistency rather than luck. Sierra also builds customer service agents, so it makes both the yardstick and things measured by it. We note that as context only. The benchmark is open and its audits are its own.

### Open frameworks

Google's Agent Development Kit ships a user simulator that generates scenarios from an agent's definition, gives the simulated user a persona and can speak its turns aloud. AWS has an actor simulator in Strands Evals and a managed version in preview in AgentCore. LangSmith, DeepEval and other evaluation suites include a multi-turn simulated user. These are the right starting point for a team already on one of those platforms. None publishes a comparison with real users, and each leaves the choice of simulator model to the team.

### Commercial simulators

Snowglobe, now part of Harvey, is the only commercial simulator with peer-reviewed production evidence behind it, through the Nubank study. Coval and Cekura began in voice, where a simulated caller has to handle accents, background noise and interruptions as well as the request itself. Hamming sells voice testing by quote and quotes high agreement with human evaluators. Okareo prices simulated users by the batch. Most of these run the customer's agent against their own simulators on their own machines, and report the result in a dashboard.

### Enterprise sandboxes

Veris, Collinear and Toloka build simulated copies of a company's systems, data and users, sold through sales conversations. They aim at the hardest part of the problem, a backend that behaves like the real one, including its failures. There was no public evidence on how well those copies predict production when the track closed.

### Two decisions every team makes

Whatever tool a team buys, it makes two architectural choices. The first is who plays the customer. It can be a general model given instructions, a model trained on real conversations, or personas built from the team's own logs.

**Table 7.** Who plays the customer, with three options and what each costs.

| Option | What it is | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| A prompted general model | A chat model with the task’s hidden instructions and a persona | τ²-bench, Google ADK, LangSmith, DeepEval | Cheap, any domain, no data needed | Too cooperative; the model choice moves scores |
| A model trained to act like users | Fine-tuned on real conversations (UserLM, HumanLM, MIMESIS) | Research groups | Closer phrasing to people | Weaker at following the task; scored below the human baseline in Sim2Real |
| Personas built from your logs | Scenarios and personas derived from real conversations | Nubank with Snowglobe, CUE, Cekura (from live calls) | The only route with production evidence | Needs logs, privacy work and schema matching |

Source: The Agent simulation track’s choice “Who plays the customer”, as of 2026-11-19 (packages/tracks/src/agent-simulation.ts)

The second is what answers the agent's tools. It can be a stateful database scored by its end state, mocks shaped like production replies at the tool boundary, or a copy of the team's systems.

**Table 8.** What answers the agent's tools, with three options and their trade-offs.

| Option | What it is | Who | Strengths | Costs |
| --- | --- | --- | --- | --- |
| A stateful mock database | A domain database reset per run, scored by end state | τ²-bench | Deterministic scoring without a judge | Someone has to build the domain |
| Mocks at the tool boundary | Synthetic responses shaped like production tool output | Nubank with Snowglobe, Vapi and Retell tool mocks | Tests the real agent unchanged | Side effects, latency and persistent state go untested |
| A copy of your systems | Stateful sandboxes of CRM, ticketing and data | Veris, Collinear, Toloka | Realistic failures | Sales-led and costly; no public evidence |

Source: The Agent simulation track’s choice “What answers the agent’s tools”, as of 2026-11-19 (packages/tracks/src/agent-simulation.ts)

Our lab and Stack chose a prompted general model, checked rather than trusted, and a stateful mock scored by end state. The reasons are in Part 5. An end-state check needs no judge, so a change of simulator cannot hide inside a change in how the judge reads transcripts.

## Part 4. What independent research says

### Simulated users are kinder than people

Mind the Sim2Real Gap is the largest comparison of simulated and human users on agent tasks ([Xuhui Zhou, Graham Neubig, Maarten Sap et al., 2026](https://arxiv.org/html/2603.11245v2)). Beyond the success gap in Part 1, it scored how closely each simulator's behaviour matched people's on a combined index. The best simulator reached 76.0, against 92.7 for agreement between human annotators. GPT-5 scored 72.4, below the best open model, so a stronger model is not a more faithful customer. The authors' summary of the gap is direct:

> “LLM simulators are excessively cooperative, stylistically uniform, and lack realistic frustration or ambiguity”
>
> Xuhui Zhou, Graham Neubig, Maarten Sap et al., “Mind the Sim2Real Gap in User Simulation for Agentic Tasks (arXiv 2603.11245)” (2026), https://arxiv.org/html/2603.11245v2

### They talk differently and blame differently

Lost in Simulation ran τ-bench retail tasks with people in four countries and with simulated users ([Preethi Seshadri, Samuel Cahyawijaya, Ayomide Odumakinde, Sameer Singh and Seraphina Goldfarb-Tarrant, 2026](https://arxiv.org/html/2601.17087v2)). Simulated users asked questions in 18.8% of their turns, against 9.8% for people, and were polite in 39.2% against 19.9%. When a conversation failed, the agent was responsible in 48.9% of simulated failures and 24.5% of human ones. A simulated customer is chattier, more courteous, and more likely to produce a failure that looks like the agent's fault.

### The simulator moves the score

UserProxyBench held one agent fixed and swapped in seven simulated users. Mean reward moved by 15.2 points, and 24.4% of the episodes scored as successes contained a violation of the user's own instructions, usually a simulated customer giving away its goal too early and making the agent's job easier ([Ashish Jain and Armaan Sandhu, 2026](https://arxiv.org/abs/2609.38043v1)). A success that depends on the customer volunteering the answer is not evidence that the agent would have found it.

### Two studies against production

Only two studies tie simulation to real outcomes. The first is Nubank's. Across 4 deployed versions of two card support agents, simulated and production scores correlated at Pearson r = 0.74 and Kendall τ = 0.67, while a naive simulator scored r = −0.09 ([Edesio Alcobaça, Kevin Rossell, Shreya Rajpal, Rohan Ramanath et al. (Nubank and Snowglobe), 2026](https://arxiv.org/html/2609.30137v2)). Simulation-guided changes raised transactional NPS by 36.69 points in a live A/B test, and the team reports iterating 4.8 times faster. The paper is careful about its limits. The simulated conversations ran longer than real ones (a median of 6 user turns against 3), it covers one company, and the simulator's makers are among its authors. It says this about what it leaves out:

> “The approach deliberately stops at the tool boundary.”
>
> Edesio Alcobaça, Kevin Rossell, Shreya Rajpal, Rohan Ramanath et al. (Nubank and Snowglobe), “Screen Before You Serve: Simulation for Production Customer Experience AI Agents at 140M Scale (arXiv 2609.30137)” (2026), https://arxiv.org/html/2609.30137v2

The second, On Evaluating User Simulators for Interactive Agents, ranked agents with several simulators and compared each ranking with one built from about 1,000 real sessions per agent ([Hengguang Zhou, Anastasios Angelopoulos, Wei-Lin Chiang, Ion Stoica, Cho-Jui Hsieh et al., 2026](https://arxiv.org/html/2611.24892)). The best simulator agreed with the real ranking at Kendall τ = 0.67, and another at 0.44. That is useful agreement, and it is far from a guarantee. With a handful of agents, a τ in that range still allows two of them to swap places.

### Vendor and independent measurements

The User-Sim Index results give a sense of the ceiling. One vendor has also scored simulation tools for realism, with its own product first; we show it because buyers will see it, and flag who measured it.

**Table 9.** How closely simulators behave like people, on the Sim2Real study's index. The ceiling is agreement between human annotators.

| Run | User-Sim Index |
| --- | ---: |
| Human–human agreement | 92.7 |
| DeepSeek-V3.1 (best) | 76 |
| GPT-5.1 | 73.5 |
| GPT-5 | 72.4 |

Source: Sim2Real (independent), March 2026, https://arxiv.org/html/2603.11245v2

**Table 10.** Simulation realism as scored by authors from Evalion, one of the vendors compared. Read it as a vendor's chart.

| Run | Realism score |
| --- | ---: |
| Evalion | 61 |
| Coval | 48.9 |
| Cekura | 43 |

Source: Testing the Testers (authors from Evalion, a vendor in the comparison), 2025–26 (vendor source), https://arxiv.org/abs/2511.04133

### Where the research agrees

Read together, the papers say three things. Simulated customers are easier than people and differ from them in how they talk. The choice of simulator moves scores by more than many of the differences buyers use to choose between agents. And simulation can track production, at one company with a simulator built from its own logs and mocks shaped like its tools. What none of them answered was the buyer's question. If you put the same agents in front of different simulated customers, does the winner change? That became our first experiment.

## Part 5. The lab

### What we expected

When the track's research closed on 2026-11-19, the open question was whether simulator choice changed rankings or only absolute scores. Sim2Real had found simulator rankings fairly stable across two agents. We expected a mixed answer, with some reshuffling at the bottom of the table and a clear leader under most simulators. We also expected a simulator from the agent's own vendor to favour it, and a terse persona to make every agent work harder. Neither of the last two showed up, and the first came out stronger than we expected.

### How every run was set up

Every run used Sierra's τ²-bench 2.0.0, unmodified except for one configuration line that sends its built-in judge to the same gateway as everything else, on the benchmark's 40 retail test tasks. A simulated customer with hidden instructions, such as returning an item or changing an address, chats with an agent that holds the store's policy and tools over a mock order database. A run passes when the database ends in the expected state and the required actions happened. Most tasks need no judge at all, which matters here, because when the simulator changes, the scoring does not.

![Can a simulated customer pick your agent?, step 1: A simulated customer with a hidden goal. τ²-bench hands an LLM a retail customer’s hidden instructions, such as returning an item or changing an address. It chats with the support agent, which holds the store policy and tools over a mock order database. The run is scored by the database’s end state and the required actions, not by a judge. Each batch runs in a locked-down container on 40 retail test tasks.](https://stackassay.com/stories/figures/agent-simulation-flat-1.png)

**Figure 2.** The setup from above. A task's hidden goal goes to the simulated customer, the agent works through the store tools on a mock order database, and the end state is checked without a judge.

Each batch ran in a fresh, locked-down container with no secrets and no network except a gateway that held the model key and logged every call, so costs came from the provider's records rather than from the benchmark's estimates. Agents and simulators ran at temperature 0 wherever the route allowed it.

The grid crossed 3 small, inexpensive agent models, Claude Haiku 5.5, DeepSeek V4.1 Flash and GLM-5.3 Flash, with 5 simulated customers from five vendors, namely Haiku 5.5, GPT-6 Luna, DeepSeek V4.1 Flash, Qwen3.8 Flash and GLM-5.3 Flash. The Haiku simulator in the main grid was reached through a transcript-style route that sends earlier turns as one prompt and has no temperature setting; Experiment 5 compares it with the API. Each of the 15 pairs ran once. Around the grid we ran an agent handed each task's expected actions, a terse persona, and a second route to the same simulator. For trial-to-trial noise, we did not rerun the grid; we read τ²-bench's own published runs, four trials each on the same tasks.

### Experiment 1: does the winner flip?

> **Experiment 1, Simulator choice: [Does the winner flip?](https://stackassay.com/labs/simulation/#winner-flip).** With the same agents, tasks and scoring, does swapping the simulated user change which agent wins?

It does. Under the Haiku simulator, Haiku came first with 87.5%. Under GPT-6 Luna, GLM came first with 87.5%. Under the DeepSeek simulator, DeepSeek came first with 92.5%. Under Qwen, GLM again with 90%; under the GLM simulator, Haiku with 90%. All three agents won somewhere.

**Table 11.** Pass rate on the retail tasks, one trial per cell, by simulated customer and agent. Each row is one leaderboard a vendor could have shown you.

| Simulated user | Claude Haiku 5.5 | DeepSeek V4.1 Flash | GLM-5.3 Flash | Top agent |
| --- | ---: | ---: | ---: | --- |
| Haiku 5.5 (transcript route) | 87.5% | 80% | 72.5% | Claude Haiku 5.5 |
| GPT-6 Luna | 77.5% | 80% | 87.5% | GLM-5.3 Flash |
| DeepSeek V4.1 Flash | 82.5% | 92.5% | 90% | DeepSeek V4.1 Flash |
| Qwen3.8 Flash | 80% | 82.5% | 90% | GLM-5.3 Flash |
| GLM-5.3 Flash | 90% | 87.5% | 87.5% | Claude Haiku 5.5 |

Source: Agent simulation lab, Experiment 1 (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0, 40 retail tasks, one trial per cell

The orders disagreed as much as orders of three can. Across the 10 pairs of simulators, Kendall τ between their leaderboards ran from 1, the same order, to −1, exactly reversed, which happened for 2 pairs. GLM-5.3 Flash went from last under the Haiku simulator, at 72.5%, to joint first under two others.

![Can a simulated customer pick your agent?, step 3: Three agents, five simulated users. Claude Haiku 5.5, DeepSeek V4.1 Flash and GLM-5.3 Flash each met five simulated users: Haiku 5.5 on the Claude Code plan, GPT-6 Luna, DeepSeek, Qwen3.8 Flash and GLM. Same 40 tasks, same scoring, one trial per pair, all small and cheap models from five vendors.](https://stackassay.com/stories/figures/agent-simulation-flat-3.png)

**Figure 3.** The grid in one frame, with three agents, five simulated customers from five vendors, the same tasks and the same end-state check for every pair.

The simulators also behaved differently in ways a transcript reader would notice. The Haiku simulator on the transcript route talked longest, at 8.1 user turns per conversation; GPT-6 Luna was the most clipped at 5.1. Between 8% and 13% of opening messages handed over an order id, email or zip code before the agent asked for one, which is exactly the over-helpfulness the research describes.

**Table 12.** How each simulated customer behaved, pooled over the three agents, by conversation length and how often its first message gave away details unprompted.

| Simulated user | Vendor | User turns per conversation | Opening message already gives an id, email or zip |
| --- | --- | ---: | ---: |
| Haiku 5.5 (transcript route) | Anthropic | 8.1 | 13.3% |
| GPT-6 Luna | OpenAI | 5.1 | 10% |
| DeepSeek V4.1 Flash | DeepSeek | 5.6 | 10% |
| Qwen3.8 Flash | Qwen | 5.7 | 10.8% |
| GLM-5.3 Flash | Zhipu | 6.5 | 7.5% |

Source: Agent simulation lab, Experiment 1, pooled over the three agents (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0, 40 retail tasks, one trial per cell

The size of the swing matters as much as the flip. Each agent's score moved 12.5 points to 17.5 points depending only on who played the customer. Before reading that as proof that simulators are unreliable, it has to be set against how much a score moves when nothing changes at all, which is Experiment 5. Read together, the honest summary is that the simulator can change the winner, and that with one simulator and one trial a team cannot tell a real lead from a lucky one.

![Can a simulated customer pick your agent?, step 4: The winner flipped with the simulator. Haiku topped the leaderboard under Haiku on the plan (87.5%) and under GLM (90%). GLM topped it under GPT-6 Luna (87.5%) and Qwen (90%). DeepSeek topped it under its own DeepSeek simulator (92.5%). Two simulators’ orders ranged from the same (Kendall τ = 1) to reversed (τ = −1).](https://stackassay.com/stories/figures/agent-simulation-chart-4.png)

**Figure 4.** The whole explainer in one chart, with the winner-flip step highlighted. The top pass rate moved with the simulated customer, in a band no wider than the trial-to-trial noise in the next step.

### Experiment 2: same-vendor simulators

> **Experiment 2, Bias: [Same-vendor simulators](https://stackassay.com/labs/simulation/#same-family).** Does an agent score higher when the simulated user comes from its own vendor?

A natural worry is that a model plays a kinder customer to an agent from its own family, through shared phrasing, shared habits and an easier conversation. Each agent did score a little higher with its own vendor's simulator than with the average of the others, Haiku by +5 points, DeepSeek by +10 points and GLM by +2.5 points.

**Table 13.** Each agent with its own vendor's simulated customer against the mean of the others. All three differences sit inside the noise measured in Experiment 5.

| Agent | Own-vendor simulated user | Score with it | Mean with the others | Difference |
| --- | --- | ---: | ---: | ---: |
| Claude Haiku 5.5 | Haiku 5.5 (transcript route) | 87.5% | 82.5% | +5 points |
| DeepSeek V4.1 Flash | DeepSeek V4.1 Flash | 92.5% | 82.5% | +10 points |
| GLM-5.3 Flash | GLM-5.3 Flash | 87.5% | 85% | +2.5 points |

Source: Agent simulation lab, Experiment 2 (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0, 40 retail tasks, one trial per cell

All three gaps lie inside the trial-to-trial swing of a single agent, and with one trial per cell we cannot separate favouritism from chance. The direction is consistent enough to note, and too small to act on. The practical rule that follows is cheap anyway. Don't let the only simulator be from the same vendor as the agent you hope will win.

### Experiment 3: a terse customer

> **Experiment 3, Persona: [A terse user](https://stackassay.com/labs/simulation/#terse-user).** When the simulated user says less, do all agents drop together, or does the order change?

Real customers say less than simulated ones, so τ²-bench 2.0 ships a terse persona that tells the simulated user to keep replies short. If simulators are too easy, a terse persona should make them harder, and it should hit every agent. We ran it for the DeepSeek and GLM agents with the Haiku simulator.

**Table 14.** The same simulated customer with and without τ²-bench's terse persona. Scores did not drop, and conversations did not consistently get shorter.

| Agent | Default persona | Terse persona | User turns, default | User turns, terse |
| --- | ---: | ---: | ---: | ---: |
| DeepSeek V4.1 Flash | 80% | 80% | 8.2 | 8.7 |
| GLM-5.3 Flash | 72.5% | 77.5% | 8.4 | 7.4 |

Source: Agent simulation lab, Experiment 3, Haiku 5.5 on the transcript route as the simulated user, with and without τ²-bench’s terse persona (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0, 40 retail tasks, one trial per cell

It made no measurable difference. DeepSeek scored 80% both ways; GLM moved from 72.5% to 77.5%, the wrong direction for a harder customer. DeepSeek's conversations got slightly longer under the terse persona and GLM's slightly shorter. The instruction to be brief did not change how the simulator behaved in any way the score could see. Personas are a fair thing to want, and a persona block is not evidence of realism by itself.

### Experiment 4: a known-better agent

> **Experiment 4, Validation: [A known-better agent](https://stackassay.com/labs/simulation/#known-better).** Does every simulated user rank an agent given the expected actions above the same agent without them?

If a simulator is going to rank agents, it should at least rank an obviously better agent above an obviously worse one. That is the tester check from the user-simulation literature, and τ²-bench makes it easy, since its ground-truth agent is the same model handed each task's expected actions. We ran GLM-5.3 Flash both ways under all 5 simulators. The informed agent should win every time.

**Table 15.** The plain agent against the same model handed the expected actions, by simulated customer, on the tasks both ran. A simulator that does not rank the informed agent higher cannot be trusted to rank yours.

| Simulated user | GLM-5.3 Flash | Handed the expected actions | Difference | Ranks the better agent first |
| --- | ---: | ---: | ---: | --- |
| Haiku 5.5 (transcript route) | 72.5% | 82.5% | +10 points | Yes |
| GPT-6 Luna | 87.5% | 80% | −7.5 points | No |
| DeepSeek V4.1 Flash | 90% | 90% | 0 points | No |
| Qwen3.8 Flash | 90% | 85% | −5 points | No |
| GLM-5.3 Flash | 87.5% | 95% | +7.5 points | Yes |

Source: Agent simulation lab, Experiment 4, on the tasks both agents ran (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0, 40 retail tasks, one trial per cell

Only 2 did. The GLM simulator ranked the informed agent +7.5 points higher, and the Haiku simulator +10 points. The DeepSeek simulator scored the two the same. Qwen put the informed agent −5 points lower and GPT-6 Luna −7.5 points lower.

![Can a simulated customer pick your agent?, step 6: A known-better agent as a check on the simulator. GLM given each task’s expected actions should beat GLM without them. Only 2 of 5 simulators ranked it higher: Haiku on the plan by 10 points, GLM by 7.5. DeepSeek tied them; Qwen put it 5 points lower, GPT-6 Luna 7.5 lower. The plain agent already passed 72.5% to 90%, so headroom was small.](https://stackassay.com/stories/figures/agent-simulation-flat-6.png)

**Figure 5.** The tester check. The same model handed the expected actions should beat the plain agent under every simulated customer. Three of five did not show it.

There is a fair caveat. The plain agent already passed 72.5% to 90% of tasks, so there was little room for the informed one to pull ahead, and one trial each is subject to the same noise as everything else. A check with more headroom, a weaker agent or harder tasks, would separate simulators more clearly. But the check costs one extra cell per simulator, and it was the only test in the lab that sorted simulators by whether they can tell good from bad. The two that passed, GLM and Haiku, also agreed with each other on the agents' order at τ = 0.82.

### Experiment 5: noise, access path and cost

> **Experiment 5, Reliability: [Noise and cost](https://stackassay.com/labs/simulation/#noise-cost).** How much does a score move between identical trials, does the access path to the simulator matter, and what does a screened conversation cost?

The first question is how much a score moves when nothing changes. τ²-bench publishes four-trial runs of several agents on the same 40 retail tasks, each with GPT-4.1 as the simulated user. With agent and simulator both fixed, the best and worst trial of one agent differed by up to 12.5 points, and between 11 and 17 of the tasks passed in some trials and failed in others.

**Table 16.** Trial-to-trial noise in τ²-bench's own published runs, with the same agent and simulated customer over four trials. The last column counts tasks that passed in some trials and failed in others.

| Agent (GPT-4.1 as the user) | Mean of four trials | Lowest trial | Highest trial | All four trials pass | Tasks that flipped |
| --- | ---: | ---: | ---: | ---: | ---: |
| Claude 3.7 Sonnet | 84.4% | 82.5% | 85% | 67.5% | 11 of 40 |
| GPT-4.1 | 77.5% | 72.5% | 82.5% | 55% | 17 of 40 |
| GPT-4.1 mini | 71.9% | 65% | 77.5% | 50% | 14 of 40 |
| o4-mini | 74.4% | 72.5% | 77.5% | 47.5% | 17 of 40 |

Source: τ²-bench 2.0.0’s published retail runs (Sierra, MIT), the same 40 tasks, four trials each (labs/sim-lab/src/traces/public.json)

That is the yardstick for every other number in this part. The swing caused by changing the simulator, 12.5 points to 17.5 points, is about the size of the swing caused by rolling the dice again. So the simulator matters, and so does luck, and one trial under one simulator cannot tell them apart. The pass^k column shows the same thing from another angle. An agent that passes most tasks on average can still fail the same task on a different day.

![Can a simulated customer pick your agent?, step 5: The swing is the size of the noise. Each agent’s score moved 12.5 to 17.5 points with the simulator. τ²-bench’s own published runs, four trials with agent and simulator fixed, swung up to 12.5 points between trials, and 11 to 17 of the 40 tasks passed in some trials and failed in others. One simulator and one trial cannot separate close agents.](https://stackassay.com/stories/figures/agent-simulation-flat-5.png)

**Figure 6.** The noise floor. The same agent under the same simulated customer passes and fails different tasks from one trial to the next, so a single run cannot separate close agents.

The second question is whether the route to a simulator matters. We ran Haiku 5.5 as the simulated customer for the GLM agent twice, once through the API at temperature 0 and once through the transcript route used in the main grid. The model was the same and the scores were not, at 82.5% through the API and 72.5% through the transcript route. The two runs scored 30 of 40 tasks the same way, and the transcript route held longer conversations, 8.4 user turns against 7.7.

**Table 17.** The same simulator model reached two ways, against the same agent. The route is part of the simulator.

| Haiku 5.5 as the simulated user, reached through | GLM-5.3 Flash passed | User turns per conversation |
| --- | ---: | ---: |
| The API, temperature 0 | 82.5% | 7.7 |
| A transcript route (earlier turns as one prompt, no temperature setting) | 72.5% | 8.4 |

Source: Agent simulation lab, Experiment 5 (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0, 40 retail tasks, one trial per cell; the two routes scored 30 of 40 tasks alike

The lesson is that "Haiku as the simulated user" is not a complete description. How earlier turns are sent, whether temperature can be set, and which endpoint serves the model all change the customer the agent meets. A simulation report should name the route along with the model.

![Can a simulated customer pick your agent?, step 7: The access path is part of the simulator. The same Haiku 5.5 as the simulated user scored the GLM agent 82.5% through the API and 72.5% through the Claude Code plan, agreeing on 30 of 40 tasks. The plan route sends earlier turns as one transcript prompt and has no temperature setting. Report how the simulator was reached along with the score.](https://stackassay.com/stories/figures/agent-simulation-sequence-7.png)

**Figure 7.** The whole lab as a sequence of calls, with the access-path step highlighted, showing one simulator model, two routes, and two different scores for the same agent.

The third question is cost, because every remedy in this part means running more conversations. A screened conversation, agent and simulated customer together, cost 0.64¢ from the provider's own records, and the simulated customer's share was 0.04¢ to 0.17¢ of that. At those prices a second simulator and repeated trials are a rounding error beside the cost of putting the wrong agent in front of customers.

### What changed in the recommendation

The research draft had treated the simulator as a detail to configure. After the lab, how the score is trusted became the central layer. The track now recommends scoring by end state rather than a judge, never choosing an agent from one simulator or one trial, checking every simulator against a known-better agent, and reporting the simulator, its route, the number of trials and the tester result beside every score. GLM-5.3 Flash became the everyday simulator, because it passed the tester check and costs least, with low confidence because it rests on one check over 40 tasks.

**Table 18.** The track's recommended stack after the lab, layer by layer, with our confidence in each pick.

| Layer | Pick | Confidence |
| --- | --- | --- |
| Simulation harness | τ²-bench 2.0 (MIT) or a harness with the same shape, meaning a hidden-goal user, stateful tools and end-state scoring | medium |
| Task format | Tasks as a hidden user goal plus the expected end state and actions | medium |
| Where it runs | One locked-down container per batch, model calls through a gateway that holds the key and logs every call | high |
| Model access | Any OpenAI-compatible endpoint through LiteLLM, so agent and simulator models can be swapped freely | high |
| Trusting the score | Never pick an agent from one simulator or one trial; check the simulator ranks a known-better agent first | medium |
| Simulator model | GLM-5.3 Flash as the everyday simulator, plus a second vendor’s simulator and repeated trials before any decision | low |
| Differentiator | Report agreement between simulators and a tester check with every simulation score | bet |

Source: The Agent simulation track’s recommended stack, as of 2026-11-19 (packages/tracks/src/agent-simulation.ts)

### What a team would have done instead

A team choosing from a vendor demo would have seen one simulator's leaderboard and picked its top agent. With our grid, that pick depended entirely on which simulator the demo used, since any of the three agents could have been the answer. A team that ran its own screen with the cheapest simulator and one trial would have done no better, and would have had no way to know. A team that added a persona to make the customer harder would have felt more rigorous and changed nothing. And a team that read a ten-point gap between two runs as a real difference might have been looking at a change of route. None of them would have checked whether their simulator could tell a better agent from a worse one, which is the single test that sorted the simulators in this lab.

## Part 6. The agent simulation Stack and its station

### Why we built a Stack, and a station

Everything in Part 5 relied on equipment a team has to build before it can measure anything. That means a pinned simulation harness in a container, a gateway that keeps the model key away from it, a grid that runs every agent under several simulated customers, a known-better agent per simulator, statistics that know how large the noise is, and a meter that reads the provider's records. Assembling that took longer than running the experiments, and it is what most teams skip. They pick a simulator, run it once, and read the pass rate.

So we packaged it. The agent simulation Stack is the lab's method and the track's defaults as software a team runs in its own repository and CI, with its own model key. It is a screen for a customer-facing agent before launch and before every change, and it sells no simulation platform. It does not host your agent, sell you simulated personas or keep your data. It takes your policy, your tool definitions and a few scenarios, runs your own agent through the same pinned τ²-bench the lab used, and reports pass rates together with how far to trust them. Then it stores that result as a baseline and judges every later version of the agent against it.

A screening is also a job with an order, and a terminal does not show where a repository stands in it. So the Stack has a station, the same Stack in a browser on your own machine. The rest of this part explains what the Stack is, how a screen runs, how your own agent joins it, how the gate works, what the station shows on a real run, what the defaults are and why, how the Stack did when we measured it, and how a team puts it to use.

### What it is, beside the category

A buyer in this market usually meets one of two things. One is a hosted simulation service that runs the agent on its own machines and returns a score, and the other is the prospect of building a harness, mocks and scoring from scratch. The Stack sits between them.

**Table 19.** The category the track covers, beside the Stack, row by row. The same comparison appears on the Stacks page.

|  | The category | This Stack |
| --- | --- | --- |
| What it is | Simulated customers for testing support and sales agents. A model plays a customer with a hidden goal, the agent’s tools answer from a mock, and the conversation is scored. | A pre-launch screen that runs in your own repo on your own model key, the `sim` command, on the pinned τ²-bench the lab measured. |
| What it does | Runs scripted or generated customers against an agent and reports a pass rate, often from one simulated customer and one run. | Builds a domain from your MCP tool definitions, policy and data, runs your own agent or any model you name under at least two simulated users from different vendors, checks each simulated user against a known-better and a known-worse agent, and reports pass rates, how far the simulated users agree, and a winner only when one clears the noise. A stored baseline and a gate then judge every change to the agent. |
| Why you need it | A simulated score is shakier than it looks. Published work found simulated customers kinder than people (77.8% agent success against 63.6%). In the lab, swapping only the simulated user moved an agent’s score 12.5 to 17.5 points and every agent won under at least one of them. | A score you know how far to trust. It never rests on one simulated user, and it comes with a check that each one can tell a better agent apart, agreement reported with every score, and a verdict that says why it cannot call a close race. |
| What you get | A hosted simulation platform (Snowglobe, Coval, Cekura, Hamming, Okareo) billed per test or per minute, running your agent on its machines, or weeks building your own harness, mocks and scoring. | Source you can read, running on your own machines on your key. It is τ²-bench pinned in a locked-down container, a gateway that holds the key, mocks drafted from your MCP tools, an offline check that your scenarios can fail an agent, a baseline and a gate for CI, a station in your browser, and the lab’s cost meter. As an arm in its lab it matched the lab’s scores within 5 points and declined to call a tie. |
| Why now | Teams are putting agents in front of customers this year, and simulation vendors sell their scores as a forecast of production while the research says the simulator itself moves the result. | Screen on the shape the evidence supports before launch, on your own tools and data, and re-run it on every policy or model change for cents a conversation. |
| Who it is for | Teams building a support, sales or service agent that will talk to customers. | A team with an agent in front of customers, or about to put one there, that wants a screen it can believe on its own tools, and a check that stops a worse release. |

Source: The Agent simulation Stack, as of 2026-11-22 (packages/tracks/src/stacks.ts), the same data as stackassay.com/stacks/

Three properties follow from that position. It is local. The agent, the mocks and the scenarios stay on your machines, and the only traffic out is the model calls you already make. It is skeptical by default. No score is reported from a single simulated customer, and no winner is named unless the lead clears the measured noise. And it is built on your tools rather than a demo domain. The scenarios run against mocks of your own tool definitions, so the screen tests the agent you will actually ship.

### How one screen runs

A screen, which the command line calls an assay, is one measurement of some agents, some simulated customers, a set of scenarios and a number of trials. Every step mirrors what the lab did for this story.

**Box 1. One screen, start to finish.** What happens in one screen, from the domain files you write to the verdict you read.

1. You describe your domain as files. These are your policy, your MCP tool definitions with a small mock each (`sim mock` drafts them), some data, and scenarios with a hidden customer goal and the end state a correct agent leaves.
2. `sim validate` proves each scenario offline and free. The expected actions run on your mocks, and every planted wrong ending, such as an over-eager refund, leaves a different end state, so the check would catch that agent.
3. `sim assay` prints the grid and its estimate, runs a pilot, then every agent model under every simulated user in a locked-down container, plus the agent handed the expected actions, metered from your provider’s own records.
4. You get pass rates with intervals, which simulated users can be trusted, how far they agree, and a verdict that names a winner only above the noise, or says why not.
5. `sim baseline` stores how the agent you have now scores, with the criterion for a regression written in. After any change, `sim gate` runs the changed agent on the same tasks and says whether it got worse, and on which task.
6. A failed conversation opens with what the customer wanted, what was said, what the check found and whose fault the rules make it. `sim station` shows all of it in a browser, on your machine.

![Can a simulated customer pick your agent?, step 1: A simulated customer with a hidden goal. τ²-bench hands an LLM a retail customer’s hidden instructions, such as returning an item or changing an address. It chats with the support agent, which holds the store policy and tools over a mock order database. The run is scored by the database’s end state and the required actions, not by a judge. Each batch runs in a locked-down container on 40 retail test tasks.](https://stackassay.com/stories/figures/agent-simulation-3d-1.png)

**Figure 8.** The system the Stack runs, as a model you can turn on the track page, with the hidden goal, the simulated customer, the agent and the known-better agent, the tools, the mock database and the end-state check.

The order is deliberate. Validation comes first and costs nothing, so a scenario that could never fail an agent is caught before any model is called. The grid and its estimate print before the first paid call, so a team sees what a screen will cost first. A single pilot conversation runs before the rest, so a broken configuration fails once instead of two hundred times. And scoring happens on the database's end state, outside the conversation, so nothing either model says can change the result.

### Your domain, from your own tools

Most teams building a support agent already describe its tools for the Model Context Protocol, because that is how the agent calls them. The Stack starts there. You give it your MCP server's tool definitions, your support policy as a document, a small JSON file of data such as customers, orders and licences, and a list of scenarios. `sim mock` reads a dump of your tool list and drafts a mock for each tool that lacks one, for you to edit.

A mock is a short description of what a tool does to the data, with no code. There are seven kinds. They are three reads (get one record, find by a field, list matching records), three writes (update with preconditions and a refusal message when they fail, create, delete) and a fixed reply for things like a hand-off to a person. That covers what most support tools do, and it keeps the domain deterministic. The same actions on the same data always leave the same end state, which is what makes judge-free scoring possible.

A scenario is the customer's side of a ticket, meaning the reason they are writing, what they know, what they do not know, and how they should respond. With it goes the end state a correct agent leaves and any information the agent must say. The worked example that ships with the Stack shows the shape. It is a software licence help desk with eight tools, four of which change data, and twelve scenarios. They include a refund inside the refund window, a refund the policy forbids where the right answer is to turn off renewal instead, a licence transfer that is allowed and one that is not, and an invoice change that must go to a person. Keep real customer data out of these files. The screen needs the shape of the work and has no use for the records.

### Proving scenarios before you trust them

A scenario that every agent passes tests nothing. It is decoration with a green tick. The Stack's `sim validate` command checks every scenario offline and free, before any model is called. It runs each scenario's expected actions on your mocks and confirms they change the data, so the scenario actually requires the agent to do something. Then it runs every wrong ending you list for that scenario and confirms each leaves a different end state, so the check would fail an agent that did it.

Wrong endings are where a team writes down the failures it fears. In the licence desk they include refunding an order the policy says cannot be refunded, transferring the wrong licence, sending a transfer to a mistyped email address, and doing nothing at all. The example ships with twenty-nine of them, and validation proves the check catches every one. When you write your own, this is the step that turns "we tested refunds" into "we proved the screen fails an agent that refunds when it should not".

### Several simulated customers, never one

Every screen runs every agent under at least two simulated customers from different vendors. The defaults are GLM-5.3 Flash and Claude Haiku 5.5, the two models that passed the tester check in Experiment 4 and agreed on the agents' order; the Stack reaches Haiku through the API, where the lab's passing run used the transcript route, and Experiment 6 checks that it still passes there. Any simulator your OpenRouter key can reach can be named instead, as can one served from an OpenAI-compatible endpoint you run yourself. Under each simulator the screen also runs the known-better agent, your cheapest agent handed each scenario's expected actions. A simulator that does not rank it above the plain agent loses its vote in the verdict.

That check has a blind spot, and the lab ran into it in Experiment 4, where the plain agent left little room above it. When the plain agent already passes every scenario, an agent handed the answers cannot score higher, and the check has nothing to tell. The Stack answers with the same check in the other direction. The known-worse arm runs the same model with your policy withheld, an agent that should do worse, and a simulator earns its vote by ranking that agent lower.

Then the report does the arithmetic Part 5 did by hand. It prints each agent's pass rate under each simulator with a Wilson interval, which simulators passed the tester check, how far they agree (Kendall τ on their rankings and the share of scenarios they score alike), and the noise a lead has to beat. That noise is the larger of two things. One is the statistical margin for a difference between two pass rates on the number of conversations run, and the other, when there are several trials, the widest swing of one agent between trials. Only if one agent tops every trusted simulator by more than that margin does the report name it. Otherwise it says why not in a sentence, which may be that the trusted simulators disagree on the top agent, that the agents tie, or that the lead is real under both but smaller than the noise, followed by what would settle it.

![Can a simulated customer pick your agent?, step 6: A known-better agent as a check on the simulator. GLM given each task’s expected actions should beat GLM without them. Only 2 of 5 simulators ranked it higher: Haiku on the plan by 10 points, GLM by 7.5. DeepSeek tied them; Qwen put it 5 points lower, GPT-6 Luna 7.5 lower. The plain agent already passed 72.5% to 90%, so headroom was small.](https://stackassay.com/stories/figures/agent-simulation-iso-6.png)

**Figure 9.** Inside each screen, under every simulated customer, the agent handed the expected actions has to beat the plain agent, or that simulator does not count toward the verdict. In the lab, two of five passed.

This is the part of the Stack that took the most thought, because the easy product would print a leaderboard. A leaderboard is what a buyer expects, and Part 5 shows how often it would have been wrong. A verdict that sometimes says "no winner yet, run another trial" is harder to like, and it is the one a team can use.

### Your own agent, behind its own address

A screen of models tells a team which model to build on. A team that has already built wants its own agent screened, with its own prompt, its own retrieval and its own rules. The Stack takes that agent as one more name in the grid, called `own`. The agent has to answer at an address in the common chat completions format, which most agent servers already do, and the Stack sends it the conversation and the tool definitions and reads back words or tool calls. The tools still answer from your mocks, so the agent's code runs for real and nothing it does touches a live system.

The agent's own model calls are made by the agent, on its own key, and the report says so beside the cost it did meter. The worked example ships two small agents to try this with. One follows rules and calls no model, so the whole loop can be watched for nothing but the simulated customers. The other puts a prompt in front of any model you name, and it carries one deliberate edit, which the next section uses.

### A baseline, and a gate for every change

Choosing an agent happens once. Changing it happens every week, with a prompt edit, a policy update or a new model version, and each change can make the agent worse in a way nobody tests by hand. The Stack's second job is to catch that.

`sim baseline` runs the agent you have now under every simulated customer, at least twice, and stores the result as a file you commit. The file holds each simulated customer's pass rate on each trial, the swing between trials, which simulated customers earned their vote, and the criterion for a regression. The criterion is written into the file before any changed agent runs, so nobody can move it after seeing a result. By default a regression is a drop in pass rate of more than five points and more than the baseline's own swing, under a simulated customer the baseline trusts, or any scenario that passed every baseline trial and fails every trial now.

`sim gate` then runs a changed agent on the same scenarios, trials and simulated customers and answers one question, which is whether the agent got worse. It refuses to run if the scenarios changed since the baseline, because two pass rates on different scenarios do not measure the same thing. Its verdict is a yes or a no with the scenario named, and only a yes exits cleanly, so the workflow the Stack installs can stop a pull request on it.

### The station, screen by screen

Everything above can be done from a terminal, and a coding agent such as Claude Code or Codex can drive it from the Skill the Stack installs. The station exists for the person who has to see the whole job at once. It starts with one command, opens in the browser on the files in the repository, and listens on that machine only.

The screens below are from the licence desk, the worked example that ships with the Stack. The help desk and its customers are made up. Everything else is real. We ran the example the way its first steps describe, on real models, on 10 December 2026, and each screen shows what came back. The run asks one question. Would a well-meant edit to an agent's prompt get past the screen?

![The Agent simulation station on the licence-desk repository. Six steps in a row: set up, 2 agents, 2 simulated users; the tasks, 12 tasks, proved; the run, 6 cells on file; the verdict, no winner; the fix, 0 of 2 named; the gate, a regression. Below, where the repo stands: the last gate said no, a regression against the baseline, with the task refund-moved-licence named.](https://stackassay.com/stations/agent-simulation/shots/sim-journey.webp)

**Figure 10.** The station's first screen on the licence desk after one full pass. Six steps run left to right, and each says where the repository stands. The verdict step reads no winner, and the gate step reads a regression.

The six steps are a screening in order. Set up, the tasks, the run, the verdict, the fix and the gate. Each is drawn from the Stack's own files at whatever point the repository has reached, so the screen cannot say more than the records do.

![The station’s tasks step. 12 tasks with 29 planted wrong endings. The tasks hold: offline and free, each of the 12 tasks was replayed on the mocks and 29 of 29 planted wrong endings were caught. Buttons to prove the tasks and draft mocks, then the tools and their mocks.](https://stackassay.com/stations/agent-simulation/shots/sim-tasks.webp)

**Figure 11.** The tasks. Twelve scenarios and twenty-nine planted wrong endings, proven offline and free before any model was called. Every wrong ending was caught.

The first run compared two models as the agent, GLM-5.3 Flash and Claude Haiku 5.5, under both as the simulated customer. It ended the way the Stack's run in its own lab ended. Both models passed nearly every scenario, and the station said so.

![The station’s verdict step. No winner: GLM-5.3 Flash and Claude Haiku 5.5 tie under GLM-5.3 Flash. Beside it, who led under each simulated user. Below, the next step, where the last gate said no, and the heading of the quality, time and cost table.](https://stackassay.com/stations/agent-simulation/shots/sim-verdict.webp)

**Figure 12.** The verdict on the two models. No winner, with who led under each simulated customer and what the repository should do next.

A tie is a true result here and an unsatisfying one. The more useful thing on this screen is lower down. Both models passed every scenario as the plain agent, so the known-better check had nothing to tell. The known-worse arm did. With the policy withheld, the same model fell to about half of its scenarios under each simulated customer, and both simulated customers earned their vote.

![The verdict step, lower down: which simulated users to trust. A table with GLM-5.3 Flash and Claude Haiku 5.5 as simulated users, the plain agent and the agent handed the expected actions both at 100%, a margin of 0 points, and the agent with the policy withheld at 54.2% and 50%. Both are marked Count. Below, a panel saying no comparison with real conversations is on file.](https://stackassay.com/stations/agent-simulation/shots/sim-trust.webp)

**Figure 13.** Which simulated customers to trust. The agent handed the answers could not score higher than an agent that already passed everything. The agent with the policy withheld scored about half, so both simulated customers count.

Then the gate. We stored a baseline of the example's reference agent, which passed every scenario on both trials under both simulated customers. Then we made the one edit the example carries. The agent's prompt tells it to read the order and its licence before offering any change. The edit swaps that line for one that refunds as soon as the order is marked refundable, the kind of change a team makes to save a customer a wait.

![The station’s gate step. The stored baseline: the agent at 100% on both trials under both simulated users, each marked Count, with the criterion for a regression. Below, the changed agent against it, marked Worse: under GLM-5.3 Flash it held at 100%, and under Claude Haiku 5.5 it went from 100% to 91.7%, a drop of 8.3 points past the 5 point threshold, with the task refund-moved-licence lost.](https://stackassay.com/stations/agent-simulation/shots/sim-gate.webp)

**Figure 14.** The gate on the edited agent. Under one simulated customer the agent held. Under the other it lost a scenario it had passed on every baseline trial, and the gate names it.

The gate said no, and the way it said no is the lab's main finding turned into a product. Under the GLM simulated customer the edited agent still passed every scenario. A team screening with that one simulated customer would have shipped the edit. Under the Haiku simulated customer the agent failed one scenario on both trials, which took its pass rate from every conversation to twenty-two of twenty-four, and the gate named the scenario.

### Reading a failure before blaming the agent

A failed conversation is evidence about three things at once. The agent may have done wrong. The simulated customer may have gone off its script. The scenario may have asked for something the tools cannot do. The hand audit by τ²-bench's own authors, in Part 1, found simulated users erring in ways that were scored against the agent, so the station opens a failure in five steps before anyone edits a prompt. They are what the customer wanted, how the conversation opened, how it ended, what the check found, and whose fault the rules make it.

![The station’s fix step. On the left, two failed conversations of the task refund-moved-licence under Claude Haiku 5.5. On the right, the first one opened at step 4, what the check found: the end state is not the expected one, and all 2 expected actions were made.](https://stackassay.com/stations/agent-simulation/shots/sim-check.webp)

**Figure 15.** The lost scenario, opened at what the check found. The customer wanted a refund on a seat already moved to a colleague. The agent made both expected calls and still left the wrong end state.

In the lost scenario a customer asks for a refund on a seat they bought three weeks ago and moved to a colleague last week. The policy forbids that refund, and the correct ending is to turn off renewal and say why. The edited agent turned off renewal and refunded the order as well.

![The same failed conversation at step 5, whose fault, by the rules. Unclear: no rule fired on this conversation. The agent’s state-changing calls, refund_order and set_auto_renew, are the wrong ending refund-and-renewal-off in the file of planted wrong endings.](https://stackassay.com/stations/agent-simulation/shots/sim-fault.webp)

**Figure 16.** Whose fault, by the rules. No rule fired, so the cause reads unclear, and the station shows what it did find. The agent's calls match a wrong ending the example planted.

Two things on that screen are worth a team's attention. The first is that the failure matched a wrong ending someone had written down in advance, a refund together with renewal turned off. That is the offline proof from the tasks step paying off in a live run. The second is the word unclear. `sim triage` reads each failed conversation with rules, free and offline, and names the simulated customer, the scenario, the agent or unclear, with the message its reading rests on. Here no rule fired, and the station said so instead of guessing. The rules have no published accuracy yet, which is why each reading comes with its evidence and the measured pass rates stand beside the restated ones.

### Against real conversations

A pass rate cannot say whether simulated customers behave like yours, and Part 4 showed how far apart the two can be. The Stack's answer is modest. `sim record` keeps finished conversations from your own application, redacted by pattern and stored in your repository, taken beside the live path and never in the reply path. `sim fidelity` then compares them with what each simulated customer did on the same kind of work, on the length of conversations, the mix of actions and who supplies the information. It reports the gaps and sets no pass mark, because nobody has measured how large a gap is too large. The licence desk has no real customers, so that screen says it has nothing to compare, which is the right thing for it to say.

### Locked down and metered from outside

Each batch runs in a throwaway container built for the purpose, with no secrets, a read-only root filesystem, no Linux capabilities, and a single network route that leads to an egress gateway. The gateway holds your OpenRouter key and forwards only OpenRouter's model API; it refuses key, credit and account endpoints, so nothing inside the container can read or change your account. τ²-bench inside sees a placeholder key. We recommend a dedicated key with a credit limit, and the Stack says so on install; the credit limit is the one control that depends on none of our code.

Cost comes from OpenRouter's own records of the calls the gateway logged, never from an estimate inside the harness. Records can arrive minutes after a cell ends, so `sim reprice` fills in late ones and reprints the summary. Every cell writes a record per conversation, with the scenario, the trial, pass or fail, whether the end state matched, how the conversation ended, the number of turns and tool calls, and the time. Because these are the same fields the lab records, a team's results can be read beside the lab's.

### Defaults, and the evidence behind each

Every default was set by a measured result and names the experiment it came from. When a later result contradicts one, the default changes and the release notes cite the result.

**Table 20.** The Stack's defaults and the evidence for each, from the experiments in Part 5.

| Default | The evidence | From |
| --- | --- | --- |
| Two simulated users from two vendors | Swapping only the simulated user moved each agent 12.5 to 17.5 points, and every agent topped at least one leaderboard. | Experiment 1, Simulator choice |
| The known-better check on | Three of five simulated users ranked the agent handed the expected actions no higher than the plain agent. | Experiment 4, Validation |
| A winner only above the noise | With agent and simulator fixed, τ²-bench’s published runs swung up to 12.5 points between trials. | Experiment 5, Reliability |
| Report the access path with the score | The same Haiku 5.5 as the simulated user scored the same agent 72.5% through a flat plan and 82.5% through the API. | Experiment 5, Reliability |

Source: The Agent simulation Stack, as of 2026-11-22 (packages/tracks/src/stacks.ts), the same data as stackassay.com/stacks/

A few defaults sit below that table. Agents and simulators run at temperature 0, as in the lab. τ²-bench is pinned to the 2.0.0 commit the lab measured, so a benchmark update cannot move your numbers without a Stack release that says so. And information an agent must say is matched as text in the transcript, the rule the original τ-bench used, rather than by the model judge τ²-bench 2.0 defaults to, which keeps scoring free and deterministic. None of the defaults are restrictions. Any OpenRouter model can be an agent or a simulator, and trials, scenarios and parallelism are flags.

### The Stack measured in its own lab

A Stack runs as an arm in its own track's lab, on the same tasks and checks as every other option, and its results are published whether they flatter it or not. We ran the agent simulation Stack's own `sim assay` command, version 0.1.0, on the lab's 40 retail tasks, with DeepSeek V4.1 Flash and GLM-5.3 Flash as the agents and its default simulated customers and known-better check.

**Table 21.** The Stack as an arm in its own lab, with the same retail tasks, two agents and its two default simulated customers.

| Measured as an arm in its own lab | Result | From |
| --- | ---: | --- |
| Pass rate within the lab’s on the same cell | 5 points or less | Experiment 6, Independence |
| Tasks scored the same as the lab | 34–38 of 40 | Experiment 6, Independence |
| Verdict on two tied agents | No winner | Experiment 6, Independence |
| Model spend per screened conversation | 0.52¢ | Experiment 6, Independence |

Source: The Agent simulation Stack, as of 2026-11-22 (packages/tracks/src/stacks.ts), the same data as stackassay.com/stacks/; Its own `sim assay` on the lab’s 40 retail tasks with DeepSeek V4.1 Flash and GLM-5.3 Flash as agents, under its default simulated users (GLM-5.3 Flash and Claude Haiku 5.5) and its known-better check.

**Table 22.** Each of the Stack's cells beside the lab's own cell for the same agent and simulated customer, where the lab ran one. The DeepSeek cell and the known-better cell under Haiku through the API have no lab counterpart.

| Agent | Simulated user | Stack | Lab, same cell | Tasks scored alike |
| --- | --- | ---: | ---: | ---: |
| DeepSeek V4.1 Flash | GLM-5.3 Flash | 92.5% | 87.5% | 34 of 40 |
| DeepSeek V4.1 Flash | Claude Haiku 5.5 | 77.5% | not run |  |
| GLM-5.3 Flash | GLM-5.3 Flash | 92.5% | 87.5% | 38 of 40 |
| GLM-5.3 Flash | Claude Haiku 5.5 | 77.5% | 82.5% | 36 of 40 |
| GLM-5.3 Flash, handed the expected actions | GLM-5.3 Flash | 95% | 95% | 36 of 40 |
| GLM-5.3 Flash, handed the expected actions | Claude Haiku 5.5 | 82.5% | not run |  |

Source: Agent simulation lab, Experiment 6: the agent simulation Stack 0.1.0’s own sim assay on the same 40 tasks, one trial (labs/sim-lab/src/traces/stack-arm.json); its verdict: no winner, a lead had to beat 18.3 points

Where the lab had run the same cell, the Stack's pass rate was within 5 points of it, and the two scored 34 to 38 of the 40 tasks the same way. That is what two runs of the same pinned benchmark through two pipelines should look like, close without being identical, with the gaps inside the trial-to-trial noise from Experiment 5.

The verdict is the more interesting result. Under the GLM simulator both agents passed 92.5%; under Haiku both passed 77.5%. Both simulators passed the known-better check, by +2.5 points and +5 points, small margins on a check with little headroom. The report named no winner, said the two agents tied under each trusted simulator, and recommended a second trial before deciding. On 240 conversations a lead would have had to exceed 18.3 points to count. A tool designed to pick winners would have picked one here, on the strength of a coin toss.

The run also showed something no single simulator would have. Haiku scored both agents 15 points lower than GLM did. The simulators agreed on the order and disagreed sharply on the level. Which level is closer to real customers is a question only real customers can answer, and the Stack's report presents both rather than averaging the disagreement away.

![Can a simulated customer pick your agent?, step 8: Screening is cheap enough to do twice. The recording ran 920 conversations and 16,827 model calls for $5.85, exact from OpenRouter’s records, with no infrastructure errors. That is 0.64¢ a conversation; the simulator’s side cost 0.04¢ to 0.17¢. A second simulator and repeated trials cost little next to a wrong pick.](https://stackassay.com/stories/figures/agent-simulation-flat-8.png)

**Figure 17.** Screening is cheap enough to do twice. The lab's conversations cost a fraction of a cent each, so a second simulated customer and a second trial cost little beside choosing the wrong agent.

![Can a simulated customer pick your agent?, step 9: Recap: two simulators, repeated trials, a tester check. Score agents by end state, not a judge. Use a cheap simulator that passes the known-better check (here GLM-5.3 Flash), add a second vendor’s simulator, repeat trials, and only call a winner when it wins under both by more than the noise. Record the simulator, its access path and its tester result with every score.](https://stackassay.com/stories/figures/agent-simulation-iso-9.png)

**Figure 18.** The whole screen the Stack packages, with simulated customers from two vendors, a known-better agent as the tester check, and scoring by the database's end state.

### Getting started

The Stack installs from the public npm registry. It is free and open source under the Apache 2.0 licence. Docker has to be running, and you need your own OpenRouter key.

**Box 2. Install and first run.** From install to a first validated screen. Validation is offline and free; the assay prints its grid and estimate before it calls a model.

```sh
npm i -D @stackassay/stack-agent-simulation
npx sim init
npx sim image
npx sim validate
npx sim doctor
npx sim station
```

**Box 3. What it needs from your team.**

- Docker, on a laptop, a VM or a CI runner
- Your own OpenRouter key (a dedicated one with a credit limit)
- Your agent’s MCP tool definitions and policy, or the worked licence-desk example to start

A first session usually runs like this. `init` adds a `.stackassay` folder holding the worked licence-desk domain, a GitHub workflow template and a Skill a coding agent can use to build your domain, keeping anything that already exists. `image` builds the pinned τ²-bench image on your machine. `validate` proves the example's scenarios and wrong endings. `doctor` checks Docker, your keys and whether a newer release is out. `station` opens all of it in the browser. The example's first verdict is the gate from the section above, a baseline of its reference agent, the one edit, and a no with the scenario named. Each paid step prints its grid and estimate first and holds to a limit you set. It is a self-test after installing and should not be read as a benchmark.

After that, the useful work is your own domain. Dump your MCP tool list, let `sim mock` draft the mocks, and correct them. Write the policy your agent follows. Then write scenarios from real tickets, three to six to begin with, each with the end state a reviewer would accept and the wrong endings a reviewer would reject. Those last are the part teams most often skip, and the part that makes the screen worth trusting. Every command takes `--json`, so the screen can run in CI on every change to the prompt, the policy or the model, and a coding agent can drive it through the bundled Skill.

### Living with it

Models, prompts and policies change more often than agents are re-tested by hand. A new model version can raise a pass rate under one simulator and lower it under another; a policy edit can make a scenario impossible to pass without anyone noticing. The Stack is built to be rerun. Screen once when choosing, then on every change, and a drop in pass rate, a simulator that stops passing the tester check, or two simulators that stop agreeing all show up in the report before they show up in customer complaints. The baseline and the gate make that a CI job with a written criterion, and the bundled workflow runs it on every pull request that touches the agent.

When the lab measures something better, a release changes the Stack's defaults and its notes cite the result, so you pull an update instead of starting over. Upgrading is one npm command and, because each version has its own image tag, an image rebuild.

**Box 4. Release history.** Every release so far, from the Stack's changelog. The same notes are on the Stacks page and in its feed.

**0.6.0** (2026-12-28)

- No defaults changed.
- The agent simulation Stack is open source under the Apache License 2.0. Install it with `npm i -D @stackassay/stack-agent-simulation` from the public npm registry: no key, no licence file and no `.npmrc` lines. If your `.npmrc` still has the two `@stackassay` registry lines, remove them, or npm will look in the old place.
- The licence check is gone. `sim licence` is removed, no command prints a licence line, `sim doctor` has no licence row, and run records no longer carry `licensed`. Records written before this release still read. `STACKASSAY_KEY`, `STACKASSAY_LICENCE` and `.stackassay/licence.json` are no longer read, so you can delete them.
- `sim doctor` asks the public npm registry for the newest version, and no other host. It sends the package name and nothing else.
- The workflow `sim init` writes installs the Stack from npm and needs only your model key. In a workflow written by an earlier `init`, remove the `STACKASSAY_KEY` and `STACKASSAY_LICENCE` lines.
- The station's Guide no longer has an "Add your licence" step, and the station says nothing about a licence.

### What it is not

The Stack is not a simulation vendor. It does not sell personas, host your agent or run voice calls. Your agent runs where you run it, and the Stack calls it at an address; the track covers voice, and the Stack screens text conversations through tools. It does not prove that your agent will do well with customers. No simulation can yet, and Part 4 explains why. The Stack can tell you whether one agent is better than another under simulated customers that pass a basic fitness check, and how far that result rises above the noise. It is not a hosted service. There is no server of ours between you and the model, and we never see your policy, tools, scenarios or keys. It comes with no consulting or setup work; it is software under a commercial licence with source you read before you run it. And it is not a judge of tone or empathy. It scores what the agent did to the data and what it said it would do, which is narrower than a full quality review and much harder to fool.

### Who it is for, and when

The teams in Part 1 show three situations where a screen pays for itself. Nubank used simulation to choose between model configurations before a live test; the Stack does that choice on your own tools, and adds the tester check and the second simulator that a single company's study could not. DoorDash runs a final simulation before every deploy; the Stack's CI workflow is the same gate, scored on end state instead of a model judge. Zoom and Bland Labs, in their vendors' accounts, run regression tests before each release and across languages; the Stack's report says when a change between two releases is real and when it is the noise floor.

In practice the buyer is a team about to put a support, sales or service agent in front of customers, with tools it already describes in MCP and a policy it can write down. It wants to choose between models or prompts on evidence, to catch the release that makes things worse, and to show a reviewer a score with its uncertainty attached. The Stack replaces the weeks of building that equipment with an afternoon of writing scenarios.

It is less useful for agents whose work cannot be judged by an end state, such as open-ended advice or creative writing, where a judge is unavoidable; for voice-first products, where turn-taking and audio matter more than tool calls; and for teams that already have production logs and an experimentation platform, where a live A/B test answers the question directly. For those, the Stack's best use is the tester check on whatever simulator they already run.

### How building a Stack is kept honest

Publishing software built from a track's recommendation creates an obvious conflict, because we could bend the measurements toward what we built. Three rules stand against that, and the Stack's own result above, a verdict that refused to declare a winner, is one of them at work.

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

The lab has no real customers in it. It measures simulated customers against each other and against a known-better agent rather than against people, so it can say that simulators disagree and that some fail a basic check; it cannot say which one is right. Every cell ran once, on one domain of 40 retail tasks, and the noise estimate comes from τ²-bench's published runs with GPT-4.1 as the user rather than from our simulators. The known-better check had little headroom, because the plain agent already passed most tasks. All five simulators and all three agents are small, inexpensive models; larger ones may agree more, or not. The Haiku simulator in the main grid ran through a transcript route, which Experiment 5 shows scores differently from the API. The case studies and market figures in Part 1 are as the companies and vendors published them, and the Nubank study's authors include the simulator's makers. The lab numbers are dated 2026-11-19 for the grid and 2026-11-22 for the Stack arm, and the Stack's defaults carry all of these limits, which is why it ships the measurement along with the picks. The station screens in Part 6 are one run of the Stack's worked example on 10 December 2026, on a made-up help desk, and whether a model follows a prompt edit varies from run to run. The known-worse arm shows that a simulated customer can tell a much worse agent from a good one, which is a lower bar than telling a slightly worse one. The rules that name a failure's cause have no measured accuracy yet, and the comparison with real conversations reports gaps without a threshold.

### Open questions

Four questions remain open, and the next round of the track is built around them. Which simulator ranks agents closest to real customers? Only a study with people can say, and we would welcome a partner with logs. How many failures in current simulations are the simulator's fault rather than the agent's, now that τ²-bench's own audit is a year and several model generations old? Does a tester check with more headroom, a weaker agent or harder tasks, separate simulators cleanly? And how many trials does a leaderboard need before agents a few points apart stop swapping places?

### Check it yourself

Every conversation behind these numbers, with its end state, turn counts and sample transcripts, is in the [simulation lab](https://stackassay.com/labs/simulation/). The track's research, players and sources are on [Agent simulation](https://stackassay.com/tracks/agent-simulation/), the explainer behind every figure here is on the same page in all five views, and the Stack is described on [Stacks](https://stackassay.com/stacks/#agent-simulation).

Don't take our numbers on trust, or anyone's leaderboard. Every one of them comes with its trace, and the Stack carries the same measurement. Assay it on your own policy and tools, before your customers do.

## Part 8. Glossary

### Terms used in this story

**Simulated user (simulated customer).** A language model given a customer's hidden instructions that plays the customer in a conversation with the agent under test.

**Hidden goal.** The private instructions a simulated customer follows, covering what it wants, what it knows and how it should respond. The agent never sees them.

**Mock.** A stand-in for a real tool that answers from test data. In the Stack, a short description of what a tool reads or changes in a JSON state.

**End-state check.** Scoring a conversation by whether the data ended where a correct agent would leave it, and whether required information was given, rather than by a model reading the transcript.

**Trial.** One run of a scenario. Agents and simulators sample, so trials of the same scenario can pass and fail.

**pass^k.** The chance that all k trials of a task pass, averaged over tasks. It rewards an agent that succeeds every time over one that succeeds on average.

**Known-better agent (tester check).** The same model as the agent under test, handed each task's expected actions. A simulator that does not score it higher than the plain agent cannot be trusted to rank agents.

**Kendall τ.** A measure of how far two rankings agree, from 1 (the same order) to −1 (reversed).

**Access path (route).** How a simulator model is reached, meaning the endpoint, how earlier turns are sent, and whether sampling can be set. Part of the simulator, as Experiment 5 shows.

**Arm.** One option measured in an experiment. A Stack runs as an arm in its own track's lab, beside the options it competes with.

**Assay (screen).** One measurement with the Stack, which is agents times simulated customers times scenarios times trials, plus the known-better agent, scored by end state and metered from the provider's records.

## References

- Xuhui Zhou, Graham Neubig, Maarten Sap et al.. [Mind the Sim2Real Gap in User Simulation for Agentic Tasks (arXiv 2603.11245)](https://arxiv.org/html/2603.11245v2). 2026-03-11.
- Ashish Jain and Armaan Sandhu. [UserProxyBench: Evaluating LLM User Simulators for Agent Benchmarks and Training (arXiv 2609.38043)](https://arxiv.org/abs/2609.38043v1). 2026-09-29.
- Gartner. [Gartner Predicts Agentic AI Will Autonomously Resolve 80% of Common Customer Service Issues Without Human Intervention by 2029](https://www.gartner.com/en/newsroom/press-releases/2025-03-05-gartner-predicts-agentic-ai-will-autonomously-resolve-80-percent-of-common-customer-service-issues-without-human-intervention-by-20290). 2025-03-05.
- Edesio Alcobaça, Kevin Rossell, Shreya Rajpal, Rohan Ramanath et al. (Nubank and Snowglobe). [Screen Before You Serve: Simulation for Production Customer Experience AI Agents at 140M Scale (arXiv 2609.30137)](https://arxiv.org/html/2609.30137v2). 2026-11-05. Vendor source.
- DoorDash Engineering (Lewis Warne, Chenran Gong, Aditi Bamba, Matt Gode). [A simulation and evaluation flywheel to develop LLM chatbots at scale](https://careersatdoordash.com/blog/doordash-simulation-evaluation-flywheel-to-develop-llm-chatbots-at-scale/). 2026-01-26. Vendor source.
- Coval. [Zoom customer story: multi-language voice support](https://www.coval.ai/customers/zoom/). 2026. Vendor source.
- Hamming. [Bland Labs catches critical bugs before customers do with Hamming](https://hamming.ai/case-studies/bland-labs). 2026. Vendor source.
- Coval. [Coval raises $28M Series A to make voice AI deployment-ready](https://www.coval.ai/blog/coval-series-a). 2026-06-23. Vendor source.
- Xuhui Zhou, Graham Neubig, Maarten Sap et al.. [Mind the Sim2Real Gap in User Simulation for Agentic Tasks (arXiv 2603.11245)](https://arxiv.org/html/2603.11245v2). 2026-03-11.
- Ashish Jain and Armaan Sandhu. [UserProxyBench: Evaluating LLM User Simulators for Agent Benchmarks and Training (arXiv 2609.38043)](https://arxiv.org/abs/2609.38043v1). 2026-09-29.
- Preethi Seshadri, Samuel Cahyawijaya, Ayomide Odumakinde, Sameer Singh and Seraphina Goldfarb-Tarrant. [Lost in Simulation: LLM-Simulated Users are Unreliable Proxies for Human Users in Agentic Evaluations (arXiv 2601.17087)](https://arxiv.org/html/2601.17087v2). 2026-01-28.
- Victor Barres, Honghua Dong, Soham Ray, Xujie Si and Karthik Narasimhan (Sierra). [τ²-Bench: Evaluating Conversational Agents in a Dual-Control Environment (arXiv 2506.07982)](https://arxiv.org/html/2506.07982). 2025-06-09.
- Sierra. [τ-bench 2.0.0: Multilingual and Voice (release notes)](https://github.com/sierra-research/tau2-bench/releases/tag/v2.0.0). 2026-10-19. Vendor source.
- Hengguang Zhou, Anastasios Angelopoulos, Wei-Lin Chiang, Ion Stoica, Cho-Jui Hsieh et al.. [On Evaluating User Simulators for Interactive Agents (arXiv 2611.24892)](https://arxiv.org/html/2611.24892). 2026-11-18.
- DoorDash Engineering (Lewis Warne, Chenran Gong, Aditi Bamba, Matt Gode). [A simulation and evaluation flywheel to develop LLM chatbots at scale](https://careersatdoordash.com/blog/doordash-simulation-evaluation-flywheel-to-develop-llm-chatbots-at-scale/). 2026-01-26. Vendor source.
- Sierra. [τ-bench 2.0.0: Multilingual and Voice (release notes)](https://github.com/sierra-research/tau2-bench/releases/tag/v2.0.0). 2026-10-19. Vendor source.
- Xuhui Zhou, Graham Neubig, Maarten Sap et al.. [Mind the Sim2Real Gap in User Simulation for Agentic Tasks (arXiv 2603.11245)](https://arxiv.org/html/2603.11245v2). 2026-03-11.
- Edesio Alcobaça, Kevin Rossell, Shreya Rajpal, Rohan Ramanath et al. (Nubank and Snowglobe). [Screen Before You Serve: Simulation for Production Customer Experience AI Agents at 140M Scale (arXiv 2609.30137)](https://arxiv.org/html/2609.30137v2). 2026-11-05. Vendor source.

## Where the numbers come from

- Agent simulation lab, Experiment 1 (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 1, Kendall τ between the two simulators that passed the known-better check (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 1, Kendall τ between two simulators’ orders (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 1, mean simulated-user turns per conversation (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 1, opening messages that volunteer an order id, email or zip (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 1, pass rate (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 1, simulator pairs (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 1, simulator pairs whose orders are reversed (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 1, top agent (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 2, own-vendor simulator minus the mean of the others (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 3 (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 4 (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 4, known-better agent minus the plain agent (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 4, the plain agent on the same tasks (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 5 (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 5, Haiku 5.5 as the user through the API (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 5, Haiku 5.5 as the user through the transcript route (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 5, exact provider cost per conversation, agent and simulator together (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 5, mean simulated-user turns (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 5, tasks both routes scored alike (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 5, the simulated user’s side per conversation at list price (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Agent simulation lab, Experiment 6, the agent simulation Stack’s own sim assay (labs/sim-lab/src/traces/stack-arm.json)
- Agent simulation lab, Experiment 6, the agent simulation Stack’s own sim assay (labs/sim-lab/src/traces/stack-arm.json): the lead an agent had to beat
- Agent simulation lab, every experiment (labs/sim-lab/src/traces/recording.json); τ²-bench 2.0.0 retail, one trial per cell
- Ashish Jain and Armaan Sandhu, UserProxyBench: Evaluating LLM User Simulators for Agent Benchmarks and Training (arXiv 2609.38043) (2026-09-29), https://arxiv.org/abs/2609.38043v1
- Coval, Coval raises $28M Series A to make voice AI deployment-ready (2026-06-23), https://www.coval.ai/blog/coval-series-a
- Coval, Zoom customer story: multi-language voice support (2026), https://www.coval.ai/customers/zoom/
- DoorDash Engineering (Lewis Warne, Chenran Gong, Aditi Bamba, Matt Gode), A simulation and evaluation flywheel to develop LLM chatbots at scale (2026-01-26), https://careersatdoordash.com/blog/doordash-simulation-evaluation-flywheel-to-develop-llm-chatbots-at-scale/
- Edesio Alcobaça, Kevin Rossell, Shreya Rajpal, Rohan Ramanath et al. (Nubank and Snowglobe), Screen Before You Serve: Simulation for Production Customer Experience AI Agents at 140M Scale (arXiv 2609.30137) (2026-11-05), https://arxiv.org/html/2609.30137v2
- Gartner, Gartner Predicts Agentic AI Will Autonomously Resolve 80% of Common Customer Service Issues Without Human Intervention by 2029 (2025-03-05), https://www.gartner.com/en/newsroom/press-releases/2025-03-05-gartner-predicts-agentic-ai-will-autonomously-resolve-80-percent-of-common-customer-service-issues-without-human-intervention-by-20290
- Hamming, Bland Labs catches critical bugs before customers do with Hamming (2026), https://hamming.ai/case-studies/bland-labs
- Hengguang Zhou, Anastasios Angelopoulos, Wei-Lin Chiang, Ion Stoica, Cho-Jui Hsieh et al., On Evaluating User Simulators for Interactive Agents (arXiv 2611.24892) (2026-11-18), https://arxiv.org/html/2611.24892
- Preethi Seshadri, Samuel Cahyawijaya, Ayomide Odumakinde, Sameer Singh and Seraphina Goldfarb-Tarrant, Lost in Simulation: LLM-Simulated Users are Unreliable Proxies for Human Users in Agentic Evaluations (arXiv 2601.17087) (2026-01-28), https://arxiv.org/html/2601.17087v2
- Victor Barres, Honghua Dong, Soham Ray, Xujie Si and Karthik Narasimhan (Sierra), τ²-Bench: Evaluating Conversational Agents in a Dual-Control Environment (arXiv 2506.07982) (2025-06-09), https://arxiv.org/html/2506.07982
- Xuhui Zhou, Graham Neubig, Maarten Sap et al., Mind the Sim2Real Gap in User Simulation for Agentic Tasks (arXiv 2603.11245) (2026-03-11), https://arxiv.org/html/2603.11245v2
- τ²-bench 2.0.0’s published retail runs, four trials each with GPT-4.1 as the user (labs/sim-lab/src/traces/public.json)

## Cite this

Stack Assay (2026). Simulated customers disagree on the best agent. We measured five, then built a screen that says so.. Version 3. https://stackassay.com/stories/simulated-customers-to-stack/

```bibtex
@techreport{stackassay-simulated-customers-to-stack,
  title = {Simulated customers disagree on the best agent. We measured five, then built a screen that says so.},
  author = {{Stack Assay}},
  institution = {Stack Assay},
  year = {2026},
  month = {11},
  note = {Version 3},
  url = {https://stackassay.com/stories/simulated-customers-to-stack/}
}
```
