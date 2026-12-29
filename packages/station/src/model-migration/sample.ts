/** What the Model migration station's stages draw (made from the Stack's state document, ./state.ts), and what is read from it. */
import type { Help, StationState } from '../state'
import type { FailsToday, JobRow, MigrationState } from './state'

export type { FailsToday, JobRow }

export type Kind = 'held' | 'regression' | 'unsteady' | 'noise' | 'fixed' | 'better-unsteady' | 'fails-both' | 'no-baseline' | 'not-run'

export interface Side {
  passed: number
  trials: number
  /** Why trials failed, most frequent first. */
  reasons: string[]
  /** The distinct raw answers and how many trials gave each. */
  answers: { text: string; n: number }[]
  /** Trials the endpoint refused outright, and trials whose reply was cut off at the limit. */
  rejected?: number
  cut?: number
}

export interface Case {
  id: string
  /** The lab's two sets of calls ('triage', 'tools'). Empty on a buyer's own cases. */
  set: string
  /** The job the case belongs to, and its title, where the document gives them. */
  job?: string
  title?: string
  /** What the product asks the model. */
  ask: string
  /** What the checks expect. */
  want: string
  kind: Kind
  before: Side
  after: Side
}

export interface Model {
  /** The model's id on OpenRouter. */
  model: string
  label: string
  passRate: number
  usd: number
  usdPerCall: number
  medianMs: number
}

type RequestCell = { passed: number; rejected: number; trials: number; cut: number }
export type PortArm = 'blind' | 'informed'

/** What only the lab knows about its own recording. */
export interface LabFacts {
  recordedOn: string
  vendor: string
  /** The date the vendor retires the model the lab runs, YYYY-MM-DD. */
  retires: string
  /** How many request features the lab sends each model. */
  requestFeatures: number
}

/** A request the endpoint rejected or cut off, the rule that answers it and the rule's replay, as the Stack reports it. */
export interface Adapted {
  case: string
  title?: string
  rules: string[]
  on: 'rejected' | 'cut'
  changes: string[]
  passed: number
  trials: number
  accepted: boolean
  reasons: string[]
}

/** A name a request may send, the model that answers it and the accepted fixes sent with it. */
export interface Route {
  name: string
  model: string
  fixes: string[]
  /** Set in the config's serve map. The rest are the models' own names. */
  mapped: boolean
}

/** A run on other candidates than the config's: what it judged, its verdict, when, its file and the command that reads it again. */
export interface SideRun {
  current: string
  candidates: string[]
  verdict: 'go' | 'no-go' | 'none'
  reason: string
  at: string
  file: string
  read: string
}

/**
 * What the stages draw: the Stack's state document, read once. On the site it is the lab's recording, with the lab's
 * own facts. On a buyer's machine it is the repo's own files at any point of the work, so a model, a baseline, a
 * candidate's answers or a verdict may not be there yet.
 */
