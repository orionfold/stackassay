/**
 * Assay Platform's product facts, shared by its page (PlatformPage.tsx) and the Lab to Platform story
 * (scripts/stories/compile.ts, `:::platform` and `:::screen`). Screenshots are from a demo instance: a made-up business
 * with sample runs (public/platform/screens/), never from our own.
 */

import { TRACKS } from '@stackassay/tracks'

/** What Platform changes for its owner, as changes in the reader, and Ask, its flagship (founder, 2026-11-25; messaging frame). Counts come from the lab's data. `short` is the same value in one line, for Home's band beside the picture. */
export function platformValues() {
  const experiments = TRACKS.reduce((n, t) => n + t.experiments.length, 0)
  const findings = TRACKS.reduce((n, t) => n + t.findings.length, 0)
  return [
    {
      title: 'Know by morning what got worse',
      short: 'Each Stack\u2019s assay runs on your projects and names what got worse.',
      text: 'Each Stack\u2019s assay runs on your own projects and tasks on a schedule, on your hardware with your own keys, and names what got worse the morning after. Our experiments re-run on your stack, with your result beside ours.',
    },
    {
      title: 'Start from the stack that won, not a blank page',
      short: 'Every Stack in one install, updated when the lab measures better.',
      text: 'Every Stack in one install, including the ones we ship later. They are the stacks that won in the lab, as code you own, each updated when the lab measures something better, so you pull an update instead of starting over.',
    },
    {
      title: 'Ask the lab, and get a checked answer',
      short: 'The whole lab one question away, with every number checked.',
      text: `${TRACKS.length} tracks, ${experiments} experiments, ${findings} findings, the Stacks and the stories, with your own runs, one question away on every page. Your model answers from those sources only, and every number is checked against them before you see it.`,
    },
  ]
}

/** Assay Platform beside doing it yourself, row by row, like a Stack beside its category (Stacks.tsx Explainer). */
export const PLATFORM_EXPLAINER: { label: string; category: string; platform: string }[] = [
  {
    label: 'What it is',
    category: 'Public benchmarks, leaderboards and vendor reports, plus whatever evals your own team writes and keeps running.',
    platform: 'Stack Assay\u2019s lab installed on your machine or server, with every Stack included, free and open source.',
  },
  {
    label: 'What it does',
    category: 'Tells you how a model or tool did on someone else\u2019s tasks, on the day they ran them.',
    platform: 'Two things in one install. You control your own evals. Each Stack\u2019s assay runs on your projects on a schedule and names what got worse, and our experiments re-run on your stack beside our results. And you start from the stacks that won, with every Stack updated when the lab measures something better and Ask putting every track, finding and Stack one question away on your own model.',
  },
  {
    label: 'Why you need it',
    category: 'Public numbers rarely match your work, and a new model or harness version can change a result without anyone telling you.',
    platform: 'A regression shows up on Home, and as a desktop notice, the morning after the run that found it, with the task and the arm that broke.',
  },
  {
    label: 'What you get',
    category: 'Engineering time on a harness, a sandbox, graders, a dashboard, and someone to keep them current.',
    platform: 'Software you run. It is every Stack, the runner, each Stack\u2019s sandbox and grader, the dashboard, Ask, the Guide and the docs, with every release. Bring your own model key, or your Claude Code or Codex plan.',
  },
  {
    label: 'Why now',
    category: 'Models, harnesses and agent tools ship new versions every few weeks, and each one can move cost and quality.',
    platform: 'Suites run again when a Stack updates, and Updates waiting lists what the lab published since you last looked, ranked by what you run.',
  },
  {
    label: 'Who it is for',
    category: 'Any team building on AI.',
    platform: 'A company that wants every Stack and its own tasks measured on a schedule, on its own hardware, with no data leaving it.',
  },
]

