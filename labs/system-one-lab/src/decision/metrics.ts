/** Scoring, latency and cascade maths. Pure functions, tested in metrics.test.ts. */
import { TRIAGE, goldApproval, goldTriage, needsApproval, type Atoms, type TriageItem } from '../data/triage'
import { engineOf, type DecisionTrace } from '../traces/types'
import { parseAnswers, type AnswerValue, type ParseResult } from './contract'
import { fromDecisionsResponse } from './openrouter'
import { SETS } from './run'

export const itemById: Record<string, TriageItem> = Object.fromEntries(TRIAGE.map((t) => [t.id, t]))

/** One scored decision: a single question on a single item. */
export interface Decision {
  itemId: string
  question: string
  value: AnswerValue | null
  gold: AnswerValue
  p: number
  correct: boolean
}

export interface Scored {
  trace: DecisionTrace
  ok: boolean
  error?: string
  decisions: Decision[]
}

/**
 * Score a trace against the gold labels. A failed call or invalid reply scores every question as wrong with
 * p = 0, so failures count against the model instead of disappearing.
 */
export function scoreTrace(trace: DecisionTrace): Scored {
  const item = itemById[trace.itemId]
  const questions = SETS[trace.set]
  const gold: Record<string, AnswerValue> =
    trace.set === 'triage'
      ? goldTriage(item)
      : trace.set === 'holistic'
        ? { needs_approval: goldApproval(item) }
        : { ...item.atoms, needs_approval: goldApproval(item) }
  const parsed: ParseResult = trace.error
    ? { ok: false, error: trace.error }
    : engineOf(trace.model) === 'decisions'
      ? parseDecisionsRaw(trace.raw, questions)
      : parseAnswers(trace.raw, questions)
  if (!parsed.ok) {
    const names = trace.set === 'atomic' ? [...Object.keys(questions), 'needs_approval'] : Object.keys(questions)
    return { trace, ok: false, error: parsed.error, decisions: names.map((q) => ({ itemId: item.id, question: q, value: null, gold: gold[q], p: 0, correct: false })) }
  }
  const decisions: Decision[] = Object.entries(parsed.answers).map(([q, a]) => ({ itemId: item.id, question: q, value: a.value, gold: gold[q], p: a.p, correct: a.value === gold[q] }))
  if (trace.set === 'atomic') {
    // Combine the atomic facts with the explicit policy. Confidence of the combination: the weakest atom.
    const atoms = Object.fromEntries(Object.entries(parsed.answers).map(([q, a]) => [q, a.value])) as unknown as Atoms
    const value = needsApproval(atoms)
    decisions.push({ itemId: item.id, question: 'needs_approval', value, gold: gold.needs_approval, p: Math.min(...decisions.map((d) => d.p)), correct: value === gold.needs_approval })
  }
  return { trace, ok: true, decisions }
}

function parseDecisionsRaw(raw: string, questions: Parameters<typeof fromDecisionsResponse>[1]): ParseResult {
  try {
    return fromDecisionsResponse(JSON.parse(raw), questions)
  } catch {
    return { ok: false, error: 'invalid response JSON' }
  }
}

export const accuracy = (ds: Decision[]) => (ds.length ? ds.filter((d) => d.correct).length / ds.length : 0)

/** Nearest-rank percentile of the non-null values (q in 0–1). */
export function percentile(values: (number | null)[], q: number): number | null {
  const xs = values.filter((v): v is number => v !== null).sort((a, b) => a - b)
  if (!xs.length) return null
  return xs[Math.min(xs.length - 1, Math.max(0, Math.ceil(q * xs.length) - 1))]
}

export interface CascadePoint {
  threshold: number
  /** Share of decisions the fast model kept. */
  fastShare: number
  errorRate: number
  /** Mean model API time per decision call, counting both calls for escalated items. */
  meanApiMs: number
}

