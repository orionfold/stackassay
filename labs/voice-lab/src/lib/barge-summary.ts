import type { BargeRecord, JudgeId } from '../traces/types'
import { median } from './turn-summary'

export type BargeClassifier = 'rule' | JudgeId

export interface BargeSummary {
  classifier: BargeClassifier
  n: number
  failed: number
  accuracy: number
  /** Interruptions the agent would talk through. */
  missedInterrupts: number
  /** Backchannels that would stop the agent mid-sentence. */
  falseStops: number
  /** Decision time after the transcript is ready (the rule is effectively instant). */
  medianMs: number | null
  costUsd: number
}

/** True = stop talking. Null when the judge failed. */
export function decide(r: BargeRecord, c: BargeClassifier, threshold = 0.5): boolean | null {
  if (c === 'rule') return r.rule
  const p = r.judges[c].p
  return p === null ? null : p > threshold
}

export function summarizeBarge(records: BargeRecord[], c: BargeClassifier, threshold = 0.5): BargeSummary {
  let ok = 0, missed = 0, falseStop = 0, failed = 0, cost = 0
  const times: number[] = []
  for (const r of records) {
    const stop = decide(r, c, threshold)
    if (c !== 'rule') {
      cost += r.judges[c].costUsd ?? 0
      times.push(r.judges[c].ms)
    }
    if (stop === null) {
      failed++
      continue
    }
    const isInterrupt = r.label === 'interrupt'
    if (stop === isInterrupt) ok++
    else if (isInterrupt) missed++
    else falseStop++
  }
  const n = records.length - failed
  const interrupts = records.filter((r) => r.label === 'interrupt').length
  const backchannels = records.length - interrupts
  return {
    classifier: c,
    n,
    failed,
    accuracy: n ? ok / n : 0,
    missedInterrupts: interrupts ? missed / interrupts : 0,
    falseStops: backchannels ? falseStop / backchannels : 0,
    medianMs: c === 'rule' ? 0 : median(times),
    costUsd: cost,
  }
}
