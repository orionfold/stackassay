import type { Explainer } from './types'

/**
 * Experiments 1 and 2 of the agents lab: fold or split on Anthropic's single-agent-loop-kit support desk, then the
 * tool-count test. Per-task numbers are computed from the traces the same way labs/agents-lab/src/lib/summary.ts does.
 */
export const agentsExplainer: Explainer = {
  trackId: 'agents-and-bots',
  scene: {
    title: 'One loop or many agents',
    summary: 'Why the recommended agent is one loop with skills and every tool in the request: on the vendor\'s own kit it was faster and cheaper, and Haiku 5.5 showed no tool-count cliff up to 120 tools.',
    entities: [
      { id: 'user', kind: 'user', label: 'Customer', col: 0, row: 1 },
      { id: 'router', kind: 'agent', label: 'Router', col: 2, row: 1 },
      { id: 'orders', kind: 'agent', label: 'Orders subagent', col: 3, row: 0 },
      { id: 'shipping', kind: 'agent', label: 'Shipping subagent', col: 3, row: 1 },
      { id: 'returns', kind: 'agent', label: 'Returns subagent', col: 3, row: 2 },
      { id: 'otools', kind: 'tool', label: 'Order tools', col: 5, row: 0 },
      { id: 'stools', kind: 'tool', label: 'Shipping tools', col: 5, row: 1 },
      { id: 'rtools', kind: 'tool', label: 'Returns tools', col: 5, row: 2 },
      { id: 'loop', kind: 'agent', label: 'One loop + skills', col: 2, row: 3 },
      { id: 'search', kind: 'gate', label: 'Tool search (top 5)', col: 4, row: 3 },
      { id: 'graders', kind: 'judge', label: 'Kit graders', col: 0, row: 3 },
    ],
    links: [
      { from: 'user', to: 'router' },
      { from: 'router', to: 'orders' },
      { from: 'router', to: 'shipping' },
      { from: 'router', to: 'returns' },
      { from: 'orders', to: 'otools' },
      { from: 'shipping', to: 'stools' },
      { from: 'returns', to: 'rtools' },
      { from: 'user', to: 'loop' },
      { from: 'loop', to: 'otools' },
      { from: 'loop', to: 'stools' },
      { from: 'loop', to: 'rtools' },
      { from: 'loop', to: 'search' },
      { from: 'search', to: 'otools' },
      { from: 'search', to: 'stools' },
      { from: 'search', to: 'rtools' },
      { from: 'graders', to: 'user', label: 'grades answers' },
    ],
    metrics: [
      { key: 'passed', label: 'Tasks passed (of 57)' },
      { key: 'latency', label: 'Median time per task', unit: 's' },
      { key: 'cost', label: 'Cost per task', unit: 'USD' },
      { key: 'toolpick', label: 'Right tool at 120 tools', unit: '%' },
    ],
    steps: [
      {
        title: 'A support desk built as a router and six subagents',
        chapter: 'setup',
        body: 'Anthropic\'s single-agent-loop-kit ships the same support desk two ways. One is a router in front of six specialist subagents (orders, shipping, returns, account, claims, diagnostics). The lab ran its 19 graded tasks 3 times each on Claude Haiku 5.5, in a locked-down sandbox, with the kit\'s graders unchanged.',
        state: { router: { status: 'busy', badge: 'routes each request' }, loop: { status: 'closed' }, search: { status: 'closed' } },
        flows: [
          { path: ['user', 'router', 'orders', 'otools'], kind: 'request', label: 'where is my order?' },
        ],
      },
      {
        title: 'Every hand-off is another model call',
        chapter: 'problem',
        body: 'A question that touches orders and shipping goes router, subagent, back to the router, then the next subagent. The split desk averaged 6.0 model calls per task. It passed 51 of 57 runs, at a median 8.0 s and $0.0023 per task.',
        state: { router: { status: 'busy', badge: '6.0 calls per task' }, orders: { status: 'busy' }, shipping: { status: 'busy' }, loop: { status: 'closed' }, search: { status: 'closed' } },
        flows: [
          { path: ['user', 'router', 'orders', 'otools'], kind: 'request', label: 'order status' },
          { path: ['router', 'shipping', 'stools'], kind: 'request', label: 'tracking' },
          { path: ['shipping', 'router', 'user'], kind: 'response', label: 'combined answer' },
        ],
        metrics: { passed: 51, latency: 8.0, cost: 0.0023 },
      },
      {
        title: 'Fold the subagents into one loop with skills',
        chapter: 'technique',
        body: 'The kit\'s folded desk puts one main loop in front of the same tools. It kept two helpers (claims, diagnostics) that ran in 12 of 57 runs. It averaged 3.0 model calls and passed 53 of 57, at a median 2.9 s and $0.0015 per task.',
        state: { router: { status: 'closed' }, orders: { status: 'closed' }, shipping: { status: 'closed' }, returns: { status: 'closed' }, loop: { status: 'busy', badge: '3.0 calls per task' }, search: { status: 'closed' } },
        flows: [
          { path: ['user', 'loop', 'otools'], kind: 'request', label: 'order status' },
          { path: ['loop', 'stools'], kind: 'request', label: 'tracking' },
          { path: ['loop', 'user'], kind: 'response', label: 'one answer' },
        ],
        metrics: { passed: 53, latency: 2.9, cost: 0.0015 },
      },
      {
        title: 'Quality is a tie, not a win',
        chapter: 'tradeoff',
        body: 'Two passes is within noise, and the gap moved both ways by task. The folded loop did better on t01 and t19 but passed t05 only 1 of 3 times, against 3 of 3 for the split desk: it skipped the 30-day return-window check. Both mostly missed the conditional return in t11. Cost and speed are the win.',
        state: { router: { status: 'closed' }, loop: { status: 'busy', badge: 't05: 1 of 3' }, returns: { status: 'closed', badge: 't05: 3 of 3' }, graders: { badge: 'kit graders, unchanged' }, search: { status: 'closed' } },
        flows: [
          { path: ['loop', 'rtools'], kind: 'fail', label: 'skipped window check' },
          { path: ['graders', 'user'], kind: 'response', label: '53 vs 51 of 57' },
        ],
        metrics: { passed: 53, latency: 2.9, cost: 0.0015 },
      },
      {
        title: 'Does one loop choke on too many tools?',
        chapter: 'problem',
        body: 'The usual worry is that accuracy falls past 30 to 50 tools. The lab gave Haiku 5.5 60 labelled requests with near-neighbour distractor tools at 10, 30, 60 and 120 tools, 2 runs each. With every tool in the request it picked the right tool and arguments every time, in about 0.8 s. Input grew from 1.4k to 11.7k tokens.',
        state: { router: { status: 'closed' }, loop: { status: 'busy', badge: '120 tools: 11.7k tokens' }, search: { status: 'closed' }, otools: { fill: 1 }, stools: { fill: 1 }, rtools: { fill: 1 } },
        flows: [
          { path: ['user', 'loop', 'rtools'], kind: 'request', label: 'all 120 tools sent' },
          { path: ['loop', 'user'], kind: 'response', label: 'right tool' },
        ],
        metrics: { toolpick: 100 },
      },
      {
        title: 'Tool search saves tokens, not mistakes',
        chapter: 'tradeoff',
        body: 'With tool search and deferred loading, the loop sends about 1.7k input tokens at every size. But accuracy fell to 93.3% at 120 tools, every miss was a retrieval miss, and each call took about 1.5 s. Search is a cost tool: use it when input tokens dominate cost, and measure its recall.',
        state: { router: { status: 'closed' }, loop: { status: 'busy', badge: '1.7k tokens' }, search: { status: 'open', badge: 'top 5 of 120' }, otools: { fill: 0.04 }, stools: { fill: 0.04 }, rtools: { fill: 0.04 } },
        flows: [
          { path: ['user', 'loop', 'search', 'stools'], kind: 'request', label: 'top 5 tools' },
          { path: ['search', 'rtools'], kind: 'fail', label: 'retrieval miss' },
        ],
        metrics: { toolpick: 93.3 },
      },
      {
        title: 'Recap: start with one loop, all tools in',
        chapter: 'recap',
        body: 'On the vendor\'s own kit, folding cost about a third less and answered almost three times faster, with quality a tie. Haiku 5.5 showed no tool-count cliff up to 120 tools. Start with one loop and skills, send every tool, and add subagents or tool search only where you have measured a need.',
        state: { router: { status: 'closed' }, orders: { status: 'closed' }, shipping: { status: 'closed' }, returns: { status: 'closed' }, loop: { status: 'up', badge: 'Haiku 5.5, one loop' }, search: { status: 'closed', badge: 'only if tokens matter' } },
        flows: [
          { path: ['user', 'loop', 'otools'], kind: 'request' },
          { path: ['loop', 'user'], kind: 'response' },
        ],
        metrics: { passed: 53, latency: 2.9, cost: 0.0015, toolpick: 100 },
      },
    ],
  },
  sources: [
    { claim: 'single-agent-loop-kit support desk (commit c437962), 19 graded tasks × 3 reps, Haiku 5.5, run in the harness lab\'s sandbox, kit graders unchanged', from: 'docs/decisions/0010-agents-and-bots-recommended-stack.md' },
    { claim: 'Router + six subagents: 51/57, median 8.0 s, 6.0 model calls, $0.0023 per task; folded loop: 53/57, median 2.9 s, 3.0 calls, $0.0015 per task', from: 'docs/decisions/0010-agents-and-bots-recommended-stack.md' },
    { claim: 'The six subagents (orders, shipping, returns, account, claims, diagnostics); the folded arm still called claims and diagnostics in 12 of 57 runs; t05 folded 1/3 vs 3/3 split, failing the /30-day|window/ check; t01 3/3 vs 1/3; t19 3/3 vs 2/3; t11 1/3 vs 0/3', from: 'labs/agents-lab/src/traces/fold.json' },
    { claim: 'Folded better on t01 and t19, worse on t05 where it skipped the return-window check; both missed the conditional return in t11 most of the time; folding cost a third less and answered almost three times faster, quality a tie', from: 'docs/decisions/0010-agents-and-bots-recommended-stack.md' },
    { claim: 'Tool count: 60 labelled requests with near-neighbour distractors at 10, 30, 60, 120 tools, 2 runs; all tools 100% at every size, ≈0.8 s, 1.4k to 11.7k input tokens; tool search 93.3% at 120 tools, all misses retrieval misses, ≈1.5 s, ≈1.7k tokens', from: 'docs/decisions/0010-agents-and-bots-recommended-stack.md' },
    { claim: 'Per-cell tool results (120 runs per cell): all-tools mean input 11,734 tokens at 120 tools; search 1,715 tokens and 93.3% at 120 tools', from: 'labs/agents-lab/src/traces/tools.json' },
    { claim: 'The claim under test: accuracy falls past roughly 30 to 50 tool definitions (claims ledger fold-tool-cliff)', from: 'docs/research/agents-and-bots.md' },
    { claim: 'Execution pick: one loop with skills; all tools in the request up to at least 120; tool search only when input tokens matter; subagents only where measured', from: 'packages/tracks/src/agents-and-bots.ts' },
  ],
}
