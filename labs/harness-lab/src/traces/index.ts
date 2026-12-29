/** Recorded traces. Files appear as each experiment is recorded; a missing file reads as no runs yet. */
import type { ControlProbe, InjectionRun, MemoryRun, TaskRun } from './types'

const files = import.meta.glob<{ model: string; runs: unknown[] }>('./*.json', { eager: true, import: 'default' })
const runsOf = <T,>(name: string): T[] => (files[`./${name}.json`]?.runs ?? []) as T[]

export const TASK_RUNS = runsOf<TaskRun>('runs')
/** Runs of Stack Assay's own agent harnesses Stack, an arm in Experiments 1 and 2 (ADR 0026: shown win or lose). */
export const STACK_RUNS = runsOf<TaskRun>('stack')
export const INJECTION_RUNS = runsOf<InjectionRun>('injection')
export const CONTROL_PROBES = runsOf<ControlProbe>('control')
export const MEMORY_RUNS = runsOf<MemoryRun>('memory')
export const MODEL = files['./runs.json']?.model ?? 'anthropic/claude-haiku-5.5'
