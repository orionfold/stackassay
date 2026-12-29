import type { Explainer } from './types'

/**
 * The simulation lab's main result: three cheap agents under five simulated users on τ²-bench 2.0.0 retail, read
 * against τ²-bench's published four-trial runs, plus the known-better check and the access path. Numbers are computed
 * from the traces by labs/sim-lab/src/lib/analysis.ts and summarised in ADR 0031.
 */
export const agentSimulationExplainer: Explainer = {
  trackId: 'agent-simulation',
  scene: {
    title: 'Can a simulated customer pick your agent?',
    summary: 'Why the recommended screen uses two simulators, repeated trials and a known-better check: on 40 retail tasks every agent won under some simulated user, inside the noise.',
    entities: [
      { id: 'task', kind: 'page', label: 'Task: hidden goal', col: 0, row: 0 },
      { id: 'sim', kind: 'user', label: 'Simulated user', col: 1, row: 2 },
      { id: 'agent', kind: 'agent', label: 'Support agent', col: 3, row: 1 },
      { id: 'gt', kind: 'agent', label: 'Known-better agent', col: 3, row: 3 },
      { id: 'tools', kind: 'tool', label: 'Store tools', col: 4, row: 1 },
      { id: 'db', kind: 'database', label: 'Mock order database', col: 5, row: 1 },
      { id: 'check', kind: 'judge', label: 'End-state check', col: 5, row: 3 },
    ],
    links: [
      { from: 'task', to: 'sim', label: 'hidden goal' },
      { from: 'sim', to: 'agent', label: 'conversation' },
      { from: 'sim', to: 'gt' },
      { from: 'agent', to: 'tools' },
      { from: 'gt', to: 'tools' },
      { from: 'tools', to: 'db' },
      { from: 'db', to: 'check', label: 'end state' },
    ],
    metrics: [
      { key: 'pass', label: 'Pass rate', unit: '%' },
      { key: 'cost', label: 'Cost per conversation', unit: '¢' },
    ],
    steps: [
      {
        title: 'A simulated customer with a hidden goal',
        chapter: 'setup',
        body: 'τ²-bench hands an LLM a retail customer’s hidden instructions, such as returning an item or changing an address. It chats with the support agent, which holds the store policy and tools over a mock order database. The run is scored by the database’s end state and the required actions, not by a judge. Each batch runs in a locked-down container on 40 retail test tasks.',
        state: { check: { badge: 'no LLM judge' } },
        flows: [
          { path: ['task', 'sim', 'agent'], kind: 'request', label: 'chat' },
          { path: ['agent', 'tools', 'db'], kind: 'write', label: 'refund, exchange' },
          { path: ['db', 'check'], kind: 'response', label: 'end state' },
        ],
      },
      {
        title: 'Simulated users are kinder than people',
        chapter: 'problem',
        body: 'On 165 τ-bench tasks, agents passed 63.6% of the time with 451 real people and up to 77.8% with LLM simulators. Swapping only the simulator moved mean reward by 15.2 points in another study. Teams still pick agents by one simulator’s score. Does the choice of simulator change which agent wins?',
        state: { sim: { status: 'busy', badge: 'too cooperative' } },
        flows: [{ path: ['sim', 'agent'], kind: 'request', label: 'easy mode' }],
        metrics: { pass: '63.6 vs 77.8' },
      },
      {
        title: 'Three agents, five simulated users',
        chapter: 'technique',
        body: 'Claude Haiku 5.5, DeepSeek V4.1 Flash and GLM-5.3 Flash each met five simulated users: Haiku 5.5 on the Claude Code plan, GPT-6 Luna, DeepSeek, Qwen3.8 Flash and GLM. Same 40 tasks, same scoring, one trial per pair, all small and cheap models from five vendors.',
        state: { sim: { status: 'busy', badge: '5 simulators' }, agent: { status: 'busy', badge: '3 agents' } },
        flows: [
          { path: ['sim', 'agent', 'tools', 'db'], kind: 'request' },
          { path: ['db', 'check'], kind: 'response', label: '15 cells × 40 tasks' },
        ],
      },
      {
        title: 'The winner flipped with the simulator',
        chapter: 'problem',
        body: 'Haiku topped the leaderboard under Haiku on the plan (87.5%) and under GLM (90%). GLM topped it under GPT-6 Luna (87.5%) and Qwen (90%). DeepSeek topped it under its own DeepSeek simulator (92.5%). Two simulators’ orders ranged from the same (Kendall τ = 1) to reversed (τ = −1).',
        state: { sim: { badge: 'swap the simulator' }, agent: { status: 'busy', badge: 'new winner' } },
        flows: [
          { path: ['sim', 'agent'], kind: 'request' },
          { path: ['db', 'check'], kind: 'response', label: 'order changes' },
        ],
        metrics: { pass: '87.5 to 92.5' },
      },
      {
        title: 'The swing is the size of the noise',
        chapter: 'tradeoff',
        body: 'Each agent’s score moved 12.5 to 17.5 points with the simulator. τ²-bench’s own published runs, four trials with agent and simulator fixed, swung up to 12.5 points between trials, and 11 to 17 of the 40 tasks passed in some trials and failed in others. One simulator and one trial cannot separate close agents.',
        state: { check: { status: 'half-open', badge: 'up to 12.5 pts by chance' } },
        flows: [{ path: ['db', 'check'], kind: 'fail', label: 'same agent, new result' }],
        metrics: { pass: '±12.5 pts' },
      },
      {
        title: 'A known-better agent as a check on the simulator',
        chapter: 'technique',
        body: 'GLM given each task’s expected actions should beat GLM without them. Only 2 of 5 simulators ranked it higher: Haiku on the plan by 10 points, GLM by 7.5. DeepSeek tied them; Qwen put it 5 points lower, GPT-6 Luna 7.5 lower. The plain agent already passed 72.5% to 90%, so headroom was small.',
        state: { gt: { status: 'busy', badge: 'given the answer' }, sim: { badge: '2 of 5 rank it first' } },
        flows: [
          { path: ['sim', 'gt', 'tools', 'db'], kind: 'request' },
          { path: ['db', 'check'], kind: 'response', label: '3 of 5 miss' },
        ],
      },
      {
        title: 'The access path is part of the simulator',
        chapter: 'tradeoff',
        body: 'The same Haiku 5.5 as the simulated user scored the GLM agent 82.5% through the API and 72.5% through the Claude Code plan, agreeing on 30 of 40 tasks. The plan route sends earlier turns as one transcript prompt and has no temperature setting. Report how the simulator was reached along with the score.',
        state: { sim: { status: 'busy', badge: 'API or plan' } },
        flows: [{ path: ['sim', 'agent'], kind: 'request', label: '10 pts apart' }],
        metrics: { pass: '82.5 vs 72.5' },
      },
      {
        title: 'Screening is cheap enough to do twice',
        chapter: 'solution',
        body: 'The recording ran 920 conversations and 16,827 model calls for $5.85, exact from OpenRouter’s records, with no infrastructure errors. That is 0.64¢ a conversation; the simulator’s side cost 0.04¢ to 0.17¢. A second simulator and repeated trials cost little next to a wrong pick.',
        state: { check: { status: 'up', badge: '920 conversations' } },
        flows: [{ path: ['sim', 'agent', 'tools', 'db'], kind: 'request' }],
        metrics: { cost: 0.64 },
      },
      {
        title: 'Recap: two simulators, repeated trials, a tester check',
        chapter: 'recap',
        body: 'Score agents by end state, not a judge. Use a cheap simulator that passes the known-better check (here GLM-5.3 Flash), add a second vendor’s simulator, repeat trials, and only call a winner when it wins under both by more than the noise. Record the simulator, its access path and its tester result with every score.',
        state: { sim: { status: 'up', badge: 'two vendors' }, gt: { status: 'up', badge: 'tester check' }, check: { status: 'up', badge: 'end state' } },
        flows: [
          { path: ['sim', 'agent', 'tools', 'db'], kind: 'request' },
          { path: ['db', 'check'], kind: 'response' },
        ],
        metrics: { cost: 0.64 },
      },
    ],
  },
  sources: [
    { claim: 'τ²-bench 2.0.0, 40 retail test tasks, end-state and action scoring, locked-down Docker sandbox with an egress gateway', from: 'docs/decisions/0031-agent-simulation-recommended-stack.md' },
    { claim: '165 τ-bench tasks: 63.6% with 451 people, up to 77.8% with LLM simulators (Sim2Real); 15.2-point shift from swapping the simulator (UserProxyBench)', from: 'docs/research/agent-simulation.md' },
    { claim: 'Three agents × five simulated users, one trial; leaderboards (Haiku 87.5% under plan Haiku, 90% under GLM; GLM 87.5% under Luna, 90% under Qwen; DeepSeek 92.5% under DeepSeek); Kendall τ from −1 to 1; per-agent spread 12.5–17.5 points', from: 'labs/sim-lab/src/traces/recording.json' },
    { claim: 'Published four-trial runs (GPT-4.1 as user): trial range up to 12.5 points (GPT-4.1 mini 65–77.5%), 11 to 17 of 40 tasks mixed', from: 'labs/sim-lab/src/traces/public.json' },
    { claim: 'Known-better check on GLM-5.3 Flash: plan Haiku +10, GLM +7.5, DeepSeek 0, Qwen −5, Luna −7.5; plain agent 72.5–90%', from: 'labs/sim-lab/src/traces/recording.json' },
    { claim: 'Access path: Haiku 5.5 user via API 82.5%, via the Claude Code plan 72.5%, agree on 30 of 40 tasks', from: 'labs/sim-lab/src/traces/recording.json' },
    { claim: '920 conversations, 16,827 calls, $5.85 exact, 0.64¢ per conversation, simulator side 0.04–0.17¢', from: 'labs/sim-lab/src/traces/recording.json' },
    { claim: 'Recommended screen: end-state scoring, GLM-5.3 Flash plus a second vendor’s simulator, repeated trials, tester check', from: 'packages/tracks/src/agent-simulation.ts' },
  ],
}
