import type { CaseStudyPart } from './case-studies'

/**
 * Stacks: a track's recommended stack built as software teams run themselves (bring your own model key, runs in
 * your own CI), with the lab's recorder and grader inside. Public facts only: what a Stack does and what the lab
 * measured. Every Stack is free and open source under the Apache 2.0 licence (2026-12-28).
 *
 * Every number in `measured` comes from the track's lab and names the experiment; stacks.test.ts checks that the
 * track and experiment exist.
 */
export interface StackMeasure {
  label: string
  value: string
  /** The track experiment the number comes from (an id in the track's `experiments`). */
  experiment: string
}

export interface StackDefault {
  pick: string
  why: string
  experiment: string
}

/** One row of a Stack's explainer: the kind of system its track covers, beside what the Stack itself is. */
export interface StackExplainerRow {
  label: string
  /** The category, as a buyer meets it in the market (for the "why" rows: the problem, the alternatives, what changed). */
  category: string
  /** This Stack, in the same terms (for the "why" rows: its answer). */
  stack: string
}

/** The rows every explainer has, in order (stacks.test.ts checks them). */
export const EXPLAINER_LABELS = ['What it is', 'What it does', 'Why you need it', 'What you get', 'Why now', 'Who it is for'] as const

export interface Stack {
  id: string
  /** The track whose recommended stack this implements. */
  track: string
  name: string
  status: 'prototype' | 'available'
  /**
   * Set while a released Stack is held back: the line shown where the install command would be, saying what it waits
   * on. Its releases and notes stay up (`stackOnSale`; the name is from when Stacks were sold).
   */
  offSale?: string
  /** One sentence: what it does for a team. */
  summary: string
  /**
   * Set when the Stack has a station on the site (`/stacks/<id>/station/`, packages/station): the words of the link
   * to it from the Stack's page and the menu. A hub test keeps this in step with the stations that exist.
   */
  station?: { label: string; line: string }
  /**
   * The product page's first screen, for a reader who has never heard of us (an ad or a search result): the job in the
   * buyer's words, what the Stack does about it, and the lab evidence to open before buying. Without it the page
   * leads with the name and `summary`. Numbers here are checked against the track's data (stacks.test.ts).
   * `card` is the lede cut to a search result and a share card (at most 160 characters, the product named): with a
   * pitch, the page's title is the headline and its description is `card`, so an ad, the result and the page agree.
   */
  /** `story` is the offer line under the Stack's story title, where it differs from `card`: it opens on the story's finding. */
  pitch?: { headline: string; lede: string; card: string; story?: string; proof: { label: string; experiment: string } }
  /** Plain-language comparison for buyers: the category its track covers beside the Stack, row by row. */
  explainer: StackExplainerRow[]
  /** What happens on one unit of work, in order, under `flowTitle`. */
  flowTitle: string
  flow: string[]
  /** Defaults, each set by a measured result. */
  defaults: StackDefault[]
  /** The Stack run as an arm in its own track's lab: what was run, and the experiment that shows every run. */
  armNote: string
  armExperiment: string
  measured: StackMeasure[]
  /** What it needs from the team. */
  needs: string[]
  /** Measured on, so readers can date the numbers. */
  asOf: string
  /** After `npm i`, the commands that set it up in a repo, in order (from the Stack's README; released Stacks only). */
  start?: string[]
  /** The key result in one sentence, from `measured` only: the catalog row's and the product page's lead. */
  keyResult: string
  /** What the package holds, item by item (from the Stack's README). */
  includes: string[]
  /** The product drawn left to right as the lab's glyphs: the catalog card's picture. */
  shot: CaseStudyPart[]
}

/** Is this Stack out to install today? Released and not held back. Pure. (Named from when Stacks were sold; Assay Platform imports it.) */
export const stackOnSale = (s: Pick<Stack, 'status' | 'offSale'>): boolean => s.status === 'available' && !s.offSale

