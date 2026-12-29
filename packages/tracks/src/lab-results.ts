/**
 * The lab's own results per arm, for an app that re-runs an experiment to set the reader's result beside ours (ADR
 * 0039: Assay Platform's Re-run). Generated from the lab's recorded traces by `pnpm --filter @stackassay/tracks
 * sync:lab-results` into lab-results.gen.ts; a test fails when the traces and the generated file disagree. Same
 * aggregation as the harness lab's summary and the stories' numbers (apps/hub/scripts/stories/refs.ts).
 */
export { LAB_RESULTS } from './lab-results.gen'

export interface LabArmResult {
  runs: number
  passes: number
  passRate: number
  /** Dollars of model spend per passed run. */
  usdPerPass: number
  medianMs: number
}

export interface LabResult {
  /** `<track>/<experiment>`, as EXPERIMENT_RUNS keys it. */
  key: string
  model: string
  /** The task ids the result covers. */
  tasks: string[]
  arms: Record<string, LabArmResult>
  /** Where the numbers come from. */
  source: string
  recordedAt: string
}

export interface TraceRun {
  harness: string
  model: string
  task: string
  pass: boolean
  wallMs: number
  generations: { costUsd: number }[]
  recordedAt: string
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Per-harness results on the hard task set (task ids starting h-), the set the Stack's worked examples ship. */
export function harnessHardResults(runs: TraceRun[], key: string, source: string): LabResult {
  const hard = runs.filter((r) => r.task.startsWith('h-'))
  const arms: Record<string, LabArmResult> = {}
  for (const h of [...new Set(hard.map((r) => r.harness))].sort()) {
    const rs = hard.filter((r) => r.harness === h)
    const passes = rs.filter((r) => r.pass).length
    const cost = rs.reduce((a, r) => a + r.generations.reduce((b, g) => b + g.costUsd, 0), 0)
    arms[h] = { runs: rs.length, passes, passRate: passes / rs.length, usdPerPass: passes ? cost / passes : 0, medianMs: median(rs.map((r) => r.wallMs)) }
  }
  return {
    key,
    model: [...new Set(hard.map((r) => r.model))].join(', '),
    tasks: [...new Set(hard.map((r) => r.task))].sort(),
    arms,
    source,
    recordedAt: hard.map((r) => r.recordedAt).sort().at(-1)?.slice(0, 10) ?? '',
  }
}

/** Every lab result an app can compare against, from the traces. Pure; the sync script and the test both call it. */
export function labResults(harnessRuns: TraceRun[]): LabResult[] {
  const src = 'Harness lab, Experiments 1 and 2, hard task set (labs/harness-lab/src/traces/runs.json)'
  return [harnessHardResults(harnessRuns, 'agent-harnesses/same-model', src), harnessHardResults(harnessRuns, 'agent-harnesses/cost', src)]
}