export interface Sample {
  /** On a buyer's machine with more than one candidate: draws another candidate's run in full. The site's recording has none. */
  draw?: (model: string) => void
  /** The lab's own facts, on the site's recording. Null on a buyer's machine, where nothing is the lab's. */
  lab: LabFacts | null
  engine: string
  trials: number
  /** The model named as the one you run and the candidate drawn, with what their answers on file add up to. */
  current: Model | null
  candidate: Model | null
  counts: Record<Kind, number>
  /** The drawn candidate's own verdict: the calls, counts and fixes on the stages are that candidate's. */
  verdict: 'go' | 'no-go' | 'none'
  /** The Stack's own sentence for the verdict, or for why there is none yet. */
  reason: string
  /**
   * Beside the verdict and never part of it: the Stack's own sentence on where the drawn candidate gains and loses,
   * and the same calls cut by job. Empty on a document written before the Stack counted them.
   */
  gain: string
  jobs: JobRow[]
  /** A job with fewer cases than this is read in cases, never as a percentage. */
  smallJob: number | null
  /** The calls the model you run fails on every trial, each with the candidates that pass it on every trial. */
  failsToday: FailsToday | null
  /**
   * The one verdict over every candidate the config names: what the Stack keeps on file and `status` reports, so the
   * journey takes its word from here. With one candidate, or candidates that agree, it is the drawn one's.
   */
  overall: { verdict: 'go' | 'no-go' | 'none'; reason: string; candidates: string[] }
  /** Runs on other candidates than the config's, newest first. Kept apart from the verdict; none on the site's recording. */
  sideRuns: SideRun[]
  /** The calls that look lost in each pairing of one run of each model. */
  oneRun: { apparentLosses: number[]; min: number; max: number } | null
  cases: Case[]
  /** The checks proved offline: every expected answer must pass and every planted wrong answer must be caught. */
  planted: { expected: number; expectedPassed: number; wrong: number; wrongCaught: number }
  /** The system prompt rewritten for the candidate, and every case answered again on it. */
  port: {
    by: string
    /** `accepted` is the Stack's own word on the replay, where the document gives it. */
    arms: { arm: PortArm; suites: string[]; accepted?: boolean; cases: { id: string; lost: boolean; before: number; after: number; trials: number }[] }[]
    /** `shown` is the lost calls the rewriter saw. */
    prompts: { arm: PortArm; suite: string; before: string; after: string; shown: string[] }[]
  }
  rules: { model: string; feature: string; rule: string; passed: number; trials: number }[]
  features: { id: string; title: string; before: RequestCell; after: RequestCell }[]
  /** Every candidate named, as its answers on file judge it. `named` marks the one drawn in full. */
  alternatives: { to: string; label: string; named: boolean; verdict: 'go' | 'no-go' | 'none'; reason: string; lost: number; fixed: number; passRate: number; breaks: number }[]
  /** This suite's own requests the endpoint rejected or cut off, each with its rule's replay. */
  adapted: Adapted[]
  routes: Route[]
  /** What `status` says: where the work stands, what waits on a person and the one next command. */
  status: StationState['status']
  ledger: StationState['ledger']
  /** The commands that did work on the repo, newest first, wherever they were run from. */
  done: StationState['done']
  /** Models and keys, where the document carries them. */
  models: StationState['models']
  /** The repo's outcome file, where the document carries it. */
  outcome?: StationState['outcome']
  /** Quality, time and cost for the two models, where the document carries them. */
  triangle: MigrationState['triangle'] | null
  /** The Guide, where the document carries one: the journey and what waits now. */
  guide?: StationState['guide']
  /** The config file, and what is wrong with it when it could not be read whole. */
  file: string
  problem: string | null
  /** What the Stack's own trials setting says of itself. */
  trialsSays: string
  /** `swap help --json`: every verb, flag and setting. */
  help: Help
  /** The config file's values. */
  config: Record<string, unknown> | null
}

/** The seven ways a call can move, in the order the grid shows them. */
export const KINDS: { kind: Kind; label: string; says: string }[] = [
  { kind: 'regression', label: 'Lost', says: 'Passed every time before, fails every time now. These decide the no-go.' },
  { kind: 'unsteady', label: 'Unsteady now', says: 'Passed every time before, passes only sometimes now.' },
  { kind: 'fixed', label: 'Fixed', says: 'Failed every time before, passes every time now.' },
  { kind: 'better-unsteady', label: 'Better, not steady', says: 'Failed every time before, passes sometimes now.' },
  { kind: 'noise', label: 'Noise', says: 'The model you run passes only sometimes itself. Nothing is read from these.' },
  { kind: 'fails-both', label: 'Fails on both', says: 'The case or its check, not the switch.' },
  { kind: 'held', label: 'Held', says: 'Passes every time on both.' },
]

/** A call with no verdict yet: one side or both have not answered. Shown after the seven, and only when there are any. */
export const WAITING: { kind: Kind; label: string; says: string }[] = [
  { kind: 'not-run', label: 'Not judged yet', says: 'The model you run has answered. The candidate has not.' },
  { kind: 'no-baseline', label: 'No baseline', says: 'The model you run has no answer on file for this call.' },
]

export const kindLabel = (k: Kind) => [...KINDS, ...WAITING].find((x) => x.kind === k)!.label

/** The site's recording: the lab's facts, a judged pair and every trial in. The lab's own words are said only of this. */
export type LabSample = Sample & { lab: LabFacts; current: Model; candidate: Model; oneRun: NonNullable<Sample['oneRun']> }
export const isLab = (s: Sample): s is LabSample => Boolean(s.lab && s.current && s.candidate && s.oneRun)

