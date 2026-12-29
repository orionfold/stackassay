/**
 * Case studies: named companies that built what a Stack packages, and what they reported. Public facts only, each
 * figure as its source states it, with the source linked; these companies are not Stack Assay customers. The Stacks
 * page shows them beside each Stack, and lab stories may reuse them (cite the same source).
 *
 * case-studies.test.ts checks: every Stack on sale has at least three, every source is https and dated, quotes stay
 * under 15 words, and every snapshot part is a scene kind.
 */
export interface CaseStudyPart {
  /** A scene entity kind (the lab's glyph table), e.g. `agent`, `sandbox`, `gate`, `user`. */
  kind: string
  /** Two or three words. */
  label: string
}

export interface CaseStudy {
  id: string
  /** The Stack it inspires (an id in STACKS). */
  stack: string
  company: string
  industry: string
  /** One fact-based line a buyer remembers: the company and its result. */
  headline: string
  /** What they built, in the Stack's terms. */
  did: string
  /** The result with its figures, as the source states them. */
  result: string
  /** What the Stack gives a team that wants the same, on its own repo or tools. */
  inStack: string
  /** Verbatim from the source, under 15 words. */
  quote?: string
  source: { publisher: string; title: string; url: string; date: string }
  /** Set when a figure comes from a vendor rather than the company itself. */
  vendorNote?: string
  /** What they built, left to right, drawn as the lab's glyphs. */
  parts: CaseStudyPart[]
}

