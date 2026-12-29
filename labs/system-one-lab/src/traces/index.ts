import file from './recorded.json'
import type { DecisionTrace, Effort, Model, SetName, TraceFile } from './types'

export const RECORDED = file as TraceFile

export const runKey = (set: SetName, model: Model, effort: Effort) => `${set}|${model}|${effort}`

export function recorded(set: SetName, model: Model, effort: Effort): DecisionTrace[] {
  return RECORDED.traces.filter((t) => t.set === set && t.model === model && t.effort === effort)
}
