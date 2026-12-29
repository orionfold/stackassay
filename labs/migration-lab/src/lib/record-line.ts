/**
 * One line of the Model migration Stack's records, read in either form the Stack has written: its first field names
 * (`case`, `trial`, `usd`, `at`), or the run record every Stack writes now (`task`, `run`, `costUsd`, `recordedAt`,
 * with the model's config name in `name`). The scripts read lines only through this, so a new recording imports
 * without a change here.
 */
import type { StoredAnswer } from './grade'

export interface RecordLine {
  case: string
  trial: number
  /** The model's name as the Stack's reports use it. */
  model: string
  at: string
  stack: string
  /** Dollars, or null when nothing stated the call's cost. */
  usd: number | null
  /** The call's time, in milliseconds. */
  ms: number
  answer: StoredAnswer
}

/** Read one parsed line. Pure. */
export function recordLine(raw: Record<string, unknown>): RecordLine {
  if ('case' in raw) return raw as unknown as RecordLine
  return {
    case: String(raw.task),
    trial: Number(raw.run),
    model: String(raw.name ?? raw.model),
    at: String(raw.recordedAt),
    stack: String(raw.stack),
    usd: Number(raw.priced) > 0 ? Number(raw.costUsd) : null,
    ms: Number(raw.wallMs),
    answer: raw.answer as StoredAnswer,
  }
}

/** Every line of a records file. Pure. */
export const recordLines = (text: string): RecordLine[] => text.split('\n').filter(Boolean).map((l) => recordLine(JSON.parse(l) as Record<string, unknown>))
