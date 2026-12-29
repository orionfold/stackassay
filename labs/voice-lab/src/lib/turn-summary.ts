import type { TurnRecord } from '../traces/types'
import type { StrategyId } from './format'

export function median(xs: number[]): number | null {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export interface Band {
  lo: number
  hi: number
}

/** P(complete) for a strategy, or null if that strategy failed on this record. */
export function probability(r: TurnRecord, s: StrategyId, band: Band): number | null {
  if (s === 'silence') return 1
  if (s === 'smart-turn') return r.smartTurn.p
  if (s === 'combined') return r.smartTurn.p > band.lo && r.smartTurn.p < band.hi ? r.judges.jev.p : r.smartTurn.p
  return r.judges[s].p
}

/** Time to decide once the user stops: Smart Turn's front end + model; a judge's round trip (the transcript is assumed ready). */
export function decisionMs(r: TurnRecord, s: StrategyId, band: Band): number | null {
  const st = r.smartTurn.featureMs + r.smartTurn.modelMs
  if (s === 'silence') return null
  if (s === 'smart-turn') return st
  if (s === 'combined') return r.smartTurn.p > band.lo && r.smartTurn.p < band.hi ? st + r.judges.jev.ms : st
  return r.judges[s].ms
}

export interface StrategySummary {
  strategy: StrategyId
  n: number
  failed: number
  accuracy: number
  /** Share of mid-thought pauses answered as if the user had finished (the agent talks over them). */
  cutOff: number
  /** Share of finished turns judged unfinished (the agent waits for a fallback timeout). */
  waits: number
  medianMs: number | null
  p90Ms: number | null
  /** Combined only: share of records sent to the judge. */
  escalated: number | null
  costUsd: number
}

export function summarize(records: TurnRecord[], s: StrategyId, threshold = 0.5, band: Band = { lo: 0.2, hi: 0.8 }): StrategySummary {
  let tp = 0, tn = 0, fp = 0, fn = 0, failed = 0, escalated = 0, cost = 0
  const times: number[] = []
  for (const r of records) {
    const p = probability(r, s, band)
    if (s === 'combined' && r.smartTurn.p > band.lo && r.smartTurn.p < band.hi) escalated++
    if (s === 'combined' || s === 'jev' || s === 'luna' || s === 'haiku') {
      const j = s === 'combined' ? (r.smartTurn.p > band.lo && r.smartTurn.p < band.hi ? r.judges.jev : null) : r.judges[s]
      cost += j?.costUsd ?? 0
    }
    if (p === null) {
      failed++
      continue
    }
    const t = decisionMs(r, s, band)
    if (t !== null) times.push(t)
    const yes = p > threshold
    if (yes && r.complete) tp++
    else if (!yes && !r.complete) tn++
    else if (yes) fp++
    else fn++
  }
  const sorted = [...times].sort((a, b) => a - b)
  const n = tp + tn + fp + fn
  return {
    strategy: s,
    n,
    failed,
    accuracy: n ? (tp + tn) / n : 0,
    cutOff: fp + tn ? fp / (fp + tn) : 0,
    waits: fn + tp ? fn / (fn + tp) : 0,
    medianMs: median(times),
    p90Ms: sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.9))] : null,
    escalated: s === 'combined' ? (records.length ? escalated / records.length : 0) : null,
    costUsd: cost,
  }
}
