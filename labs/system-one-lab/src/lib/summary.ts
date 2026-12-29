import { accuracy, ece, percentile, scoreTrace, type Decision, type Scored } from '../decision/metrics'
import type { DecisionTrace } from '../traces/types'

export interface RunSummary {
  scored: Scored[]
  decisions: Decision[]
  accuracy: number
  ece: number
  invalid: number
  p50Api: number | null
  p50Total: number | null
  /** List-price estimate for the whole run, as reported by the CLI (the subscription is not billed per call). */
  costUsd: number
  outTokens: number
}

export function summarize(traces: DecisionTrace[], question?: string): RunSummary {
  const scored = traces.map(scoreTrace)
  const decisions = scored.flatMap((s) => s.decisions).filter((d) => !question || d.question === question)
  return {
    scored,
    decisions,
    accuracy: accuracy(decisions),
    ece: ece(decisions),
    invalid: scored.filter((s) => !s.ok).length,
    p50Api: percentile(traces.map((t) => t.meta.apiMs), 0.5),
    p50Total: percentile(traces.map((t) => t.meta.totalMs), 0.5),
    costUsd: traces.reduce((a, t) => a + (t.meta.costUsd ?? 0), 0),
    outTokens: traces.reduce((a, t) => a + (t.meta.outputTokens ?? 0), 0),
  }
}
