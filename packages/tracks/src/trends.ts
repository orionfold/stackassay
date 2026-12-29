/**
 * The trends the lab follows (2026-11-23): each one a source the lab stories cite, shown as a clipping on the public
 * site's home ("Why now") and ranked for the owner on Assay Platform's Home (Your trends). The outlet, headline, date,
 * link and any number or quote are the source's own, copied from the stories' citations
 * (`apps/hub/content/stories/citations.json`; the hub's home test fails when a copy drifts); only `trend` and `why`
 * are ours. Newest first. A trend and a Signal read are one thing at two depths (2026-11-29): a trend here is being
 * watched until the lab reads it claim by claim (signals.ts), and `read` then names that read.
 */

/** A cited source, as in the stories' citations. */
export interface TrendSource {
  id: string
  who: string
  title: string
  url: string
  date: string
  kind: string
  quote?: string
  values?: Record<string, string>
}

export interface Trend {
  /** The trend in a few words, ours. */
  trend: string
  /** Citation id; the clipping shows its outlet, headline, date and link. */
  cite: string
  /** The outlet's name as set on the clipping, when `who` is a long author list. */
  masthead?: string
  /** A short line from the source: its `quote`, or a sentence built only from its `values` (keys listed in `uses`). */
  pull?: string
  uses?: string[]
  /** Why a team building with AI should care, ours. */
  why: string
  /** The track this trend feeds. */
  track: string
  /** The Signal read of this trend (a `SIGNALS` id), once the lab has read it claim by claim. A trend without one is being watched. */
  read?: string
  /** The cited source, copied from the stories' citations. */
  source: TrendSource
}

