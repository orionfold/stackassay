import research from './idea-research.gen.json'
import data from './ideas.gen.json'
import type { IdeaResearch } from './idea-research-build'
import { PLATFORM_RELEASES, STACK_RELEASES } from './stack-releases'

/**
 * Idea briefs: businesses a person could start from what they already know, each with who pays, why now and the
 * parts of the machine it takes, set beside where each part stands with the lab. The briefs are data
 * (`ideas.gen.json`, written from the lab's idea set); the counter on the site is how many are in that file. Scores
 * are a model's reading on a written rubric. Each brief carries its claims (who buys, whether they already pay, the
 * price, why now, the pain, the rivals, whether today's AI can do the work, the licence it needs) with where each
 * stands; a price is an estimate until published prices are read for it. The pages the lab read are not in this
 * file: a page that lists every brief would carry them all. They are in idea-sources.ts, which the site's build cuts
 * into one file per brief (`ideas/<slug>.sources.json`), fetched when a reader opens a claim.
 */
export type PartStatus = 'live' | 'built' | 'track' | 'candidate' | 'missing' | 'yours' | 'outside'
export type Lens = 'D' | 'V' | 'F'

export interface IdeaPart {
  /** The part in plain words: "Fills in the web forms". */
  name: string
  /** What it is, in a sentence. */
  what: string
  /** What answers it on this site, in words. */
  from: string
  /** The page that shows it, as a hub path. */
  path?: string
  status: PartStatus
  /** Where it stands, as the site says it: "Ready today". */
  word: string
  /** How many of all the ideas need this part. */
  neededBy: number
}

/** A claim a reader could check on a brief. */
export type ClaimId = 'buyer' | 'bought' | 'price' | 'trigger' | 'pain' | 'rivals' | 'floor' | 'depth'
/**
 * Where a claim stands. `sourced`: the lab read a page that bears it out. `part`: pages were read and something is
 * still missing. `seen`: it turned up in a search and the page is not read yet. `notfound`: searched, nothing found.
 * `judged`: the lab's model said so, with no page behind it. `open`: nobody has looked. Never a score.
 */
export type ClaimStatus = 'sourced' | 'part' | 'seen' | 'notfound' | 'judged' | 'open'

export interface IdeaSource {
  publisher: string
  title: string
  url: string
}

export interface IdeaClaim {
  status: ClaimStatus
  /** Pages read behind it. */
  read: number
  /** How many of those pages the brief's sources file lists (up to four). */
  listed: number
  /** Whether the sources file says, in the lab's words, what the pages show. */
  noted?: boolean
  /** On the depth claim, where the lab read a rule for it: what kind of standing the work needs. */
  kind?: DepthKind
}

/**
 * What the rules the lab read ask of someone selling a brief's work. `licence`: a licence, admission or stated
 * qualification, for the work or a named part of it. `registration`: a registration, bond, number or enrolment short
 * of a licence. `condition`: no credential, and a rule sets a condition on how the work is done or paid. `signer`:
 * no credential to prepare it, and the buyer or a named professional signs, issues or files the result. `none`: the
 * rule-maker says no licence or credential is needed.
 */
export type DepthKind = 'licence' | 'registration' | 'condition' | 'signer' | 'none'
/** A reader is asked whether they hold the standing only where the rules ask for one. */
export const depthAsks = (c?: IdeaClaim): boolean => c?.status === 'sourced' && (c.kind === 'licence' || c.kind === 'registration')

/** What a brief's sources file holds for a claim. */
export interface IdeaClaimPages {
  /** What the pages show, in the lab's words. */
  note?: string
  /** Up to four of the pages read. */
  sources: IdeaSource[]
}
/**
 * Who can stop it: what a counterparty's own published terms say about an outside service doing a brief's work.
 * `allows`: they say it may. `conditions`: they say it may, and set conditions. `bars`: they say it may not, or bar
 * the means the work depends on. `silent`: the page was read and does not say. Silent is never allows. A fact beside
 * the risk, read on the counterparty's own page; never a score, and not one of the claims a brief counts.
 */
