/** Recorded decision calls. Scripted mode replays these; Live mode produces the same shape. */

/** Claude through the CLI bridge (Claude Code subscription). */
export type CliModel = 'claude-haiku-5-5' | 'claude-sonnet-5-5' | 'claude-opus-5-5'
/** Decision models through OpenRouter's Decisions API. */
export type DecisionModel = 'typesafe/jev-1.14' | 'openai/gpt-6-luna-decisions'
/** Chat models by direct API through OpenRouter. */
export type OrChatModel = 'anthropic/claude-haiku-5.5'
export type Model = CliModel | DecisionModel | OrChatModel
/** 'none' for decision models, which have no reasoning effort. */
export type Effort = 'none' | 'low' | 'medium' | 'high'

export type Engine = 'cli' | 'decisions' | 'or-chat'
export const engineOf = (m: Model): Engine => (m.startsWith('claude-') ? 'cli' : m.startsWith('anthropic/') ? 'or-chat' : 'decisions')

/** Mirrors the bridge's TurnMeta (kept local so the recorder does not import the React lab kit). */
export interface Meta {
  totalMs: number
  /** CLI: model API time it reports, excluding start-up. OpenRouter: round trip from this machine. */
  apiMs: number | null
  inputTokens: number | null
  outputTokens: number | null
  costUsd: number | null
}

export type SetName = 'triage' | 'holistic' | 'atomic'

export interface DecisionTrace {
  itemId: string
  set: SetName
  model: Model
  effort: Effort
  /** The model's reply, verbatim (for decision models, the Decisions API response as JSON). */
  raw: string
  meta: Meta
  /** Set when the call itself failed (bridge, CLI or OpenRouter error). */
  error?: string
}

export interface TraceFile {
  recordedAt: string
  via: string
  traces: DecisionTrace[]
}