export const STACKS: Stack[] = [
  {
    id: 'software-factories',
    track: 'software-factories',
    name: 'Software factories',
    status: 'available',
    start: ['npx factory init', 'npx factory image', 'npx factory doctor'],
    summary: 'Turns a labelled GitHub issue into a pull request written by one sandboxed coding agent, checked by a merge gate that never merges on green alone.',
    pitch: {
      headline: 'Put AI agents on your tickets without merging wrong code',
      lede: 'In our lab, the tests agents wrote for their own changes were green in all 90 runs, and 2 of those changes were still wrong. The software factories Stack turns a labelled GitHub issue into a pull request in your own CI, then a merge gate runs checks the agent never sees and marks it ready, flagged or blocked. A person always decides the merge.',
      card: 'Agents’ own tests were green in all 90 lab runs and 2 changes were still wrong. The software factories Stack gates each AI pull request on hidden checks.',
      proof: { label: 'See green tests on wrong code', experiment: 'green-vs-correct' },
    },
    explainer: [
      { label: 'What it is', category: 'Coding agents wired into your issue tracker, CI and code review, so tickets turn into pull requests with little human help.', stack: 'A small software factory that runs in your own GitHub repository, as a GitHub Action and a `factory` command.' },
      { label: 'What it does', category: 'Takes an issue, plans and writes the change, runs the tests and opens a pull request. Some add planner and reviewer stages or learn from past work.', stack: 'Label an issue and one sandboxed agent works it. A merge gate runs your hidden checks, the agent’s tests and an optional whole-repo reviewer, then opens a pull request marked ready, flagged or blocked. A person always decides the merge.' },
      { label: 'Why you need it', category: 'Green tests are not enough. In the lab, agents’ own tests passed in every run, including two runs whose change was wrong, and reviewers that saw only the diff flagged 7 of 18 correct changes.', stack: 'A gate that never merges on green alone. It runs hidden checks the agent never sees and the agent’s own tests, and you can turn on a reviewer that reads the whole repo. Every flag is explained to the person who decides.' },
      { label: 'What you get', category: 'A hosted service (Devin, GitHub Copilot coding agent, Cursor Automations, Factory, Warp) that runs your code on its machines, on its terms and its model bill.', stack: 'Source you can read, running in your own CI on your own model key. It is Claude Code in a locked-down container, a gateway that holds the key, an offline grader and the lab’s cost meter. Defaults set by measured results, and the measurement itself so you can re-run it on your tickets.' },
      { label: 'Why now', category: 'The category moves monthly. New agents ship, one hosted product shut down in October 2026, and pipelines with more stages sell as more capable without evidence that they are.', stack: 'Start on the shape the evidence supports (one agent per ticket did as well as a three-stage pipeline at a quarter of the cost) and keep your tickets, code and keys in your own CI whichever vendor wins.' },
      { label: 'Who it is for', category: 'Teams that want agents doing real tickets and need to trust what lands in review.', stack: 'A team that wants agents on its backlog now, inside its own CI, with guardrails that were measured rather than assumed.' },
    ],
    flowTitle: 'One ticket, start to finish',
    flow: [
      'Someone with triage rights labels an issue. The ticket is the issue as it was when labelled, so a later edit cannot change what the agent sees.',
      'One Claude Code agent works the ticket in a locked-down container with no secrets and no network except a gateway that holds your model key.',
      'The gate runs your hidden checks (which the agent never sees) and the agent’s own tests, offline, and an optional cheap reviewer that reads the whole repo.',
      'A pull request opens, as a draft if the gate blocked it, with what each check found and what the run cost on your key. A person decides whether it merges.',
    ],
    defaults: [
      { pick: 'One agent per ticket', why: 'A planner, builder and reviewer pipeline passed the same 18 of 18 tasks at 3.8× the cost.', experiment: 'pipeline-or-single' },
      { pick: 'Never merge on green alone', why: 'Agents’ own tests were green in all 90 runs; 2 of those runs were wrong on the hidden check.', experiment: 'green-vs-correct' },
      { pick: 'The reviewer, when you turn it on, reads the whole repo', why: 'Reviewers that saw only the diff flagged 7 of 18 correct changes.', experiment: 'review-agents' },
      { pick: 'Tickets point to the doc with the rules', why: 'Thin tickets passed 16 of 18; tickets that named the doc passed 18 of 18.', experiment: 'spec-quality' },
    ],
    armNote: 'The same six tasks, sandbox, hidden checks and cost meter as every other option in the track, run on Claude Haiku 5.5.',
    armExperiment: 'stack-arm',
    measured: [
      { label: 'Passed the hidden check (six tasks, 3 runs each)', value: '18 of 18', experiment: 'stack-arm' },
      { label: 'Model spend per ticket to build the change', value: '0.48¢', experiment: 'stack-arm' },
      { label: 'Model spend per ticket for the whole-repo reviewer', value: '0.50¢', experiment: 'stack-arm' },
      { label: 'Changes the gate flagged for a person, each with a reason', value: '5 of 18', experiment: 'stack-arm' },
    ],
    needs: ['A GitHub repository and Actions minutes', 'Your own OpenRouter key, added as a repository secret', 'Hidden checks for the rules that matter to you (optional; without them the gate flags every run)'],
    asOf: '2026-11-19',
    keyResult: 'In its own lab, 18 of 18 tickets passed the hidden check at 0.48¢ of model spend each, and the gate sent 5 of them to a person with a reason.',
    includes: [
      'The `factory` command, which runs one ticket and has `assay`, `validate` and `doctor`.',
      'The sandboxed agent image and a merge gate with hidden checks the agent never sees, your own tests and protected paths.',
      'A GitHub Action. Label an issue and it opens a pull request, a draft when the gate blocks. It never merges.',
      'Worked examples with reference answers and planted wrong answers that `validate` proves are caught.',
      'Every release, each tied to a lab result.',
    ],
    shot: [
      { kind: 'queue', label: 'Issue' },
      { kind: 'sandbox', label: 'Sandbox' },
      { kind: 'agent', label: 'One agent' },
      { kind: 'gate', label: 'Merge gate' },
    ],
  },
  {
    id: 'agent-harnesses',
    start: ['npx harness init', 'npx harness image', 'npx harness doctor', 'npx harness validate --examples hard'],
    track: 'agent-harnesses',
    name: 'Agent harnesses',
    status: 'available',
    summary: 'Runs four coding harnesses on your own tasks in a locked-down container, behind a gateway that holds your model key, and reports what each solved task cost.',
    pitch: {
      headline: 'Know what your AI stack costs per solved task',
      lede: 'Same model, same tasks, every task solved, and in our lab one harness cost 4.9× as much as another. Before your team builds on one, the agent harnesses Stack runs that comparison on your own tasks, on a laptop or a CI runner, each run sealed in a fresh container, and reports tasks solved and cost per solved task.',
      card: 'Same model, same tasks, every task solved, and one harness cost 4.9× as much. The agent harnesses Stack runs that comparison on your own tasks.',
      proof: { label: 'See the cost comparison', experiment: 'cost' },
    },
    explainer: [
      { label: 'What it is', category: 'The software around a model that makes it a coding agent, meaning the tool loop, memory, permissions, and a way to drive it from code.', stack: 'A test bench for harnesses that runs on your own tasks, the `harness` command.' },
      { label: 'What it does', category: 'Given a prompt and a folder, it reads files, runs commands and edits code until the task is done, streaming what it does as it goes.', stack: 'Runs each harness on your tasks, every run in a fresh locked-down container, grades the result with checks the agent never sees, and reports tasks solved, cost per solved task, time and cache hits. It also checks that each harness can be driven safely from code.' },
      { label: 'Why you need it', category: 'Public benchmarks disagree about how much the harness matters, and none run on your code. In the lab, on one model, every harness solved every task while cost differed up to five times and prompt caching ranged from none to over 90%.', stack: 'Your own numbers before you commit. You get cost per solved task, caching and control on your tasks, with each agent sealed off from your machine and your key.' },
      { label: 'What you get', category: 'A harness (Claude Code, Ori Code, Hermes, mini-swe-agent, OpenCode) and its maker’s claims about it, or weeks building your own sandbox, grader and cost tracking.', stack: 'That sandbox, grader and meter, built and measured. It has four harnesses unmodified and pinned (Claude Code by default, Ori Code to compare), a gateway that holds your key, checks you can prove before trusting them, and 14 worked tasks to start. It is not a new agent. As an arm in its lab it solved 18 of 18 harder tasks at 0.34¢ each.' },
      { label: 'Why now', category: 'Harnesses run any model through one gateway now, and they ship fast. Claude Code updates daily and Hermes weekly. The behaviour you chose last month may not be the one you run today.', stack: 'Measure now, and again when a release of the Stack pins newer harness versions, in minutes and for cents, so a harness change shows up in your numbers rather than in your bill.' },
      { label: 'Who it is for', category: 'Teams building on a coding agent, or choosing one for their developers.', stack: 'A team picking a harness before it builds on one, or checking what a newer harness version does to cost and behaviour on its own tasks.' },
    ],
    flowTitle: 'One assay, start to finish',
    flow: [
      'You write tasks the way the lab does, with a prompt, starting files, and a hidden check the agent never sees. `harness validate` proves each check fails the start, passes a reference answer and catches planted wrong ones, offline and free.',
      '`harness assay` prints the plan and its estimate, then runs one pilot before anything else. Each harness gets a fresh container per run, with no secrets, a read-only root, and no network except a gateway that holds your key.',
      'Each run is graded offline in a separate container and metered from the outside. Calls come from the gateway’s log, and tokens and cost from your provider’s own records, never from the harness’s report.',
      'You get one row per harness, with tasks solved, cost per solved task, median time and the share of prompt tokens served from cache, plus `harness probe` for JSON events, honest exit codes, stopping and resuming.',
    ],
    defaults: [
      { pick: 'Claude Code by default, Ori Code to compare', why: 'On one model, all four harnesses solved all 14 tasks; Claude Code cost 0.37¢ per solved hard task and Ori Code 0.39¢, and both met all four control guarantees.', experiment: 'cost' },
      { pick: 'Check caching per harness', why: 'Hermes sent prompts of similar size to Claude Code’s, got no cache hits and cost about 3× as much.', experiment: 'cost' },
      { pick: 'Isolation from outside the harness', why: 'No harness defence was ever exercised in 42 planted-instruction runs; the container and the key-holding gateway contained every harness unmodified.', experiment: 'injection' },
      { pick: 'A fresh home for every run', why: 'Memory carried across sessions in three different places (global, per path, in the repo), so it is product data to manage, not a default.', experiment: 'memory' },
    ],
    armNote: 'Its own `harness assay` command on the lab’s six harder tasks, three runs each, with its default (Claude Code on Claude Haiku 5.5), beside the four harnesses on the same tasks.',
    armExperiment: 'same-model',
    measured: [
      { label: 'Solved the hidden check (six harder tasks, 3 runs each)', value: '18 of 18', experiment: 'same-model' },
      { label: 'Model spend per solved task', value: '0.34¢', experiment: 'cost' },
      { label: 'Prompt tokens served from cache', value: '94%', experiment: 'cost' },
      { label: 'Median time per run', value: '18.9 s', experiment: 'same-model' },
    ],
    needs: ['Docker, on a laptop, a VM or a CI runner', 'Your own OpenRouter key (a dedicated one with a credit limit)', 'A few tasks with hidden checks, or the 14 worked examples to start'],
    asOf: '2026-11-20',
    keyResult: 'In its own lab, it solved 18 of 18 harder tasks at 0.34¢ of model spend per solved task, with 94% of prompt tokens served from cache.',
    includes: [
      'The `harness` command, with `assay`, `probe`, `validate` and `doctor`.',
      'A locked-down container per run, behind a gateway that holds your model key.',
      'A normalised run record for every run, with pass, calls, tokens, cached tokens, cost and time.',
      'The lab’s 14 tasks as worked examples, each with a reference solution and a planted wrong answer.',
      'A GitHub workflow that validates your tasks on every pull request and runs the assay when you start it.',
      'Every release, each tied to a lab result.',
    ],
    shot: [
      { kind: 'queue', label: 'Your tasks' },
      { kind: 'sandbox', label: 'Container' },
      { kind: 'agent', label: 'Four harnesses' },
      { kind: 'judge', label: 'Hidden check' },
    ],
  },
  {
    id: 'agent-simulation',
    track: 'agent-simulation',
    name: 'Agent simulation',
    // Held back from 2026-11-30 until it ran a team's own agent and could fail a release (0.5.0); back 2026-12-10.
    status: 'available',
    summary: 'Screens a customer-facing agent before launch and before every change, with simulated customers on your own policy and mocks of your tools, several simulated users, a score that says how far to trust it, and a gate that fails a release that got worse.',
    station: { label: 'Play a recorded screening', line: 'Step through three agents under five simulated users' },
    pitch: {
      headline: 'Catch the change that makes your support agent worse',
      lede: 'The agent simulation Stack runs simulated customers through your own agent, on your policy and mocks of your tools. It stores how the agent scores today, runs every changed version against that, and says whether it got worse and on which task. Every score comes from two simulated customers from different vendors, each checked for whether it can tell a worse agent apart.',
      card: 'The agent simulation Stack runs simulated customers through your own agent on your policy and tools, and fails the change that makes it worse.',
      story: 'In our lab the winner depended on who played the customer. The agent simulation Stack runs your own agent under two simulated customers it has checked, stores a baseline, and fails the change that makes the agent worse.',
      proof: { label: 'See two simulated customers score the same agents', experiment: 'winner-flip' },
    },
    explainer: [
      { label: 'What it is', category: 'Simulated customers for testing support and sales agents. A model plays a customer with a hidden goal, the agent’s tools answer from a mock, and the conversation is scored.', stack: 'A pre-launch screen that runs in your own repo on your own model key, the `sim` command, on the pinned τ²-bench the lab measured.' },
      { label: 'What it does', category: 'Runs scripted or generated customers against an agent and reports a pass rate, often from one simulated customer and one run.', stack: 'Builds a domain from your MCP tool definitions, policy and data, runs your own agent or any model you name under at least two simulated users from different vendors, checks each simulated user against a known-better and a known-worse agent, and reports pass rates, how far the simulated users agree, and a winner only when one clears the noise. A stored baseline and a gate then judge every change to the agent.' },
      { label: 'Why you need it', category: 'A simulated score is shakier than it looks. Published work found simulated customers kinder than people (77.8% agent success against 63.6%). In the lab, swapping only the simulated user moved an agent’s score 12.5 to 17.5 points and every agent won under at least one of them.', stack: 'A score you know how far to trust. It never rests on one simulated user, and it comes with a check that each one can tell a better agent apart, agreement reported with every score, and a verdict that says why it cannot call a close race.' },
      { label: 'What you get', category: 'A hosted simulation platform (Snowglobe, Coval, Cekura, Hamming, Okareo) billed per test or per minute, running your agent on its machines, or weeks building your own harness, mocks and scoring.', stack: 'Source you can read, running on your own machines on your key. It is τ²-bench pinned in a locked-down container, a gateway that holds the key, mocks drafted from your MCP tools, an offline check that your scenarios can fail an agent, a baseline and a gate for CI, a station in your browser, and the lab’s cost meter. As an arm in its lab it matched the lab’s scores within 5 points and declined to call a tie.' },
      { label: 'Why now', category: 'Teams are putting agents in front of customers this year, and simulation vendors sell their scores as a forecast of production while the research says the simulator itself moves the result.', stack: 'Screen on the shape the evidence supports before launch, on your own tools and data, and re-run it on every policy or model change for cents a conversation.' },
      { label: 'Who it is for', category: 'Teams building a support, sales or service agent that will talk to customers.', stack: 'A team with an agent in front of customers, or about to put one there, that wants a screen it can believe on its own tools, and a check that stops a worse release.' },
    ],
    flowTitle: 'One screen, start to finish',
    flow: [
      'You describe your domain as files. These are your policy, your MCP tool definitions with a small mock each (`sim mock` drafts them), some data, and scenarios with a hidden customer goal and the end state a correct agent leaves.',
      '`sim validate` proves each scenario offline and free. The expected actions run on your mocks, and every planted wrong ending, such as an over-eager refund, leaves a different end state, so the check would catch that agent.',
      '`sim assay` prints the grid and its estimate, runs a pilot, then every agent model under every simulated user in a locked-down container, plus the agent handed the expected actions, metered from your provider’s own records.',
      'You get pass rates with intervals, which simulated users can be trusted, how far they agree, and a verdict that names a winner only above the noise, or says why not.',
      '`sim baseline` stores how the agent you have now scores, with the criterion for a regression written in. After any change, `sim gate` runs the changed agent on the same tasks and says whether it got worse, and on which task.',
      'A failed conversation opens with what the customer wanted, what was said, what the check found and whose fault the rules make it. `sim station` shows all of it in a browser, on your machine.',
    ],
    defaults: [
      { pick: 'Two simulated users from two vendors', why: 'Swapping only the simulated user moved each agent 12.5 to 17.5 points, and every agent topped at least one leaderboard.', experiment: 'winner-flip' },
      { pick: 'The known-better check on', why: 'Three of five simulated users ranked the agent handed the expected actions no higher than the plain agent.', experiment: 'known-better' },
      { pick: 'A winner only above the noise', why: 'With agent and simulator fixed, τ²-bench’s published runs swung up to 12.5 points between trials.', experiment: 'noise-cost' },
      { pick: 'Report the access path with the score', why: 'The same Haiku 5.5 as the simulated user scored the same agent 72.5% through a flat plan and 82.5% through the API.', experiment: 'noise-cost' },
    ],
    armNote: 'Its own `sim assay` on the lab’s 40 retail tasks with DeepSeek V4.1 Flash and GLM-5.3 Flash as agents, under its default simulated users (GLM-5.3 Flash and Claude Haiku 5.5) and its known-better check.',
    armExperiment: 'stack-arm',
    measured: [
      { label: 'Pass rate within the lab’s on the same cell', value: '5 points or less', experiment: 'stack-arm' },
      { label: 'Tasks scored the same as the lab', value: '34–38 of 40', experiment: 'stack-arm' },
      { label: 'Verdict on two tied agents', value: 'No winner', experiment: 'stack-arm' },
      { label: 'Model spend per screened conversation', value: '0.52¢', experiment: 'stack-arm' },
    ],
    needs: ['Docker, on a laptop, a VM or a CI runner', 'Your own OpenRouter key (a dedicated one with a credit limit)', 'Your agent’s MCP tool definitions and policy, or the worked licence-desk example to start'],
    asOf: '2026-11-22',
    start: ['npx sim init', 'npx sim image', 'npx sim validate', 'npx sim doctor', 'npx sim station'],
    keyResult: 'In its own lab, it scored within 5 points of the lab’s own runs, matched 34–38 of 40 tasks, and declined to name a winner between two tied agents.',
    includes: [
      'The `sim` command, with `validate`, `assay`, `baseline`, `gate`, `triage`, `record`, `fidelity`, `report`, `status`, `mock`, `init` and `doctor`, each with `--json`.',
      'The station, the same Stack in a browser on your machine: the six steps of a screening, every command, settings, and Ask.',
      'τ²-bench 2.0.0, pinned, in a locked-down container behind a gateway that holds your OpenRouter key.',
      'Mocks drafted from your MCP tool definitions, and an offline check that your scenarios can fail an agent.',
      'A worked example, a licence help desk with eight tools, twelve scenarios and twenty-nine planted wrong endings, and a reference agent with one edit for the gate to catch.',
      'A Skill for coding agents, and a GitHub workflow that validates your scenarios on every pull request and runs the gate on a changed agent.',
      'Every release.',
    ],
    shot: [
      { kind: 'simulator', label: 'Customers' },
      { kind: 'agent', label: 'Agent model' },
      { kind: 'tool', label: 'Your tools' },
      { kind: 'judge', label: 'Verdict' },
    ],
  },
  {
    id: 'model-migration',
    track: 'model-migration',
    name: 'Model migration',
    status: 'available',
    summary: 'Record how your own calls behave on the model you run, replay them on the one you must move to, get a go or no-go, and prove each fix before your product takes it.',
    station: { label: 'Play a recorded switch', line: 'Step through one model switch, call by call' },
    pitch: {
      headline: 'Your model has a retirement date. Know what will break.',
      lede: 'Vendors now retire models every few months, and the replacement behaves differently on defaults, refusals and output shapes. Swapping the model ID and running your tests once cannot tell a real loss from noise. The model migration Stack keeps the old model’s answers to your own calls, runs the new model on the same calls several times, and says go or no-go, naming each case that was lost on every run.',
      card: 'The model migration Stack replays your own calls on the model you must move to, several times, and says go or no-go before the old one is retired.',
      proof: { label: 'See one pass rate hide 8 lost cases', experiment: 'named-successor' },
    },
    explainer: [
      { label: 'What it is', category: 'Testing a production AI feature when the model under it is replaced, because its vendor retires the one you run or you choose a cheaper one.', stack: 'A migration check that lives in your repository, as a `swap` command, a CI job and one local endpoint your product calls. It runs no code but its own and needs no Docker.' },
      { label: 'What it does', category: 'Sends your prompts to the new model and compares the answers with what you expect, usually once, often by eye or with a judge model.', stack: 'Records the current model’s answers to your own calls, several trials a case, and keeps them in git. Runs each candidate on the same calls the same number of times, grades every answer with typed checks, and reports go, no-go or no verdict with each lost case named. Where a case is lost it proposes the fix, a changed request or a rewritten prompt, replays it, and accepts it only when the replay holds. One endpoint then answers your product by name while the model behind the name changes.' },
      { label: 'Why you need it', category: 'One pass rate hides the loss. In the lab, a retiring model and its named successor passed the same share of trials, 79.5% and 80.0%, while 8 cases were lost on every trial. One run of each model showed 5 to 9 losses on another pair where four trials showed 2.', stack: 'A case counts as lost only when the old model passed every trial and the new one failed every trial. Cases the old model itself passes only sometimes are named as its noise, so nobody chases them.' },
      { label: 'What you get', category: 'An eval platform you host your traces on (Braintrust, LangSmith), a test runner now owned by a model vendor (Promptfoo), or a vendor’s own tool that rewrites prompts for its next model.', stack: 'Source you can read, run with your own keys on OpenRouter, on a vendor’s own API (OpenAI, Anthropic, Gemini, Vertex AI) or on a gateway of your own. The baseline is plain text in your repo, graded again every time the report is built, so a check you write next month still grades the old model after it is gone.' },
      { label: 'Why now', category: 'Six widely used models from three vendors stop answering between 30 November 2026 and 14 January 2027. A study of 17,703 repositories found 82% of migrations land after the shutdown date, when the old model can no longer be asked anything.', stack: 'Record the baseline first. After the retirement date, the old model’s answers are the one thing you cannot buy. Keep the baseline current and the next switch is one report.' },
      { label: 'Who it is for', category: 'Teams with an AI feature in production and a retirement notice in the inbox.', stack: 'The engineer or lead who has to say the switch is safe and put a name to it, and wants the same check on every switch after this one.' },
    ],
    flowTitle: 'One migration, start to finish',
    flow: [
      '`swap capture` drafts a case from each distinct call in a log of your real requests. A case is the request as your product sends it and typed checks on the answer, such as its JSON fields, the tool called and its arguments, or a refusal.',
      '`swap validate` proves the cases offline and free. Each expected answer passes its checks, and every wrong answer you list is caught.',
      '`swap baseline` records the current model’s answers, four trials a case, as plain text you commit. Do this before the retirement date.',
      '`swap assay` prints its estimate, runs a pilot call, then runs each candidate on the same cases and trials under a spend cap, metered from your provider’s own records.',
      'The report says go, no-go or no verdict. It names each case lost on every trial and what it failed on, the cases that are only noise, and what a parser will meet, with cost and seconds a call before and after.',
      '`swap adapt` answers a request the new model rejects or cuts off with one of three rules, which are no prefilled answer, a forced tool asked for in the instruction, and a raised reply limit. It replays the changed request and accepts the rule only when every trial passes.',
      '`swap port` has a model you name rewrite the system prompt the lost cases share. The candidate answers every case that sends that prompt again, and the rewrite is accepted only when that replay is a go.',
      '`swap serve` is one local endpoint in the OpenAI chat format. Your product sends a name, the config says which model answers it, and each accepted fix is applied on the way. `swap status` says which step you are on and the one next command.',
    ],
    defaults: [
      { pick: 'Four trials a side, and no verdict under three', why: 'One run of each model showed 5 to 9 cases lost where four trials showed 2, and two retiring models were unsteady on 16 of 100 cases.', experiment: 'one-run' },
      { pick: 'A case is lost only when it fails every trial', why: 'A retiring model and its successor passed 79.5% and 80.0% of trials while 8 cases were lost on every trial. The average did not show it.', experiment: 'named-successor' },
      { pick: 'The named successor is a candidate, never the default', why: 'Three of six successors that vendors name got a no-go on the lab’s 100 calls.', experiment: 'named-successor' },
      { pick: 'A rewritten prompt is accepted only after every case is replayed on it', why: 'A rewrite shown the lost cases won back all 10 on every trial, and for one successor it failed another case the old model always passed.', experiment: 'prompt-port' },
      { pick: 'A request rule is accepted only when every trial of the replay passes', why: 'Three successors rejected a prefilled answer on every trial. The three request rules, replayed, fixed all 8 breaks they answer.', experiment: 'request-breaks' },
      { pick: 'The answer’s shape reported beside the verdict', why: 'Two retiring models fenced all 160 JSON answers and their successors mostly did not, where every check still passed.', experiment: 'shape-cost' },
    ],
    armNote: 'The lab’s records were made and graded by the Stack itself, so the arm checks its grading. A grader written for the lab from the suite’s checks alone, sharing no code with the Stack, graded all 4,400 stored answers again.',
    armExperiment: 'stack-arm',
    measured: [
      { label: 'Answers graded the same by the lab’s own grader', value: '4,400 of 4,400', experiment: 'stack-arm' },
      { label: 'Verdicts the lab’s own rule also reached', value: '6 of 6', experiment: 'stack-arm' },
      { label: 'Named successors given a no-go', value: '3 of 6', experiment: 'named-successor' },
      { label: 'Cases lost on every trial at the same pass rate', value: '8 of 100', experiment: 'named-successor' },
      { label: 'Request breaks fixed by a rule on replay', value: '8 of 8', experiment: 'request-breaks' },
      { label: 'Lost cases a rewritten prompt won back', value: '10 of 10', experiment: 'prompt-port' },
    ],
    needs: ['Node 22 or later, on a laptop or a CI runner. No Docker', 'A key for the model you run and for each candidate (OpenRouter, a vendor’s own API or your own gateway), with a credit limit', 'A log of your real calls, or cases written by hand, or the worked support-desk example to start'],
    asOf: '2026-12-01',
    start: ['npx swap init', 'npx swap validate', 'npx swap doctor'],
    keyResult: 'In its own lab, a second grader agreed with it on all 4,400 answers and all 6 verdicts, and it gave 3 of 6 named successors a no-go.',
    includes: [
      'The `swap` command, with `capture`, `validate`, `baseline`, `assay`, `report`, `adapt`, `port`, `serve`, `status`, `init` and `doctor`, each with `--json`.',
      'Three request rules and a prompt rewrite, each replayed on the candidate and accepted only when the replay holds.',
      'One local endpoint in the OpenAI chat format, so your product sends a name while the model behind it changes.',
      'Typed checks on JSON fields, values, numbers within a tolerance, the tool called and its arguments, and refusals, with no judge model.',
      'A baseline kept as plain text in your repo and graded again every time the report is built.',
      'A worked example, a support desk with seven cases and sixteen planted wrong answers.',
      'A Skill for coding agents, a GitHub workflow template, and every release.',
    ],
    shot: [
      { kind: 'page', label: 'Your calls' },
      { kind: 'model', label: 'Old and new' },
      { kind: 'database', label: 'Kept answers' },
      { kind: 'gate', label: 'Go or no-go' },
    ],
  },
]