export type GateStanding = 'allows' | 'conditions' | 'bars' | 'silent'
export interface IdeaGate {
  /** Who holds the gate. */
  who: string
  standing: GateStanding
}
/** What a brief's sources file holds for a gate. */
export interface IdeaGatePages extends IdeaGate {
  /** What the terms say, in the lab's words. */
  says: string
  /** The day the lab read them, YYYY-MM-DD. Terms change. */
  read: string
  sources: IdeaSource[]
}
const GATE_WORD: Record<GateStanding, string> = { allows: 'allow it', conditions: 'allow it, with conditions', bars: 'bar it', silent: 'are silent on it' }
/** A gate in words: "DoorDash’s terms bar it"; a name that ends in s takes the mark alone, "Uber Eats’ terms bar it". */
export const gateLine = (g: IdeaGate): string => `${g.who}${g.who.endsWith('s') ? '’' : '’s'} terms ${GATE_WORD[g.standing]}`
/** A brief's gates at a glance: the heaviest in words, and how many more the lab read. */
export const gatesLabel = (gates: IdeaGate[]): string => `${gateLine(gates[0])}${gates.length > 1 ? `, and we read ${gates.length - 1} more` : ''}`

/** A brief's sources file: the claims that have pages or a note, by claim, and its gates where any were read. */
export type IdeaPages = Partial<Record<ClaimId, IdeaClaimPages>> & { gates?: IdeaGatePages[] }
/** Where a brief's sources file is, as a hub path. */
export const ideaSourcesPath = (slug: string): string => `ideas/${slug}.sources.json`

export interface Idea {
  slug: string
  /** The day the brief first went out, YYYY-MM-DD. */
  published: string
  rank: number
  name: string
  outcome: string
  buyer: string
  sector: string
  price: string
  /** The lab's first estimate, kept where published prices replaced it. */
  priceWas?: string
  /** How the published prices sit against that estimate, as a sentence. */
  priceGap?: string
  /** What the price rests on, where that is not a seller's published price for the same outcome. */
  priceBasis?: string
  trigger: string
  risk: string
  /** Who can stop it, heaviest first, where the lab read a counterparty's terms. Absent where none were read. */
  gates?: IdeaGate[]
  /** Absent on a brief the lab has not researched yet. */
  claims?: Record<ClaimId, IdeaClaim>
  /** The fields a founder of this idea would come from. */
  fields: string[]
  parts: string[]
  /** Rubric line id to its score, 1 to 5. */
  scores: Record<string, number>
  d: number
  v: number
  f: number
}

export interface RubricLine {
  id: string
  lens: Lens
  name: string
  five: string
  one: string
}

/** How many ideas the lab has set out to research and publish. */
export const IDEAS_TARGET: number = data.total
export const IDEAS = data.ideas as Idea[]
export const IDEA_PARTS = data.parts as Record<string, IdeaPart>
export const IDEA_RUBRIC = data.rubric as RubricLine[]
/** Briefs published so far. */
export const IDEAS_PUBLISHED = IDEAS.length
export const ideaBySlug = (slug: string): Idea | undefined => IDEAS.find((i) => i.slug === slug)

/** The three questions a first-time founder asks of an idea, in their words. */
export const IDEA_QUESTIONS: Record<Lens, string> = { D: 'Will someone pay for this?', V: 'Can it grow into a real business?', F: 'Can you start it yourself, now?' }
/** The same three, short, for a table's column heads. */
export const IDEA_QUESTIONS_SHORT: Record<Lens, string> = { D: 'Will they pay?', V: 'A real business?', F: 'Start it yourself?' }

