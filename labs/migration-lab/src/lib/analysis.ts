import type { Kind, Pair, SideRow } from '../traces/types'

/** Percent with one decimal (79.5%, 80.0%), as the track quotes them. */
export const pct = (x: number) => `${(x * 100).toFixed(1)}%`
export const ms = (x: number) => (x >= 1000 ? `${(x / 1000).toFixed(2)} s` : `${Math.round(x)} ms`)
/** A call's cost in cents, since most are a fraction of one. */
export const cents = (x: number) => `${(x * 100).toFixed(x * 100 < 0.1 ? 3 : 2)}¢`
export const change = (before: number, after: number) => {
  const d = (after / before - 1) * 100
  return `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(0)}%`
}
export const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/** The names a reader sees for each way a case can move. */
export const KIND_LABEL: Record<Kind, string> = {
  regression: 'Lost on every trial',
  unsteady: 'Unsteady now',
  noise: 'The old model’s noise',
  fixed: 'Fixed',
  'better-unsteady': 'Better, still unsteady',
  'fails-both': 'Fails on both',
  held: 'Held',
}
export const KIND_ORDER: Kind[] = ['regression', 'unsteady', 'noise', 'fixed', 'better-unsteady', 'fails-both', 'held']

/**
 * How a case moved, from its passes on each side: the rule the reports state. Lost (a regression) only when the old
 * model passed every trial and the new one failed every trial; noise when the old model itself passed only some.
 */
export function kindOf(before: Pick<SideRow, 'passed' | 'trials'>, after: Pick<SideRow, 'passed' | 'trials'>): Kind {
  const all = (s: Pick<SideRow, 'passed' | 'trials'>) => s.passed === s.trials
  const none = (s: Pick<SideRow, 'passed' | 'trials'>) => s.passed === 0
  if (!all(before) && !none(before)) return 'noise'
  if (all(before)) return all(after) ? 'held' : none(after) ? 'regression' : 'unsteady'
  return all(after) ? 'fixed' : none(after) ? 'fails-both' : 'better-unsteady'
}

/** Go when nothing is lost and the new model is no less steady than the old; no-go on any lost case. */
export function verdictOf(p: Pick<Pair, 'counts' | 'trials'>): Pair['verdict'] {
  if (p.trials < 3) return 'none'
  if (p.counts.regression > 0) return 'no-go'
  return p.counts.unsteady <= p.counts.noise ? 'go' : 'none'
}

export const pairName = (p: Pair) => `${p.current.label} to ${p.candidate.label}`
export const passRate = (p: Pair, side: 'before' | 'after') => p.cases.reduce((s, c) => s + c[side].passed, 0) / p.cases.reduce((s, c) => s + c[side].trials, 0)
