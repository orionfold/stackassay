/**
 * The Model migration Stack's state document (`swap station --state --json`), and the site's recording of it. The
 * Stack writes the document; this file mirrors its shape and turns it into what the stages draw.
 */
import type { Help, StationState, Reading, Trade } from '../state'
import type { Kind, LabSample, Model, PortArm, Sample, SideRun } from './sample'

export interface StateSide {
  trials: number
  passed: number
  reasons: string[]
  answers: { text: string; n: number }[]
  rejected: number
  cut: number
}

export interface StateCase {
  id: string
  title?: string
  /** The job the case belongs to: its own label, or the kind of answer its checks grade. An older document has none. */
  job?: string
  ask: string
  want: string
  kind: Kind | 'no-baseline' | 'not-run'
  before: StateSide
  after: StateSide
}

/** One side of a job: trials run and passed, the cases that passed every trial, and the cost of a call. */
export interface JobSide {
  trials: number
  passed: number
  steady: number
  /** Null with no trials, and null for a small job, which is read in cases and never as a percentage. */
  passRate: number | null
  usdPerCall: number | null
}

/** The drawn pair on one job, as the Stack counts it (`jobs` in its report and its state document). */
export interface JobRow {
  job: string
  cases: number
  /** How many of the cases carry the label themselves; the rest took it from their checks. */
  named: number
  small: boolean
  before: JobSide
  after: JobSide
  counts: Record<string, number>
  lost: string[]
  fixed: string[]
  /** Cases the model run today passed on some trials and not all, which the candidate passes on every trial. An older document has none. */
  steadied?: string[]
}

/** The cases the model run today fails on every trial, each with the candidates that pass it on every trial. */
export interface FailsToday {
  current: string
  candidates: string[]
  count: number
  passedBySome: number
  passedByNone: number
  cases: { id: string; title?: string; job: string; trials: number; passedBy: string[]; partly: string[] }[]
}

export interface Totals {
  model: string
  trials: number
  passRate: number | null
  usd: number | null
  usdPerCall: number | null
  medianMs: number | null
}

export interface PortState {
  candidate: string
  lostBefore: string[]
  wonBack: string[]
  newlyLost: string[]
  lostAfter: string[]
  verdict: 'go' | 'no-go' | 'none'
  accepted: boolean
  by: string | null
  prompts: { id: string; before: string; after: string; shown: string[] }[]
  /** Every case that sends a rewritten prompt, with its passes on that prompt. */
  cases: { id: string; passed: number; trials: number }[]
}

export interface MigrationState extends StationState {
  trials: number
  /** The drawn candidate beside the model run today as quality, time and cost, with the trade in a sentence. An older document has none. */
  triangle?: { current: Reading; candidate: Reading; trade: Trade } | null
  current: Totals | null
  candidate: Totals | null
  candidates: { model: string; verdict: 'go' | 'no-go' | 'none'; reason: string; lost: number; fixed: number; passRate: number | null; breaks: number; drawn: boolean; gain?: string; jobs?: JobRow[] }[]
  /** The drawn candidate's own verdict. */
  verdict: 'go' | 'no-go' | 'none'
  reason: string
  /** Beside the verdict, never part of it: where the drawn candidate gains and loses, by job. An older document has none of these four. */
  gain?: string
  jobs?: JobRow[]
  /** A job with fewer cases than this is read in cases. */
  smallJob?: number
  failsToday?: FailsToday | null
  /** The one verdict over every candidate the config names, which is what `status` reads. An older document has none. */
  overall?: { verdict: 'go' | 'no-go' | 'none'; reason: string; candidates: string[] }
  /** Runs on other candidates than the config's, newest first, each kept in a file of its own. An older document has none. */
  sideRuns?: SideRun[]
  counts: Record<string, number>
  cases: StateCase[]
  oneRun: { apparentLosses: number[]; min: number; max: number } | null
  planted: { expected: number; expectedPassed: number; wrong: number; wrongCaught: number }
  adapted: { case: string; title?: string; rules: string[]; on: 'rejected' | 'cut'; changes: string[]; passed: number; trials: number; accepted: boolean; reasons: string[] }[]
  port: PortState | null
  routes: { name: string; model: string; fixes: string[]; mapped: boolean }[]
}

/**
 * The site's recording: three readings of the lab's files by the Stack's own command (the Stacks repo,
 * `packages/model-migration/scripts/station-sample.ts`).
 */
export interface Recording {
  /** The lab's 100 calls: the document a buyer's machine prints on the same files. */
  suite: MigrationState
  /** The lab's comparison: a rewrite that was not shown the lost calls, and its replay. */
  blind: PortState | null
  /** The lab's 20 request cases, with the adapters' replays. */
  requests: MigrationState
  /** `swap help --json`, which the actions and the settings are drawn from. */
  help: Help
}

/** What only the lab knows: dates and names from the vendors' pages, and its request cases' result for each successor. */
export interface Lab {
  recordedOn: string
  vendor: string
  /** The date the vendor retires the model the lab runs, YYYY-MM-DD. */
  retires: string
  labels: Record<string, string>
  /** Request features each successor rejects or cuts off, from the lab's request cases. */
  breaks: Record<string, number>
}

const setOf = (id: string) => (id.startsWith('tools') ? 'tools' : 'triage')

const model = (t: Totals | null, labels: Record<string, string> = {}): Model | null => t && { model: t.model, label: labels[t.model] ?? t.model, passRate: t.passRate ?? 0, usd: t.usd ?? 0, usdPerCall: t.usdPerCall ?? 0, medianMs: t.medianMs ?? 0 }
const side = (x: StateSide) => ({ passed: x.passed, trials: x.trials, reasons: x.reasons, answers: x.answers, rejected: x.rejected, cut: x.cut })