/** Each line of the first read as a plain question a founder would ask. */
const LINE_QUESTION: Record<string, string> = {
  D1: 'Do people already pay someone for this?',
  D2: 'Does a rule or a deadline force them to act?',
  D3: 'Do they complain about it out loud?',
  C1: 'Is the field open, with many small sellers and no leader?',
  V1: 'Is your price far below what the work costs by hand?',
  V2: 'Does each job take little of your own time?',
  V4: 'Do the same customers come back?',
  V5: 'Does each job make the next one easier?',
  V6: 'Does it get stronger as AI improves?',
  F1: 'Do most of the steps follow rules?',
  F2: 'Can you tell when a job is done right?',
  F4: 'Can you run it alone with AI agents, or with a small team?',
}
/** The claim that stands behind a question, where a source could settle it. The rest are the model's judgment. */
const LINE_CLAIM: Record<string, ClaimId> = { D1: 'bought', D2: 'trigger', D3: 'pain', C1: 'rivals' }
const JUDGED: IdeaClaim = { status: 'judged', read: 0, listed: 0 }
/** The claim behind a question, if a source could settle it. */
export const lineClaimId = (line: string): ClaimId | undefined => LINE_CLAIM[line]
/** Where a question's answer stands on a brief. */
export const lineClaim = (i: Idea, line: string): IdeaClaim => (LINE_CLAIM[line] && i.claims?.[LINE_CLAIM[line]]) || JUDGED
/** A claim's standing in words. */
export const CLAIM_WORD: Record<ClaimStatus, string> = { sourced: 'Sourced', part: 'Sourced in part', seen: 'Found in a search, not read yet', notfound: 'Searched, nothing found', judged: 'Our model’s judgment', open: 'Not checked yet' }
/** A claim's standing with its count: "Sourced, 4 sources". */
export const claimLabel = (c: IdeaClaim): string => `${CLAIM_WORD[c.status]}${c.listed && c.read ? `, ${c.read} ${c.read === 1 ? 'source' : 'sources'}` : ''}`
/** What a brief's price rests on: published prices, or the lab's estimate. */
export function priceStands(i: Idea): string {
  if (i.priceWas) return `from ${i.priceBasis ?? 'published prices'}`
  return i.claims?.price.status === 'sourced' ? 'in line with published prices' : 'an estimate'
}
export const lineQuestion = (r: RubricLine): string => LINE_QUESTION[r.id] ?? r.name

/** Every claim, in the order a brief shows them at a glance, with its short name. */
export const CLAIM_NAMES: [ClaimId, string][] = [
  ['buyer', 'Buyers'],
  ['bought', 'Paid for'],
  ['price', 'Price'],
  ['trigger', 'Why now'],
  ['pain', 'Pain'],
  ['rivals', 'Rivals'],
  ['floor', 'AI can do it'],
  ['depth', 'Licence'],
]
/**
 * A claim's standing, in the three kinds a reader acts on: the lab read a page for it, the lab's model said so, or
 * there is no page behind it yet (nobody looked, a search found nothing, or a result is not read).
 */
export type ClaimKind = 'sourced' | 'judged' | 'open'
export const claimKind = (s: ClaimStatus): ClaimKind => (s === 'sourced' || s === 'part' ? 'sourced' : s === 'judged' ? 'judged' : 'open')
export const CLAIM_KIND_WORD: Record<ClaimKind, string> = { sourced: 'we read a source', judged: 'our model’s judgment', open: 'no source yet' }
/** How many of a brief's claims rest on a source the lab read, in full or in part. Nothing for a brief with no claims. */
export const claimsSourced = (i: Idea): number => (i.claims ? CLAIM_NAMES.filter(([id]) => claimKind(i.claims![id].status) === 'sourced').length : 0)
/** The briefs that carry claims: the ones a count of sourced claims can be made on. */
const CHECKED = IDEAS.filter((i) => i.claims)
/** Each claim across the briefs that carry claims: on how many it is sourced, judged, or has no source yet. */
export const CLAIM_TALLY: { id: ClaimId; name: string; sourced: number; judged: number; open: number }[] = CLAIM_NAMES.map(([id, name]) => {
  const n = (k: ClaimKind) => CHECKED.filter((i) => claimKind(i.claims![id].status) === k).length
  return { id, name, sourced: n('sourced'), judged: n('judged'), open: n('open') }
})
/**
 * The briefs' sourcing in sum, every figure counted from the brief data: briefs with claims, claims on them, claims
 * that rest on a source, the different pages they list, the briefs whose stated price was replaced after published
 * prices or a rule were read, and the briefs changed since they first went out.
 */
