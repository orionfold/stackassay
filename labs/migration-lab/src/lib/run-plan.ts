/**
 * Experiment 9: how few calls settle a switch. Pure functions over stored answers, so every plan here is replayed
 * on the lab's records and set against what all four trials decided. No model is called.
 *
 * A model's record is `Passes`: per case, its trials in the order they were run, true for a pass.
 */
export type Passes = Record<string, boolean[]>

const choose = (n: number, k: number): number => {
  let c = 1
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i
  return c
}

/**
 * The exact two-sided sign test: of `n` cases that differ, `k` favour one side. The chance, were neither model
 * better, of a split at least this uneven. Exact at any n. Pure.
 */
export function signTest(k: number, n: number): number {
  if (n === 0) return 1
  const p = (i: number) => choose(n, i) / 2 ** n
  const at = p(k)
  let sum = 0
  for (let i = 0; i <= n; i++) if (p(i) <= at * (1 + 1e-9)) sum += p(i)
  return Math.min(1, sum)
}

const share = (xs: boolean[]) => xs.filter(Boolean).length / xs.length

/** Which of two models is better on quality, case by case, or that these cases cannot tell them apart (95%). Pure. */
export function better(a: Passes, b: Passes): 'a' | 'b' | 'same' {
  let forA = 0
  let forB = 0
  for (const c of Object.keys(a)) {
    const d = share(a[c]) - share(b[c])
    if (d > 0) forA++
    else if (d < 0) forB++
  }
  return signTest(forA, forA + forB) < 0.05 ? (forA > forB ? 'a' : 'b') : 'same'
}

/** The first `n` trials of every case. Pure. */
export const firstTrials = (p: Passes, n: number): Passes => Object.fromEntries(Object.entries(p).map(([c, t]) => [c, t.slice(0, n)]))

/**
 * A switch run so a no-go ends early, with the old model's answers already on file. The candidate takes one trial
 * of every case. A lost case (passed on every trial before, failed on every trial after) must have failed that
 * first trial, so only the cases that failed it and that the old model always passed get their remaining trials.
 * One of them failing every trial ends the run as a no-go. Otherwise every trial runs. Returns the candidate's
 * calls. Pure.
 */
export function earlyNoGo(before: Passes, after: Passes): { suspects: number; lost: number; calls: number; early: boolean } {
  const cases = Object.keys(before)
  const trials = Math.min(...cases.map((c) => after[c].length))
  const suspects = cases.filter((c) => before[c].every(Boolean) && !after[c][0])
  const lost = suspects.filter((c) => !after[c].some(Boolean)).length
  return { suspects: suspects.length, lost, early: lost > 0, calls: lost > 0 ? cases.length + suspects.length * (trials - 1) : cases.length * trials }
}

/** A quantile by the nearest rank. Pure. */
export function quantile(xs: number[], q: number): number {
  const s = [...xs].sort((x, y) => x - y)
  return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0
}

export const mean = (xs: number[]): number => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0)