/** What a team gets with any Stack. */
export const STACK_PROMISES: { title: string; detail: string }[] = [
  { title: 'The stack that won, built', detail: 'Each Stack implements the stack that won in one track’s lab, with its defaults set by what the lab measured, not by what sounds advanced.' },
  { title: 'The measurement inside', detail: 'The lab’s recorder and grader ship with it. Each Stack’s `assay` command runs the same measurement on your own tasks. It reports pass rate on hidden checks, cost from your provider’s own records, and time.' },
  { title: 'Your keys, your infrastructure', detail: 'It runs in your CI with your own model key. There is no hosted service between you and the model, and the agent never holds the key.' },
  { title: 'Source you can read', detail: 'Every line is yours to read, change and reuse, under the Apache 2.0 licence.' },
  { title: 'Kept current with the evidence', detail: 'When a track’s results change a pick, the Stack’s defaults change with it and the change cites the result, so you pull an update instead of starting over.' },
]

/** The rules that keep building a Stack from bending the measurements. */
export const STACK_INDEPENDENCE: string[] = [
  'A Stack runs as an arm in its own track’s lab, on the same tasks, sandbox, checks and cost meter as every other option, and its results are published whether it wins or loses.',
  'It is built only from patterns the lab recommends and from open-source parts. No vendor pays to be in a Stack.',
  'A track where we publish a Stack says so beside its Players table, and Stacks are never ranked there.',
]