/** How far the answers on file have got: each model's answers against every case at every trial. */
export function progress(s: Sample) {
  const want = s.cases.length * s.trials
  const sum = (k: 'before' | 'after') => s.cases.reduce((n, c) => n + Math.min(c[k].trials, s.trials), 0)
  const a = sum('before')
  const b = sum('after')
  return { want, a, b, full: want > 0 && a >= want && b >= want }
}

/** What the stages say in words, counted once from the sample. */
export function read(s: Sample) {
  const lost = s.cases.filter((c) => c.kind === 'regression')
  const informed = s.port.arms.find((a) => a.arm === 'informed')
  const blind = s.port.arms.find((a) => a.arm === 'blind')
  const wonBack = (a?: Sample['port']['arms'][number]) => (a ? a.cases.filter((c) => c.lost && c.after === c.trials).length : 0)
  const calls = s.cases.length * s.trials
  const always = new Set(s.cases.filter((c) => c.before.passed === c.before.trials).map((c) => c.id))
  // A rewrite's replay, judged like any run: a call the model you run always passed that now fails every trial is lost.
  const arms = (['informed', 'blind'] as const).flatMap((k) => {
    const a = s.port.arms.find((x) => x.arm === k)
    if (!a) return []
    const gone = a.cases.filter((c) => always.has(c.id) && c.after === 0)
    return [{ arm: k, back: wonBack(a), newly: gone.filter((c) => !c.lost).map((c) => c.id), still: gone.filter((c) => c.lost).length, accepted: a.accepted ?? gone.length === 0 }]
  })
  // A request feature the candidate rejects or cuts off where the model you run answered it.
  const breaks = s.features.filter((f) => f.before.passed === f.before.trials && f.after.passed < f.after.trials && f.after.rejected + f.after.cut > 0)
  const rulesAccepted = s.rules.filter((x) => x.passed === x.trials).length
  const portAccepted = arms.find((a) => a.arm === 'informed')?.accepted ?? false
  const proposed = s.rules.length + (informed ? 1 : 0)
  // Newly lost is judged against the model you run, as the lab's own analysis does: it always passed, the rewrite fails every trial.
  const newlyLost = arms.find((a) => a.arm === 'informed')?.newly ?? []
  return {
    /** Each rewrite's replay: lost calls back, calls newly lost, and whether it is accepted (a go). */
    arms,
    breaks,
    /** The fixes on file (request rules and the rewrite) and how many their replays accepted. */
    fixes: { accepted: rulesAccepted + (portAccepted ? 1 : 0), notAccepted: proposed - rulesAccepted - (portAccepted ? 1 : 0), portAccepted },
    lost,
    /** Calls one model made: every case, every trial. */
    calls,
    /** Per case on the rewritten prompt (the rewrite that saw the lost calls). */
    portOf: (id: string) => informed?.cases.find((c) => c.id === id),
    wonBack: wonBack(informed),
    wonBackBlind: wonBack(blind),
    newlyLost,
    /** The candidate's share of trials passed on the rewritten prompt. */
    portPassRate: informed ? informed.cases.reduce((n, c) => n + c.after, 0) / (informed.cases.reduce((n, c) => n + c.trials, 0) || 1) : 0,
    /** What one call cost each model in the recording. */
    perCall: { current: s.current && calls ? s.current.usd / calls : 0, candidate: s.candidate && calls ? s.candidate.usd / calls : 0 },
  }
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** "2026-12-01" as "1 December 2026". */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}

/** Whether the verdict over every candidate is another word than the drawn candidate's own: the candidates differ. Pure. */
export const candidatesDiffer = (s: Pick<Sample, 'verdict' | 'overall'>): boolean => s.overall.verdict !== s.verdict

export const pct = (x: number) => `${(x * 100).toFixed(1)}%`
export const usd = (x: number) => (x > 0 && x < 0.01 ? 'under $0.01' : `$${x.toFixed(2)}`)

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
export const numberWord = (n: number) => WORDS[n] ?? String(n)
export const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1)

/** The replay's ticks as calls answered: the model you run first, then the candidate. With no replay, all of both. */
export const answered = (s: Sample, at: number | null) => {
  const n = s.cases.length
  return at === null ? { a: n, b: n } : { a: Math.min(n, at), b: Math.max(0, at - n) }
}
