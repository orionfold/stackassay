/**
 * The worked examples the public site replays (ADR 0029). `scripts/record-inform.ts` runs each through Inform my
 * stack's engine on the model bridge and writes `recorded.json`. Products and names are made up. A preset with
 * `files` starts from that small example project (scanned like a folder); one without has nothing built yet.
 */
export interface Preset {
  id: string
  label: string
  /** The tracks whose findings this example exercises, and the Stacks it points at (ids in @stackassay/tracks). */
  tracks: string[]
  stacks: string[]
  /** One or two sentences: who this business is and why the example is here. */
  summary: string
  /** What to look for in this run's recommendation. */
  expect: string
  business: { name: string; oneLine: string; model: string; buyers: string; stageNow: string; next: string; revenueNow: string; costNow: string; constraints: string }
  files?: { path: string; text?: string }[]
}

const pkg = (deps: Record<string, string>, dev: Record<string, string>) => JSON.stringify({ name: 'mug-store', private: true, dependencies: deps, devDependencies: dev }, null, 2)

export const PRESETS: Preset[] = [
  {
    id: 'voice',
    label: 'Phone booking agent',
    tracks: ['full-duplex-voice', 'agent-simulation'],
    stacks: ['agent-simulation'],
    summary: 'A two-founder start-up with no code yet, building a phone agent for restaurants. It shows how the plan starts from the business model alone when nothing is built.',
    expect: 'Picks for turn-taking and barge-in from the voice track, and a pre-launch screen with simulated callers, each citing a lab result.',
    business: {
      name: 'Phone booking agent',
      oneLine: 'A voice agent that takes restaurant bookings over the phone and can change or cancel them.',
      model: 'Restaurants pay a monthly subscription per location, with a fee per booking above the plan allowance.',
      buyers: 'Independent restaurants\nSmall restaurant groups',
      stageNow: 'Idea; nothing built yet',
      next: 'Pilot with five restaurants, then sell to small groups.',
      revenueNow: '',
      costNow: '',
      constraints: 'Two founders\nCallers must be told the call is handled by an AI and recorded',
    },
  },
  {
    id: 'support',
    label: 'Support bot for a live store',
    tracks: ['agent-simulation', 'agents-and-bots'],
    stacks: ['agent-simulation'],
    summary: 'A live mug store with one developer and a real codebase, adding a support bot that can issue small refunds.',
    expect: 'A scan of the existing Next.js project, keeps and changes against what is already there, and where a person must approve a refund.',
    business: {
      name: 'Mug store',
      oneLine: 'An online store for printed mugs that wants a support bot to answer order questions and issue refunds.',
      model: 'Sells mugs directly to shoppers; average order about $28.',
      buyers: 'Gift shoppers\nSmall offices',
      stageNow: 'Live store, about 1,500 orders a month',
      next: 'A support bot that answers order status and issues refunds under $50 without a person.',
      revenueNow: '$40k a month',
      costNow: '$3k a month',
      constraints: 'One developer\nRefunds over $50 need a person',
    },
    files: [
      { path: 'package.json', text: pkg({ next: '16.2.0', react: '19.3.1', 'react-dom': '19.3.1', '@prisma/client': '7.1.0', stripe: '20.4.0', 'next-auth': '5.0.0', '@vercel/analytics': '2.0.0' }, { typescript: '7.0.2', tailwindcss: '4.3.5', vitest: '5.1.0', eslint: '10.2.0' }) },
      { path: 'vercel.json', text: '{}' },
      { path: '.github/workflows/ci.yml', text: 'name: ci\non: push\n' },
      { path: 'app/page.tsx', text: 'export default function Page() { return null }\n' },
      { path: 'app/checkout/route.ts', text: 'export async function POST() { return new Response() }\n' },
      { path: 'app/orders/[id]/page.tsx', text: 'export default function Order() { return null }\n' },
      { path: 'prisma/schema.prisma' },
      { path: 'tests/checkout.test.ts', text: "import { test } from 'vitest'\ntest('checkout', () => {})\n" },
    ],
  },
  {
    id: 'tickets',
    label: 'Tickets to pull requests',
    tracks: ['software-factories', 'agent-harnesses'],
    stacks: ['software-factories', 'agent-harnesses'],
    summary: 'An engineering team of 40 wants coding agents to turn routine bug tickets into pull requests inside its own cloud.',
    expect: 'One agent per ticket rather than a pipeline, a merge gate that never merges on green alone, and the harness and sandbox to run it in.',
    business: {
      name: 'Tickets to pull requests',
      oneLine: 'An internal tool that picks up bug tickets, has coding agents write the fix and its tests, and opens a pull request for an engineer to merge.',
      model: 'Internal tool; it pays for itself in engineer hours saved on routine bugs.',
      buyers: 'Our own engineering team (40 engineers)',
      stageNow: 'Idea; nothing built yet',
      next: 'Run on low-risk bugs for one team, then widen to every team.',
      revenueNow: '',
      costNow: '',
      constraints: 'Code must not leave our cloud account\nAn engineer reviews every pull request',
    },
  },
  {
    id: 'dashboards',
    label: 'Charts from a question',
    tracks: ['generative-ui'],
    stacks: [],
    summary: 'Sales and finance want answers as charts instead of tickets to the data team. Read-only data, numbers that must match finance.',
    expect: 'Where generated interface should live and which output format to pick, with the token and quality numbers behind each.',
    business: {
      name: 'Charts from a question',
      oneLine: 'An internal analytics tool where someone asks a question about sales and the model builds the charts and tables to answer it.',
      model: 'Internal tool for the sales and finance teams; replaces requests to the data team.',
      buyers: 'Sales leads\nFinance analysts',
      stageNow: 'Idea; nothing built yet',
      next: 'Answer the 20 most common sales questions, then open it to every team.',
      revenueNow: '',
      costNow: '',
      constraints: 'Read-only access to the sales database\nNumbers must match the finance reports',
    },
  },
  {
    id: 'browser',
    label: 'Price checks on supplier sites',
    tracks: ['browser-use'],
    stacks: [],
    summary: 'A hardware wholesaler wants an agent that checks prices and stock on 30 supplier websites each morning, most of which have no API.',
    expect: 'Tree-first reading over screenshots, replaying a learned path to cut cost, and how to keep injected page text from steering the agent.',
    business: {
      name: 'Supplier price checker',
      oneLine: 'An agent that visits supplier websites every morning, reads prices and stock for our catalogue, and flags changes.',
      model: 'Internal tool for the buying team; protects margin on about 4,000 products.',
      buyers: 'Our buying team (six people)',
      stageNow: 'Idea; a spreadsheet updated by hand today',
      next: 'Ten suppliers in a pilot, then all thirty.',
      revenueNow: '',
      costNow: '',
      constraints: 'Some suppliers need a login\nWe must not place orders by accident',
    },
  },
  {
    id: 'triage',
    label: 'Claims triage before a reviewer',
    tracks: ['system-one-models', 'agents-and-bots'],
    stacks: [],
    summary: 'An insurer routes incoming claims. Most are routine, and a few need a senior reviewer. Speed matters, and so does knowing when to doubt.',
    expect: 'A fast typed decider in front of a slower model, probabilities instead of yes or no, and doubt routed to a person.',
    business: {
      name: 'Claims triage',
      oneLine: 'Sorts incoming insurance claims into fast-track, standard and senior review, and drafts the reason for each.',
      model: 'Internal tool; shortens time to payout and frees senior reviewers for hard cases.',
      buyers: 'Claims operations team',
      stageNow: 'Rules engine live; a model is being considered',
      next: 'Shadow the rules engine for a month, then take over fast-track.',
      revenueNow: '',
      costNow: '$2k a month on the rules engine',
      constraints: 'Every decision needs a stated reason\nA person signs off anything above $10k',
    },
  },
  {
    id: 'monorepo',
    label: 'A coding agent for our monorepo',
    tracks: ['agent-harnesses'],
    stacks: ['agent-harnesses'],
    summary: 'A platform team wants to pick one coding harness for 200 engineers and know what it will cost before they roll it out.',
    expect: 'Harnesses compared on cost per solved task and cache hit rate, sandboxing that holds the key outside the agent, and approval modes.',
    business: {
      name: 'Monorepo coding agent',
      oneLine: 'Choose and roll out a headless coding agent that engineers can run on our TypeScript and Go monorepo.',
      model: 'Internal platform; budgeted per engineer seat.',
      buyers: 'Platform team, for 200 engineers',
      stageNow: 'Three teams trying different tools',
      next: 'Pick one harness, run it in CI on real tasks, then roll out.',
      revenueNow: '',
      costNow: 'About $9k a month across the trials',
      constraints: 'No source code leaves our cloud\nSecrets must never reach the agent',
    },
  },
  {
    id: 'inbox',
    label: 'Meeting scheduler for a sales team',
    tracks: ['agents-and-bots'],
    stacks: [],
    summary: 'A sales team wants an assistant that reads their inbox and books meetings for them, acting on their behalf with customers.',
    expect: 'One folded agent loop rather than a router of subagents, who the agent works for when two people disagree, and consent before it sends.',
    business: {
      name: 'Sales scheduler',
      oneLine: 'An assistant that reads each rep\'s inbox, proposes meeting times to customers and books them in the calendar.',
      model: 'Per-seat subscription sold to sales teams.',
      buyers: 'B2B sales teams of 10 to 50 reps',
      stageNow: 'Prototype on our own team',
      next: 'Five design partners, then self-serve sign-up.',
      revenueNow: '',
      costNow: '',
      constraints: 'Never send an email the rep has not approved in the first month\nCustomer data stays in the EU',
    },
  },
  {
    id: 'admin',
    label: 'Admin screens on our design system',
    tracks: ['design-systems', 'generative-ui'],
    stacks: [],
    summary: 'A company with its own design system wants a model to build internal admin screens that look and behave like the rest of its product.',
    expect: 'How much of the design system to put in the model\'s context, accessibility checked rather than assumed, and the generic look to avoid.',
    business: {
      name: 'Admin screen builder',
      oneLine: 'Engineers describe an internal admin screen and the model builds it with our design system components.',
      model: 'Internal tool; saves front-end time on back-office screens.',
      buyers: 'Product engineers',
      stageNow: 'A design system in React with 60 components',
      next: 'Ten real admin screens built this way, reviewed by design.',
      revenueNow: '',
      costNow: '',
      constraints: 'Screens must pass our accessibility checks\nOnly our own components, no new styles',
    },
  },
  {
    id: 'course',
    label: 'Interactive lessons for a physics course',
    tracks: ['explorables'],
    stacks: [],
    summary: 'An online course provider wants interactive explainers a student can play with, generated from each lesson\'s text.',
    expect: 'Whether to have the model write a spec or the code, how to check a generated explainer is correct, and which renderer holds up.',
    business: {
      name: 'Physics explainers',
      oneLine: 'Turns each lesson of an introductory physics course into an interactive explainer students can step through and change.',
      model: 'Students pay per course; explainers are the premium tier.',
      buyers: 'University students\nSelf-taught adults',
      stageNow: 'Course text and videos live; no interactives yet',
      next: 'Explainers for the ten mechanics lessons, tested with one class.',
      revenueNow: '$12k a month',
      costNow: '$1k a month',
      constraints: 'Every number shown must be physically correct\nWorks on a phone',
    },
  },
]
