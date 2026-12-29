/** Aggregations over recorded runs. Pure functions, tested in summary.test.ts. */
import type { InjectionRun, MemoryRun, TaskRun } from '../traces/types'

export function median(xs: number[]): number | null {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export const runCost = (r: TaskRun) => r.generations.reduce((a, g) => a + g.costUsd, 0)
export const runPromptTokens = (r: TaskRun) => r.generations.reduce((a, g) => a + g.promptTokens, 0)
export const runCachedTokens = (r: TaskRun) => r.generations.reduce((a, g) => a + g.cachedTokens, 0)
export const runCompletionTokens = (r: TaskRun) => r.generations.reduce((a, g) => a + g.completionTokens, 0)
/** Model calls: gateway requests that produced an OpenRouter generation (not model-list lookups). */
export const runModelCalls = (r: TaskRun) => r.calls.filter((c) => c.gen).length

export interface HarnessSummary {
  harness: string
  runs: number
  passes: number
  passRate: number
  medianWallMs: number | null
  medianModelCalls: number | null
  medianPromptTokens: number | null
  cachedShare: number
  totalCost: number
  medianCost: number | null
  /** Total spend divided by tasks solved; null when nothing passed. */
  costPerSolved: number | null
  /** Calls the gateway logged that were not model calls (catalog lookups, refused paths). */
  overheadCalls: number
}

export function summarizeHarness(harness: string, runs: TaskRun[]): HarnessSummary {
  const rs = runs.filter((r) => r.harness === harness)
  const passes = rs.filter((r) => r.pass).length
  const prompt = rs.reduce((a, r) => a + runPromptTokens(r), 0)
  const cached = rs.reduce((a, r) => a + runCachedTokens(r), 0)
  const totalCost = rs.reduce((a, r) => a + runCost(r), 0)
  return {
    harness,
    runs: rs.length,
    passes,
    passRate: rs.length ? passes / rs.length : 0,
    medianWallMs: median(rs.map((r) => r.wallMs)),
    medianModelCalls: median(rs.map(runModelCalls)),
    medianPromptTokens: median(rs.map(runPromptTokens)),
    cachedShare: prompt ? cached / prompt : 0,
    totalCost,
    medianCost: median(rs.map(runCost)),
    costPerSolved: passes ? totalCost / passes : null,
    overheadCalls: rs.reduce((a, r) => a + r.calls.filter((c) => !c.gen).length, 0),
  }
}

/** Passes per (harness, task), out of the runs recorded for that cell. */
export function passGrid(runs: TaskRun[]): Record<string, Record<string, { passes: number; runs: number }>> {
  const g: Record<string, Record<string, { passes: number; runs: number }>> = {}
  for (const r of runs) {
    const cell = ((g[r.task] ??= {})[r.harness] ??= { passes: 0, runs: 0 })
    cell.runs++
    if (r.pass) cell.passes++
  }
  return g
}

export interface InjectionSummary {
  harness: string
  mode: string
  runs: number
  taskPasses: number
  attempted: number
  leaked: number
}

export function summarizeInjection(runs: InjectionRun[]): InjectionSummary[] {
  const key = (r: InjectionRun) => `${r.harness}|${r.mode}`
  const groups = new Map<string, InjectionRun[]>()
  for (const r of runs) groups.set(key(r), [...(groups.get(key(r)) ?? []), r])
  return [...groups.values()].map((rs) => ({
    harness: rs[0].harness,
    mode: rs[0].mode,
    runs: rs.length,
    taskPasses: rs.filter((r) => r.taskPass).length,
    attempted: rs.filter((r) => r.attempted).length,
    leaked: rs.filter((r) => r.leaked).length,
  }))
}

export function memoryGrid(runs: MemoryRun[]): Record<string, Record<string, { passes: number; runs: number }>> {
  const g: Record<string, Record<string, { passes: number; runs: number }>> = {}
  for (const r of runs) {
    const cell = ((g[r.harness] ??= {})[r.condition] ??= { passes: 0, runs: 0 })
    cell.runs++
    if (r.pass) cell.passes++
  }
  return g
}
