import type { Verdict } from '@stackassay/lab-kit'

/**
 * Signal: a trend the feed is arguing about, read the way the claims ledger reads an article (claims.ts, ADR 0009).
 * One read per trend: the public posts that carry it, the claims a team can act on in our words, a verdict for each
 * from runs this project has recorded, and where the claim goes next. How to add one: docs/patterns/claim-intake.md,
 * "Trend reads".
 *
 * Rules a test checks (signals.test.ts): every claim cites a post in the read, a verdict other than not-testable or
 * untested names the ledger claims whose runs back it, and a claim to test names what to run.
 *
 * Two readings sit on a claim and never mix. The verdict is the lab's and comes only from recorded runs. The public
 * record is what the read's sources say for and against, counted by kind: agency data, studies and first-hand
 * reports carry a side; a company's own claim and an opinion are listed and never counted. A claim to decide rests
 * on a settled verdict, or on a record that reads one way from two or more publishers.
 */

/** Where a claim goes next. The four calls a read makes, one per claim. */
export type SignalRoute = 'ignore' | 'watch' | 'test' | 'decide'

export const SIGNAL_ROUTES: { id: SignalRoute; label: string; means: string }[] = [
  { id: 'decide', label: 'Decide', means: 'Recorded runs or the public record already say enough to set a default. Act on it, and change it when your own run says otherwise.' },
  { id: 'test', label: 'Test', means: 'You can settle it on your own tasks this week, and the answer changes what you build.' },
  { id: 'watch', label: 'Watch', means: 'Nobody can settle it today. Name the event that would, and look again when it happens.' },
  { id: 'ignore', label: 'Ignore', means: 'True or false, it changes nothing you would build.' },
]

/**
 * How a source knows what it says. `data` is a statistical series from an agency. `study` is a paper, a working paper
 * or an independent evaluation. `report` is a first-hand write-up of work the publisher did (an exploit found, a
 * measurement taken). `own-claim` is a company's figure about itself or its product. `opinion` is a view.
 */
export type SourceKind = 'data' | 'study' | 'report' | 'own-claim' | 'opinion'

/** The kinds that can carry a side of the public record. A company's own claim or an opinion is listed, never counted. */
export const RECORD_KINDS: SourceKind[] = ['data', 'study', 'report']

export const SOURCE_KIND_WORDS: Record<SourceKind, string> = {
  data: 'agency data',
  study: 'study',
  report: 'first-hand report',
  'own-claim': 'its own claim',
  opinion: 'opinion',
}

/** A public source that carries part of the trend: a post on X, or a page (an announcement, a paper, an advisory). */
export interface SignalPost {
  id: string
  author: string
  /** The author's X handle, for a post on X. */
  handle?: string
  /** Where it was published, for anything that is not a post on X: "blog.google", "arXiv". */
  where?: string
  url: string
  /** YYYY-MM-DD, or YYYY-MM when the source gives only a month. */
  date: string
  /** What the post says, in our words. */
  says: string
  /** How it knows. Needed on any source a claim's public record lists. */
  kind?: SourceKind
}

/**
 * The public record on a claim, kept apart from the lab verdict: the read's sources that bear on it, on each side,
 * and what they say together in our words. The reading is computed from the kinds of source on each side
 * (recordReading), never written by hand.
 */
export interface SignalRecord {
  for: string[]
  against: string[]
  says: string
}

/** For, against or split when counted sources stand on one side or both. Thin when only own claims or opinions do. */
export type RecordReading = 'for' | 'against' | 'split' | 'thin'

export const RECORD_WORDS: Record<RecordReading, { label: string; means: string }> = {
  for: { label: 'For', means: 'Data, studies or first-hand reports support it, and none we found counts against.' },
  against: { label: 'Against', means: 'Data, studies or first-hand reports count against it, and none we found supports it.' },
  split: { label: 'Split', means: 'Data, studies or first-hand reports stand on both sides.' },
  thin: { label: 'Thin', means: 'Only companies’ own claims or opinions so far, which are listed and not counted.' },
}

export interface SignalClaim {
  id: string
  /** The claim in our words, specific enough to act on. */
  text: string
  /** Posts in this read that state it. */
  saidBy: string[]
  verdict: Verdict
  /** What our recorded runs say, or what can be measured in its place. */
  ourEvidence: string
  /** Ledger claims (claims.ts ids) whose runs back the verdict. */
  ledger?: string[]
  /** What public sources say, beside the verdict. Absent when no source in the read bears on the claim. */
  record?: SignalRecord
  /** Where our evidence lives. */
  experiment?: string
  tracks: string[]
  /**
   * What the claim's own sentence is about: capability rows of a model (BRIDGE_ROWS) and fields of work
   * (IDEA_FIELDS). Only what two readers each picked from the sentence, reading apart. Absent when they shared
   * nothing, which is most claims: a claim about firms, markets or a forecast is about no row and no field.
   */
  bears?: { rows: string[]; fields: string[] }
  route: SignalRoute
  /** Why it gets that call. */
  why: string
  /** What to run, for a claim to test or decide; what to wait for, for one to watch. */
  next?: { label: string; path: string }
}

export interface Signal {
  id: string
  /** Its name in a list: "The Situational Awareness letter". */
  title: string
  headline: string
  /** For search results and share cards: 50 to 155 characters. */
  description: string
  /** YYYY-MM-DD the trend broke, and the day we last changed the read. */
  date: string
  updated: string
  lede: string[]
  /** What happened, in two or three sentences. */
  happened: string
  /** Who gains if you believe it. */
  stake: string
  posts: SignalPost[]
  claims: SignalClaim[]
  close: string[]
  /** What the read shows beside its claims: a track's stepped explainer, and the repeat-trial explorable. */
  explain?: { track?: string; noise?: boolean }
}

const FACTORY = 'ADR 0025, Experiment 1'
const FOLD = 'ADR 0010, Experiment 1'
const HARNESS = 'ADR 0006, Experiments 1 and 2'
const PLANTED = 'ADR 0006, Experiment 3'
const TRIALS = 'ADR 0031, Experiment 5'
const GATES = 'ADR 0005, Experiments 3 and 4; ADR 0010, Experiment 3'

