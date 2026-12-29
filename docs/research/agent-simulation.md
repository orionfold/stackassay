# Research: Agent simulation (briefing, November 2026)

Compiled 2026-11-19. Structured data: `packages/tracks/src/agent-simulation.ts`; lab: `labs/sim-lab` (ADR 0031).

"Agent simulation" here means testing a conversational or tool-using agent before customers meet it. An LLM plays
the user (a persona with a hidden goal), the agent's tools are answered by a mock or a stateful sandbox, and the
conversation is scored by assertions, a database end state or an LLM judge. Vendors pitch it as "simulation predicts
production". The track asks whether that holds, and which choices (simulator model, persona design, tool boundary,
judge) decide the answer. Adjacent tracks: [Agents and bots](agents-and-bots.md) covers personal agents (memory,
approval gates); [Agent harnesses](agent-harnesses.md) and [Software factories](software-factories.md) cover coding
agents, which are graded by tests rather than by a simulated user. [Full-duplex voice](full-duplex-voice.md) covers
turn-taking, which voice simulators now model.

Numbers marked **(vendor)** are self-reported by a company selling the product; **(paper)** are authors' own numbers,
not reproduced by anyone; **(unverified)** were seen only in a snippet or secondary source.

## Primary sources studied

| Source | Takeaway |
| --- | --- |
| [Screen Before You Serve](https://arxiv.org/html/2609.30137v2) (Nubank and Guardrails AI, v2 5 Nov 2026) | The strongest production evidence. Candidate customer-service agents talk to Snowglobe personas with tools mocked at the tool boundary, are compared with the incumbent on a prespecified criterion, and only winners go to a live A/B test. 8,000 real conversations split into dev and test sets; 250 synthetic trajectories per version; 16,000+ simulated conversations to screen 29 open-weight configurations. **(paper)** Simulated and production version scores correlate at Pearson r = 0.74 and Kendall τ = 0.67 (naive baseline r = −0.09); simulation-guided iteration gave tNPS +36.69 points; a Qwen3.5-122B-A10B swap screened in simulation gave live SSR +8.82 points and p95 latency −25% with no significant tNPS change; 4.8× faster development cycle. Stated limits: simulated conversations run longer (median 6 user turns vs 3), stateful tools are mocked, two agents at one company. |
| [LLM agent meets agentic AI](https://arxiv.org/html/2509.21501v1) (Sun et al., UCSD and Northeastern, 25 Sep 2025) | 40 people shopped with Amazon Rufus; persona-conditioned "digital twins" (UXAgent, Claude 3.7 Sonnet) repeated the tasks on the live site. **(paper)** Buy-or-not agreement F1 0.9, but only about 2% of pairs chose the same product (1.3% in the body), sequence similarity below 0.2, and agents chose the same product as each other far more often (45% vs 23%). Twins agree on the outcome, not on the path. [Code](https://github.com/neuhai/agentic-ai-evaluation). |
| [User Simulation for Evaluating Interactive Systems](https://usersim.ai/files/aaai2024-tutorial.pdf) (Balog and Zhai, AAAI 2024 tutorial; book preprint [arXiv 2306.08550](https://arxiv.org/abs/2306.08550)) | The theory. A simulation is configured by Task × System × User; a system is scored by expected interaction reward and cost over the distribution of simulated sessions. For comparing systems, a simulator "does not need to be perfect", only to correlate with human judgements. Validation options: match real metrics, predict logs, or the **tester-based** check (Labhishetty and Zhai 2021–22): a simulator passes if it ranks a system known to be better above one known to be worse. |
| [Toloka: simulated environments](https://toloka.ai/blog/agent-evaluation-why-simulated-environments-are-the-new-frontier-for-data/) (17 Jun 2025) | Vendor framing: agent quality can't be separated from environment quality. Three environment types: computer use (red-team sandboxes), enterprise digital twins ("InnovaTech", a virtual company), and specialist (SWE-bench, τ-bench). No numbers and no user-simulator content. |
| [Lyzr: best tools for agent simulation and testing](https://www.lyzr.ai/blog/best-tools-for-ai-agent-simulation-and-testing/) (2026) | A landscape list: Lyzr Opencontroller, MLflow, DeepEval (ConversationSimulator), Promptfoo, LangSmith, Langfuse, Okareo, Cekura, Maxim. Criteria: core function, CI/CD gate, framework reach, deployment control. Ranked by the publisher, who sells the first entry. |
| [SmartRole](https://www.smartrole.ai/en/blog/customer-service-simulation-training-guide-2026) and [rSTAR energy utility case](https://rstartec.ai/resources/case-studies/energy-utility-agent-training-solution) | **Out of scope, mirror image.** Here the AI plays the customer to train *human* service staff. rSTAR's "eight to two weeks" onboarding cut has no method; SmartRole's "20% faster ramp" is a hypothetical ROI example. They show the same simulated-customer tech sold for human training. |
| [Moxo client onboarding](https://www.moxo.com/lp/client-onboarding) and [Redpanda agentic data plane](https://www.redpanda.com/blog/agentic-data-plane-governed-multi-agent-ai-cloud) (16 Apr 2026) | **Context, not evidence.** Production-side governance: human approval steps, audit trails, and (Redpanda) five bounded agents coordinating over event streams that emit "escalation signals" and "human override reactions". No testing or simulation described and no numbers. These logs are what a simulator would be validated against. |

## Academic state of the art

### Benchmarks with a simulated user

| Benchmark | Who, date | Simulator | Headline **(paper)** |
| --- | --- | --- | --- |
| [τ-bench](https://arxiv.org/abs/2406.12045) | Sierra, Jun 2024 | Prompted LLM customer with hidden instructions; retail and airline | gpt-4o under 50% of tasks; pass^8 under 25% in retail. Introduced pass^k (consistency over k trials). |
| [τ²-bench](https://arxiv.org/html/2506.07982) | Sierra, Jun 2025 | gpt-4.1; telecom adds **dual control**, where the user also has tools | gpt-4.1 pass^1 74% retail, 56% airline, 34% telecom. Hand audit (Table 2): simulator errors in 47% / 40% / 16% of traces, of which "critical" (task made impossible) 13% / 12% / 6%; these count against the agent. |
| [τ-Voice](https://arxiv.org/abs/2603.13686) | Sierra, Mar 2026 (ICML) | Voice user with accents, noise and turn-taking | 278 tasks; GPT-5 text 85% vs voice agents 31–51% clean, 26–38% realistic audio. |
| [τ²-bench v2.0](https://github.com/sierra-research/tau2-bench) | Sierra, 19 Oct 2026 | Text simulator gains a persona block; voice simulator default moves to gpt-5.5; six languages | "2.0 scores are not comparable with the 1.x leaderboard." |
| [τ-Bench Verified](https://arxiv.org/abs/2512.07850) | Cuadron et al., Nov 2025 | Same | Part of the ceiling is "annotation errors and underspecified tasks"; revised tasks released. |
| [IntellAgent](https://arxiv.org/abs/2501.11067) | Plurai, Jan 2025 (ICML) | Policy graph → generated events → simulated user → critique | Qualitative. [Repo](https://github.com/plurai-ai/intellagent), one release. |
| [UserBench](https://arxiv.org/abs/2507.22034) | Salesforce and UIUC, Jul 2025 | User reveals preferences gradually | Answers fully match intent "only 20% of the time"; models uncover under 30% of preferences. |
| [ColBench / SWEET-RL](https://arxiv.org/abs/2503.15478) | Meta FAIR and Berkeley, Mar 2025 | LLM partner that sees the reference artifact | SWEET-RL +6% absolute; used for RL training, not only evaluation. |
| [NCUser](https://arxiv.org/abs/2509.23124) | Seoul National University, Sep 2025 (ICLR 2026) | Non-collaborative users: unavailable service, tangents, impatience, fragments | "Significant" drops on MultiWOZ and τ-bench; no numbers in the abstract. [Repo](https://github.com/holi-lab/NCUser). |

Also: ToolSandbox (Apple, Aug 2024), MINT (2023), SOTOPIA (2023).

### How faithful are simulated users?

- **[Mind the Sim2Real Gap](https://arxiv.org/html/2603.11245v2)** (Zhou, Neubig, Sap et al., Mar 2026, COLM). 451 people ran 165
  τ-bench tasks; 31 LLM simulators ran the same tasks. **(paper)** Humans: 63.6% agent success; most simulators higher,
  up to 77.8%. Simulators are "excessively cooperative, stylistically uniform", an easy mode. Best User-Sim Index
  76.0 (DeepSeek-V3.1) vs 92.7 human–human agreement; GPT-5.1 73.5 and GPT-5 72.4, so a stronger model is not a
  better simulator. Purpose-trained simulators (UserLM, CoSER, HumanLM) fall below the human baseline.
- **[Lost in Simulation](https://arxiv.org/html/2601.17087v2)** (Seshadri et al., Jan 2026). τ-bench retail with people in the US,
  India, Kenya and Nigeria. **(paper)** Simulated users ask questions in 18.8% of turns (humans 9.8%) and are polite
  in 39.2% (19.9%); agents are blamed for 48.9% of simulated failures vs 24.5% with humans; calibration is worse for
  AAVE speakers (ECE 20.3) than SAE (11.7). With the agent fixed at GPT-4o, changing only the user model moved success
  from 67.0% (Sonnet 3.7) to 75.9% (Sonnet 4.5).
- **[UserProxyBench](https://arxiv.org/abs/2609.38043v1)** (Sep 2026). Agent fixed at GPT-5.5, 7 simulators, 375 tasks: mean reward
  "shifts by 15.2 points". 24.4% of *successful* episodes break the user's instructions, mostly by disclosing the
  goal too early, and the agent then makes 1.06 fewer tool calls.
- **[SimulatorArena](https://arxiv.org/abs/2510.05444)** (EMNLP 2025): 909 annotated conversations; best profile-conditioned
  simulator reaches Spearman about 0.7 with human ratings (secondary summary; exact figure **unverified**).
- **[MirrorBench](https://arxiv.org/abs/2601.08118)** (SAP, Jan 2026, KDD): scores only how human-like turns are (lexical diversity
  and judge metrics); "systematic gaps" by conversation type. [Repo](https://github.com/SAP/mirrorbench).
- Drift and leakage: goal misalignment in simulators ([arXiv 2507.20152](https://arxiv.org/abs/2507.20152)); a τ-bench
  simulator told to withhold a date of birth disclosed it ([arXiv 2510.07777](https://arxiv.org/pdf/2510.07777),
  **unverified**). Prompted simulators averaging 8.62 turns vs 4.31 for humans ([arXiv 2605.11519](https://arxiv.org/abs/2605.11519))
  is **unverified**.

### Does the simulator change which agent wins?

The question that matters most to a buyer, and the least answered.

- Simulator choice moves absolute scores a lot: 15.2 points (UserProxyBench), up to 9 points (Lost in Simulation),
  and simulators beat humans by up to 14 points (Sim2Real).
- **[On Evaluating User Simulators for Interactive Agents](https://arxiv.org/html/2611.24892)** (Zhou, Angelopoulos, Chiang, Stoica et al., 18 Nov 2026)
  ranks agents with each simulator against a ranking from about 1,000 real sessions per agent. **(paper)** Kendall τ
  0.67 for SimulatorArena (gpt-5-mini) and 0.44 for their own simulator; composite utility SimulatorArena 57, τ²-bench
  simulator 33, MIMESIS-9B 27. Earlier simulator evaluations caught 5–6 of 10 injected faults; their suite 10/10.
- Sim2Real reports the reverse: *simulator* rankings stay "largely preserved" across two agents.
- **No paper we found reports an outright flip of the τ-bench winner when only the simulator changes.** Same-family
  favouritism (agent and simulator from one vendor) was checked once (J-tau, [arXiv 2610.19638](https://arxiv.org/pdf/2610.19638), **unverified**).

### Validating a simulator against reality

Four approaches, cheapest first: (1) tester-based checks with a known-better and known-worse agent (Balog and Zhai);
(2) distribution overlap with real logs, by action mix, turn statistics, reaction after an agent error and who
supplies information (arXiv 2611.24892), or embedding distance (Nubank's lowest real–sim cosine distance 0.035);
(3) adversarial: train the simulator against a real-vs-simulated classifier ([DIAL](https://arxiv.org/abs/2512.20773));
(4) rank agreement with historical A/B tests (Nubank r = 0.74; recommender work on 55 A/B tests,
[arXiv 2604.09549](https://arxiv.org/pdf/2604.09549), **unverified**). Personas built from real-session embeddings: [CUE](https://arxiv.org/abs/2610.02460).

## Landscape highlights

GitHub figures pulled 2026-11-19.

| Player | Kind | Simulates | Licence / price | Notes |
| --- | --- | --- | --- | --- |
| [Sierra τ²-bench](https://github.com/sierra-research/tau2-bench) | Benchmark + harness | User (dual control), tool DBs, voice | MIT; 2.5k stars | The shared yardstick; v2.0.0 on 19 Oct 2026. |
| [Google ADK user simulator](https://adk.dev/evaluate/user-sim) | OSS framework | Goal-driven personas, generated scenarios, spoken user (`llm_audio`) | Apache-2.0; adk-python 22k stars | Most-adopted OSS option; releases near daily. |
| [Strands Evals ActorSimulator](https://strandsagents.com/docs/user-guide/evals-sdk/simulators/user_simulation) / [AgentCore user simulation](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/user-simulation.html) | OSS + managed | Actors with goals and tools; assertion-based scoring | Apache-2.0; AgentCore sim in preview | Default for AWS shops. |
| [ArkSim](https://github.com/arklexai/arksim) | OSS framework | User over Chat Completions or A2A; MCP server | Apache-2.0; v0.4.0 | Small (236 stars). |
| OpenEvals / [LangSmith](https://docs.langchain.com/langsmith/multi-turn-simulation), DeepEval, Opik, Microsoft Foundry simulators | Eval-suite features | Simulated user inside an eval product | Mixed | Simulation as a checkbox in broader eval tools. Inspect AI names a simulated user as a model role but ships none. |
| [Snowglobe](https://guardrailsai.com/snowglobe) (Guardrails AI) | Commercial | Personas at scale, mocked tools | No public price | Used in the Nubank paper. **Harvey acquired Guardrails AI on 9 Sep 2026**; Snowglobe's future is unstated. |
| [Coval](https://coval.ai/pricing) | Voice sim (commercial) | Callers, scenarios | $100/mo for 100 min to $4,500+/mo | $28M Series A, 24 Jun 2026. **(vendor)** "217%" accuracy improvement in 7 days. |
| [Cekura](https://cekura.ai/pricing) | Voice and chat QA | Branching personas | $0.25/test minute; $500/mo plan | Publishes "Cekura Bench" of voice platforms (**(vendor)** PolyAI 87.8% pass³), so it is partly a rival measurement lab. |
| [Hamming](https://hamming.ai/pricing) | Voice QA | Callers at scale | Quote only | **(vendor)** "95%+" agreement with human evaluators. |
| [Okareo](https://okareo.com/pricing) | Chat and voice | Simulated users ("Drivers") | $199/mo (125 sims), $799/mo (300) | |
| Vapi Simulations, Retell testing | Platform-native | Scenario × personality, tool mocks | Bundled | Voice platforms absorbing simulation. |
| [Veris AI](https://veris.ai), [Collinear SimLab](https://collinear.ai), Toloka (InnovaTech, [tolokaforge](https://github.com/Toloka/tolokaforge)) | Enterprise sandboxes | Stateful copies of systems, data, users | Sales-led | Veris: **(vendor)** "Every run is reproducible and seed-pinned". |
| [Prime Intellect Environments Hub](https://primeintellect.ai/blog/lab), OpenReward, HUD, Plato, Scale, Meta [OpenEnv](https://github.com/openenv/OpenEnv) | RL environment hubs | Environments, mostly for lab training | Mixed | The same environments serve RL training and testing. |
| AIMock (CopilotKit), mcp-mock, Agent 365 mock server, MCP Checker | Tool / MCP mocking | Deterministic tool replies | OSS | Immature and scattered. The 2026-07-28 MCP revision reportedly drops the initialize handshake (**unverified**), which may break mocks. |

Top five for the Players section (provisional): Sierra τ²-bench, Google ADK user simulator, Snowglobe (production
evidence, ownership uncertain), Coval, Cekura. Outside the top five: Prime Intellect (environments for training, not
pre-deployment testing), AWS Strands/AgentCore (strong if already on AWS).

## Benchmarks and numbers

| Metric | Value | Source |
| --- | --- | --- |
| Agent success, humans vs best simulator (τ-bench, 165 tasks) | 63.6% vs 77.8% | Sim2Real (paper) |
| Simulator faithfulness, best vs human–human | 76.0 vs 92.7 User-Sim Index | Sim2Real (paper) |
| Reward shift from changing only the simulator | 15.2 points | UserProxyBench (paper) |
| Simulator error rate in gpt-4.1 traces (airline / retail / telecom) | 47% / 40% / 16% | τ²-bench Table 2 (paper) |
| Successful episodes that broke user instructions | 24.4% | UserProxyBench (paper) |
| Rank agreement, simulated vs production | Pearson 0.74, Kendall 0.67 | Nubank (paper, two agents) |
| Rank agreement, simulator vs real-user agent ranking | Kendall 0.67 best, 0.44 | arXiv 2611.24892 (paper) |
| Buy-or-not vs same-product agreement, twins vs humans | F1 0.9 vs ~2% | Sun et al. (paper) |
| Simulation realism, Evalion / Coval / Cekura | 61.0 / 48.9 / 43.0 | [Testing the Testers](https://arxiv.org/abs/2511.04133) (authors at Evalion: conflict of interest) |
| Vendors publishing a measured sim-to-production correlation | none found | tools sweep, 2026-11-19 |

## Timeline

| Date | Event |
| --- | --- |
| Feb 2024 | Balog and Zhai AAAI tutorial on user simulation for evaluation |
| Jun 2024 | τ-bench (Sierra) |
| Aug 2024 | ToolSandbox (Apple) |
| Jan 2025 | IntellAgent (Plurai) |
| Jun 2025 | τ²-bench, dual control; Veris AI $8.5M seed |
| Jul 2025 | UserBench; Cekura $2.4M seed |
| 14 Aug 2025 | Snowglobe launches |
| Sep 2025 | Rufus digital twins paper; NCUser |
| Nov 2025 | Google ADK user simulator announced; τ-Bench Verified |
| Jan 2026 | Lost in Simulation; MirrorBench; Langfuse → ClickHouse (16 Jan) |
| Feb 2026 | Braintrust $80M Series B; Prime Intellect Lab |
| Mar 2026 | Sim2Real gap paper; τ-Voice; OpenReward; Promptfoo → OpenAI (9 Mar); AgentCore Evaluations GA (31 Mar) |
| May 2026 | Galileo → Cisco (22 May) |
| 24 Jun 2026 | Coval $28M Series A |
| 13 Aug 2026 | Dynatrace to acquire Arize for $915M |
| 9 Sep 2026 | Harvey acquires Guardrails AI (Snowglobe's maker) |
| Sep 2026 | UserProxyBench |
| 19 Oct 2026 | τ²-bench v2.0.0: persona block, gpt-5.5 voice simulator, not comparable with 1.x |
| 5 Nov 2026 | Nubank "Screen Before You Serve" v2 |
| 18 Nov 2026 | "On Evaluating User Simulators for Interactive Agents" (rank agreement with real users) |

## What is uncertain or conflicting

- **Sim-to-production evidence comes from two places.** Nubank (one company, two agents, simulator vendor as co-author)
  and arXiv 2611.24892 (one day old). Every vendor claims prediction; none publishes a correlation.
- **Simulators are too easy and mis-blame the agent.** Simulated users are kinder and more talkative than people,
  yet τ²-bench finds they also cause many failures that are scored as the agent's. Both biases exist at once.
- **A stronger model doesn't make a better simulator** (Sim2Real), so "use the best model as the user" is not a safe default.
- **Leaderboards break on version changes.** τ²-bench 2.0 is not comparable with 1.x; τ-Bench Verified changes tasks.
- **Sierra builds both the yardstick and the agents** (τ-bench authors work there); flagged, not alleged.
- **Market churn.** Snowglobe (Harvey), Galileo (Cisco), Arize (Dynatrace), Promptfoo (OpenAI), Langfuse (ClickHouse):
  standalone eval tools are being absorbed, so tool picks age fast.
- Unverified: Snowglobe pricing, Plato and HUD rounds, Mechanize–Google deal, OTel GenAI eval conventions status
  (`gen_ai.evaluation.result` exists; spec still Development per a secondary source), and the items marked above.

## Candidate experiments

Each runs on OpenRouter models through the bridge, a mocked tool layer, and a public task set (τ²-bench tasks, MIT),
so it works Scripted from recorded traces and Live with a key.

1. **Does the winner flip?** 5–6 agent models × 4–6 simulator models (and the v2.0 persona block on/off). Report
   Kendall τ between the leaderboards and whether the top pick changes. The core result; not published directly.
2. **Same-family favouritism.** Does an agent score higher when the simulator comes from the same vendor?
3. **Simulator or agent?** Hand-label a sample of failures with current simulators, as τ²-bench Table 2 did, and show
   pass^k with and without simulator-caused failures.
4. **Too-cooperative check.** Measure goal leakage and volunteered information, then add a strict persona (NCUser
   behaviours, a disclosure guard). Does that reorder agents or only lower every score?
5. **Tester-based validation.** Plant a known-worse agent (degraded prompt or missing tool) and count how often each
   simulator ranks it below the original: a cheap reliability score for any simulator.
6. **Cheapest adequate simulator.** Cost per screened conversation against rank agreement with an expensive
   reference simulator, and the variance from simulator sampling alone (agent fixed).

Built in `labs/sim-lab` (2026-11-19): 1 as Experiment 1, 2 as Experiment 2 (read from the same grid), 4 as
Experiment 3 (τ²-bench's own `verbosity: minimal` persona), 5 as Experiment 4 (τ²-bench's `llm_agent_gt`, the same
model handed the expected actions), and 6 as Experiment 5 (Haiku's row run twice; exact cost per cell from the egress
gateway). Not built: 3 (hand-labelling simulator-caused failures), left as an open question.

Out of scope for now: voice simulation (would reuse the voice lab later), and validating against production logs,
which we don't have; the tester check stands in for it.

Claims to bring in through the [claims ledger](../patterns/claim-intake.md): Nubank's r = 0.74; Hamming's "95%+"
human agreement; Cekura's "95-100% human agreement in 4 to 6 iterations"; Veris's "reproducible and seed-pinned";
Coval's "217%".