export const IDEA_RESEARCH = {
  briefs: CHECKED.length,
  claims: CHECKED.length * CLAIM_NAMES.length,
  sourced: CHECKED.reduce((n, i) => n + claimsSourced(i), 0),
  pages: (research as IdeaResearch).pages,
  pricesReplaced: IDEAS.filter((i) => i.priceWas).length,
  changed: (research as IdeaResearch).changed,
}
/** The different pages a brief lists for a reader to open, and the day it last changed, where the record holds one. */
export const ideaResearchFor = (slug: string): { pages: number; changed?: string } => (research as IdeaResearch).briefs[slug] ?? { pages: 0 }
/** How a founder would settle a claim themselves, in the fourteen-day test. */
const CLAIM_TODO: Record<ClaimId, string> = {
  buyer: 'Count the buyers and find where they are listed',
  bought: 'Find one vendor selling this exact outcome',
  price: 'Find three published prices',
  trigger: 'Read the rule that forces the purchase',
  pain: 'Find a buyer saying it hurts, in their own words',
  rivals: 'List who sells it today and at what price',
  floor: 'Run one real job through today’s AI and check the result',
  depth: 'Check what licence or standing the work needs where you are',
}
/** What is left to find out on a brief: every claim that is not sourced in full. Nothing for a brief with no claims. */
export const leftToFind = (i: Idea): { id: ClaimId; todo: string }[] => (i.claims ? CLAIM_NAMES.filter(([id]) => i.claims![id].status !== 'sourced').map(([id]) => ({ id, todo: CLAIM_TODO[id] })) : [])

/** What a reader can answer on a line, with its value on the line's 1 to 5; "Don’t know" is 0 and moves nothing. */
export const ANSWER_CHOICES: [string, number][] = [
  ['Yes', 5],
  ['Mostly', 4],
  ['Partly', 3],
  ['No', 1],
  ['Don’t know', 0],
]
/**
 * A reader's own read of a question, from their answers: it starts from the lab's read and moves with each answer
 * that differs, a full step on one line of a question with five lines moving it by a fifth of a step. A reader who
 * agrees with every answer gets the lab's read. Nothing until they answer a line of that question.
 */
export function yourRead(i: Idea, l: Lens, answers: Record<string, number>): number | undefined {
  const lines = IDEA_RUBRIC.filter((r) => r.lens === l && i.scores[r.id])
  const given = lines.filter((r) => answers[r.id] > 0)
  if (!given.length) return undefined
  const shift = given.reduce((a, r) => a + (answers[r.id] - i.scores[r.id]), 0) / lines.length
  return Math.max(0, Math.min(100, lensScore(i, l) + shift * 20))
}
/** A line's answer in a word, from its 1 to 5. */
export const answerWord = (n: number): string => ['No', 'No', 'Not much', 'Partly', 'Mostly', 'Yes'][Math.max(0, Math.min(5, Math.round(n)))]
/** A question's first read in a word, from its score out of 100. The number itself is not shown: nobody measured it. */
export const readWord = (n: number): string => (n >= 80 ? 'Strong' : n >= 65 ? 'Good' : n >= 50 ? 'Mixed' : 'Thin')
/** How full to draw a first read, in fifths. */
export const readLevel = (n: number): number => (n >= 80 ? 4 : n >= 65 ? 3 : n >= 50 ? 2 : 1)
export const lensScore = (i: Idea, l: Lens): number => (l === 'D' ? i.d : l === 'V' ? i.v : i.f)

