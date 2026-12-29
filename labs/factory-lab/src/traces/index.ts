import type { ContradictRun, MemoryRun, PipelineRun, ReviewCall, StackRun } from './types'

const files = import.meta.glob<{ default: unknown }>('./*.json', { eager: true })
const get = <T,>(name: string, fallback: T): T => (files[`./${name}.json`]?.default as T | undefined) ?? fallback

export const PIPELINES = get<{ runs: PipelineRun[] }>('pipelines', { runs: [] }).runs
export const REVIEWS = get<{ calls: ReviewCall[] }>('review', { calls: [] }).calls
export const STACK_RUNS = get<{ runs: StackRun[] }>('stack-arm', { runs: [] }).runs
const laneA = get<{ memory: MemoryRun[]; contradict: ContradictRun[] }>('lane-a', { memory: [], contradict: [] })
export const MEMORY_RUNS = laneA.memory
export const CONTRADICT_RUNS = laneA.contradict
