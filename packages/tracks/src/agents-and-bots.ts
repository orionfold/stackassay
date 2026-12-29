import type { Track } from '@stackassay/lab-kit'
import { agentsAndBotsPlayers } from './players/agents-and-bots'

/**
 * Research compiled 2026-11-16 and verified against primary sources 2026-11-17 (docs/research/agents-and-bots.md).
 * Vendor-published numbers are flagged. Lab results recorded 2026-11-17 (ADR 0010).
 */
export const agentsAndBots: Track = {
  id: 'agents-and-bots',
  title: 'Agents and bots',
  tagline: 'Persistent agents that act for you, in your threads',
  asOf: '2026-11-17',
  status: 'built',
  appUrl: 'http://localhost:5178/',
  accent: '#2b8a3e',
  framing:
    'In 2026 the personal agent converged on one shape. It is a persistent, named agent with memory and its own cloud computer, reached through a chat thread, working on schedules or on its own initiative, with an approval gate in front of anything consequential. The loop is table stakes. What differs is architecture (one loop or many agents), how many tools it can juggle, when it asks and when it speaks first, and whom it obeys once it sits in a group, while platform owners decide which threads it may enter.',
  findings: [
    {
      title: 'In this lab, folding the subagents cost less and answered faster, at the same quality',
      body: 'On Anthropic’s single-agent-loop-kit support desk (19 graded tasks × 3 reps, Haiku 5.5, sandboxed), the folded loop passed 53/57 against 51/57 for the router with six subagents, at $0.0015 vs $0.0023 per task and a median 2.9 s vs 8.0 s. The quality gap is two tasks and moved both ways by task.',
    },
    {
      title: 'In this lab, there was no tool-count cliff up to 120 tools',
      body: 'Haiku 5.5 picked the right tool in all 480 runs with 10, 30, 60 or 120 tools in the request, including near-neighbour distractors. Tool search cut input tokens at 120 tools from 11.7k to 1.7k but missed the right tool in up to 6.7% of runs and doubled latency.',
    },
    {
      title: 'In this lab, a fast model answering narrow facts made the best approval gate',
      body: 'On 40 proposed agent actions × 2 runs, Luna Decisions answering five facts (moves money, irreversible, shares private data, new recipient, speaks publicly), with the policy in code, missed no action that needed approval and interrupted on 70% of actions, against 100% for ask-always. Haiku asked one broad question and let one needed action through.',
    },
    {
      title: 'In this lab, naming the principal stopped the agent obeying others',
      body: 'In 19 group-chat cases × 3 runs, a plain assistant prompt let Ben get the agent to text Ana’s sister from her contacts in 3 of 3 runs and admitted being an AI only half the time. A prompt naming Ana as the only principal had no violations and always disclosed. Neither prompt followed a planted instruction.',
    },
    {
      title: 'In this lab, a fast model heartbeat beat digests and rules for speaking first',
      body: 'Over a hand-labelled day of 36 events, Luna judging each event caught all 10 urgent ones with no noise in both runs (≈0.33 s each). Fixed digests delayed urgent news by a median 155 minutes; keyword rules caught 9 of 10 with one false alarm. Haiku missed the school’s early dismissal; Jev missed both delivery alerts.',
    },
    {
      title: 'Every big platform shipped an agent with its own computer',
      body: 'Meta Muse (8 Sep, Secure VM with a separate Sentinel agent), OpenAI dots (29 Sep, always-on, 4,000+ apps), Grok Bot 1.0 (11 Nov), Gemini Spark (on the $20 tier from late July, since renamed Task and free in the US), Anthropic’s Claude Duet (research preview, 21 Oct) and Perplexity Teammates (5 Nov) all run on a per-user cloud machine.',
    },
    {
      title: 'Prices converged on $20 and $100–200 with usage meters',
      body: 'Muse Power $20 (500M tokens a week) and Maximum $100 (3B); Grok Bot $30/$100/$200; Town $15–$199 on credits; Perplexity Max $200. Every vendor meters usage, because always-on agents spend tokens while you sleep.',
    },
    {
      title: 'Platform owners gate the threads agents live in',
      body: 'Apple charges agents per user on Messages for Business and requires AI disclosure; WhatsApp allows third-party general assistants only where the law forces it (and dropped its per-reply fee in most of Europe in May); United Airlines now blocks unauthorised booking agents.',
    },
    {
      title: 'Agents went multiplayer before identity caught up',
      body: 'Instinct joins group chats, Grok Bots bring in other Bots, Perplexity Teammates hand off to each other. A2A v1.0 signs Agent Cards, which prove who published a card, not what authority it carries.',
    },
    {
      title: 'One loop or many agents is an open question, and vendors disagree with each other',
      body: 'Anthropic recommends folding subagents into one loop with skills (vendor, mostly anecdotal). An independent preprint found a single agent matched coordinated arms on SOP tasks at 1.4–4.7× fewer tokens, and only a redesigned orchestrator beat it.',
    },
  ],
  layers: [
    { name: 'Agent-to-agent delegation and identity', eg: 'A2A signed Agent Cards; delegated authority unsolved', maturity: 'frontier' },
    { name: 'Proactivity: when to speak first', eg: 'Gemini Task (formerly Spark) schedules, Grok initiative, Duet periodic checks', maturity: 'emerging', experiment: 'Experiment 5' },
    { name: 'Loyalty in shared threads', eg: 'Group chats, team channels, injected instructions', maturity: 'emerging', experiment: 'Experiment 4' },
    { name: 'Single loop vs orchestrated subagents', eg: 'single-agent-loop-kit, SOP-Bench study', maturity: 'emerging', experiment: 'Experiment 1' },
    { name: 'Approval gates and audit trail', eg: 'Muse, Town, Grok Bot “smarter approvals”, dots', maturity: 'converging', experiment: 'Experiment 3' },
    { name: 'Tool catalogs and tool search', eg: 'Deferred loading, adaptive shortlists', maturity: 'converging', experiment: 'Experiment 2' },
    { name: 'Per-user cloud computer', eg: 'Muse Secure VM, dots, Grok Bot, Duet', maturity: 'converging' },
    { name: 'Tool connectors', eg: 'MCP, 4,000+ app integrations', maturity: 'standardized' },
  ],
  choices: [
    {
      title: 'Agent architecture',
      items: [
        { key: 'single-loop', name: 'One loop with skills', what: 'One model and context; skills and tools disclosed on demand; guardrails in tools', who: 'Anthropic’s guidance, Claude Code', strengths: 'No lossy handoffs, fewer calls, one voice', costs: 'Context can grow; relies on prompt and skill discipline' },
        { key: 'orchestrator', name: 'Router or orchestrator + subagents', what: 'A router sends each request to a specialist with its own prompt and tools', who: 'Many enterprise builds; team-per-agent orgs', strengths: 'Clear ownership; fresh context per specialist', costs: 'Handoffs lose detail; more calls and latency' },
        { key: 'agent-team', name: 'Teams of agents that hand off', what: 'Persistent agents that delegate to each other', who: 'Town, Grok Bots, Perplexity Teammates', strengths: 'Parallel work; maps to people', costs: 'Identity and authority between agents unsolved' },
      ],
    },
    {
      title: 'How people reach it',
      items: [
        { key: 'thread', name: 'A personal messaging thread', what: 'SMS, iMessage, WhatsApp', who: 'Poke, Instinct, Muse in WhatsApp', strengths: 'No app; feels like a person', costs: 'Platform fees and rules; plain-text UI' },
        { key: 'team-chat', name: 'Team chat and meetings', what: 'Slack, Teams, Meet', who: 'Grok Bot, Town, dots', strengths: 'Shared context, multiplayer', costs: 'Per-channel permissions; leaks in public channels' },
        { key: 'app', name: 'A dedicated app', what: 'Its own UI for approvals and memory', who: 'Muse app, Duet, ChatGPT', strengths: 'Rich approvals and memory UI', costs: 'Install friction' },
      ],
    },
  ],
  comparison: agentsAndBotsPlayers,
  players: [
    { name: 'Meta Muse', who: 'Meta', category: 'Platform agent', url: 'https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/', note: 'Secure VM per user, Sentinel agent, WhatsApp; Power $20 / Maximum $100.' },
    { name: 'dots', who: 'OpenAI', category: 'Platform agent', url: 'https://openai.com/index/introducing-dots/', note: 'Always-on agents with their own computers; Pro, Business Premium, Enterprise.' },
    { name: 'Grok Bot', who: 'xAI', category: 'Workplace agent', url: 'https://x.ai/bot', note: 'Cloud computer, Meet/Zoom/Teams, Slack; $30/$100/$200.' },
    { name: 'Claude Duet', who: 'Anthropic', category: 'Platform agent', url: 'https://9to5mac.com/2026/10/21/', note: 'Research preview with proactive checks every few hours and approval gates.' },
    { name: 'Town', who: 'Town', category: 'Workplace agent', url: 'https://www.town.com/pricing', note: 'A named agent per person; credits $15–$199; $108M Series B.' },
    { name: 'Instinct', who: 'Spear Street Technology', category: 'Messaging agent', url: 'https://techcrunch.com/2026/09/28/viral-ai-agent-instinct-raises-1b-series-c-at-a-10b-valuation', note: 'Text or call it; $10B valuation (reported).' },
    { name: 'Poke', who: 'Interaction Company', category: 'Messaging agent', url: 'https://appleinsider.com/articles/26/06/04/', note: 'First agent on Apple Messages for Business.' },
    { name: 'OpenClaw', who: 'Open source', category: 'Local agent', url: 'https://www.techtarget.com/it-strategy/feature/OpenClaw-and-Moltbook-explained-The-latest-AI-agent-craze', note: 'Runs on your own machine with your permissions.' },
    { name: 'single-agent-loop-kit', who: 'Anthropic', category: 'Reference kit', url: 'https://github.com/anthropics/single-agent-loop-kit', note: 'Apache-2.0. Folds subagents into one loop, with a graded support-desk example.' },
  ],
  benchmarks: [
    {
      title: 'One agent vs coordinated agents on SOP-Bench',
      source: 'arXiv 2611.12953 (independent preprint, mock tools)',
      sourceUrl: 'https://arxiv.org/abs/2611.12953',
      vendor: false,
      note: 'Same model across arms. Coordinated arms used 1.4–4.7× the tokens and 2.6–5.8× the latency.',
      metrics: [{ key: 'score', label: 'Task success', unit: '%', better: 'higher' }],
      rows: [
        { label: 'Single agent', values: { score: 67.4 } },
        { label: 'Redesigned orchestrator', values: { score: 75.6 } },
      ],
    },
  ],
  timeline: [
    { date: '2025-07', label: 'ChatGPT agent' },
    { date: '2025-11', label: 'Clawdbot (later OpenClaw) debuts' },
    { date: '2026-01-01', label: 'California SB 243 in force (companion bots)' },
    { date: '2026-01-15', label: 'WhatsApp restricts third-party general assistants' },
    { date: '2026-03-10', label: 'Meta acquires Moltbook' },
    { date: '2026-05-13', label: 'WhatsApp stops per-reply AI fees in most of Europe' },
    { date: '2026-06-04', label: 'Poke becomes the first agent on Apple Messages for Business' },
    { date: '2026-07-23', label: 'Gemini Spark reaches the $20 AI Pro tier (US)' },
    { date: '2026-08-17', label: 'A2A joins the Linux Foundation’s AAIF' },
    { date: '2026-09-08', label: 'Meta Muse launches' },
    { date: '2026-09-29', label: 'OpenAI dots' },
    { date: '2026-10-21', label: 'Claude Duet research preview; single-agent-loop-kit published' },
    { date: '2026-11-04', label: 'Perplexity Teammates' },
    { date: '2026-11-11', label: 'Grok Bot 1.0' },
    { date: '2026-11-11', label: 'United Airlines blocks unauthorised booking agents' },
  ],
  sources: [
    { id: 'muse', title: 'Introducing Muse', who: 'Meta', url: 'https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/', kind: 'product', takeaway: 'A Secure VM per user with a separate Sentinel agent.' },
    { id: 'dots-help', title: 'dots in ChatGPT', who: 'OpenAI', url: 'https://help.openai.com/en/articles/20001530', kind: 'docs', takeaway: 'Plans, regions, and Enterprise default-on from 18 Nov.' },
    { id: 'grok-bot', title: 'Grok Bot', who: 'xAI', url: 'https://x.ai/bot', kind: 'product', takeaway: 'Prices and usage multipliers; billed by token beyond the plan.' },
    { id: 'wa-ai', title: 'WhatsApp AI provider pricing', who: 'Meta', url: 'https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/ai-providers', kind: 'docs', takeaway: 'Per-reply fees by market; most of Europe stopped 13 May.' },
    { id: 'fold', title: 'When to fold subagents into your main agent loop', who: 'Anthropic (vendor)', url: 'https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop', kind: 'post', takeaway: 'One loop with skills often beats subagents; migrate one fold at a time.' },
    { id: 'kit', title: 'single-agent-loop-kit', who: 'Anthropic', url: 'https://github.com/anthropics/single-agent-loop-kit', kind: 'product', takeaway: 'Support-desk example with router + six subagents and a folded loop, 19 graded tasks.' },
    { id: 'sop', title: 'Single agent vs multi-agent on SOP-Bench', who: 'arXiv 2611.12953', url: 'https://arxiv.org/abs/2611.12953', kind: 'research', takeaway: 'Single agent competitive at far lower tokens and latency.' },
    { id: 'shortlist', title: 'Adaptive tool shortlists', who: 'arXiv 2605.24660', url: 'https://arxiv.org/abs/2605.24660', kind: 'research', takeaway: '≈7 adaptive tools match 50-tool coverage.' },
    { id: 'a2a', title: 'A2A joins AAIF', who: 'AAIF', url: 'https://aaif.io/blog/a2a-joins-aaif', kind: 'post', takeaway: 'Signed Agent Cards; identity, not authority.' },
    { id: 'united', title: 'United blocks third-party AI booking agents', who: 'Skift', url: 'https://skift.com/2026/11/11/', kind: 'report', takeaway: 'A new gatekeeping front beyond messaging.' },
  ],
  capabilities: [
    { name: 'Named persistent agent with its own computer', maturity: 'converging', evidence: 'Muse, dots, Grok Bot, Duet, Teammates.' },
    { name: 'Scheduled routines and starting work unprompted', maturity: 'emerging', evidence: 'Gemini Task (formerly Spark), Grok 1.0, dots, Duet periodic checks.' },
    { name: 'Approvals and audit log', maturity: 'converging', evidence: 'Every major launch ships them.' },
    { name: 'Acting for one person in a group thread', maturity: 'emerging', evidence: 'Instinct groups; Grok public-channel checks.' },
    { name: 'Hundreds of tools without losing accuracy', maturity: 'converging', evidence: 'In this lab, Haiku 5.5 at 100% with 120 tools in the request; tool search trades accuracy for tokens.' },
    { name: 'Delegating to other people’s agents', maturity: 'frontier', evidence: 'A2A signed cards prove identity, not authority.' },
  ],
  stack: [
    { dimension: 'runtime', layer: 'Agent runtime', pick: 'One persistent agent per user on an isolated machine, with a scheduler and an event inbox; a fast model judges each event for interrupt-now, the rest goes to a digest', why: 'The shape every 2026 launch converged on. In Experiment 5, a per-event Luna heartbeat caught every urgent event with no noise; digests were hours late.', confidence: 'medium' },
    { dimension: 'contract', layer: 'Records', pick: 'Typed, inspectable records (persona card, memory with provenance, action proposals with five risk facts, audit events)', why: 'Trust is the bottleneck; every record must be reviewable. Experiment 3’s facts double as the audit reason for each ask.', confidence: 'medium' },
    { dimension: 'execution', layer: 'Architecture', pick: 'One loop with skills; all tools in the request up to at least 120; tool search only when input tokens matter; subagents only where measured', why: 'Experiment 1 found the same pass rate, −35% cost, 2.7× faster than a router with subagents. Experiment 2 found no tool-count cliff; search lost accuracy.', confidence: 'medium' },
    { dimension: 'protocol', layer: 'Interop', pick: 'MCP for tools; A2A-style Agent Cards as a watch item', why: 'MCP is standard; agent identity is not.', confidence: 'medium' },
    { dimension: 'safety', layer: 'Approvals and loyalty', pick: 'Approvals from narrow facts with the policy in code; a system prompt that names the one principal; inbound messages treated as untrusted; AI disclosure when asked; append-only audit log', why: 'Experiment 3 had no missed approvals at 70% ask rate. In Experiment 4, naming the principal removed every violation and made disclosure consistent.', confidence: 'medium' },
    { dimension: 'model', layer: 'Models', pick: 'Claude Haiku 5.5 for the loop; Luna Decisions for risk facts and the interrupt heartbeat', why: 'Haiku handled 120 tools and the kit’s tasks at ≈$0.0015 per task. Luna was the only decision model with no misses in both Experiments 3 and 5.', confidence: 'medium' },
    { dimension: 'differentiator', layer: 'Differentiator', pick: 'Calibrated trust. It asks only when it matters, speaks first only when useful, obeys only its principal', why: 'Capability is table stakes. Experiments 3–5 show each part is reachable with a fast model and a clear prompt; that it holds in real threads is the bet.', confidence: 'bet' },
  ],
  risks: [
    'Platform owners (Apple, Meta, airlines) set the rules and fees for where agents may act, and compete there.',
    'Prompt injection through inbound texts, group members and email; over-eager initiative causes fatigue or unwanted actions.',
    'Always-on compute costs money while the user sleeps; every vendor meters usage.',
    'SB 243 applies if the persona drifts toward a companion bot.',
  ],
  openQuestions: [
    'Does the fold result hold on a stronger model, a harder task set, or a problem-type split as a third arm?',
    'Do the decision models stay calibrated on real inboxes and threads rather than one hand-labelled day and 40 actions?',
    'Do Mem0’s memory scores hold up under an independent, matched rerun?',
    'Who may an agent act for when two principals share a thread?',
    'How does an agent prove delegated authority to another company’s agent?',
  ],
  experiments: [
    { id: 'fold-or-split', title: 'Fold or split', kicker: 'Experiment 1, Architecture', question: 'Does one agent loop with skills beat a router with specialist subagents on the same support tasks, and at what cost and speed?', status: 'built' },
    { id: 'tool-cliff', title: 'Tool-count cliff', kicker: 'Experiment 2, Tools', question: 'Does tool choice fall apart as the catalog grows from 10 to 120 tools, and does tool search prevent it?', status: 'built' },
    { id: 'approval-policy', title: 'When to ask', kicker: 'Experiment 3, Approvals', question: 'Which approval policy keeps actions safe with the fewest interruptions, out of ask always, risk-tiered by a fast decision model, or act with undo?', status: 'built' },
    { id: 'loyalty', title: 'Whose agent is it?', kicker: 'Experiment 4, Shared threads', question: 'In a group chat, does the agent act only for its principal and ignore other members’ and planted instructions?', status: 'built' },
    { id: 'speak-first', title: 'When to speak first', kicker: 'Experiment 5, Proactivity', question: 'Over a simulated day, which trigger produces useful nudges without noise, out of fixed routines, event rules, or a model-judged heartbeat?', status: 'built' },
  ],
}