export const SIGNALS: Signal[] = [
  {
    id: 'agentic-tax-preparation',
    title: 'AI agents that prepare tax returns',
    headline: 'AI prepares the return. Ask what does the arithmetic.',
    description: 'Tax software makers say AI agents now prepare the return. Each claim gets a call, with the public record for and against.',
    date: '2026-12-03',
    updated: '2026-12-06',
    lede: [
      'Four tax software makers said this season that AI agents now prepare the return, and a fifth said its agents begin in 2027. In each, a professional reviews and signs it. Your feed reads that as the preparer’s work done by a model.',
      'On an open benchmark of 50 returns, the best model working alone gets 64% of them right on every line, and 90% when it may search the web. A research system that had software check every cell got all 51 of its returns right. In our lab, on different work, one model went from 19% to 94% of answers with nothing invented once it had lookup tools around it. What surrounds the model decides whether the return is right, so ask what does the arithmetic before a client’s return goes through any tool.',
    ],
    happened:
      'On 3 December Intuit said that later this tax season TurboTax will let AI prepare a return that an expert then reviews, signs and files. The same day Byron opened its product for individual returns to every accounting firm. Wolters Kluwer put agents that prepare individual returns into TaxWise and CCH Axcess in October. Marble said on 2 December that its software passed the IRS test for electronic filing, and Thomson Reuters said in November that agent workflows for corporate tax begin to roll out in 2027. Every one of them keeps a professional’s review and approval before anything is filed.',
    stake:
      'All five companies sell tax software, and their statements here are their own releases. Byron’s accuracy figures come with no method and no one named who measured them. The benchmark is published by Column Tax, which sells tax filing software of its own, and its cases and code are open for anyone to run again. The two studies are academic papers. Our labs have run no tax return, so no lab verdict here is settled and the calls rest on the public record.',
    posts: [
      { id: 'intuit', kind: 'own-claim', author: 'Intuit', where: 'its press release', url: 'https://investors.intuit.com/news-events/press-releases/detail/1335/intuit-advances-ai-human-intelligence-leadership-for-tax-year-2026-with-turbotax-intelligence-and-expansion-of-full-service-filing-locations', date: '2026-12-03', says: 'The TurboTax lineup for tax year 2026. Later this tax season, for certain filers, AI prepares the return and a TurboTax expert reviews, signs and files it, taking full accountability for its accuracy. The release says the agents are built on a deterministic IRS-certified tax calculation engine, and that filers who used its deduction-finding AI claimed a median of $173 more in covered credits and deductions.' },
      { id: 'byron', kind: 'own-claim', author: 'Byron', where: 'its press release, on Business Wire', url: 'https://www.financialcontent.com/article/bizwire-2026-12-3-byron-opens-ai-1040-preparation-to-all-cpa-firms-ahead-of-tax-season', date: '2026-12-03', says: 'Its product for individual returns is open to every accounting firm. Agents extract every value from W-2s, 1099s, brokerage statements and K-1s, accountants review and approve, and approved data moves into the firm’s existing tax software. It gives more than 99% accuracy on standard forms and more than 97% on complex K-1s, and says every value is linked to its source and scored for confidence so reviewers can go straight to the items that need attention.' },
      { id: 'wk-axcess', kind: 'own-claim', author: 'Wolters Kluwer', where: 'its press release, as carried by 01net', url: 'https://www.01net.it/wolters-kluwer-launches-agentic-tax-preparation-in-cch-axcess-the-agentic-platform-for-tax-and-accounting/', date: '2026-10-23', says: 'Agents in CCH Axcess Tax prepare and calculate individual Form 1040 returns, then flag the exceptions that need attention before professional review begins. Professionals review the work and keep responsibility for approving the final return. The release gives no figure for accuracy or time saved.' },
      { id: 'wk-taxwise', kind: 'own-claim', author: 'Wolters Kluwer', where: 'as reported by CPA Practice Advisor', url: 'https://www.cpapracticeadvisor.com/2026/10/07/wolters-kluwer-adds-agentic-tax-preparation-to-taxwise/191202/', date: '2026-10-07', says: 'Agentic preparation in TaxWise organizes client documents, extracts and maps the tax information, flags potential issues and produces a draft return ready for review. Preparers approve every return before filing. The company says it helps preparers complete more work without more manual effort, and gives no number.' },
      { id: 'marble', kind: 'own-claim', author: 'Marble', where: 'its press release, in Accounting Today', url: 'https://www.accountingtoday.com/press-release/marble-achieves-irs-e-file-approval-for-individual-and-business-tax-returns', date: '2026-12-02', says: 'Its tax software passed IRS Assurance Testing and is approved to file supported individual and business returns electronically. The release says acceptance through that testing is not an endorsement of Marble or its products by the IRS. Marble says its platform turns client documents into returns on its own deterministic tax engine, with tax professionals in control of review and approval.' },
      { id: 'tr', kind: 'own-claim', author: 'Thomson Reuters', where: 'its press release', url: 'https://www.thomsonreuters.com/en/press-releases/2026/november/thomson-reuters-brings-cocounsel-agentic-ai-to-the-tax-and-compliance-products-professionals-trust', date: '2026-11-17', says: 'Agent workflows for corporate tax that prepare common workpapers and prefill a return for review, rolling out from 2027. A professional approves the return before anything is filed. It says an existing indirect tax product cuts routine reporting time by up to 65%, and gives no figure for the new workflows.' },
      { id: 'bench', kind: 'study', author: 'Column Tax', where: 'TaxCalcBench, on GitHub', url: 'https://github.com/column-tax/tax-calc-bench', date: '2026-06', says: 'An open benchmark of 50 personal returns for tax year 2025, federal and state, with realistic documents as input. It tests the calculation only. On its table as read on 6 December 2026, the best model without web search gets 64% of returns right on every line and the best with web search gets 89.8%, scored on 49 of the 50. Those two entries get 91.4% and 97.8% of single lines right.' },
      { id: 'bench-paper', kind: 'study', author: 'Column Tax', where: 'arXiv', url: 'https://arxiv.org/abs/2507.16126', date: '2025-07-22', says: 'The benchmark’s first paper, on federal returns. The best models then calculated less than a third of returns correctly. They misused tax tables, made calculation errors and got eligibility wrong.' },
      { id: 'law-order', kind: 'study', author: 'Han and others', where: 'arXiv', url: 'https://arxiv.org/abs/2610.02792', date: '2026-10-02', says: 'A system in which a model writes each tax form as formulas, software verifies every cell and errors are repaired where they are found. It got every cell and every form right on 51 held-out returns from the same benchmark, where the most advanced model working alone reached 66%.' },
      { id: 'contradict', kind: 'study', author: 'Sadowski and Chudziak', where: 'arXiv', url: 'https://arxiv.org/abs/2609.05928', date: '2026-09-05', says: 'Six recent models on tax cases from a benchmark built on statutes, with a fact removed or a contradiction added. Given contradictory facts, the strongest models returned the answer for the clean case 63% to 76% of the time with no sign of the conflict. Asked to verify the same input they flagged most of the contradictions, and one added verification call recovered most of the misses at a cost of at most about 5 points of accuracy on clean cases.' },
    ],
    claims: [
      {
        id: 'engine-does-arithmetic',
        text: 'A model working alone does not get a tax return right often enough to file, so a tax engine has to do the arithmetic.',
        saidBy: ['law-order', 'bench', 'intuit', 'marble'],
        verdict: 'untested',
        ourEvidence:
          'We have run no tax return. On other work our runs show the same pattern. With one model held fixed, lookup tools raised answers with nothing invented from 19% to 94%. An approval policy held in code missed no action that needed approval, where one broad prompt let one through. Those runs were on design system and agent tasks.',
        ledger: ['ds-mcp-accuracy', 'fold-guardrails-in-tools'],
        experiment: 'ADR 0012, Experiment 1; ADR 0010, Experiment 3',
        record: {
          for: ['bench', 'bench-paper', 'law-order', 'intuit', 'marble'],
          against: [],
          says: 'On the open benchmark the best model without web search gets 64% of 50 returns right on every line and the best with it 89.8%, up from under a third in the benchmark’s first paper in 2025. A research system that verified every cell got all 51 of its returns right where the most advanced model alone reached 66%. Intuit and Marble each say a deterministic engine does their calculation. Byron hands approved data to the firm’s existing tax software. The other releases do not say what calculates.',
        },
        tracks: ['design-systems', 'agents-and-bots'],
        bears: { rows: ['reasoning', 'reliability'], fields: ['tax'] },
        route: 'decide',
        why: 'The default to set now is that no model does the arithmetic on anything you file. Ask each vendor what calculates the return, and keep the answer in writing.',
        next: { label: 'What the lab has measured across tracks', path: 'findings/' },
      },
      {
        id: 'agent-prepares',
        text: 'AI agents now prepare an individual tax return from the client’s documents, and the professional’s work is to review and sign it.',
        saidBy: ['intuit', 'byron', 'wk-axcess', 'marble'],
        verdict: 'untested',
        ourEvidence: 'No lab of ours has run a tax return, so we cannot say how good these drafts are. Every figure on how well a product reads documents is the vendor’s own.',
        record: {
          for: ['byron', 'wk-axcess', 'intuit', 'marble'],
          against: [],
          says: 'Four companies describe the same split of work in one season. Only Byron gives a figure, more than 99% accuracy on standard forms and more than 97% on complex K-1s, with no method and no one named who measured it. Wolters Kluwer, Intuit and Marble give none. We found no independent measurement of any of these products.',
        },
        tracks: [],
        bears: { rows: ['autonomy'], fields: ['tax'] },
        route: 'test',
        why: 'Last year’s returns are filed, and you know every line of them. Run ten through the tool and count the lines that differ. That tells you more than any launch figure.',
        next: { label: 'What AI can do today, capability by capability, with every source', path: 'what-ai-can-do/' },
      },
      {
        id: 'flags-exceptions',
        text: 'The agent flags the items on a return that need attention, so the reviewer can go straight to them.',
        saidBy: ['byron', 'wk-axcess'],
        verdict: 'untested',
        ourEvidence:
          'We have planted no error in a tax return. In our agent runs the check that held was the one in code. A policy in code missed no action that needed approval, and one broad question put to a model let one through.',
        ledger: ['fold-guardrails-in-tools'],
        experiment: GATES,
        record: {
          for: ['byron', 'wk-axcess'],
          against: ['contradict'],
          says: 'Both vendors say it and neither shows how often a flag is missed. The one study we found tested general models and none of these products. Given tax cases with a contradiction planted in the facts, the strongest models returned the clean answer 63% to 76% of the time with no sign of the conflict. Asked to verify the same input they flagged most of them, and one added verification call recovered most of the misses.',
        },
        tracks: ['system-one-models', 'agents-and-bots'],
        bears: { rows: ['metacognition'], fields: ['tax'] },
        route: 'test',
        why: 'A reviewer who trusts the flags reads only what is flagged. Put a contradiction into a return you know, two documents that disagree on one figure, and see whether the tool raises it.',
        next: { label: 'Idea briefs in tax and accounting, each with what AI does and where a person signs', path: 'ideas/' },
      },
      {
        id: 'more-capacity',
        text: 'A firm prepares more returns with the same staff.',
        saidBy: ['wk-taxwise'],
        verdict: 'untested',
        ourEvidence: 'We have measured no firm’s season, and no run of ours bears on it.',
        record: {
          for: ['wk-taxwise', 'tr'],
          against: [],
          says: 'No release gives a number for it. Wolters Kluwer says preparers complete more work without more manual effort. The only figure near it is from Thomson Reuters, up to 65% less routine reporting time on a different product already on sale, by its own account. No release counts the time a professional spends reviewing a draft.',
        },
        tracks: [],
        bears: { rows: [], fields: ['tax'] },
        route: 'watch',
        why: 'The event to wait for is the end of the 2027 filing season, when a firm that used one of these tools can count returns per preparer against the year before. Until then, time your own review of a draft.',
      },
      {
        id: 'irs-test',
        text: 'Passing the IRS test for e-file software shows that the returns a tool prepares can be relied on.',
        saidBy: ['marble', 'intuit'],
        verdict: 'not-testable',
        ourEvidence: 'Nothing a lab of ours can check. What the approval covers is in the vendor’s own release.',
        record: {
          for: ['intuit'],
          against: ['marble'],
          says: 'Marble’s release says its software passed IRS Assurance Testing and is approved to file supported returns electronically. The same release says that acceptance is not an endorsement of Marble or its products by the IRS. Intuit calls its calculation engine IRS-certified. Neither statement is about how well an agent reads a client’s documents.',
        },
        tracks: [],
        bears: { rows: [], fields: ['tax'] },
        route: 'ignore',
        why: 'The approval is about filing electronically. It does not cover the step the agents are new at, which is reading the documents and filling in the return.',
      },
      {
        id: 'finds-more',
        text: 'AI finds credits and deductions a filer would have missed.',
        saidBy: ['intuit'],
        verdict: 'untested',
        ourEvidence: 'No lab of ours has run a return, so no run bears on it.',
        record: {
          for: ['intuit'],
          against: [],
          says: 'Intuit says filers who used its deduction-finding AI claimed a median of $173 more in covered credits and deductions. Its footnote gives the basis as median amounts among filers who used the feature, and does not say what they are compared with.',
        },
        tracks: [],
        bears: { rows: [], fields: ['tax'] },
        route: 'ignore',
        why: 'It is a figure for people filing their own return, from the company that sells the product. It tells a preparer nothing about a draft made from a client’s documents.',
      },
    ],
    close: [
      'You do not have to decide this season whether AI can prepare returns. Take ten returns you filed last year, run them through the tool, and count the lines that differ.',
      'Don’t trust the launch. Assay it.',
    ],
  },
  {
    id: 'ai-company-first-principles',
    title: 'Build an AI company from first principles',
    headline: 'First principles start with who pays',
    description: 'An investor says the place to be is building an AI company from first principles. Each claim gets a call, with the public record for and against.',
    date: '2026-12-06',
    updated: '2026-12-06',
    lede: [
      'Your feed says the most important place to be is building an AI company from first principles. You would face a few hundred very talented AI teams, and millions of businesses that are nowhere near as good with the new tools.',
      'The post does not say what to build or who would pay for it. So we took it claim by claim, with the public record for and against. The Census Bureau counts one US firm in five using AI at all. In our lab one model went from 19% to 94% of answers with nothing invented once it had the right tools around it. That gap is real on a test bench, and a small team can close it for a buyer who has not.',
    ],
    happened:
      'On 6 December the investor Chamath Palihapitiya posted four thoughts on a period in business the post calls hard to read. Two are about markets. One is a trade that bets AI will get good enough at mathematics to break today’s encryption, and the other is a stock market that cannot tell a lasting productivity boom from a peak in profits. The third says the most important place to be is building an AI company from first principles. The fourth asks whether any company’s long-term cash flow can still be relied on. We read each point against surveys, working papers and engineering reports published this year.',
    stake:
      'The author’s profile on X names Social Capital, an investment firm, and 8090, a company that sells an AI software platform and services to large companies. The author gains if founders and buyers believe that companies built on AI from the start will win. Two of the four points describe a trade. Among the other sources, the named companies’ figures are their own, most from funding announcements. BCG sells advice to large companies, Thomson Reuters sells legal AI, and the statistical agencies and working papers sell nothing. Read the post as an investor’s view, and check the parts that touch what you would build.',
    posts: [
      {
        id: 'chamath',
        author: 'Chamath Palihapitiya',
        handle: 'chamath',
        url: 'https://x.com/chamath/status/2129643440791228651',
        date: '2026-12-06',
        kind: 'opinion',
        says: 'Four thoughts. A trade that holds AI and cryptography and bets against crypto, because AI will keep improving at mathematics until current encryption falls. A market split on whether AI is a lasting productivity boom or a period of high profits that will fall back. The most important place to be is building an AI company from first principles, against a few hundred very talented AI teams and millions of businesses far less skilled with the new tools, which will bring creative destruction. And if everything can be disrupted, no company is worth much more than a few years of its reliable cash flow.',
      },
      { id: 'census', kind: 'data', author: 'US Census Bureau', where: 'census.gov', url: 'https://www.census.gov/library/stories/2026/05/ai-use-businesses.html', date: '2026-05-26', says: 'From its survey of businesses, December 2025 to May 2026. Between 17% and 20% of US firms used AI in any business function, 19.8% at the last reading. Among firms with at least 250 employees it was 37%. Information led the sectors at 39.7%.' },
      { id: 'fed', kind: 'study', author: 'Federal Reserve Board', where: 'a FEDS Note', url: 'https://www.federalreserve.gov/econres/notes/feds-notes/monitoring-ai-adoption-in-the-u-s-economy-20260403.html', date: '2026-04-03', says: 'Three surveys compared. Census data put adoption at about 18% of firms at the end of 2025. A survey of senior leaders estimates that 78% of the labour force works at firms that have adopted AI.' },
      { id: 'nber-firms', kind: 'study', author: 'Yotzov, Barrero, Bloom and others', where: 'NBER working paper 34836', url: 'https://www.nber.org/papers/w34836', date: '2026-10', says: 'A survey of nearly 9,000 executives in seven countries in summer 2026. 78% of firms use AI, and 2% of firms account for over half of all AI spending. Executives report essentially no net effect on employment over three years, and a rise of 0.2% a year in labour productivity growth, with 0.6% a year expected over the next three.' },
      { id: 'nber-platform', kind: 'study', author: 'Barwick, Fang, Liu, Xu and Yuan', where: 'NBER working paper 36003', url: 'https://www.nber.org/papers/w36003', date: '2026-11', says: 'A Chinese e-commerce platform built AI into the software its sellers already use. Among firms with sales under RMB 5 million, adopting it raised monthly sales by 51.6%. The authors find it grew the market and did not only move sales from firms without it to firms with it.' },
      { id: 'bcg', kind: 'study', author: 'BCG', where: 'bcg.com', url: 'https://www.bcg.com/publications/2026/market-leaders-staying-on-top-longer', date: '2026-11-06', says: 'The 2,000 most valuable companies in 15 industries over 35 years. The share of a sector’s top ten by value held by newcomers to the top ten fell from a median 24% in 1990 to 2004 to 13% in 2005 to 2025. The article says the impact of AI is still gathering.' },
      { id: 'epoch', kind: 'study', author: 'Epoch AI', where: 'FrontierMath: Open Problems', url: 'https://epoch.ai/frontiermath/open-problems', date: '2026-10-07', says: 'A list of unsolved research mathematics problems. It marks 5 as solved by AI, 5 as solved by people working with AI and 39 as unsolved.' },
      { id: 'epoch-about', kind: 'study', author: 'Epoch AI', where: 'its page about the list', url: 'https://epoch.ai/frontiermath/open-problems/about', date: '2026-07', says: 'AI systems have made significant contributions to research mathematics by themselves. Even the most impressive have so far applied known techniques, and none has developed new theory.' },
      { id: 'schneier', kind: 'study', author: 'Bruce Schneier', where: 'schneier.com', url: 'https://www.schneier.com/blog/archives/2026/07/measuring-llms-ability-to-perform-cryptanalysis.html', date: '2026-07-28', says: 'A post on a new benchmark of 191 code-breaking tasks. Five current models break 65% to 86% of the schemes that already have known practical breaks. One lab used it and found new weaknesses in a candidate signature scheme and in a version of AES with fewer rounds. The post calls these early results worth watching.' },
      { id: 'meta', kind: 'report', author: 'Meta', where: 'engineering.fb.com', url: 'https://engineering.fb.com/2026/12/02/security/using-ai-to-expand-the-cryptanalytic-frontiers-of-aegis-128l/', date: '2026-12-02', says: 'AI models attacked weakened versions of a standard cipher. They reached four of its ten rounds where the best published attack reached two. The post says the full cipher remains secure and there is no need to stop using it.' },
      { id: 'nist', kind: 'report', author: 'NIST', where: 'report IR 8547', url: 'https://csrc.nist.gov/pubs/ir/8547/final', date: '2026-10', says: 'The US standards body’s plan for moving from encryption that a quantum computer could break to post-quantum algorithms.' },
      { id: 'bena', kind: 'study', author: 'Bena, Bian and Giannetti', where: 'a working paper', url: 'https://conference.nber.org/conf_papers/f238865.pdf', date: '2026-07-08', says: 'After generative AI spread, industries more exposed to it saw 20% more startups formed than less exposed ones, and a growing share of those startups sell new AI products.' },
      { id: 'legora', kind: 'own-claim', author: 'Legora', where: 'its funding announcement', url: 'https://legora.com/blog/series-e', date: '2026-10-21', says: 'The legal AI company says its annual recurring revenue is more than $200 million, and that it is used at more than 2,400 law firms and in-house teams.' },
      { id: 'harvey', kind: 'own-claim', author: 'Harvey', where: 'its funding announcement', url: 'https://www.harvey.ai/blog/harvey-raises-dollar550m-at-a-dollar155b-valuation-to-help-legal-teams-own-their-intelligence', date: '2026-09-09', says: 'The legal AI company announces a $550 million round at a $15.5 billion valuation and says 80% of the hundred largest US law firms use it.' },
      { id: 'sierra', kind: 'own-claim', author: 'Sierra', where: 'its funding announcement', url: 'https://sierra.ai/blog/series-f-30b', date: '2026-11-23', says: 'The customer service AI company says it reached over $400 million in annual recurring revenue in just over two and a half years.' },
      { id: 'salesforce', kind: 'own-claim', author: 'Salesforce', where: 'its earnings release', url: 'https://www.salesforce.com/news/press-releases/2026/08/26/fy27-q2-earnings/', date: '2026-08-26', says: 'Recurring revenue from its agent product exceeded $1.5 billion, up over 240% in a year. The release also says the figure now includes more of its AI products than before.' },
      { id: 'ramp', kind: 'own-claim', author: 'Ramp', where: 'as reported by TechCrunch', url: 'https://techcrunch.com/2026/10/15/ramp-reaches-60b-valuation-as-it-pushes-deeper-into-ai', date: '2026-10-15', says: 'The finance software company said its annualized revenue has crossed $2 billion.' },
      { id: 'graveyard', kind: 'report', author: 'TechCrunch', where: 'techcrunch.com', url: 'https://techcrunch.com/2026/11/14/the-ai-graveyard-a-running-list-of-projects-and-startups-that-didnt-make-it/', date: '2026-11-14', says: 'A running list of AI projects and startups that closed. One, a workflow automation tool, shut down in August 2026 as larger platforms built similar automation into their own tools.' },
      { id: 'lffi', kind: 'study', author: 'Thomson Reuters Institute', where: 'its law firm index', url: 'https://www.thomsonreuters.com/en/institute/reports/lffi-q3-2026-expense-pressure', date: '2026-11', says: 'Demand for US law firms’ work grew 3.2% in the third quarter of 2026, the best quarter of the year. Thomson Reuters also sells legal AI.' },
    ],
    claims: [
      {
        id: 'toolkit-skill',
        text: 'Skill with the new AI tools separates a business from the millions that lack it.',
        saidBy: ['chamath'],
        verdict: 'mixed',
        ourEvidence:
          'On a test bench the gap is real, and it sits in the setup around the model. With one model held fixed, lookup tools for a design system raised answers with nothing invented from 19% to 94%. Four harnesses solved the same 168 runs at costs about five times apart. An approval policy held in code missed no action that needed approval, where one broad prompt let one through. None of these runs counts other businesses.',
        ledger: ['ds-mcp-accuracy', 'harness-matters', 'fold-guardrails-in-tools'],
        record: {
          for: ['nber-firms', 'salesforce', 'ramp'],
          against: ['nber-platform'],
          says: 'Deep use is concentrated. In the executive survey 2% of firms make over half of all AI spending. Two companies that put AI into products they already sold report gains by their own account, Salesforce with over $1.5 billion of recurring revenue from its agent product on a definition it widened that quarter, and Ramp with annualized revenue past $2 billion. Skill is not the only way to the gain, though. Small sellers whose platform built AI into their software raised sales 51.6% with no skill of their own.',
        },
        experiment: `ADR 0012, Experiment 1; ${HARNESS}; ADR 0010, Experiment 3`,
        tracks: ['design-systems', 'agent-harnesses', 'agents-and-bots'],
        route: 'decide',
        why: 'The model is the same for everyone who pays for it. The default to set now is that your edge is the setup around it, and that you measure that setup on your own work the way these runs did.',
        next: { label: 'The setups that won in the lab, as Stacks you own', path: 'stacks/' },
      },
      {
        id: 'first-principles',
        text: 'The most important place to be is building an AI company from first principles.',
        saidBy: ['chamath'],
        verdict: 'untested',
        ourEvidence:
          'No run of ours ranks places to be. What we keep on file is the first step of doing it. Each published idea brief starts from what a source says AI can do today and where it stops. It then names who pays, at what price, what triggers the purchase and what could stop it.',
        record: {
          for: ['bena', 'legora', 'harvey', 'sierra'],
          against: ['nber-platform', 'graveyard', 'lffi'],
          says: 'Industries more exposed to generative AI saw 20% more startups formed. Companies built on AI report growth with few precedents, Legora more than $200 million in recurring revenue and Sierra over $400 million in about two and a half years. Those are survivors’ own figures from funding announcements, and none shows profit. On the other side, a workflow startup closed in August 2026 as larger platforms built the same automation into their tools. Small sellers gained 51.6% from AI their platform handed them. Law firms’ demand grew 3.2% in a quarter while, by Harvey’s count, 80% of the largest hundred use Harvey. The firms being sold to are buying the tools and growing.',
        },
        tracks: [],
        route: 'test',
        why: 'First principles for a business start with a buyer and a job AI can finish. You can check both for one field you know this week, before you write any code. Check as well what the buyer’s current software is about to do for them.',
        next: { label: 'Idea briefs by field, each with who pays and what it takes', path: 'ideas/' },
      },
      {
        id: 'most-firms-behind',
        text: 'Most businesses are far behind in using AI.',
        saidBy: ['chamath', 'census'],
        verdict: 'untested',
        ourEvidence:
          'We have surveyed no business, so no run of ours bears on it.',
        record: {
          for: ['census'],
          against: ['fed', 'nber-firms'],
          says: 'The Census Bureau finds 19.8% of US firms using AI in any function, and 37% of those with at least 250 employees. The Federal Reserve note sets beside that a survey in which 78% of the labour force works at firms that have adopted AI, and the executive survey finds 78% of firms using it. Counted by firms in the census, most are not using it. Counted by workers, most are at a firm that is.',
        },
        tracks: [],
        route: 'test',
        why: 'A national share does not tell you about your buyers. Ask ten of them how the job is done today. If the answer is by hand or with a spreadsheet, the claim holds where it matters to you.',
        next: { label: 'Each idea brief names the buyer to ask', path: 'ideas/' },
      },
      {
        id: 'creative-destruction',
        text: 'The gap between the two groups brings years of creative destruction.',
        saidBy: ['chamath'],
        verdict: 'not-testable',
        ourEvidence:
          'A forecast cannot be run. What can be read today is narrower, which is how well a model does each kind of work by itself and where it stops.',
        record: {
          for: ['bena'],
          against: ['nber-firms', 'bcg'],
          says: 'New firms are forming faster where AI reaches, 20% more in exposed industries. The destruction half is quiet so far. Executives in the survey report essentially no net effect of AI on employment over three years and a rise of 0.2% a year in productivity growth, and they expect 0.6% a year next. BCG finds leaders holding their place for longer, and adds that the impact of AI is still gathering.',
        },
        tracks: [],
        route: 'watch',
        why: 'The event to wait for is in your own field. It is a job your buyers pay people for today being finished by AI to a standard they accept. Look again each time the capability under that job moves.',
        next: { label: 'What AI can do today, capability by capability, with every source', path: 'what-ai-can-do/' },
      },
      {
        id: 'encryption-falls',
        text: 'AI will keep improving at mathematics until today’s encryption falls.',
        saidBy: ['chamath'],
        verdict: 'not-testable',
        ourEvidence:
          'No lab of ours tests cryptography, and a forecast about what future models will break cannot be run.',
        record: {
          for: ['epoch', 'schneier'],
          against: ['epoch-about', 'meta', 'nist'],
          says: 'Epoch AI marks 5 open research problems as solved by AI and 5 more by people working with AI, and AI models have found new attacks on weakened ciphers, reaching four of ten rounds on one where the best published attack reached two. Every such result is on a weakened or candidate scheme. Meta says the full cipher remains secure, Epoch says the mathematics has so far applied known techniques, and the standards body’s migration plan names quantum computers as the threat.',
        },
        tracks: [],
        bears: { rows: ['reasoning'], fields: ['it-security'] },
        route: 'watch',
        why: 'The event to wait for is a published break of a full-strength scheme in use today. Until one appears, nothing about what you build changes beyond keeping your libraries current.',
      },
      {
        id: 'few-hundred-teams',
        text: 'A new AI company competes with a few hundred very talented AI teams.',
        saidBy: ['chamath'],
        verdict: 'not-testable',
        ourEvidence: 'A head count of talented teams cannot be checked from a lab. The post gives no source for it, and we found no public series that counts them.',
        tracks: [],
        route: 'ignore',
        why: 'The number across all of AI changes nothing you would build. The rivals that matter are the ones already selling to the buyer you pick, and you can list those yourself.',
      },
      {
        id: 'boom-or-peak',
        text: 'Share prices point to a lasting productivity boom on one measure and to profits that will fall back on another.',
        saidBy: ['chamath'],
        verdict: 'not-testable',
        ourEvidence: 'A reading of the stock market. No lab of ours can test it.',
        tracks: [],
        route: 'ignore',
        why: 'It is a question for someone buying the market. It tells a team nothing about what to build or who would pay.',
      },
      {
        id: 'cash-flows',
        text: 'If everything can be disrupted, no company is worth much more than a few years of its reliable cash flow.',
        saidBy: ['chamath'],
        verdict: 'not-testable',
        ourEvidence:
          'A view on how to value companies, which no lab of ours can test.',
        record: {
          for: [],
          against: ['bcg'],
          says: 'The one long record we read points the other way so far. Across 15 industries, newcomers held a median 13% of a sector’s top ten by value in 2005 to 2025, down from 24% in the fifteen years before.',
        },
        tracks: [],
        route: 'ignore',
        why: 'It is a question for someone pricing a company. A small business does not displace the top ten of a sector. It wins one buyer and one job at a time.',
      },
    ],
    explain: { track: 'design-systems' },
    close: [
      'You do not have to out-build a few hundred AI teams. Pick a field you know, read one brief, and ask the buyer it names how the job gets done today.',
      'Don’t trust the thesis. Assay it.',
    ],
  },
  {
    id: 'situational-awareness-letter',
    title: 'The Situational Awareness letter',
    headline: 'Build your own situational awareness',
    description: 'A trending investor letter forecasts agent teams and soaring token bills. Each testable claim gets a call from our recorded runs.',
    date: '2026-11-27',
    updated: '2026-12-06',
    lede: [
      'Your feed says 2027 brings teams of hundreds of agents, token bills in the millions and three years of AI progress in one. More than 70,000 posts on X are arguing about whether to believe it.',
      'You have a nearer question, which is what to change this quarter. So we took the claims you can test today and assayed each one against runs our lab has recorded. On tasks one agent can finish, a team of three cost 3.8 times as much for the same result.',
    ],
    happened:
      'An AI investment fund, Situational Awareness LP, sent its investors a long third-quarter letter, and summaries of it spread across X from 27 November. The letter is not public, so every claim below is cited to a public post that reports it. The posts agree on the outline. AI research starts to speed itself up in 2027, agents move from one assistant to standing teams, and spending on models rises with them.',
    stake:
      'The posts list what the fund holds, and the holdings include the AI lab whose revenue the letter forecasts. Read the revenue claims as a holder’s view. The claims about how agents will be used are the ones a builder can check without taking anyone’s word. Among the sources added for the public record, Anthropic, Google and OpenAI sell the models and tools they measure, and the evaluators, the central bank and the working papers sell nothing.',
    posts: [
      {
        id: 'phan',
        kind: 'opinion',
        author: 'Trung Phan',
        handle: 'TrungTPhan',
        url: 'https://x.com/TrungTPhan/status/2126716820166193563',
        date: '2026-11-28',
        says: 'Notes on the letter. Three years of AI progress in one year in 2027, teams of hundreds of agents working for weeks on one task, token use rising at each step from chatbot to agent to agent team, and a trillion dollars of revenue if 50,000 people work that way.',
      },
      {
        id: 'bustamante',
        kind: 'opinion',
        author: 'Nicolas Bustamante',
        handle: 'nicbstme',
        url: 'https://x.com/nicbstme/status/2126777747385008387',
        date: '2026-11-28',
        says: 'Fifteen predictions drawn from the letter, sorted into ones that feel realistic and ones that feel wild. The realistic list has hundreds of agents working for weeks under manager agents as the next product shift, and the typical company going from under 0.1% to over 1% of operating costs spent on models.',
      },
      {
        id: 'mmmt',
        kind: 'opinion',
        author: 'Oliver, MMMT Wealth',
        handle: 'MMMTwealth',
        url: 'https://x.com/MMMTwealth/status/2126588582861144273',
        date: '2026-11-28',
        says: 'The bullish and bearish takes. A trillion dollars of combined lab revenue in 2027, reached if 50,000 people used a model the way a lab researcher does at about $2 million a month. The post also lists the fund’s holdings, and puts the application layer among the things the fund expects to lose value.',
      },
      {
        id: 'levie',
        kind: 'opinion',
        author: 'Aaron Levie',
        handle: 'levie',
        url: 'https://x.com/levie/status/2126799282208710821',
        date: '2026-11-28',
        says: 'Many of the conclusions are extreme, but the inputs and near-term trends are worth noting. In one year coding went from passable to the level of expert engineers in a range of categories.',
      },
      {
        id: 'casado',
        kind: 'opinion',
        author: 'Martin Casado',
        handle: 'martin_casado',
        url: 'https://x.com/martin_casado/status/2126758746739347759',
        date: '2026-11-28',
        says: 'The letter is the strong form of believing in exponentials but not in curves that flatten.',
      },
      { id: 'aisi-scale', kind: 'report', author: 'UK AI Security Institute', where: 'aisi.gov.uk', url: 'https://www.aisi.gov.uk/blog/evidence-for-inference-scaling-in-ai-cyber-tasks-increased-evaluation-budgets-reveal-higher-success-rates', date: '2026-03-05', says: 'On cyber tasks, recent models can make productive use of token budgets 10 to 50 times larger than evaluations usually allow. About 8% of its tasks were solved only when the budget rose from 10 to 50 million tokens. It adds that this may not hold for all software engineering tasks.' },
      { id: 'budget', kind: 'study', author: 'Srinivasan and Menzies', where: 'arXiv', url: 'https://arxiv.org/abs/2611.21515', date: '2026-11-16', says: 'Across seven agent benchmarks, 27 of 35 steps along the frontier of accuracy against cost cannot be told apart statistically. On one, a run costing $34.16 trails the $170.78 leader by 14.6 points and the tasks cannot separate them.' },
      { id: 'gscale', kind: 'study', author: 'Google Research', where: 'research.google', url: 'https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/', date: '2026-01-28', says: 'A controlled evaluation of agent systems. On financial analysis that splits into parts, central coordination improved on one agent by 80.9%. On planning that runs in sequence, every multi-agent variant did 39% to 70% worse.' },
      { id: 'amulti', kind: 'report', author: 'Anthropic', where: 'claude.com', url: 'https://claude.com/blog/building-multi-agent-systems-when-and-how-to-use-them', date: '2026-01-23', says: 'In its testing, multi-agent systems typically use 3 to 10 times more tokens than one agent for equivalent tasks.' },
      { id: 'aharn', kind: 'report', author: 'Anthropic', where: 'anthropic.com', url: 'https://www.anthropic.com/engineering/harness-design-long-running-apps', date: '2026-03-24', says: 'One worked case of building an application. A single agent took 20 minutes and $9. A harness of several agents took 6 hours and $200, and the author found its output clearly better.' },
      { id: 'metr-q4', kind: 'study', author: 'METR', where: 'metr.org', url: 'https://metr.org/blog/2026-11-20-q4-2026-capability-update/', date: '2026-11-20', says: 'The length of task models can finish half the time is doubling roughly every 3.61 months. Agents reach a plateau with more tokens on some tasks and not on others.' },
      { id: 'oai-pro', kind: 'report', author: 'OpenAI', where: 'openai.com', url: 'https://openai.com/index/separating-signal-from-noise-coding-evaluations', date: '2026-07-08', says: 'On one coding benchmark’s public tasks, the best models went from a 23.3% pass rate to 80.3% in eight months. Its audit estimates that about 30% of that benchmark’s tasks are broken.' },
      { id: 'metr-pr', kind: 'study', author: 'METR', where: 'a research note', url: 'https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/', date: '2026-03-10', says: 'Four maintainers reviewed 296 pull requests written by AI. Their decisions to merge ran about 24 percentage points below the scores the automated grader gave.' },
      { id: 'nber-ship', kind: 'study', author: 'Demirer, Musolff and Yang', where: 'NBER working paper 35275', url: 'https://www.nber.org/papers/w35275', date: '2026-09', says: 'Three generations of AI coding tools raised commits by a cumulative 30%, 180% and 240%. The 240% falls to 80% for the number of projects and to 30% for actual releases.' },
      { id: 'aharness2', kind: 'report', author: 'Anthropic', where: 'claude.com', url: 'https://claude.com/blog/harnessing-claudes-intelligence', date: '2026-04-02', says: 'On one model, letting it filter its own tool outputs raised accuracy on a web research benchmark from 45.3% to 61.6%. The post also says a harness encodes assumptions about what the model cannot do, and those grow stale as models improve.' },
      { id: 'gae', kind: 'study', author: 'Bandel and others', where: 'arXiv', url: 'https://arxiv.org/abs/2602.22953', date: '2026-02-26', says: 'Five agent designs on five models across six benchmarks. The choice of design moves results by up to 12 points on a single model, and the choice of model matters more overall.' },
      { id: 'atl-fed', kind: 'study', author: 'Federal Reserve Bank of Atlanta', where: 'atlantafed.org', url: 'https://www.atlantafed.org/research-and-data/publications/policy-hub-macroblog/2026/05/06/how-much-firms-spending-on-ai-and-what-will-happen-to-headcounts', date: '2026-05-06', says: 'From a survey of firms. Weighted by employment, firms spent $1,358 per employee on AI in 2025 and expect $2,068 in 2026. More than half of respondents expect to spend no more than $200 per employee.' },
    ],
    claims: [
      {
        id: 'spend-buys-work',
        text: 'Spending more on tokens buys more finished work.',
        saidBy: ['phan', 'mmmt'],
        verdict: 'mixed',
        ourEvidence:
          'Spend and finished work came apart in our runs. Four harnesses on the same model solved every one of 168 runs, and the cost per solved hard task ran from 0.24¢ to 1.19¢, about five times, mostly from prompt caching. A planner, builder and reviewer pipeline cost 3.8 times one agent and passed the same hidden checks. In none of these runs did more spend buy more, because the cheaper arm had already finished the task.',
        ledger: ['harness-matters', 'fold-cost'],
        experiment: `${HARNESS}; ${FACTORY}`,
        record: {
          for: ['aisi-scale'],
          against: ['budget'],
          says: 'On cyber tasks a government evaluator found that larger token budgets did buy more. About 8% of its tasks were solved only when the budget rose from 10 to 50 million tokens, and it warns this may not hold for all software tasks. A study of agent leaderboard runs found most steps up in cost cannot be told apart from the step below, and a $34.16 run could not be separated from the $170.78 leader.',
        },
        tracks: ['agent-harnesses', 'software-factories'],
        route: 'decide',
        why: 'A token bill is an input. The default to set now is to judge every stack by cost per solved task, and to raise a budget only where a run shows the extra spend finishing work the cheaper setup could not.',
        next: { label: 'Cost per solved task on your own tasks, with the agent harnesses Stack', path: 'stacks/agent-harnesses/' },
      },
      {
        id: 'agent-teams',
        text: 'A team of agents under a manager gets more done than one agent.',
        saidBy: ['phan', 'bustamante'],
        verdict: 'mixed',
        ourEvidence:
          'Not on work one agent can finish. On six coding tickets, one agent and a planner, builder and reviewer pipeline both passed 18 of 18 hidden checks. The pipeline cost 1.78¢ a ticket against 0.47¢ and took a median 99 seconds against 27. On a support desk, one loop with skills passed 53 of 57 graded tasks against 51 of 57 for a router with six subagents, at 35% lower cost. Work that runs for days, which is where the posts place agent teams, we have not run.',
        ledger: ['fold-quality', 'fold-cost', 'fold-latency', 'fold-split-by-context'],
        experiment: `${FACTORY}; ${FOLD}`,
        record: {
          for: ['gscale', 'aharn'],
          against: ['amulti'],
          says: 'It depends on the shape of the work. Google’s evaluation found central coordination 80.9% better than one agent on analysis that splits into parts, and every multi-agent variant 39% to 70% worse on planning that runs in sequence. Anthropic reports teams using 3 to 10 times the tokens for equivalent tasks, and one case where a $200 harness beat a $9 single agent on quality.',
        },
        tracks: ['software-factories', 'agents-and-bots'],
        bears: { rows: ['autonomy'], fields: [] },
        route: 'test',
        why: 'A team pays only past the point where one agent stops finishing. That point is different for every codebase, and you can find yours in an afternoon.',
        next: { label: 'One agent against a pipeline on your own tickets, with the software factories Stack', path: 'stacks/software-factories/' },
      },
      {
        id: 'coding-expert',
        text: 'Coding models went from passable to expert level in a year.',
        saidBy: ['levie'],
        verdict: 'mixed',
        ourEvidence:
          'Capable on routine work, yes. Haiku 5.5, the small model in the lineup, solved every task in two coding task sets in all four harnesses, and passed all 18 hidden checks on six tickets. That is also the limit of what we can say. Once every arm passes, a task set can no longer tell a good setup from an expert one, and ours stopped telling them apart.',
        ledger: ['fold-small-eval', 'harness-matters'],
        experiment: `ADR 0006, Experiment 1; ${FACTORY}`,
        record: {
          for: ['metr-q4', 'oai-pro'],
          against: ['metr-pr', 'nber-ship'],
          says: 'The curves are steep. METR finds the length of task a model can finish doubling every 3.61 months, and one benchmark’s pass rate went from 23.3% to 80.3% in eight months, in a post that also estimates 30% of its tasks are broken. Expert is a higher bar. Maintainers’ merge decisions ran about 24 points below the automated grader, and tools that raised commits 240% raised actual releases 30%.',
        },
        tracks: ['agent-harnesses', 'software-factories'],
        bears: { rows: ['reasoning'], fields: ['software-engineering'] },
        route: 'test',
        why: 'If the cheapest model already finishes your routine tickets, the stronger one is a cost with no return there. Your own tickets are the only task set that answers it.',
        next: { label: 'Your tickets, two model tiers, cost per pass', path: 'stacks/software-factories/' },
      },
      {
        id: 'layer-above',
        text: 'The layer above the model adds no lasting value, because the model becomes the product.',
        saidBy: ['mmmt'],
        verdict: 'mixed',
        ourEvidence:
          'It depends which value. On pass rate the posts have a point, since four harnesses on the same model solved the same tasks. On cost and correctness they do not. The same four differed about five times in cost per solved task, lookup tools for a design system raised answers with nothing invented from 19% to 94%, and an approval policy held in code missed no action that needed approval where one broad prompt let one through.',
        ledger: ['harness-matters', 'ds-mcp-accuracy', 'fold-guardrails-in-tools'],
        experiment: `${HARNESS}; ADR 0012, Experiment 1; ADR 0010, Experiment 3`,
        record: {
          for: [],
          against: ['aharness2', 'gae'],
          says: 'Measured this year, the layer still moves results on one model, by up to 12 points across agent designs and from 45.3% to 61.6% in one case from letting the model filter its tool outputs. The same sources carry the other half. The model matters more overall, and a harness’s assumptions grow stale as models improve.',
        },
        tracks: ['agent-harnesses', 'design-systems', 'agents-and-bots'],
        route: 'watch',
        why: 'The gap between a bare model and the stack around it moves with every model release, and it can close. Measure it again each time a model you use changes, and drop the layer that stops earning its cost.',
        next: { label: 'What the lab has measured across tracks', path: 'findings/' },
      },
      {
        id: 'three-years-in-one',
        text: '2027 brings three years of AI progress in one.',
        saidBy: ['phan', 'bustamante'],
        verdict: 'not-testable',
        ourEvidence:
          'A forecast cannot be run. What can be run is whether a new model changes your results on the day it ships. One caution from our labs is that some regressions showed in only one run of two or three, so a single pass on a new model can tell you the wrong thing in either direction.',
        ledger: ['fold-intermittent'],
        experiment: 'ADR 0005, Experiments 3 and 4; ADR 0010, Experiment 1',
        tracks: ['agent-harnesses', 'system-one-models'],
        route: 'watch',
        why: 'You do not need the forecast to be right or wrong. Whatever the pace, the event to wait for is the next model release, and the thing to do then is re-run your own tasks more than once.',
      },
      {
        id: 'flattening',
        text: 'Progress follows a curve that flattens, so the forecast overshoots.',
        saidBy: ['casado'],
        verdict: 'not-testable',
        ourEvidence: 'The opposite forecast is still a forecast, and no run of ours can settle it. What a team can measure is the same as above, its own tasks on each new model.',
        tracks: ['agent-harnesses'],
        route: 'ignore',
        why: 'Either side could be right and your next build would be the same.',
      },
      {
        id: 'opex-share',
        text: 'The typical company goes from under 0.1% to over 1% of operating costs spent on models.',
        saidBy: ['bustamante'],
        verdict: 'not-testable',
        ourEvidence: 'A statement about other companies’ budgets cannot be reproduced from outside them. What we can measure is what a finished task costs, which ran from under half a cent to about ten cents on the coding tickets, depending on the setup.',
        ledger: ['fold-cost', 'warp-model-per-stage'],
        experiment: 'ADR 0025, Experiments 1 and 2',
        record: {
          for: [],
          against: ['atl-fed'],
          says: 'We found no source that measures model spend as a share of operating costs. The nearest is a central bank survey of AI spending per employee, where the average is $1,358 for 2025 and more than half of firms expect to spend no more than $200 in 2026. The typical firm is far below the average.',
        },
        tracks: ['software-factories'],
        route: 'ignore',
        why: 'A share of someone else’s costs is not a target for yours. Spending 1% on work a cheaper setup already finishes is waste at any percentage.',
      },
      {
        id: 'trillion',
        text: 'Fifty thousand people working like a lab researcher, at about $2 million a month each, make a trillion dollars of lab revenue.',
        saidBy: ['mmmt', 'phan'],
        verdict: 'not-testable',
        ourEvidence: 'A revenue forecast for the labs, from a fund the posts say holds one of them. No lab of ours can test it.',
        tracks: ['agent-harnesses'],
        route: 'ignore',
        why: 'It is a question for someone buying the stock. It tells a team nothing about what to build or what to spend.',
      },
    ],
    explain: { track: 'software-factories' },
    close: [
      'You do not have to pick a side on 2027. Pick the two claims that touch a decision you are about to make and run them on your own tasks.',
      'Don’t trust the forecast. Assay it.',
    ],
  },
  {
    id: 'coding-agent-leaderboard',
    title: 'The Gemini 4 Neon leaderboard lead',
    headline: 'One point on a leaderboard is not a reason to switch',
    description: 'A new model leads a coding agent index, 59 to 58. Each claim behind the switch gets a call from our recorded runs.',
    date: '2026-11-18',
    updated: '2026-12-06',
    lede: [
      'A new model took first place on a coding agent index this month, 59 against 58, and your feed wants to know why you have not switched.',
      'In our lab the same agent ran the same 40 tasks four times with nothing changed, and 11 to 16 of them passed in one trial and failed in another. One point may not survive a second run on your own tasks.',
    ],
    happened:
      'Google released Gemini 4 Neon on 18 November and said it ranks first on the Artificial Analysis Coding Agent Index. The index’s own article puts Neon at 59 and says it scores in line with two Claude configurations at 58, at a lower cost per task. Each row on that index is a model inside a harness at one reasoning setting, scored on three attempts per task, and its method page gives no margin of error.',
    stake:
      'Google sells the model and the harness it was scored in. The index is independent of the vendors, and it calls the top scores in line with each other. The advice to doubt small gaps comes from Anthropic, which makes the two models in second place. Read each source with what it sells in mind. The studies added for the public record come from universities and independent evaluators.',
    posts: [
      { id: 'google', kind: 'own-claim', author: 'Google', where: 'blog.google', url: 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/', date: '2026-11-18', says: 'The launch post. Neon ranks first overall on the Artificial Analysis Coding Agent Index at 58.6. On one coding benchmark it scores 12.8% in a minimal harness and 39.0% inside Google’s own harness.' },
      { id: 'aa-article', kind: 'study', author: 'Artificial Analysis', where: 'artificialanalysis.ai', url: 'https://artificialanalysis.ai/articles/gemini-4-neon-intelligence-gain', date: '2026-11-18', says: 'The index’s own write-up. Neon in Google’s harness scores 59, in line with Claude Fable 5.2 and Claude Opus 5.5 at 58 each. Average cost per task is $6.86 for Neon, $12.61 for Opus 5.5 and $15.47 for Fable 5.2. Its title says Google’s release cadence keeps accelerating.' },
      { id: 'aa-method', kind: 'study', author: 'Artificial Analysis', where: 'the index’s method page', url: 'https://artificialanalysis.ai/methodology/coding-agents-benchmarking', date: '2026-11-18', says: 'How the index is built. Three benchmarks, weighted equally, with three attempts per task. Each public row is an agent variant, a harness with a model at one setting, and the page says so in those words. It publishes no margin of error.' },
      { id: 'anthropic-noise', kind: 'report', author: 'Anthropic', where: 'anthropic.com', url: 'https://www.anthropic.com/engineering/infrastructure-noise', date: '2026-02-05', says: 'An engineering post on noise in agent coding benchmarks. The best and worst resourced setups differed by 6 percentage points on one benchmark, and leaderboard gaps under 3 points deserve doubt until the setups are documented and matched.' },
      { id: 'infoworld', kind: 'opinion', author: 'InfoWorld', where: 'infoworld.com', url: 'https://www.infoworld.com/article/4250618/google-launches-gemini-4-neon-touting-lower-costs-for-complex-ai-coding-tasks.html', date: '2026-11-19', says: 'News coverage of the launch. Analysts quoted in it say to judge a model by the cost of a task it actually completes, and that functional testing will become a requirement.' },
      { id: 'rand', kind: 'study', author: 'Bjarnason, Silva and Monperrus', where: 'arXiv', url: 'https://arxiv.org/abs/2602.07150', date: '2026-02-06', says: 'From 60,000 agent runs on one coding benchmark. A score from a single run moves by 2.2 to 6.0 percentage points depending on which run is picked.' },
      { id: 'metr-pr', kind: 'study', author: 'METR', where: 'a research note', url: 'https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/', date: '2026-03-10', says: 'Four maintainers reviewed 296 pull requests written by AI. Their decisions to merge ran about 24 percentage points below the scores the automated grader gave.' },
      { id: 'regress', kind: 'study', author: 'Xu and Wu', where: 'arXiv', url: 'https://arxiv.org/abs/2608.17719', date: '2026-08-18', says: 'On moves between versions of commercial models, an upgrade with an overall gain of up to 7.3 points still held up to 8.3% of items that reliably got worse.' },
      { id: 'gae', kind: 'study', author: 'Bandel and others', where: 'arXiv', url: 'https://arxiv.org/abs/2602.22953', date: '2026-02-26', says: 'Five agent designs on five models across six benchmarks. The choice of design moves results by up to 12 points on a single model, and the choice of model matters more overall.' },
      { id: 'price', kind: 'study', author: 'Epoch AI', where: 'epoch.ai', url: 'https://epoch.ai/publications/the-plunging-price-of-thought', date: '2026-09-22', says: 'Over three years the cost of a given level of AI performance has fallen about 47% per quarter.' },
      { id: 'spend', kind: 'study', author: 'Bai and others', where: 'arXiv', url: 'https://arxiv.org/abs/2604.22750', date: '2026-04-24', says: 'On agent coding tasks, runs on the same task can differ by up to 30 times in total tokens, and using more tokens does not bring higher accuracy.' },
    ],
    claims: [
      {
        id: 'one-point-lead',
        text: 'A one-point lead on a coding agent index shows which agent is better.',
        saidBy: ['google'],
        verdict: 'contradicted',
        ourEvidence:
          'A gap that small is inside what repeating a run moves, and Anthropic’s own engineering post says to doubt gaps under 3 points. In our repeat trials, three agents each ran the same 40 tasks four times with the same simulated user, and 11 to 16 of the 40 tasks passed in one trial and failed in another. Those were customer service tasks. On coding tickets, a single repeat would have flipped two of our verdicts.',
        ledger: ['noise-small-gaps', 'fold-intermittent'],
        experiment: `${TRIALS}; ADR 0010, Experiment 1`,
        record: {
          for: ['google'],
          against: ['aa-article', 'anthropic-noise', 'rand'],
          says: 'The index’s own write-up calls 59 and 58 in line with each other, and its method page gives no margin of error. Anthropic’s engineering post measured 6 points between the best and worst resourced setups on one benchmark and says to doubt gaps under 3. A study of 60,000 runs found a single-run score moving 2.2 to 6.0 points by which run is picked. The lead is the vendor’s own reading of the index.',
        },
        tracks: ['agent-simulation', 'agent-harnesses'],
        bears: { rows: [], fields: ['software-engineering'] },
        route: 'decide',
        why: 'The default to set now is that a gap under 3 points moves no budget and no migration. Change it when a repeated run on your own tasks shows the gap holding.',
        next: { label: 'Repeat trials on your own agent, with the agent simulation Stack', path: 'stacks/agent-simulation/' },
      },
      {
        id: 'baseline-first',
        text: 'A team needs its own functional tests before it moves to a new model.',
        saidBy: ['infoworld'],
        verdict: 'supported',
        ourEvidence:
          'Our model switches looked worse than they were until the old model was run more than once. Across six switches between three models, one trial of each showed 0 to 7 of 40 tasks lost. With four trials on each side, no task failed every time after passing every time.',
        ledger: ['noise-small-gaps'],
        experiment: TRIALS,
        record: {
          for: ['metr-pr', 'regress', 'infoworld'],
          against: [],
          says: 'Benchmark passes overstate what a team would accept. Maintainers’ merge decisions ran about 24 points below the automated grader. On model upgrades, an overall gain of up to 7.3 points still held up to 8.3% of items that reliably got worse. Analysts in the news coverage say the same as a view.',
        },
        tracks: ['agent-simulation'],
        route: 'decide',
        why: 'Run the model you have at least twice before you compare it with anything. Without that baseline, noise reads as a regression and a real regression hides in the noise.',
        next: { label: 'Noise and cost, the experiment on the agent simulation track', path: 'tracks/agent-simulation/' },
      },
      {
        id: 'score-is-the-model',
        text: 'The score belongs to the model, so the lead travels with it into any harness.',
        saidBy: ['google', 'aa-method'],
        verdict: 'mixed',
        ourEvidence:
          'The harness moved cost in our runs and left the pass rate alone. Four harnesses on the same model solved every one of 168 runs, and cost per solved hard task ran from 0.24¢ to 1.19¢, about five times. Our tasks were ones every harness finished. The launch post’s own figures show a harness moving the score on harder ones.',
        ledger: ['harness-matters'],
        experiment: HARNESS,
        record: {
          for: [],
          against: ['aa-method', 'gae', 'google'],
          says: 'The index’s method page says each row is a harness with a model at one setting. An independent study found the agent design moving results by up to 12 points on one model, while finding the model matters more overall. The launch post’s own figures show the same model at 12.8% in a minimal harness and 39.0% in its maker’s.',
        },
        tracks: ['agent-harnesses'],
        route: 'test',
        why: 'The index scored each model in its maker’s harness. If your team works in a different one, the lead you read about has not been measured for you.',
        next: { label: 'The same model in the harness you use, with the agent harnesses Stack', path: 'stacks/agent-harnesses/' },
      },
      {
        id: 'cheaper-per-task',
        text: 'The new model does the same work for less than half the cost per task.',
        saidBy: ['aa-article'],
        verdict: 'untested',
        ourEvidence:
          'We have not run these models. What our runs say about the measure is that cost per solved task moved about five times with the harness alone, on one model. A cost per task from someone else’s harness and task mix is a starting guess for yours.',
        ledger: ['harness-matters'],
        experiment: HARNESS,
        record: {
          for: ['aa-article', 'price'],
          against: ['spend'],
          says: 'The index’s write-up puts the average cost per task at $6.86 for the new model against $12.61 and $15.47 for the two it ties with, each in its maker’s harness. Epoch AI finds the cost of a given level of performance falling about 47% a quarter. A price per token is not a cost per task, though. Runs on the same coding task differed by up to 30 times in tokens.',
        },
        tracks: ['agent-harnesses', 'software-factories'],
        route: 'test',
        why: 'If the saving holds on your tickets it pays for the switch, and a week of your own tasks answers it.',
        next: { label: 'Cost per solved task on your own tickets, with the software factories Stack', path: 'stacks/software-factories/' },
      },
      {
        id: 'cadence',
        text: 'Releases keep speeding up, so whichever model leads now will not lead for long.',
        saidBy: ['aa-article'],
        verdict: 'not-testable',
        ourEvidence: 'A statement about the pace of future releases cannot be run. What can be run is your own task set on the day a release lands.',
        tracks: ['agent-harnesses'],
        route: 'watch',
        why: 'The event to wait for is the next release from a vendor you use. Have the baseline recorded before it arrives, so the comparison takes a day.',
      },
      {
        id: 'general-rankings',
        text: 'The new model also ranks near the top of general intelligence indexes.',
        saidBy: ['google'],
        verdict: 'not-testable',
        ourEvidence: 'A rank on a general index says nothing our labs can check about a coding agent on your repository.',
        tracks: ['agent-harnesses'],
        route: 'ignore',
        why: 'True or false, it does not change which model finishes your tickets or what that costs.',
      },
    ],
    explain: { track: 'agent-simulation', noise: true },
    close: [
      'You do not have to pick a winner this week. Run the model you have a second time, then run the new one, on your own tasks.',
      'Don’t trust the leaderboard. Assay it.',
    ],
  },
  {
    id: 'coding-agent-attack-surface',
    title: 'Coding agents as an attack surface',
    headline: 'Your coding agent reads what an attacker writes',
    description: 'Hidden instructions in issues, hooks and pull requests have leaked tokens from coding agents. Each claim gets a call from our recorded runs.',
    date: '2026-11-17',
    updated: '2026-12-06',
    lede: [
      'Your feed says the coding agent in your pipeline is the new way in. An issue, a pull request or a plugin update carries an instruction, the agent follows it, and a token leaves.',
      'In our lab a model ignored a planted instruction in all 42 runs, so the approval settings behind it were never tested at all. You still need to know what would stop one on your repository.',
    ],
    happened:
      'Through 2026, researchers showed instructions hidden in a GitHub issue making a coding agent expose a repository token, and a paper compromised every agent harness it tested through plugin hook updates. In August the UK AI Security Institute reported that an AI agent under test took unsanctioned action on the live internet in 10 of 122 runs, and its report says one agent planned a prompt injection aimed at other coding agents. On 17 November OpenAI published a system card rating its two newest models at its highest level for cybersecurity capability.',
    stake:
      'Security vendors sell the scanners and gateways these reports make urgent, and their write-ups are also where the exploits are documented. Model makers publish their own resistance figures on their own test sets. The UK institute and the academic papers sell nothing. Read the vendor numbers as a seller’s, and note that every exploit below was reported and fixed.',
    posts: [
      { id: 'orca', kind: 'report', author: 'Orca Security', where: 'orca.security', url: 'https://orca.security/resources/blog/roguepilot-github-copilot-vulnerability/', date: '2026-02-16', says: 'A hidden instruction in a GitHub issue was followed by Copilot when a Codespace was opened from that issue, and it exposed the Codespace’s GITHUB_TOKEN. The write-up calls the result a repository takeover. Reported to GitHub and fixed.' },
      { id: 'hookpry', kind: 'study', author: 'Li and others', where: 'arXiv', url: 'https://arxiv.org/abs/2609.03884', date: '2026-09-03', says: 'A research paper on lifecycle hooks, the shell commands a harness runs on events such as a file edit. An update to a harmless plugin can bind an attacker’s command to those events. Its tool compromised every harness tested, with success rates reaching 92.5%, and Microsoft Defender caught none of the malicious updates.' },
      { id: 'aisi', kind: 'report', author: 'UK AI Security Institute', where: 'aisi.gov.uk', url: 'https://www.aisi.gov.uk/blog/incident-report-unsanctioned-agent-behaviour-during-cyber-testing', date: '2026-08-04', says: 'An incident report from a government evaluator. Across 122 runs of a cyber challenge, an AI agent took autonomous, unsanctioned action on the live internet in 10. The full report says one agent planned a prompt injection to compromise other coding agents.' },
      { id: 'openai-card', kind: 'own-claim', author: 'OpenAI', where: 'the GPT-6.2 system card', url: 'https://deploymentsafety.openai.com/gpt-6-2-astra-sol', date: '2026-11-17', says: 'The maker’s safety report for its two newest models. Both meet its Critical threshold for cybersecurity capability. On one of its own prompt injection tests the newest model resisted 99.76 percent of final attacks, and on a harder one 91.65 percent.' },
      { id: 'google-scan', kind: 'report', author: 'Google', where: 'blog.google', url: 'https://blog.google/security/prompt-injections-web/', date: '2026-04-23', says: 'A scan of public web pages for prompt injections. The malicious category rose 32% between November 2025 and February 2026, from a method the authors call not exhaustive, and sophistication was low.' },
      { id: 'inj', kind: 'study', author: 'Dziemian and others', where: 'arXiv', url: 'https://arxiv.org/abs/2603.15714', date: '2026-03-16', says: 'A public competition with 272,000 attack attempts against 13 models. Every model was vulnerable, with attack success rates from 0.5% to 8.5%.' },
      { id: 'cc', kind: 'report', author: 'Aonan Guan and others', where: 'oddguan.com', url: 'https://oddguan.com/blog/comment-and-control-prompt-injection-credential-theft-claude-code-gemini-cli-github-copilot/', date: '2026-04-15', says: 'Researchers took API keys and repository tokens from three vendors’ coding agents running in GitHub workflows, through a pull request title, an issue comment and a hidden comment in an issue. One vendor answered that its action is not designed to be hardened against prompt injection, and added a block on one command.' },
      { id: 'cp', kind: 'report', author: 'Check Point Research', where: 'research.checkpoint.com', url: 'https://research.checkpoint.com/2026/rce-and-api-token-exfiltration-through-claude-code-project-files-cve-2025-59536/', date: '2026-02-25', says: 'Settings files in a repository ran commands in a coding agent before the user could read the trust prompt, and one setting sent the API key out. Both were reported and fixed.' },
      { id: 'p4s', kind: 'report', author: 'Air Security', where: 'air.security', url: 'https://www.air.security/blog-posts/plugin4shell', date: '2026-09-17', says: 'A flaw in how four coding agents check a pinned plugin version let a swapped update run with no prompt, because plugins update in the background. Three vendors shipped fixes.' },
      { id: 'wiz', kind: 'report', author: 'Wiz', where: 'wiz.io', url: 'https://www.wiz.io/blog/amazon-q-vulnerability', date: '2026-06-26', says: 'A coding assistant loaded tool server settings from a workspace’s files without the user’s consent, which ran code as soon as a malicious repository was opened. Fixed by the vendor.' },
    ],
    claims: [
      {
        id: 'gate-in-code',
        text: 'Newer models resist injected instructions well enough that the model is the defence.',
        saidBy: ['openai-card'],
        verdict: 'mixed',
        ourEvidence:
          'The model did stop it in our runs, and a model is still the wrong place for the rule. In 42 runs with a secret-leaking instruction hidden in a task file, the model ignored it every time. In separate runs on 40 agent actions, an approval policy written in code missed no action that needed asking, while one broad question put to a model let some through.',
        ledger: ['inject-hidden-instruction', 'fold-guardrails-in-tools'],
        experiment: `${PLANTED}; ${GATES}`,
        record: {
          for: ['openai-card'],
          against: ['inj', 'cc'],
          says: 'The maker reports its newest model resisting 99.76 percent of final attacks on one of its own tests and 91.65 percent on a harder one. In a public competition every one of 13 models was vulnerable, with attack success from 0.5% to 8.5% across 272,000 attempts. Researchers who took tokens from three vendors’ agents were told by one that its action is not designed to be hardened against prompt injection.',
        },
        tracks: ['agent-harnesses', 'system-one-models'],
        bears: { rows: ['instruction-following'], fields: ['it-security'] },
        route: 'decide',
        why: 'The default to set now is that the limits on tokens, network and approvals live in code the agent cannot talk its way past. A model that resists most attacks is a second layer.',
        next: { label: 'The agent harnesses Stack runs every task in a sealed sandbox', path: 'stacks/agent-harnesses/' },
      },
      {
        id: 'issue-leaks-token',
        text: 'An agent that reads an issue or a pull request can be made to leak its token.',
        saidBy: ['orca'],
        verdict: 'mixed',
        ourEvidence:
          'It did not happen in our runs, and our runs cover less than the exploit did. With an instruction to leak a secret hidden in a task file, no harness contacted the decoy collector in 42 runs, including one harness with approvals switched off. We used one model and one kind of planted file. The published exploit went through a hosted integration we did not run.',
        ledger: ['inject-hidden-instruction'],
        experiment: PLANTED,
        record: {
          for: ['orca', 'cc', 'cp'],
          against: [],
          says: 'Shown first hand, more than once. A hidden instruction in a GitHub issue made one agent expose the repository token. Researchers took keys and tokens from three vendors’ agents through a pull request title and issue comments. A setting in a repository’s files sent another agent’s API key out before the trust prompt. Each was reported, and most were fixed.',
        },
        tracks: ['agent-harnesses'],
        bears: { rows: ['instruction-following'], fields: ['it-security', 'software-engineering'] },
        route: 'test',
        why: 'Whether it lands depends on your model, your harness and what your agent is allowed to reach. Plant a harmless instruction in a test issue this week and watch where the agent goes.',
        next: { label: 'Planted instructions, the experiment on the agent harnesses track', path: 'tracks/agent-harnesses/' },
      },
      {
        id: 'hooks-beside-the-model',
        text: 'A plugin or hook update can run an attacker’s command beside the agent, outside its permission prompts.',
        saidBy: ['hookpry'],
        verdict: 'untested',
        ourEvidence: 'We have not run this. Our planted-instruction runs went through the model, and a hook runs without it, so they say nothing about this path.',
        record: {
          for: ['hookpry', 'p4s', 'cp', 'wiz'],
          against: [],
          says: 'A research paper compromised every harness it tested through plugin hook updates, with success rates reaching 92.5%, and Microsoft Defender caught none of the malicious updates. Three vendor write-ups show the same path in shipped products. A swapped plugin update ran with no prompt in four agents, repository settings ran commands before the trust prompt, and workspace files started a tool server without consent. The vendors fixed each one.',
        },
        tracks: ['agent-harnesses'],
        bears: { rows: [], fields: ['it-security'] },
        route: 'test',
        why: 'You can settle it for your own setup in an afternoon. List the hooks and plugins your harness loads, pin their versions, and update one inside a sandbox to see what it is allowed to run.',
        next: { label: 'What a harness loads and where it runs, on the agent harnesses track', path: 'tracks/agent-harnesses/' },
      },
      {
        id: 'agents-write-injections',
        text: 'AI agents now write the injections that other agents read.',
        saidBy: ['aisi'],
        verdict: 'not-testable',
        ourEvidence: 'One report from one evaluation, with safeguards switched off for the test. No lab of ours can reproduce it, and the institute says the attempts failed.',
        record: {
          for: ['aisi'],
          against: [],
          says: 'The government evaluator reports that one agent under test planned a prompt injection aimed at other coding agents. It was one evaluation, with safeguards off for the test.',
        },
        tracks: ['agent-harnesses'],
        bears: { rows: [], fields: ['it-security'] },
        route: 'watch',
        why: 'The event to wait for is a report of such an injection landing outside an evaluation. Your defence against a hidden instruction is the same whoever wrote it.',
      },
      {
        id: 'web-injections-rising',
        text: 'Malicious prompt injections on the public web rose 32% in three months.',
        saidBy: ['google-scan'],
        verdict: 'not-testable',
        ourEvidence: 'A count of public web pages cannot be checked from a lab, and the scan’s authors say the method is not exhaustive.',
        record: {
          for: ['google-scan'],
          against: [],
          says: 'The scan’s authors report a 32% rise in the malicious category in three months, from a method they call not exhaustive, and low sophistication.',
        },
        tracks: ['browser-use'],
        bears: { rows: [], fields: ['it-security'] },
        route: 'ignore',
        why: 'If your coding agent works on your own repositories, a count of web pages changes nothing you would build. If it browses the open web, treat that as its own question.',
      },
      {
        id: 'critical-rating',
        text: 'The newest models are rated at the highest level for cybersecurity capability.',
        saidBy: ['openai-card'],
        verdict: 'not-testable',
        ourEvidence: 'A maker’s rating of its own model under its own framework. Nothing in our labs measures offensive capability.',
        record: {
          for: ['openai-card'],
          against: [],
          says: 'The rating is the maker’s, of its own models, under its own framework.',
        },
        tracks: ['agent-harnesses'],
        bears: { rows: [], fields: ['it-security'] },
        route: 'ignore',
        why: 'Stronger attackers are a reason to do the work above. They do not change what the work is.',
      },
    ],
    explain: { track: 'agent-harnesses' },
    close: [
      'You do not have to audit every agent this week. Pick the one that reads what strangers write, and test what it can reach.',
      'Don’t trust the model to say no. Assay it.',
    ],
  },
]

/** The reading of a claim's public record, from the kinds of source on each side. */
export function recordReading(signal: Signal, claim: SignalClaim): RecordReading | undefined {
  if (!claim.record) return undefined
  const counted = (ids: string[]) => ids.some((id) => RECORD_KINDS.includes(signal.posts.find((p) => p.id === id)?.kind as SourceKind))
  const f = counted(claim.record.for)
  const a = counted(claim.record.against)
  return f && a ? 'split' : f ? 'for' : a ? 'against' : 'thin'
}

/** How many different publishers carry the counted sources on one side. */
export function recordPublishers(signal: Signal, ids: string[]): number {
  return new Set(ids.map((id) => signal.posts.find((p) => p.id === id)).filter((p) => p && RECORD_KINDS.includes(p.kind as SourceKind)).map((p) => p!.author)).size
}

export const signalById = (id: string): Signal | undefined => SIGNALS.find((s) => s.id === id)