/** The tour: one screenshot of a working instance per feature, each with what it shows. Sizes are the files' own. */
export const PLATFORM_TOUR: { id: string; title: string; text: string; alt: string; w: number; h: number; narrow?: boolean }[] = [
  {
    id: 'ask-track',
    title: 'Ask the lab, on your own model',
    text: 'The whole lab is one question away on every page, with every track\u2019s findings, experiments, picks and measured numbers, the Stacks, the stories, and your own re-runs. Your model answers from those sources only, and Platform checks every number in the answer against them before showing it, with each source named. Three suggested questions fit the page you are on, and your past answers stay on your instance.',
    alt: 'Ask in the Guide panel on the agent harnesses track: which harness costs least per solved task, answered with the lab\u2019s cost per solved task for four harnesses and the owner\u2019s own re-run, three named sources, and three suggested questions above the prompt.',
    w: 2560,
    h: 1600,
  },
  {
    id: 'ask-run',
    title: 'Ask about your own runs',
    text: 'On a run, Ask answers from that run, the run before it and its suite. Ask it what got worse, which arm did best or what a pass cost. It says plainly when the records do not explain something, instead of guessing.',
    alt: 'Ask on a run page of the Web tickets suite: what got worse in this run, answered with one model\u2019s pass rate falling outside the noise band, the two tickets that now fail and the rise in cost per pass, with seven named sources from the run and the run before.',
    w: 2560,
    h: 1600,
  },
  {
    id: 'signal-read',
    title: 'Signal makes the call on every claim in a post',
    text: 'A letter or a launch takes over your feed, and the team spends a week arguing about whether to change the plan. Paste the link instead. Your own model breaks the post into claims and gives each one a call, ignore, watch, test or decide. Platform checks the reply before you see it, and a verdict may only cite recorded runs, the lab\u2019s and your own, so you leave with a short list of what to run this week and what to drop. Here a vendor\u2019s claim that a pipeline of agents beats one agent comes back contradicted. In the lab\u2019s run the pipeline cost 3.8 times as much for the same result.',
    alt: 'Signal on a demo instance: the owner\u2019s read of a vendor post titled Why your next engineering hire is a team of agents, with two claims to decide, one to test, one to watch and two to ignore. The first claim, that a pipeline produces better code than one agent at the same cost, is marked contradicted by recorded runs, with four claims ledger entries named and a link to re-run the experiment.',
    w: 2560,
    h: 2000,
  },
  {
    id: 'signal-tripwires',
    title: 'A tripwire for what nobody can settle today',
    text: 'Some claims can only be watched, and a note to look again in March gets lost. Set a line on one of your suites, a pass rate or a cost per pass. Platform checks it against every finished run and puts it on Home when it is crossed.',
    alt: 'Two tripwires on a demo instance: one crossed, where a coding harness\u2019s cost per pass rose past the line the owner set, and one holding, where the booking assistant\u2019s pass rate is still above its line.',
    w: 2464,
    h: 558,
  },
  {
    id: 'home-worse',
    title: 'What got worse comes first',
    text: 'Home opens on what changed. First come the suites whose last run named a regression, then every suite with its last result, its cost and its next run. A suite also runs on its own when a Stack update lands, so a release that breaks one of your tasks shows up here.',
    alt: 'Home on a demo instance: What got worse lists three suites, Web tickets with three regressions, API coding tasks with two and Booking assistant model switch with two, above a table of six suites with their Stack, project, last run, cost and next run.',
    w: 2528,
    h: 1604,
  },
  {
    id: 'home-updates',
    title: 'Updates waiting, ranked by what you run',
    text: 'New tracks, findings, Stack releases and stories from the lab wait on Home, the ones that touch your profile first, each with why it matters to you. Mark one read or all of them.',
    alt: 'Updates waiting on Home: five things changed since the owner last looked. First two Stack releases, Agent harnesses and Software factories, each with a line on why it matters to this owner, then the idea brief the business starts from, then two new Signal reads, each with a link to mark it read.',
    w: 1536,
    h: 1026,
  },
  {
    id: 'track-rerun',
    title: 'Re-run our experiments on your stack',
    text: 'Every experiment says whether it can run outside our lab. Where a Stack\u2019s assay measures the same thing, Re-run runs it on your project, inside the Stack\u2019s sandbox and under its budget, then sets your result beside ours arm by arm and says whether it agrees or differs.',
    alt: 'Run it on your stack on the agent harnesses track: the owner\u2019s re-run agrees with the lab on pass rate for three harnesses, and differs from it on cost per solved task, shown arm by arm beside the lab\u2019s results.',
    w: 2528,
    h: 1800,
  },
  {
    id: 'stack-assays',
    title: 'Your assays on every Stack page',
    text: 'Each Stack page carries your suites for that Stack, with the last result, what it spent and Run now within your caps.',
    alt: 'Your assays on the agent harnesses Stack page: one suite, API coding tasks, with its project, Run now within its budget, and its last run with 13 of 18 passed and two regressions.',
    w: 1536,
    h: 512,
  },
  {
    id: 'story',
    title: 'The lab\u2019s research, inside your instance',
    text: 'Tracks, Findings and the lab stories open inside Platform, read offline from the release, with their figures. The menu is the public site\u2019s, so nothing needs relearning.',
    alt: 'A lab story open inside Assay Platform: the simulated customers story with its title, summary, download links and its first figure, under the Ideas, Signal, Tracks, Stacks, Your lab and Stories menu.',
    w: 2560,
    h: 1600,
  },
  {
    id: 'menu-lab',
    title: 'The lab, then your lab',
    text: 'The header has the same menus as this site, and they open as you point at them. Your lab holds what is yours: Home, your assays, your runs and Inform.',
    alt: 'The Your lab menu open in Assay Platform\u2019s header, between Stacks and Stories: Home, Assays, Runs and Inform, each with a line on what it holds, beside the map of the tracks with the owner\u2019s Stacks lit.',
    w: 2560,
    h: 920,
  },
  {
    id: 'menu-modules',
    title: 'Your own modules, built by your coding agent',
    text: 'The spreadsheet that tracks renewals, the list of customers stuck in onboarding. Every business runs on pages like these, and they live everywhere except beside your AI stack. One command writes a working module, and a skill for Claude Code and Codex turns one sentence into a page of your own records. What the module knows also shows in the Guide, on Home and in Ask, and it sits in the menu under your business\u2019s name, beside Today, Decisions, Stack ideas, Health and Reference.',
    alt: 'The Modules menu in two columns: Platform\u2019s modules Today, Decisions, Stack ideas, Health and Reference, and Tallowbrook OS with the business\u2019s own Clinic onboarding and Renewals modules.',
    w: 2560,
    h: 980,
  },
  {
    id: 'profile',
    title: 'A profile that orders the lab for you',
    text: 'A short interview on your own model learns what you run, your business and what matters most. Every answer is shown before it is saved. The tracks are ranked from it, each with its reason, and a re-run that differs from ours or a regression moves its track up.',
    alt: 'Your profile: six interview steps done, and the tracks ranked for the business with the reason for each, starting with agent harnesses, software factories and agent simulation.',
    w: 2880,
    h: 1800,
  },
  {
    id: 'guide',
    title: 'The Guide keeps the next step in reach',
    text: 'Where you are in setup, what waits on you and the next experiment worth running within your caps, one key away on every page, beside Ask.',
    alt: 'The Guide tab of the panel: six setup steps done, a run that did not start because it would pass its monthly cap, a suggested re-run within the owner\u2019s caps, and a Stack update.',
    w: 960,
    h: 1592,
    narrow: true,
  },
]

