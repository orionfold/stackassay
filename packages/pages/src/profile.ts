/**
 * Who the pages are for (ADR 0039). The public site always passes EMPTY_PROFILE, and an empty profile renders exactly
 * the public page. An app that knows its reader (Assay Platform) fills it in; its contents never leave that app.
 */
export interface Profile {
  /** The reader's business, in Inform's terms (name, one line, how it makes money, stage). */
  business: { name: string; oneLine: string; model?: string; stage?: string } | null
  /** Technologies found in their projects: Inform's signal ids, with where each was seen. */
  stack: { signal: string; where: string[] }[]
  /** How much each track matters to them, 0 to 1, by track id. A track not listed is neutral. */
  priorities: Record<string, number>
  /** Models they can use: subscription CLIs found and OpenRouter model ids allowed. */
  models: { subscriptions: string[]; openrouter: string[] }
  /** Stack ids they have adopted (installed in at least one project). */
  stacks: string[]
  /** Limits every run must respect. */
  constraints: { monthlyUsd?: number; notes?: string[] }
  /**
   * Their findings: lab experiments they re-ran on their own stack, each with whether their result agrees with ours.
   * A result that differs ranks that track higher, because it is news for them. Absent means none yet.
   */
  findings?: TheirFinding[]
  /**
   * Stacks whose newest assay run regressed against the run before it, one entry per Stack. A regression ranks that
   * track higher, like a re-run that differs. Cleared when a later run no longer regresses. Absent means none.
   */
  regressions?: TheirRegression[]
  /**
   * The idea brief their business starts from (2026-12-06): a reader who read the briefs on the site starts Platform
   * from one of them. Absent when the business was their own from the start, and every page then renders as before.
   */
  brief?: TheirBrief
  /**
   * What they bring, as they said it on the idea briefs: their fields of work, alone or with a team, and their answers
   * on each brief they read. It arrives in the read they downloaded from their account and never leaves this app.
   */
  brings?: TheirBrings
}

export interface TheirBrief {
  /** The brief's slug on the Ideas pages. */
  slug: string
  /** The brief's content hash in the manifest when they took it, so a brief that changed since can say so. */
  hash: string
  /** When they took it (ISO). */
  at: string
}

/** A reader's answers on one brief, as the site's saved read keeps them. */
export interface TheirIdea {
  /** Rubric line to their answer: 5 yes, 4 mostly, 3 partly, 1 no, 0 they do not know yet. */
  answers: Record<string, number>
  shortlist?: boolean
  /** Whether they hold the licence or standing the brief's work needs: themselves, through a team member, or not yet. */
  depth?: 'hold' | 'team' | 'notyet'
  /** On a brief whose result someone else signs: they are that signer, work with one, or neither. */
  signer?: 'am' | 'with' | 'neither'
}

export interface TheirBrings {
  /** Their fields of work, by field id. */
  fields: string[]
  /** How they would run the business: alone with AI agents, or with a small team. */
  team?: 'solo' | 'team'
  /** The fields where they did this work before, and where they know people who buy it. */
  done?: string[]
  buyers?: string[]
  /** Every brief they answered on or shortlisted, by slug: the one that is the business and the rest of their list. */
  ideas: Record<string, TheirIdea>
}

export interface TheirRegression {
  /** Stack id. */
  stack: string
  track: string
  /** The suite whose run regressed (id and name), and the run's id. */
  suite: string
  suiteName: string
  run: string
  /** Up to three regressions in a sentence each, from the code that compared the runs, and how many there were. */
  texts: string[]
  count: number
  /** When the run ended (ISO). */
  at: string
}

export interface TheirFinding {
  /** `<track>/<experiment>`, as in EXPERIMENT_RUNS. */
  experiment: string
  track: string
  verdict: 'agrees' | 'differs'
  /** One sentence saying what agreed or differed, from the code that compared them. */
  sentence: string
  /** When their run ended (ISO). */
  at: string
}

export const EMPTY_PROFILE: Profile = Object.freeze({
  business: null,
  stack: [],
  priorities: {},
  models: { subscriptions: [], openrouter: [] },
  stacks: [],
  constraints: {},
}) as Profile

/** True when the profile holds nothing: pages render as on the public site. */
export function isEmptyProfile(p: Profile): boolean {
  return !p.business && p.stack.length === 0 && Object.keys(p.priorities).length === 0 && p.models.subscriptions.length === 0 && p.models.openrouter.length === 0 && p.stacks.length === 0 && p.constraints.monthlyUsd === undefined && !p.constraints.notes?.length && !p.findings?.length && !p.regressions?.length && !p.brief && !p.brings
}

/* ---------- The read a reader downloads from their account on the site ("Download my read") ---------- */

const SLUG = /^[a-z0-9-]{1,200}$/
const LINE = /^[A-Z]\d{1,2}$/
const FIELD = /^[a-z0-9-]{1,80}$/
const ANSWERS = new Set([5, 4, 3, 1, 0])
const MAX_IDEAS = 2000
const obj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const fieldList = (v: unknown): string[] | undefined => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && FIELD.test(x)))].slice(0, 100) : undefined)

/**
 * What the downloaded read file holds, as the profile keeps it, or the reason it is not one. The file is the site's
 * `stackassay-my-read.json` (whatYouBring and ideas); the account's address and the dates in it are not kept. Anything
 * malformed in it is dropped, never guessed at. Pure.
 */
export function bringsFromReadFile(raw: unknown): { brings: TheirBrings } | { problem: string } {
  if (!obj(raw) || !obj(raw.whatYouBring) || !Array.isArray(raw.ideas)) return { problem: 'This is not a read downloaded from a Stack Assay account: it has no "whatYouBring" and no "ideas".' }
  const me = raw.whatYouBring
  const brings: TheirBrings = { fields: fieldList(me.fields) ?? [], ideas: {} }
  if (me.team === 'solo' || me.team === 'team') brings.team = me.team
  const done = fieldList(me.done)
  const buyers = fieldList(me.buyers)
  if (done?.length) brings.done = done
  if (buyers?.length) brings.buyers = buyers
  for (const x of raw.ideas.slice(0, MAX_IDEAS)) {
    if (!obj(x) || typeof x.idea !== 'string' || !SLUG.test(x.idea)) continue
    const idea: TheirIdea = { answers: {} }
    if (obj(x.answers)) for (const [line, n] of Object.entries(x.answers)) if (LINE.test(line) && typeof n === 'number' && ANSWERS.has(n)) idea.answers[line] = n
    if (x.shortlist === true) idea.shortlist = true
    if (x.depth === 'hold' || x.depth === 'team' || x.depth === 'notyet') idea.depth = x.depth
    if (x.signer === 'am' || x.signer === 'with' || x.signer === 'neither') idea.signer = x.signer
    brings.ideas[x.idea] = idea
  }
  if (!brings.fields.length && !Object.keys(brings.ideas).length) return { problem: 'This read is empty: it names no field of work and no brief.' }
  return { brings }
}