export const STACK_QUESTIONS: [string, string][] = [
  ['How do I get one?', 'Install it from the public npm registry with `npm i @stackassay/stack-<track>`. Every Stack is free and open source under the Apache 2.0 licence, and the source is at github.com/orionfold/stackassay-stacks.'],
  ['Is it a hosted service?', 'No. It runs in your own CI and calls the model with your own key. We never see your code or your tickets.'],
  ['What does running it cost?', 'Your CI minutes plus model spend on your key. In the lab, a factory ticket cost about 1¢ on Haiku 5.5 with the reviewer on, and a harness run on a hard task under half a cent. Your tasks will differ, which is what each Stack’s `assay` command is for.'],
  ['Which models does it support?', 'Any model your OpenRouter key can call. The lab measured Claude Haiku 5.5; measure others on your tasks before you switch.'],
  ['How do updates work?', 'Each Stack’s release notes are at the end of its section above and in an Atom feed. Upgrade with `npm i @stackassay/stack-<track>@latest`, or let Renovate or Dependabot open the upgrade.'],
  ['Why should I trust a lab that builds its own Stacks?', 'Because the Stack is measured in public like everything else, with its losses included. The rules are above and on the About page.'],
]

/**
 * Stack Assay is free and open source (2026-12-28): the research, every Stack and Assay Platform, under the Apache 2.0
 * licence, published by Orionfold LLC. One place for the words and the addresses, so every page says the same.
 */
export const OPEN_SOURCE = {
  licence: 'Apache 2.0',
  short: 'Free and open source (Apache 2.0)',
  line: 'Free and open source under the Apache 2.0 licence.',
  repo: 'https://github.com/orionfold/stackassay-stacks',
  repoLabel: 'github.com/orionfold/stackassay-stacks',
  platformPackage: '@stackassay/platform',
}

/** The install line for a Stack, from the public npm registry. Pure. */
export const stackInstall = (id: string) => `npm i @stackassay/stack-${id}`