/** What Platform is, in one line, and what an install holds (the page's What you get, the story's `:::platform includes`). */
export const PLATFORM_FOR = 'For a company that wants to control its own evals and build on every Stack, with the whole lab one question away.'
export const PLATFORM_INCLUDES: string[] = [
  'Ask, with every track, finding, Stack and story one question away on every page, answered by your own model with every number checked',
  'Every Stack, including the ones we ship later',
  'Stack Assay self-hosted in your cloud or on-prem, with runner, sandbox and grader',
  'Your own tasks, re-run on a schedule, with alerts when a release changes a result',
  'Inform, which recommends a stack for your projects, with your own keys or your Claude Code or Codex subscription',
  'A dashboard of every run, with its trace and its cost',
  'Our experiments re-run on your stack beside our results, and every track ranked for your business',
]

/** Rows of the comparison table: [feature, in a Stack, in Platform]. */
export const PLATFORM_COMPARISON: [string, boolean | string, boolean | string][] = [
  ['Stacks included', 'One', 'Every Stack'],
  ['Recorder and grader (each Stack’s `assay` command)', true, true],
  ['Open-source code (Apache 2.0)', true, true],
  ['Runs in your CI with your own model key', true, true],
  ['Self-hosted runner, sandbox and dashboard', false, true],
  ['Your tasks re-run on a schedule, with release alerts', false, true],
  ['Ask the lab about every track, Stack and story, on your own model', false, true],
  ['Inform on your own projects', false, true],
]

/** Each way Platform calls us, as Privacy lists them (privacy/#software). Backticks mark code. */
export const PLATFORM_SENDS: string[] = [
  'For new lab content, it fetches the public list of what we publish at most every six hours, sending nothing but the request. Said once on Home, off with one click there or `PLATFORM_CONTENT_FEED=0`.',
  'For Own this Stack, only when you press Send, it sends your note and contact details, so we can reply.',
]

/** Install and first start, as Platform's README gives them. */
export const PLATFORM_INSTALL: string[] = [
  'npm i -g @stackassay/platform',
  'assay-platform                    # prints a one-time setup token; open http://127.0.0.1:8788/',
  'assay-platform doctor             # checks the machine and the instance, and says what to fix',
]

/** The home screenshot, the page's hero and the story's. */
export const PLATFORM_HERO = {
  id: 'home-hero',
  alt: 'Assay Platform Home for a demo business, Tallowbrook: its AI stack on the lab\u2019s track map, with the Stacks it runs, its runs, regressions caught and spend against its caps, under the Ideas, Signal, Tracks, Stacks, Your lab and Stories menu.',
  w: 2880,
  h: 1800,
}