export const CASE_STUDIES: CaseStudy[] = [
  // ---- Agent simulation
  {
    id: 'nubank-simulation',
    stack: 'agent-simulation',
    company: 'Nubank',
    industry: 'Digital banking',
    headline: 'Nubank chose its support agent’s model in simulation and raised self-service to its highest level',
    did: 'Before launch, Nubank ran over 16,000 simulated conversations against new versions of its card support agents, using model-played customers with their own goals, and simulated tool results so the agent never touched production. The winners went on to live A/B tests.',
    result: 'Iterating in simulation raised transactional NPS by 36.69 points in a live test, and the model picked in simulation lifted the self-service rate by 8.82 points; simulated and live scores tracked each other closely.',
    inStack: 'The same screen on your own tools. Simulated customers with hidden goals run against your MCP tools on mocks, scored on what the agent actually did.',
    source: { publisher: 'arXiv (Nubank and Snowglobe authors)', title: 'Screen Before You Serve: Simulation for Production Customer Experience AI Agents at 140M Scale', url: 'https://arxiv.org/abs/2609.30137', date: '2026-11-05' },
    vendorNote: 'The authors include the simulator vendor’s team.',
    parts: [
      { kind: 'simulator', label: 'Customer' },
      { kind: 'agent', label: 'Support agent' },
      { kind: 'tool', label: 'Mocked tools' },
      { kind: 'judge', label: 'Scored' },
    ],
  },
  {
    id: 'doordash-simulation',
    stack: 'agent-simulation',
    company: 'DoorDash',
    industry: 'Delivery marketplace',
    headline: 'DoorDash cut its support chatbot’s hallucinations by 90% in simulation, and the gain held in production',
    did: 'DoorDash built an offline simulator where a model plays the customer, seeded with intents and personas from past support conversations, against mocked backend tools; judges calibrated on human labels score each conversation, and a final simulation run gates every deploy.',
    result: 'Hallucinations fell by 90% in simulation and the result carried over to production; each iteration went from days to hours, with over 200 simulated conversations in under five minutes.',
    inStack: 'A simulation gate before every release, with several simulated users cross-checked and a known-better agent to show the score can tell good from bad.',
    quote: 'without sacrificing quality or using customers as test cases',
    source: { publisher: 'DoorDash Engineering', title: 'A simulation and evaluation flywheel to develop LLM chatbots at scale', url: 'https://careersatdoordash.com/blog/doordash-simulation-evaluation-flywheel-to-develop-llm-chatbots-at-scale/', date: '2026-01-26' },
    parts: [
      { kind: 'simulator', label: 'Customer' },
      { kind: 'agent', label: 'Chatbot' },
      { kind: 'tool', label: 'Mocked tools' },
      { kind: 'gate', label: 'Deploy gate' },
    ],
  },
  {
    id: 'zoom-simulation',
    stack: 'agent-simulation',
    company: 'Zoom',
    industry: 'Communications software',
    headline: 'Zoom caught production-blocking bugs in its virtual agent before customers did, over 22,000 simulations',
    did: 'Zoom tests its virtual agent with simulated callers, keeps a test set per language with automatic regression runs across more than eight locales, and compares its agent with other stacks on identical tests.',
    result: '22,171 simulations over 174 days across 70 test sets, which surfaced production-blocking issues, including regressions in other languages, before customers met them.',
    inStack: 'Regression runs before each release on your own scenarios, with the report saying when a difference is real and when it is noise.',
    quote: 'Production-blocking issues were surfaced before customer exposure',
    source: { publisher: 'Coval customer story', title: 'Multi-language voice support, shipped on infrastructure that scales', url: 'https://www.coval.ai/customers/zoom/', date: '2026' },
    vendorNote: 'Published by the simulation vendor.',
    parts: [
      { kind: 'simulator', label: 'Callers' },
      { kind: 'agent', label: 'Virtual agent' },
      { kind: 'judge', label: 'Regression' },
      { kind: 'gate', label: 'Release' },
    ],
  },
  {
    id: 'bland-simulation',
    stack: 'agent-simulation',
    company: 'Bland Labs',
    industry: 'Voice agents',
    headline: 'Bland Labs ships tested voice agents the same day instead of within a week',
    did: 'Before a customer tests an agent, Bland Labs runs 100 to 200 simulated calls with difficult personas (angry, impatient, elderly) across many languages, including healthcare guardrails; one run caught an agent giving personal medical assurances.',
    result: 'Deployment cycles three times faster than manual testing. Testing an agent went from two or three hours of manual review to minutes, and a release from up to a week to the same day.',
    inStack: 'Planted wrong endings, such as a promise the policy forbids, that the Stack proves your scenarios would catch before you spend anything.',
    quote: 'It’s like going from manual labor to using a tractor.',
    source: { publisher: 'Hamming customer story', title: 'Bland Labs catches critical bugs before customers do with Hamming', url: 'https://hamming.ai/case-studies/bland-labs', date: '2026' },
    vendorNote: 'Published by the simulation vendor.',
    parts: [
      { kind: 'simulator', label: 'Personas' },
      { kind: 'agent', label: 'Voice agent' },
      { kind: 'judge', label: 'Guardrails' },
      { kind: 'gate', label: 'Same-day ship' },
    ],
  },
  // ---- Agent harnesses
  {
    id: 'spotify-harness-choice',
    stack: 'agent-harnesses',
    company: 'Spotify',
    industry: 'Streaming',
    headline: 'Spotify tried several coding agents headless before one earned 1,500 merged pull requests',
    did: 'For its background agent, Spotify ran coding agents headless in containers on real migration work, compared Goose, Aider and a loop of its own, and settled on the one that did best, behind build, lint and test checks.',
    result: 'Over 1,500 pull requests merged into production, and a total time saving of 60 to 90% on complex migrations compared with writing the code by hand.',
    inStack: 'The same bake-off on your own tasks, with four harnesses in a locked-down container, scored on what it solved and what each solved task cost.',
    quote: 'Claude Code is our top-performing agent.',
    source: { publisher: 'Spotify Engineering', title: 'Background Coding Agents: Context Engineering (Honk, Part 2)', url: 'https://engineering.atspotify.com/2025/11/context-engineering-background-coding-agents-part-2', date: '2025-11-24' },
    parts: [
      { kind: 'queue', label: 'Real tasks' },
      { kind: 'sandbox', label: 'Container' },
      { kind: 'agent', label: 'Harnesses' },
      { kind: 'judge', label: 'Build and test' },
    ],
  },
  {
    id: 'rakuten-claude-code',
    stack: 'agent-harnesses',
    company: 'Rakuten',
    industry: 'E-commerce',
    headline: 'Rakuten cut feature time to market from 24 working days to 5 with a coding agent',
    did: 'Rakuten put a terminal coding agent to work across engineering on tests, bug fixes and code review, with sessions in parallel; one run worked on its own for seven hours on an open-source implementation task.',
    result: 'Average time to market for new features fell from 24 working days to 5, a 79% drop, and a single autonomous run lasted seven hours.',
    inStack: 'Long unattended runs are where cost and safety matter most. The Stack keeps the agent in a container and reports what each solved task cost.',
    quote: 'I didn’t write any code during those seven hours.',
    source: { publisher: 'Anthropic customer story', title: 'Rakuten accelerates development with Claude Code', url: 'https://claude.com/customers/rakuten', date: '2026' },
    vendorNote: 'Published by the agent’s vendor.',
    parts: [
      { kind: 'user', label: 'Engineer' },
      { kind: 'agent', label: 'Coding agent' },
      { kind: 'tool', label: 'Tests and fixes' },
      { kind: 'judge', label: 'Code review' },
    ],
  },
  {
    id: 'cisco-codex-cli',
    stack: 'agent-harnesses',
    company: 'Cisco',
    industry: 'Networking',
    headline: 'Cisco raised defect-fix throughput 10 to 15 times with a command-line coding agent',
    did: 'Cisco ran a command-line coding agent against defect backlogs in large C and C++ codebases, and used it for build work across more than 15 repositories.',
    result: 'A 10 to 15 times increase in defect-resolution throughput, and more than 1,500 engineering hours saved each month from the build work.',
    inStack: 'Before rolling a harness out across teams, run it on your own backlog and compare it with the others on cost per solved task.',
    source: { publisher: 'OpenAI customer story', title: 'Cisco and OpenAI redefine enterprise engineering with Codex', url: 'https://openai.com/index/cisco/', date: '2026-05-27' },
    vendorNote: 'Published by the agent’s vendor.',
    parts: [
      { kind: 'queue', label: 'Defect backlog' },
      { kind: 'agent', label: 'CLI agent' },
      { kind: 'tool', label: 'Build' },
      { kind: 'gate', label: 'Fixes merged' },
    ],
  },
  // ---- Software factories
  {
    id: 'stripe-minions',
    stack: 'software-factories',
    company: 'Stripe',
    industry: 'Payments',
    headline: 'Stripe merges over 1,300 agent-written pull requests a week',
    did: 'Unattended one-shot agents called Minions start from a Slack thread or a ticket, work in a pre-warmed devbox cut off from production and the internet, pass lints and selected CI tests, and open a pull request that another engineer reviews.',
    result: 'Over 1,300 pull requests merged each week are written entirely by Minions and reviewed by people, up from over 1,000 a few weeks earlier.',
    inStack: 'The same shape on your own repo. A labelled issue becomes one sandboxed agent run and a pull request, and the merge gate keeps a person in the loop.',
    quote: 'human-reviewed, but containing no human-written code',
    source: { publisher: 'Stripe engineering blog', title: 'Minions: Stripe’s one-shot, end-to-end coding agents—Part 2', url: 'https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2', date: '2026-02-19' },
    parts: [
      { kind: 'queue', label: 'Ticket' },
      { kind: 'agent', label: 'Minion in devbox' },
      { kind: 'gate', label: 'Lint and CI' },
      { kind: 'user', label: 'Reviewer' },
    ],
  },
  {
    id: 'ramp-inspect',
    stack: 'software-factories',
    company: 'Ramp',
    industry: 'Corporate cards',
    headline: 'Ramp’s background agent wrote about 30% of merged pull requests within months',
    did: 'Inspect runs each task in its own virtual machine with a full development environment, starts from Slack, the web or a pull request comment, runs the tests itself, and opens pull requests under the requester’s name so nobody approves their own change.',
    result: 'Within a couple of months, about 30% of all pull requests merged to Ramp’s frontend and backend repositories were written by Inspect.',
    inStack: 'An isolated run per task and a gate that never lets the agent approve itself are the Stack’s defaults, with no platform team needed to build them.',
    quote: 'You do not want to knowingly create a vector for unreviewed code',
    source: { publisher: 'Ramp Builders', title: 'Why We Built Our Own Background Agent', url: 'https://builders.ramp.com/post/why-we-built-our-background-agent', date: '2026-01' },
    parts: [
      { kind: 'client', label: 'Slack or web' },
      { kind: 'sandbox', label: 'Own VM' },
      { kind: 'agent', label: 'Inspect' },
      { kind: 'user', label: 'Reviewer' },
    ],
  },
  {
    id: 'airbnb-test-migration',
    stack: 'software-factories',
    company: 'Airbnb',
    industry: 'Travel marketplace',
    headline: 'Airbnb moved 3,500 test files in six weeks instead of a year and a half',
    did: 'A model-driven pipeline migrated each test file through gated stages. It rewrote the file, fixed the failing tests, fixed lint and type errors, and only then marked it done, retrying automatically when a stage failed. Engineers finished the remainder by hand.',
    result: 'About 3,500 test files migrated in six weeks against an estimate of a year and a half of engineering time; 75% were done in the first four hours.',
    inStack: 'Gates that must pass before a change counts, and retries that stay inside the sandbox, so the work that reaches people is already checked.',
    quote: 'in just 6 weeks',
    source: { publisher: 'Airbnb Engineering', title: 'Accelerating Large-Scale Test Migration with LLMs', url: 'https://airbnb.tech/?p=366', date: '2025-03' },
    parts: [
      { kind: 'queue', label: 'Test files' },
      { kind: 'agent', label: 'Model' },
      { kind: 'gate', label: 'Tests and lint' },
      { kind: 'user', label: 'Engineer' },
    ],
  },
  {
    id: 'dotnet-copilot-agent',
    stack: 'software-factories',
    company: 'Microsoft .NET',
    industry: 'Developer platform',
    headline: 'In the .NET runtime, two in three agent pull requests merged, and review stopped the rest',
    did: 'Maintainers assign well-scoped GitHub issues to a coding agent that opens a pull request; an automated reviewer reads every one, and maintainers decide what merges. The agent cannot open pull requests on its own.',
    result: 'Over ten months, 535 of 878 agent pull requests in dotnet/runtime merged (67.9%, against 87.1% for the team’s own), with a median of about two days to merge.',
    inStack: 'This is why the Stack never merges on green alone. Even a strong agent needs a gate, and the Stack records what that gate stopped.',
    quote: 'CCA cannot open PRs on its own',
    source: { publisher: '.NET Blog', title: 'Ten Months with Copilot Coding Agent in dotnet/runtime', url: 'https://devblogs.microsoft.com/dotnet/ten-months-with-cca-in-dotnet-runtime/', date: '2026-03-23' },
    vendorNote: 'Microsoft owns GitHub, which makes the agent.',
    parts: [
      { kind: 'queue', label: 'Issue' },
      { kind: 'agent', label: 'Coding agent' },
      { kind: 'judge', label: 'Code review' },
      { kind: 'user', label: 'Maintainer' },
    ],
  },
  // ---- Model migration
  {
    id: 'tursio-forced-migrations',
    stack: 'model-migration',
    company: 'Tursio',
    industry: 'Enterprise search',
    headline: 'Tursio was moved off two retired models in a year, and its old prompts failed on both successors',
    did: 'Built on GPT-4-32k in 2023, Tursio had to move when that model was deprecated, then again when GPT-4.5-preview was deprecated with a three-month window. It built a migration testbed of 110 questions drawn from hundreds of production workloads and ran it beside its regression tests on each model.',
    result: 'With the prompts unchanged, GPT-4-32k passed 100% of the regression tests, GPT-4.1 passed 98% and GPT-4.5-preview 97.3%, which broke its release pipeline. The paper reports that redesigned prompts recovered the reliability lost.',
    inStack: 'The same testbed from a log of your own calls, the old model’s answers kept before its shutdown date, and each rewritten prompt replayed on every case before it is accepted.',
    quote: 'Prompt migration is non-trivial, and we faced several challenges at Tursio.',
    source: { publisher: 'arXiv', title: 'Prompt Migration: Stabilizing GenAI Applications with Evolving Large Language Models', url: 'https://arxiv.org/html/2507.05573v1', date: '2025-07-08' },
    parts: [
      { kind: 'page', label: 'Real questions' },
      { kind: 'model', label: 'Old and new' },
      { kind: 'judge', label: 'Testbed' },
      { kind: 'gate', label: 'Release' },
    ],
  },
  {
    id: 'zapier-eval-suite-switch',
    stack: 'model-migration',
    company: 'Zapier',
    industry: 'Workflow automation',
    headline: 'Zapier’s eval suite caught 22 regressions when it moved its Copilot to a faster model',
    did: 'Zapier grew the evals for its Copilot from seven unit tests run by hand to over 800 run on merge requests and continuously, with alerts on regressions. When the team switched to GPT-4o for speed, the suite compared the two models before the change shipped.',
    result: 'Most scores had been at least 80% and the affected ones fell below it, with 22 regressions in the comparison the team inspected. The team found its prompts had become too tailored to the older model, relaxed them, changed how it asked for tools, and then adopted GPT-4o.',
    inStack: 'Typed checks on your own calls on both models, several trials a side so a real loss is told from noise, and each lost call named with what it failed on.',
    source: { publisher: 'AI Engineer', title: 'How Zapier Builds AI Products and Features With the Help of Braintrust', url: 'https://ai.engineer/talks/fOtTHWeU6B8-zapier-builds-ai-products-features-help-braintrust', date: '2024' },
    vendorNote: 'From a talk Zapier gave with Braintrust, the eval tool it used, as written up by the event.',
    parts: [
      { kind: 'page', label: '800 tests' },
      { kind: 'model', label: 'Old and new' },
      { kind: 'judge', label: 'Graders' },
      { kind: 'gate', label: 'Merge request' },
    ],
  },
  {
    id: 'asana-successor-playbook',
    stack: 'model-migration',
    company: 'Asana',
    industry: 'Work management',
    headline: 'Asana tested a successor model on its own unit tests and found a regression among the gains',
    did: 'To judge Claude 3.5 Sonnet against Claude 3 Sonnet on its own product, Asana ran its playbook, which is LLM unit tests with assertions, integration tests, a tool use benchmark, time to first token, and end-to-end answers graded by a product manager.',
    result: 'The successor passed 78% of the unit tests against 59%, its tool use benchmark rose from 76% to 90%, and time to first token was about 67% lower. In most cases it also left the @-mention link references out of its answers, and Asana says a new model usually needs prompt work for that.',
    inStack: 'The candidate judged on your own calls before the switch, with the answer’s shape reported beside the verdict, so a format change shows up even where every check still passes.',
    quote: 'We’ve found that the cost in PM time is more than worth the investment.',
    source: { publisher: 'Asana', title: 'Asana’s LLM testing playbook: our analysis of Claude 3.5 Sonnet', url: 'https://asana.com/inside-asana/llm-testing-claude-sonnet-analysis', date: '2024-07-01' },
    parts: [
      { kind: 'page', label: 'Unit tests' },
      { kind: 'model', label: 'Successor' },
      { kind: 'judge', label: 'Benchmarks' },
      { kind: 'user', label: 'PM grading' },
    ],
  },
]

export const caseStudiesFor = (stack: string) => CASE_STUDIES.filter((c) => c.stack === stack)