/** What both hosts read the same way from one state document. */
const shared = (s: MigrationState, help: Help) => ({
  engine: s.stack,
  trials: s.trials,
  counts: s.counts as Record<Kind, number>,
  verdict: s.verdict,
  reason: s.reason,
  // A document written before the Stack cut its report by job has none of these, and the stages then draw none.
  gain: s.gain ?? '',
  jobs: s.jobs ?? [],
  smallJob: s.smallJob ?? null,
  failsToday: s.failsToday ?? null,
  // A document written before the Stack gave these: the drawn candidate's verdict is the only one, and no side run.
  overall: s.overall ?? { verdict: s.verdict, reason: s.reason, candidates: s.candidates.filter((c) => c.drawn).map((c) => c.model) },
  sideRuns: s.sideRuns ?? [],
  oneRun: s.oneRun,
  planted: s.planted,
  adapted: s.adapted,
  routes: s.routes,
  status: s.status,
  ledger: s.ledger,
  // A document written before the events file existed has no list.
  done: s.done ?? [],
  models: s.models,
  outcome: s.outcome,
  triangle: s.triangle ?? null,
  guide: s.guide,
  file: s.config.file,
  problem: s.config.problem,
  trialsSays: s.config.fields.find((f) => f.key === 'trials')?.says ?? '',
  help,
  config: s.config.values,
})

/** What the stages draw, from the Stack's documents and the lab's own facts. Pure. */
export function fromState(rec: Recording, lab: Lab): LabSample {
  const s = rec.suite
  if (!s.current || !s.candidate || !s.oneRun) throw new Error('the recording holds no judged pair')
  const cell = (x: StateSide) => ({ passed: x.passed, rejected: x.rejected, trials: x.trials, cut: x.cut })
  const before = new Map(s.cases.map((c) => [c.id, c.after.passed]))
  const arm = (arm: PortArm, p: PortState | null) => (p ? [{ arm, suites: [...new Set(p.cases.map((c) => setOf(c.id)))], cases: p.cases.map((c) => ({ id: c.id, lost: p.lostBefore.includes(c.id), before: before.get(c.id) ?? 0, after: c.passed, trials: c.trials })) }] : [])
  const original = new Map((s.port?.prompts ?? []).map((p) => [p.before, setOf(p.shown[0] ?? '')]))
  const prompts = (arm: PortArm, p: PortState | null) => (p?.prompts ?? []).map((x) => ({ arm, suite: original.get(x.before) ?? setOf(x.shown[0] ?? ''), before: x.before, after: x.after, shown: x.shown }))
  const feature = (id: string) => id.replace(/^request-/, '')
  return {
    ...shared(s, rec.help),
    lab: { recordedOn: lab.recordedOn, vendor: lab.vendor, retires: lab.retires, requestFeatures: rec.requests.cases.length },
    oneRun: s.oneRun,
    current: model(s.current, lab.labels)!,
    candidate: model(s.candidate, lab.labels)!,
    cases: s.cases.map((c) => ({ id: c.id, set: setOf(c.id), job: c.job, title: c.title, ask: c.ask, want: c.want, kind: c.kind as Kind, before: side(c.before), after: side(c.after) })),
    port: { by: s.port?.by ?? '', arms: [...arm('informed', s.port), ...arm('blind', rec.blind)], prompts: [...prompts('informed', s.port), ...prompts('blind', rec.blind)] },
    rules: rec.requests.adapted.map((a) => ({ model: rec.requests.candidate?.model ?? '', feature: feature(a.case), rule: a.rules[0].replace(/-/g, ' '), passed: a.passed, trials: a.trials })),
    features: rec.requests.cases.map((c) => ({ id: feature(c.id), title: c.title ?? c.id, before: cell(c.before), after: cell(c.after) })),
    alternatives: s.candidates.map((c) => ({ to: c.model, label: lab.labels[c.model] ?? c.model, named: c.drawn, verdict: c.verdict, reason: c.reason, lost: c.lost, fixed: c.fixed, passRate: c.passRate ?? 0, breaks: lab.breaks[c.model] ?? 0 })),
  }
}

/**
 * What the stages draw on a buyer's machine: the repo's own state document and nothing of the lab's. A model is called
 * by the name the config gives it, a request break is one of the buyer's own cases, and the one rewrite on file is
 * judged by the Stack's own word. Pure.
 */
export function fromLive(s: MigrationState, help: Help): Sample {
  const before = new Map(s.cases.map((c) => [c.id, c.after.passed]))
  const p = s.port
  return {
    ...shared(s, help),
    lab: null,
    current: model(s.current),
    candidate: model(s.candidate),
    cases: s.cases.map((c) => ({ id: c.id, set: '', job: c.job, title: c.title, ask: c.ask, want: c.want, kind: c.kind as Kind, before: side(c.before), after: side(c.after) })),
    port: {
      by: p?.by ?? '',
      arms: p ? [{ arm: 'informed', suites: [], accepted: p.accepted, cases: p.cases.map((c) => ({ id: c.id, lost: p.lostBefore.includes(c.id), before: before.get(c.id) ?? 0, after: c.passed, trials: c.trials })) }] : [],
      prompts: (p?.prompts ?? []).map((x, i) => ({ arm: 'informed' as const, suite: String(i + 1), before: x.before, after: x.after, shown: x.shown })),
    },
    rules: [],
    features: [],
    alternatives: s.candidates.map((c) => ({ to: c.model, label: c.model, named: c.drawn, verdict: c.verdict, reason: c.reason, lost: c.lost, fixed: c.fixed, passRate: c.passRate ?? 0, breaks: c.breaks })),
  }
}