export const TRENDS: Trend[] = [
  {
    trend: 'Models are retired on a schedule',
    cite: 'anthropic-deprecations',
    pull: 'Claude Opus 4.5 retires from the API on January 22, 2027.',
    uses: ['opus-4-5-name', 'opus-4-5-retires'],
    why: 'A team pinned to a retired model has to re-test on its replacement before the date. Claude Sonnet 4.5 had a retirement date of November 30, 2026, and Claude Opus 4.5 retires on January 22, 2027.',
    track: 'agent-harnesses',
    source: {
      id: 'anthropic-deprecations',
      who: 'Anthropic',
      title: 'Model deprecations',
      url: 'https://platform.claude.com/docs/en/about-claude/model-deprecations',
      date: '2026-11-23',
      kind: 'vendor',
      values: {
        'opus-4-5-name': 'Claude Opus 4.5',
        'opus-4-5-id': 'claude-opus-4-5-20251101',
        'opus-4-5-retires': 'January 22, 2027',
        'sonnet-4-5-id': 'claude-sonnet-4-5-20250929',
        'sonnet-4-5-retires': 'November 30, 2026',
      },
    },
  },
  {
    trend: 'A coding tool’s supply chain is a way in',
    cite: 'cursor-incident',
    pull: 'Less than 0.01% of customers had API credentials exposed, and a malicious extension build was available for approximately 11 hours.',
    uses: ['exposed', 'hours'],
    why: 'Agent traces held credentials, and a marketplace extension delivered the malicious build. What a harness stores and what it loads are both part of its attack surface.',
    track: 'agent-harnesses',
    source: {
      id: 'cursor-incident',
      who: 'Cursor',
      title: 'An update on our recent security incident',
      url: 'https://cursor.com/blog/security-incident-update',
      date: '2026-11-13',
      kind: 'vendor',
      values: {
        exposed: '0.01%',
        hours: '11',
        users: '5,000',
      },
    },
  },
  {
    trend: 'Code gets reviewed, agent actions get waved through',
    cite: 'action-approval',
    masthead: 'arXiv',
    pull: 'Of 203 developers surveyed, 61% of those who carefully reviewed generated code still often approved at least one type of agent action without close review.',
    uses: ['developers', 'unreviewed'],
    why: 'Approval prompts are the control most sandboxes lean on. If people approve without reading, the sandbox has to hold on its own.',
    track: 'agent-harnesses',
    source: {
      id: 'action-approval',
      who: 'Yinan Wu, Dominik Wermke, Ze Shi Li, Kathryn Thomasset Stolee and Bowen Xu',
      title: 'From Delegation to Action Approval: An Exploratory Study of Developers’ Practices in Collaborating with AI Coding Agents (arXiv 2611.10058)',
      url: 'https://arxiv.org/abs/2611.10058',
      date: '2026-11-06',
      kind: 'independent',
      values: {
        developers: '203',
        unreviewed: '61%',
      },
    },
  },
  {
    trend: 'Customer agents get screened before launch',
    cite: 'nubank-screen',
    masthead: 'Nubank and Snowglobe',
    pull: 'Simulated and production scores correlated at Pearson r = 0.74 across deployed support agents.',
    uses: ['r'],
    why: 'Simulation is becoming the release gate for support and sales agents, and the score is only as good as the simulated customer.',
    track: 'agent-simulation',
    source: {
      id: 'nubank-screen',
      who: 'Edesio Alcobaça, Kevin Rossell, Shreya Rajpal, Rohan Ramanath et al. (Nubank and Snowglobe)',
      title: 'Screen Before You Serve: Simulation for Production Customer Experience AI Agents at 140M Scale (arXiv 2609.30137)',
      url: 'https://arxiv.org/html/2609.30137v2',
      date: '2026-11-05',
      kind: 'vendor',
      values: {
        r: '0.74',
        tau: '0.67',
        baseline: '−0.09',
        versions: '4',
        tnps: '36.69 points',
        ssr: '8.82 percentage points',
        screened: '16,000',
        real: '8,000',
        faster: '4.8 times',
        'turns-sim': '6',
        'turns-real': '3',
      },
      quote: 'The approach deliberately stops at the tool boundary.',
    },
  },
  {
    trend: 'Agents now open the pull request',
    cite: 'octoverse-2026',
    pull: 'Developers start more than 40% of pull requests with an agent, up from 17% in March.',
    uses: ['agent-prs', 'agent-prs-march'],
    why: 'When an agent writes the first draft, review is the step that limits how much ships. A factory earns its cost only if its changes get through review.',
    track: 'software-factories',
    source: {
      id: 'octoverse-2026',
      who: 'GitHub',
      title: 'Octoverse: Commits, pushes, reach new highs in 2026 as developers build with agents',
      url: 'https://github.blog/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/',
      date: '2026-10-28',
      kind: 'vendor',
      values: {
        'agent-prs': '40%',
        'agent-prs-march': '17%',
        'agent-merged': '90%',
        'other-merged': '86%',
      },
    },
  },
  {
    trend: 'Coding agents are a daily tool',
    cite: 'so-2026',
    pull: '73% of 30,903 developers use coding assistants and agents daily.',
    uses: ['daily', 'responses'],
    why: 'Your engineers already run an agent. Which harness and model they run decides what each change costs and how safe it is.',
    track: 'agent-harnesses',
    source: {
      id: 'so-2026',
      who: 'Stack Overflow',
      title: 'Stack Overflow Developer Survey 2026: AI',
      url: 'https://survey.stackoverflow.co/2026/ai',
      date: '2026-10-06',
      kind: 'survey',
      values: {
        responses: '30,903',
        daily: '73%',
        'claude-code': '66%',
        copilot: '59%',
        'trust-validate': '48%',
      },
    },
  },
  {
    trend: 'Cost per pull request is the new metric',
    cite: 'warpbench',
    why: 'Teams now measure agent pipelines in dollars per merged change, so a factory has to earn its extra seats against one agent.',
    track: 'software-factories',
    source: {
      id: 'warpbench',
      who: 'Warp',
      title: 'Using Benchmarks, we reduced Warp’s internal factory cost per PR from $80 to $30',
      url: 'https://warp.dev/factories/benchmarks/warpbench',
      date: '2026-09-02',
      kind: 'vendor',
      values: {
        'claim-before': '$80',
        'claim-after': '$30',
        'chart-before': '$81.13',
        'chart-after': '$19.06',
        tasks: '30',
      },
    },
  },
  {
    trend: 'The sandbox is a buying criterion',
    cite: 'pillar',
    read: 'coding-agent-attack-surface',
    why: 'An agent with a shell is an attack surface. Where it runs, and what it can reach, now matters as much as how well it codes.',
    track: 'agent-harnesses',
    source: {
      id: 'pillar',
      who: 'BleepingComputer',
      title: 'Cursor, Codex, Gemini CLI, Antigravity hit by sandbox escapes',
      url: 'https://www.bleepingcomputer.com/news/security/cursor-codex-gemini-cli-antigravity-hit-by-sandbox-escapes/',
      date: '2026-07-20',
      kind: 'press',
    },
  },
  {
    trend: 'Tickets become merged changes',
    cite: 'stripe-minions',
    why: 'Agents that take a ticket to a reviewed pull request are in production at large engineering teams, and the review step is where quality is won.',
    track: 'software-factories',
    source: {
      id: 'stripe-minions',
      who: 'Stripe',
      title: 'Minions: Stripe’s one-shot, end-to-end coding agents—Part 2',
      url: 'https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2',
      date: '2026-02-19',
      kind: 'press',
      values: { weekly: '1,300', earlier: '1,000' },
      quote: 'human-reviewed, but containing no human-written code',
    },
  },
  {
    trend: 'Reliability decides who ships agents',
    cite: 'gartner-reliability',
    why: 'Analysts expect many agent projects to stall on reliability rather than capability, so measuring an agent before customers meet it is the work.',
    track: 'agent-simulation',
    source: {
      id: 'gartner-reliability',
      who: 'Gartner',
      title: 'AI Agent Success Hinges on Reliability, Not Autonomy',
      url: 'https://www.gartner.com/en/articles/ai-agent-reality-check',
      date: '2026',
      kind: 'analyst',
      quote: 'The biggest risk is deploying agents with more autonomy than their reliability supports.',
    },
  },
]
