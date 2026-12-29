/** Shared record types: written by scripts/, read by the UI. */

/** One labelled recording from the Smart Turn v3.2 test set. */
export interface Clip {
  id: string
  /** True when the speaker had finished their turn at the end of the clip. */
  complete: boolean
  dataset: string
  durationS: number
}

export type JudgeId = 'jev' | 'luna' | 'haiku'

export interface JudgeResult {
  /** P(turn complete), or null when the call or parse failed. */
  p: number | null
  /** Round trip from this machine through the model bridge to OpenRouter. */
  ms: number
  costUsd: number | null
  raw: string
}

/** Experiment 1: every end-of-turn signal on one clip. */
export interface TurnRecord {
  id: string
  complete: boolean
  smartTurn: { p: number; featureMs: number; modelMs: number }
  transcript: string
  sttMs: number
  judges: Record<JudgeId, JudgeResult>
}

/** Experiment 2: one user utterance spoken over the agent, and each classifier's call. */
export interface BargeRecord {
  id: string
  label: 'interrupt' | 'backchannel'
  user: string
  voice: string
  audioMs: number
  transcript: string
  sttMs: number
  /** Rule baseline: true = treat as an interruption. */
  rule: boolean
  /** P(interrupt) from each judge. */
  judges: Record<JudgeId, JudgeResult>
}
