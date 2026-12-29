import type { Track } from '@stackassay/lab-kit'
import { agentSimulationPlayers } from './players/agent-simulation'

/**
 * Research compiled 2026-11-19 (docs/research/agent-simulation.md); measured the same day in labs/sim-lab with
 * τ²-bench 2.0.0 (ADR 0031). Vendor-published numbers are flagged in benchmark metadata and prose.
 */
export const agentSimulation: Track = {
  id: 'agent-simulation',
  title: 'Agent simulation',
  tagline: 'Simulated users and mocked tools that screen an agent before customers meet it',
  asOf: '2026-11-19',
  status: 'built',
  appUrl: 'http://localhost:5182/',
  accent: '#8c5a3c',
  framing:
    'Before a support or sales agent meets customers, teams now run it against simulated ones. An LLM plays a customer with a hidden goal, the agent’s tools answer from a mock, and the conversation is scored. Vendors sell the score as a forecast of production. The published evidence says simulated users are kinder than people and that the choice of simulator moves the score by up to 15 points. This track asks what a buyer cares about, which is whether the simulator changes which agent wins and what a trustworthy screen needs.',
  findings: [
    {
      title: 'Our Stack reproduced the lab and declined to call a close race',
      body: 'The agent simulation Stack ran its own assay command on the same 40 retail tasks, with DeepSeek V4.1 Flash and GLM-5.3 Flash as agents, its default simulated users (GLM-5.3 Flash and Claude Haiku 5.5 through the API) and its known-better check. Where the lab had the same cell, the Stack scored within 5 points of it and matched it on 34 to 38 of the 40 tasks. Both agents tied under each simulated user (92.5% under GLM, 77.5% under Haiku), both simulators passed the known-better check by small margins (+2.5 and +5 points), and the Stack reported no winner and asked for a second trial. Haiku scored both agents 15 points lower than GLM did. Which simulator is right needs real users.',
    },
    {
      title: 'In this lab, every agent won under at least one simulated user, inside the noise',
      body: 'Three cheap agents (Claude Haiku 5.5, DeepSeek V4.1 Flash, GLM-5.3 Flash) met five simulated users on τ²-bench’s 40 retail tasks. Haiku topped two leaderboards, GLM two and DeepSeek one; Kendall τ between two simulators’ orders ran from −1 (reversed) to +1. Each agent’s score moved 12.5 to 17.5 points with the simulator. That is about the size of trial-to-trial noise. In τ²-bench’s own published runs, with agent and simulator fixed, scores swung up to 12.5 points between trials and 11 to 17 of the 40 tasks passed in some trials and failed in others. One simulator and one trial cannot pick between close agents.',
    },
    {
      title: 'Three of five simulated users failed a known-better check',
      body: 'GLM-5.3 Flash handed each task’s expected actions (τ²-bench’s ground-truth agent) should beat the same model without them. Haiku 5.5 on the Claude Code plan ranked it 10 points higher and GLM 7.5 points higher; DeepSeek tied them, Qwen3.8 Flash put it 5 points lower and GPT-6 Luna 7.5 lower. The plain agent already passed 72.5% to 90% of tasks, so the check had little headroom, and one trial each sits inside the noise.',
    },
    {
      title: 'An own-vendor simulator and a terse persona moved scores less than the noise',
      body: 'Each agent scored a little higher with its own vendor’s simulated user (Haiku +5 points, DeepSeek +10, GLM +2.5), all within noise. τ²-bench 2.0’s terse persona did not lower scores (DeepSeek 80% both ways, GLM 72.5% to 77.5%) and did not make conversations consistently shorter. The persona prompt did not make the simulators talk like people.',
    },
    {
      title: 'The same model through a different access path scored 10 points apart',
      body: 'With Haiku 5.5 as the simulated user, the GLM agent passed 82.5% through the API and 72.5% through the Claude Code plan; the two agreed on 30 of 40 tasks, and the plan path took more user turns (8.4 against 7.7). The plan route sends earlier turns as one transcript prompt and has no temperature setting. The access path is part of the simulator and belongs in the report.',
    },
    {
      title: 'A screened conversation cost 0.64¢',
      body: '920 conversations and 16,827 model calls cost $5.85 on OpenRouter, exact from the gateway’s records, with no infrastructure errors and 31 minutes of wall time on four parallel workers. The simulator’s side cost 0.04¢ to 0.17¢ a conversation. At these prices a second simulator and repeated trials cost far less than a wrong agent choice.',
    },
    {
      title: 'Simulated users are an easy mode',
      body: 'Across 165 τ-bench tasks, agents succeeded 63.6% of the time with 451 real people and up to 77.8% with LLM simulators, which the authors call “excessively cooperative” (Sim2Real, March 2026). Simulated users ask twice as many questions and are twice as polite as people (Lost in Simulation, January 2026). A stronger model was not a more faithful user. GPT-5 scored below DeepSeek-V3.1.',
    },
    {
      title: 'Only two studies tie a simulator to production, one co-written by the simulator’s maker',
      body: 'Nubank screened customer-service agents with Guardrails AI’s Snowglobe. Versions ranked in simulation tracked production at Pearson r = 0.74, against −0.09 for a naive simulator, but over two agents at one company with the simulator vendor as co-author. A November 2026 study found rank agreement with real users of 0.44 to 0.67 across simulators. No simulation vendor publishes a correlation with production.',
    },
  ],
  layers: [
    { name: 'Agreement with production', eg: 'Nubank r = 0.74 (two agents); no vendor publishes one', maturity: 'frontier' },
    { name: 'Simulator fidelity checks', eg: 'Sim2Real User-Sim Index, tester checks with a known-better agent', maturity: 'frontier', experiment: 'Experiment 4' },
    { name: 'Personas and difficult users', eg: 'τ²-bench 2.0 persona block, NCUser non-collaborative behaviours', maturity: 'emerging', experiment: 'Experiment 3' },
    { name: 'Choice of simulator model', eg: 'GPT-4.1 (τ²-bench 1.x default), any chat model', maturity: 'emerging', experiment: 'Experiment 1' },
    { name: 'Voice simulation', eg: 'τ-Voice, Coval, Cekura, Hamming, ADK llm_audio', maturity: 'emerging' },
    { name: 'Mocked tools and stateful sandboxes', eg: 'τ²-bench domain databases, Snowglobe tool-boundary mocks, Veris, Collinear', maturity: 'converging' },
    { name: 'Outcome scoring', eg: 'Database end state plus required actions; pass^k', maturity: 'converging', experiment: 'Experiment 5' },
  ],
  choices: [
    {
      title: 'Who plays the customer',
      items: [
        { key: 'prompted', name: 'A prompted general model', what: 'A chat model with the task’s hidden instructions and a persona', who: 'τ²-bench, Google ADK, LangSmith, DeepEval', strengths: 'Cheap, any domain, no data needed', costs: 'Too cooperative; the model choice moves scores' },
        { key: 'trained', name: 'A model trained to act like users', what: 'Fine-tuned on real conversations (UserLM, HumanLM, MIMESIS)', who: 'Research groups', strengths: 'Closer phrasing to people', costs: 'Weaker at following the task; scored below the human baseline in Sim2Real' },
        { key: 'from-logs', name: 'Personas built from your logs', what: 'Scenarios and personas derived from real conversations', who: 'Nubank with Snowglobe, CUE, Cekura (from live calls)', strengths: 'The only route with production evidence', costs: 'Needs logs, privacy work and schema matching' },
      ],
    },
    {
      title: 'What answers the agent’s tools',
      items: [
        { key: 'db', name: 'A stateful mock database', what: 'A domain database reset per run, scored by end state', who: 'τ²-bench', strengths: 'Deterministic scoring without a judge', costs: 'Someone has to build the domain' },
        { key: 'boundary', name: 'Mocks at the tool boundary', what: 'Synthetic responses shaped like production tool output', who: 'Nubank with Snowglobe, Vapi and Retell tool mocks', strengths: 'Tests the real agent unchanged', costs: 'Side effects, latency and persistent state go untested' },
        { key: 'twin', name: 'A copy of your systems', what: 'Stateful sandboxes of CRM, ticketing and data', who: 'Veris, Collinear, Toloka', strengths: 'Realistic failures', costs: 'Sales-led and costly; no public evidence' },
      ],
    },
  ],
  comparison: agentSimulationPlayers,
  players: [
    { name: 'τ²-bench', who: 'Sierra', category: 'Benchmark and harness', url: 'https://github.com/sierra-research/tau2-bench', note: 'The shared yardstick, with hidden-goal users, stateful domains, pass^k; 2.0 (19 Oct 2026) adds personas, six languages and voice.' },
    { name: 'Google ADK user simulator', who: 'Google', category: 'Open-source framework', url: 'https://adk.dev/evaluate/user-sim', note: 'Goal-driven personas, generated scenarios, a spoken user mode.' },
    { name: 'Snowglobe', who: 'Guardrails AI (Harvey)', category: 'Commercial simulator', url: 'https://guardrailsai.com/snowglobe', note: 'Used in Nubank’s production study; Harvey bought Guardrails AI on 9 Sep 2026.' },
    { name: 'Coval', who: 'Coval', category: 'Voice and chat simulation', url: 'https://coval.ai', note: '$28M Series A in June 2026; from $100 a month.' },
    { name: 'Cekura', who: 'Cekura', category: 'Voice and chat QA', url: 'https://cekura.ai', note: '$0.25 per test minute; publishes its own benchmark of voice platforms.' },
    { name: 'Strands Evals and AgentCore', who: 'AWS', category: 'Open-source and managed', url: 'https://strandsagents.com/docs/user-guide/evals-sdk/simulators/user_simulation', note: 'ActorSimulator; AgentCore user simulation in preview.' },
    { name: 'Hamming', who: 'Hamming', category: 'Voice QA', url: 'https://hamming.ai', note: 'Claims “95%+” agreement with human evaluators.' },
    { name: 'Okareo', who: 'Okareo', category: 'Chat and voice simulation', url: 'https://okareo.com', note: 'Simulated users from $199 a month for 125 simulations.' },
    { name: 'IntellAgent', who: 'Plurai', category: 'Research simulator', url: 'https://github.com/plurai-ai/intellagent', note: 'Policy graph to events to simulated users; one release.' },
    { name: 'Veris AI', who: 'Veris', category: 'Enterprise sandboxes', url: 'https://veris.ai', note: 'Simulated copies of systems, data and users; “reproducible and seed-pinned” (vendor).' },
  ],
  benchmarks: [
    {
      title: 'Agent success with real people and with LLM simulators',
      source: 'Mind the Sim2Real Gap, Zhou, Neubig, Sap et al. (independent), March 2026',
      sourceUrl: 'https://arxiv.org/html/2603.11245v2',
      vendor: false,
      note: '165 τ-bench tasks; 451 people and 31 simulators.',
      metrics: [{ key: 'succ', label: 'Agent success', unit: '%', better: 'higher' }],
      rows: [
        { label: 'Real people', values: { succ: 63.6 } },
        { label: 'Most generous LLM simulator', values: { succ: 77.8 } },
      ],
    },
    {
      title: 'Simulator agreement with real users',
      source: 'Sim2Real (independent), March 2026',
      sourceUrl: 'https://arxiv.org/html/2603.11245v2',
      vendor: false,
      note: 'User-Sim Index; the ceiling is agreement between human annotators.',
      metrics: [{ key: 'usi', label: 'User-Sim Index', better: 'higher' }],
      rows: [
        { label: 'Human–human agreement', values: { usi: 92.7 } },
        { label: 'DeepSeek-V3.1 (best)', values: { usi: 76.0 } },
        { label: 'GPT-5.1', values: { usi: 73.5 } },
        { label: 'GPT-5', values: { usi: 72.4 } },
      ],
    },
    {
      title: 'Simulator errors in τ²-bench’s own traces',
      source: 'τ²-bench paper, Table 2 (Sierra, the benchmark’s maker), June 2025',
      sourceUrl: 'https://arxiv.org/html/2506.07982',
      vendor: false,
      note: 'Hand audit of GPT-4.1 simulator traces. These failures count against the agent.',
      metrics: [{ key: 'err', label: 'Traces with a simulator error', unit: '%', better: 'lower' }],
      rows: [
        { label: 'Airline', values: { err: 47 } },
        { label: 'Retail', values: { err: 40 } },
        { label: 'Telecom', values: { err: 16 } },
      ],
    },
    {
      title: 'Simulation realism, as scored by one vendor',
      source: 'Testing the Testers (authors from Evalion, a vendor in the comparison), 2025–26',
      sourceUrl: 'https://arxiv.org/abs/2511.04133',
      vendor: true,
      metrics: [{ key: 'real', label: 'Realism score', better: 'higher' }],
      rows: [
        { label: 'Evalion', values: { real: 61.0 } },
        { label: 'Coval', values: { real: 48.9 } },
        { label: 'Cekura', values: { real: 43.0 } },
      ],
    },
  ],
  timeline: [
    { date: '2024-02', label: 'Balog and Zhai’s AAAI tutorial says simulators need to rank systems, not mirror people' },
    { date: '2024-06', label: 'τ-bench brings simulated customers, tool databases and pass^k' },
    { date: '2025-06', label: 'τ²-bench adds dual control, users with tools of their own' },
    { date: '2025-08-14', label: 'Snowglobe launches' },
    { date: '2025-11', label: 'Google ADK ships a user simulator' },
    { date: '2026-01', label: 'Lost in Simulation finds simulated users mis-blame agents' },
    { date: '2026-03', label: 'Sim2Real runs 451 people against 31 simulators' },
    { date: '2026-06-24', label: 'Coval raises a $28M Series A' },
    { date: '2026-09-09', label: 'Harvey acquires Guardrails AI, Snowglobe’s maker' },
    { date: '2026-10-19', label: 'τ²-bench 2.0 adds personas, six languages, voice; not comparable with 1.x' },
    { date: '2026-11-05', label: 'At Nubank, simulation tracks production at r = 0.74 over two agents' },
    { date: '2026-11-19', label: 'This lab runs five simulated users against three agents on τ²-bench retail' },
  ],
  sources: [
    { id: 'tau2', title: 'τ²-bench', who: 'Sierra', url: 'https://github.com/sierra-research/tau2-bench', kind: 'benchmark', takeaway: 'Hidden-goal simulated users, stateful domains and end-state scoring; 2.0 released 19 Oct 2026.' },
    { id: 'nubank', title: 'Screen Before You Serve', who: 'Nubank and Guardrails AI', url: 'https://arxiv.org/html/2609.30137v2', kind: 'research', takeaway: 'Simulation-screened agents; r = 0.74 with production over two agents.' },
    { id: 'sim2real', title: 'Mind the Sim2Real Gap in User Simulation for Agentic Tasks', who: 'Zhou, Neubig, Sap et al.', url: 'https://arxiv.org/html/2603.11245v2', kind: 'research', takeaway: 'Simulators inflate success (77.8% against 63.6% with people).' },
    { id: 'lost', title: 'Lost in Simulation', who: 'Seshadri et al.', url: 'https://arxiv.org/html/2601.17087v2', kind: 'research', takeaway: 'Simulated users are chattier, politer and blame agents twice as often.' },
    { id: 'userproxy', title: 'UserProxyBench', who: 'Jain and Sandhu', url: 'https://arxiv.org/abs/2609.38043v1', kind: 'research', takeaway: 'Swapping only the simulator moved mean reward 15.2 points.' },
    { id: 'eval-sims', title: 'On Evaluating User Simulators for Interactive Agents', who: 'Zhou, Angelopoulos, Chiang, Stoica et al.', url: 'https://arxiv.org/html/2611.24892', kind: 'research', takeaway: 'Rank agreement with real users of 0.44 to 0.67 across simulators.' },
    { id: 'rufus', title: 'Can LLM agents simulate customers to evaluate shopping assistants?', who: 'Sun et al.', url: 'https://arxiv.org/html/2509.21501v1', kind: 'research', takeaway: 'Twins match buy-or-not (F1 0.9) but rarely the product (about 2%).' },
    { id: 'usersim', title: 'User Simulation for Evaluating Interactive Systems', who: 'Balog and Zhai (AAAI 2024 tutorial)', url: 'https://usersim.ai/files/aaai2024-tutorial.pdf', kind: 'docs', takeaway: 'Simulators must rank systems correctly; tester checks with a known-better system.' },
    { id: 'lyzr', title: 'Best tools for AI agent simulation and testing', who: 'Lyzr (vendor)', url: 'https://www.lyzr.ai/blog/best-tools-for-ai-agent-simulation-and-testing/', kind: 'post', takeaway: 'A landscape list of nine tools, ranked by the publisher.' },
    { id: 'toloka', title: 'Why simulated environments are the new frontier', who: 'Toloka (vendor)', url: 'https://toloka.ai/blog/agent-evaluation-why-simulated-environments-are-the-new-frontier-for-data/', kind: 'post', takeaway: 'Environment quality bounds agent quality; digital twins of companies.' },
  ],
  capabilities: [
    { name: 'Simulated users with hidden goals', maturity: 'converging', evidence: 'τ²-bench, ADK, Strands, LangSmith, DeepEval and every commercial tool ship one.' },
    { name: 'Outcome scoring without a judge', maturity: 'converging', evidence: 'τ²-bench scores database end state and required actions; vendors mostly use LLM judges.' },
    { name: 'Personas and difficult users', maturity: 'emerging', evidence: 'τ²-bench 2.0 persona block, NCUser; measured here in Experiment 3.' },
    { name: 'Choosing a simulator that ranks agents correctly', maturity: 'frontier', evidence: 'Swapping simulators moves scores up to 15 points; here every agent topped at least one simulator and 3 of 5 failed a known-better check (Experiments 1 and 4).' },
    { name: 'Predicting production from simulation', maturity: 'frontier', evidence: 'One company’s two agents (r = 0.74); no vendor publishes a correlation.' },
  ],
  stack: [
    { dimension: 'runtime', layer: 'Simulation harness', pick: 'τ²-bench 2.0 (MIT) or a harness with the same shape, meaning a hidden-goal user, stateful tools and end-state scoring', why: 'The only open harness every paper reports against; ran here with one config line changed, to route its assertion judge.', confidence: 'medium' },
    { dimension: 'contract', layer: 'Task format', pick: 'Tasks as a hidden user goal plus the expected end state and actions', why: 'End-state scoring needs no judge, so a simulator change cannot hide in judge drift.', confidence: 'medium' },
    { dimension: 'execution', layer: 'Where it runs', pick: 'One locked-down container per batch, model calls through a gateway that holds the key and logs every call', why: 'Exact cost per cell, and the harness never holds a credential.', confidence: 'high' },
    { dimension: 'protocol', layer: 'Model access', pick: 'Any OpenAI-compatible endpoint through LiteLLM, so agent and simulator models can be swapped freely', why: 'Swapping the simulator is the main experiment a buyer needs to run.', confidence: 'high' },
    { dimension: 'safety', layer: 'Trusting the score', pick: 'Never pick an agent from one simulator or one trial; check the simulator ranks a known-better agent first', why: 'Here every agent won under some simulator, 3 of 5 simulators failed the known-better check, and published trials of one agent swing 12.5 points.', confidence: 'medium' },
    { dimension: 'model', layer: 'Simulator model', pick: 'GLM-5.3 Flash as the everyday simulator, plus a second vendor’s simulator and repeated trials before any decision', why: 'Only GLM and Haiku on the plan ranked the known-better agent first, and they agreed on the agents’ order (τ = 0.82); GLM’s side cost 0.04¢ a conversation. One check on 40 tasks.', confidence: 'low' },
    { dimension: 'differentiator', layer: 'Differentiator', pick: 'Report agreement between simulators and a tester check with every simulation score', why: 'No vendor publishes either.', confidence: 'bet' },
  ],
  risks: [
    'There are no real users. The lab measures simulators against each other and a known-better agent, and never against people.',
    'One domain (retail) and 40 tasks, so a 12.5-point difference between two cells is within noise.',
    'One trial per cell. The noise estimate comes from τ²-bench’s published runs with GPT-4.1 as the user, and none of it from these simulators.',
    'The known-better check had little headroom, since the plain GLM agent already passed 72.5% to 90%.',
    'Haiku as the simulated user mostly ran through the Claude Code plan, which scored differently from the API (Experiment 5); those cells are not API results.',
    'All five simulators are small, cheap models; GPT-4.1, τ²-bench’s 1.x default user, was not run.',
  ],
  openQuestions: [
    'Which simulator ranks agents closest to real customers? Only a study with real users can say.',
    'How many simulator-caused failures are counted as agent failures with current models (τ²-bench’s audit used GPT-4.1)?',
    'Does a known-better check with more headroom (a weaker agent, harder tasks) separate simulators more clearly?',
    'How many trials does a simulator’s leaderboard need before agents 5 points apart stop swapping places?',
  ],
  experiments: [
    { id: 'winner-flip', title: 'Does the winner flip?', kicker: 'Experiment 1, Simulator choice', question: 'With the same agents, tasks and scoring, does swapping the simulated user change which agent wins?', status: 'built' },
    { id: 'same-family', title: 'Same-vendor simulators', kicker: 'Experiment 2, Bias', question: 'Does an agent score higher when the simulated user comes from its own vendor?', status: 'built' },
    { id: 'terse-user', title: 'A terse user', kicker: 'Experiment 3, Persona', question: 'When the simulated user says less, do all agents drop together, or does the order change?', status: 'built' },
    { id: 'known-better', title: 'A known-better agent', kicker: 'Experiment 4, Validation', question: 'Does every simulated user rank an agent given the expected actions above the same agent without them?', status: 'built' },
    { id: 'noise-cost', title: 'Noise and cost', kicker: 'Experiment 5, Reliability', question: 'How much does a score move between identical trials, does the access path to the simulator matter, and what does a screened conversation cost?', status: 'built' },
    { id: 'stack-arm', title: 'Our Stack as an arm', kicker: 'Experiment 6, Independence', question: 'Run on the same 40 tasks, does the Stack we built reproduce this lab’s scores, and does its verdict refuse to call a winner between two close agents?', status: 'built' },
  ],
}