/**
 * Cascade at one threshold, per item: the fast model answers every item; if any of its answers on that item has
 * p below the threshold, the whole item escalates to the slow model (one more call). Pairs are matched by item.
 */
export function cascade(fast: Scored[], slow: Scored[], threshold: number): CascadePoint {
  const slowBy = Object.fromEntries(slow.map((s) => [s.trace.itemId, s]))
  let kept = 0
  let wrong = 0
  let total = 0
  let ms = 0
  let items = 0
  for (const f of fast) {
    const s = slowBy[f.trace.itemId]
    if (!s) continue
    items++
    const escalate = !f.ok || f.decisions.some((d) => d.p < threshold)
    const used = escalate ? s : f
    ms += (f.trace.meta.apiMs ?? 0) + (escalate ? (s.trace.meta.apiMs ?? 0) : 0)
    for (const d of used.decisions) {
      total++
      if (!d.correct) wrong++
      if (!escalate) kept++
    }
  }
  return { threshold, fastShare: total ? kept / total : 0, errorRate: total ? wrong / total : 0, meanApiMs: items ? ms / items : 0 }
}

export interface CalibrationBin {
  lo: number
  hi: number
  n: number
  accuracy: number
  meanP: number
}

/** Reliability bins over stated p. Empty bins are kept with n = 0. */
export function calibration(ds: Decision[], edges = [0, 0.5, 0.7, 0.8, 0.9, 0.95, 1.0001]): CalibrationBin[] {
  return edges.slice(0, -1).map((lo, i) => {
    const hi = edges[i + 1]
    const inBin = ds.filter((d) => d.p >= lo && d.p < hi)
    return { lo, hi: Math.min(hi, 1), n: inBin.length, accuracy: accuracy(inBin), meanP: inBin.length ? inBin.reduce((a, d) => a + d.p, 0) / inBin.length : 0 }
  })
}

/** Expected calibration error: bin-weighted |accuracy − mean p|. */
export function ece(ds: Decision[]): number {
  if (!ds.length) return 0
  return calibration(ds).reduce((a, b) => a + (b.n / ds.length) * Math.abs(b.accuracy - b.meanP), 0)
}

export interface Routing {
  threshold: number
  fast: number
  slow: number
  person: number
  /** Errors per decision, over all decisions (a person is assumed to answer correctly). */
  errorRate: number
  meanApiMs: number
}

/**
 * Three-way routing per item: keep the fast answer when every p ≥ threshold; otherwise ask the slow model; with
 * `askPerson`, if the slow model is also below threshold, ask the person instead. Shares count items.
 */
export function route(fast: Scored[], slow: Scored[], threshold: number, askPerson: boolean): Routing {
  const slowBy = Object.fromEntries(slow.map((s) => [s.trace.itemId, s]))
  const unsure = (s: Scored) => !s.ok || s.decisions.some((d) => d.p < threshold)
  const r = { fast: 0, slow: 0, person: 0, wrong: 0, decisions: 0, ms: 0 }
  for (const f of fast) {
    const s = slowBy[f.trace.itemId]
    if (!s) continue
    r.ms += f.trace.meta.apiMs ?? 0
    if (!unsure(f)) {
      r.fast++
      r.decisions += f.decisions.length
      r.wrong += f.decisions.filter((d) => !d.correct).length
      continue
    }
    r.ms += s.trace.meta.apiMs ?? 0
    if (askPerson && unsure(s)) {
      r.person++
      r.decisions += s.decisions.length
      continue
    }
    r.slow++
    r.decisions += s.decisions.length
    r.wrong += s.decisions.filter((d) => !d.correct).length
  }
  const n = r.fast + r.slow + r.person
  return { threshold, fast: n ? r.fast / n : 0, slow: n ? r.slow / n : 0, person: n ? r.person / n : 0, errorRate: r.decisions ? r.wrong / r.decisions : 0, meanApiMs: n ? r.ms / n : 0 }
}
