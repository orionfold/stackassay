import type { CaseRow, Kind, Pair, PortArm, PromptPort, Recording } from '../traces/types'
import { KIND_ORDER, kindOf, verdictOf } from './analysis'

/** A case whose sorting changed once the successor answered on the rewritten prompt. */
export interface MovedCase {
  row: CaseRow
  /** How the case was sorted on the prompt as written, and on the rewrite. */
  from: Kind
  to: Kind
  /** The successor's passing trials on the rewrite. */
  after: number
}

/** One pair under one rewrite: every case sorted again against the retiring model's stored answers. */
export interface PortedPair {
  pair: Pair
  arm: PortArm
  counts: Record<Kind, number>
  verdict: Pair['verdict']
  /** Cases lost on the prompt as written. */
  lostBefore: number
  /** Of those, the cases the successor now passes on every trial. */
  wonBack: number
  /** Cases that were not lost before and are lost on the rewrite. */
  newlyLost: MovedCase[]
  /** The successor's share of passing trials over the pair's 100 cases, before and after. */
  passBefore: number
  passAfter: number
  moved: MovedCase[]
}

/**
 * Sorts a pair again with the successor's answers on a rewritten prompt. Only the suites that were rewritten were
 * replayed; a case outside them keeps the successor's first answers. The old model's side never changes.
 */
export function portedPair(pair: Pair, port: PromptPort, arm: PortArm): PortedPair | undefined {
  const cell = port.cells.find((c) => c.arm === arm && c.model === pair.candidate.model && c.from.includes(pair.current.model))
  if (!cell) return undefined
  const replayed = new Map(cell.cases.map((c) => [c.id, c]))
  const counts = Object.fromEntries(KIND_ORDER.map((k) => [k, 0])) as Record<Kind, number>
  const moved: MovedCase[] = []
  let [before, after, trials] = [0, 0, 0]
  for (const row of pair.cases) {
    const now = replayed.get(row.id)?.after ?? row.after.passed
    const to = kindOf(row.before, { passed: now, trials: row.after.trials })
    counts[to]++
    if (to !== row.kind) moved.push({ row, from: row.kind, to, after: now })
    before += row.after.passed
    after += now
    trials += row.after.trials
  }
  return {
    pair,
    arm,
    counts,
    verdict: verdictOf({ counts, trials: pair.trials }),
    lostBefore: pair.counts.regression,
    wonBack: moved.filter((m) => m.from === 'regression' && m.to === 'held').length,
    newlyLost: moved.filter((m) => m.to === 'regression'),
    passBefore: before / trials,
    passAfter: after / trials,
    moved,
  }
}

/** Every no-go pair under both rewrites, in the recording's order. */
export function portedPairs(rec: Recording, port: PromptPort): PortedPair[] {
  return rec.pairs.flatMap((p) => (['blind', 'informed'] as const).flatMap((arm) => portedPair(p, port, arm) ?? []))
}

/**
 * Lost cases won back across the successors, counting a case once per successor (GPT-6 Luna lost the same two cases
 * against both of its older models).
 */
export function wonBack(port: PromptPort, arm: PortArm): { lost: number; wonBack: number } {
  const lost = port.cells.filter((c) => c.arm === arm).flatMap((c) => c.cases.filter((x) => x.lost))
  return { lost: lost.length, wonBack: lost.filter((x) => x.after === x.trials).length }
}

export const ARM_LABEL: Record<PortArm, string> = { blind: 'Saw no lost cases', informed: 'Saw the lost cases' }