/** A field's name as the site says it. */
const FIELD: Record<string, string> = { 'legal-paralegal': 'Legal', 'hr-recruiting': 'HR and recruiting', 'it-security': 'IT and security', 'design-ux': 'Design', 'sales-revops': 'Sales', 'compliance-risk': 'Compliance', 'accounting-finance': 'Accounting', 'healthcare-admin': 'Healthcare admin', 'operations-supply-chain': 'Operations', 'marketing-content': 'Marketing', 'customer-support': 'Customer support', 'construction-trades-admin': 'Construction admin', 'government-public-sector': 'Government', 'writing-editorial-media': 'Writing and media', 'education-training': 'Education', 'research-science': 'Research', 'data-analytics': 'Data', 'software-engineering': 'Software', 'engineering-hardware': 'Hardware', 'consulting-strategy': 'Consulting', 'product-management': 'Product', 'real-estate': 'Real estate', tax: 'Tax', insurance: 'Insurance', clinical: 'Clinical' }
export const fieldName = (id: string): string => FIELD[id] ?? id
/** Every field a published brief names, most briefs first. */
export const IDEA_FIELDS: string[] = [...IDEAS.flatMap((i) => i.fields).reduce((m, f) => m.set(f, (m.get(f) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).map(([f]) => f)

const ORDER: Record<PartStatus, number> = { live: 0, built: 1, track: 2, candidate: 3, missing: 4, yours: 5, outside: 6 }
/** An idea's parts, the ready ones first. */
export const ideaParts = (i: Idea): (IdeaPart & { id: string })[] => [...i.parts].sort((a, b) => ORDER[IDEA_PARTS[a].status] - ORDER[IDEA_PARTS[b].status]).map((id) => ({ id, ...IDEA_PARTS[id] }))
/** Parts that are a Stack or a Platform feature today. */
export const partsReady = (i: Idea): number => i.parts.filter((p) => IDEA_PARTS[p].status === 'live').length
/** Parts the lab has measured or built but does not sell alone yet. */
export const partsMeasured = (i: Idea): number => i.parts.filter((p) => ['built', 'track'].includes(IDEA_PARTS[p].status)).length
/** The first figure of a price: "$150-300 per state per year". */
export const leadPrice = (i: Idea): string => i.price.split(/, |; | plus /)[0]

/**
 * The people shown with the briefs. They are AI-generated models, not customers, and the line each says was written
 * for the site from the brief it sits beside. One photo per person everywhere (`/ideas/faces/<face>.jpg` on the hub).
 */
export interface IdeaPerson {
  face: string
  /** "A paralegal". */
  who: string
  /** Their field's id and its short name. */
  field: string
  /** The brief they would build. */
  idea: string
  said: string
}

export const IDEA_CAST: IdeaPerson[] = [
  { face: 'orri', who: 'A compliance officer', field: 'compliance-risk', idea: 'multi-state-charitable-solicitation-registration-for-small-nonprofits', said: 'I register nonprofits to fundraise, state by state. Every state asks for something different, and the fine comes when you miss one.' },
  { face: 'tally', who: 'A paralegal', field: 'legal-paralegal', idea: 'multi-state-medical-licence-applications-for-telehealth-clinicians', said: 'I chase licence verifications for clinicians. A file sits for weeks because one school has not answered.' },
  { face: 'ember', who: 'A payroll accountant', field: 'accounting-finance', idea: 'state-payroll-tax-account-registration-for-remote-hires', said: 'I open payroll tax accounts when a company hires in a new state. Payroll cannot run until the numbers arrive.' },
  { face: 'clause', who: 'A home health administrator', field: 'healthcare-admin', idea: 'home-care-licence-application-and-policy-manuals', said: 'I write the policy manuals a home care agency needs for its licence. The state sends the file back for one missing policy.' },
  { face: 'shell', who: 'A supplier quality manager', field: 'operations-supply-chain', idea: 'ecovadis-and-supplier-sustainability-assessments-completed', said: 'I answer supplier sustainability questionnaires. The customer sets a score and a date, and the evidence is in ten places.' },
  { face: 'sprout', who: 'A marketing operations lead', field: 'marketing-content', idea: '10dlc-brand-and-campaign-registration-approved-first-time', said: 'I register text message campaigns with the carriers. One vague sample and the whole campaign is rejected.' },
  { face: 'atlas', who: 'A support lead', field: 'customer-support', idea: 'chargeback-dispute-packets-for-subscription-and-travel-merchants', said: 'I answer chargebacks. Each reason code wants different evidence, and the deadline does not move.' },
  { face: 'hop', who: 'A contractor’s office manager', field: 'construction-trades-admin', idea: 'multi-state-contractor-licence-applications-and-renewals', said: 'I keep our contractor licences current in every state we work in. One lapsed renewal stops a bid.' },
]


/** The person shown with a brief: its own, else one from the same field, else a face with the field's name only. */
export function ideaPerson(i: Idea): { face: string; who: string; said?: string } {
  const own = IDEA_CAST.find((c) => c.idea === i.slug)
  if (own) return own
  const same = IDEA_CAST.find((c) => i.fields.includes(c.field))
  if (same) return { face: same.face, who: same.who }
  const n = [...i.slug].reduce((a, ch) => a + ch.charCodeAt(0), 0)
  return { face: IDEA_CAST[n % IDEA_CAST.length].face, who: `Someone from ${fieldName(i.fields[0]).toLowerCase()}` }
}

/** A field's face: its cast member's, else a steady pick from the cast. */
export const fieldFace = (field: string, k = 0): string => IDEA_CAST.find((c) => c.field === field)?.face ?? IDEA_CAST[(field.length + k * 3) % IDEA_CAST.length].face

/** Briefs that need the part a page shows (a Stack's or a track's hub path, `stacks/agent-harnesses/`), by rank. */
export const ideasNeeding = (path: string): Idea[] => IDEAS.filter((i) => i.parts.some((p) => IDEA_PARTS[p].path === path))

/** Briefs that wait on the same missing parts as this one. */
export function ideasNear(i: Idea, n = 5): Idea[] {
  const gaps = i.parts.filter((p) => IDEA_PARTS[p].status !== 'live')
  return IDEAS.filter((x) => x.slug !== i.slug && gaps.filter((g) => x.parts.includes(g)).length >= Math.min(3, gaps.length)).slice(0, n)
}

/**
 * How fast the shared parts ship, from the release notes on this site: releases of every Stack and of Platform in the
 * thirty days up to the newest one, and that day. Counted from the data, so it moves with each release.
 */
export function shippingPace(): { releases: number; products: number; latest: string; /** Releases on each of the thirty days, oldest first. */ days: number[] } {
  const all = [...STACK_RELEASES, ...(PLATFORM_RELEASES ? [PLATFORM_RELEASES] : [])]
  const dates = all.flatMap((p) => p.releases.map((r) => r.date)).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort()
  const latest = dates.at(-1) ?? ''
  const from = latest ? new Date(Date.parse(`${latest}T00:00:00Z`) - 30 * 86_400_000).toISOString().slice(0, 10) : ''
  const end = latest ? Date.parse(`${latest}T00:00:00Z`) : 0
  const days = Array.from({ length: 30 }, (_, k) => {
    const day = new Date(end - (29 - k) * 86_400_000).toISOString().slice(0, 10)
    return dates.filter((d) => d === day).length
  })
  return { releases: dates.filter((d) => d > from).length, products: all.filter((p) => p.releases.length).length, latest, days: latest ? days : [] }
}
