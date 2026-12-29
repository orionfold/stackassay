/** Recorded τ²-bench runs, summarised from τ²-bench's own results.json (sim/summary.ts). */

export interface SimRecord {
  task: string
  trial: number
  /** τ²-bench reward was 1 (database end state and required actions matched). */
  pass: boolean
  dbMatch: boolean
  /** τ²-bench termination reason: user_stop, agent_stop, max_steps, too_many_errors, … */
  end: string
  userTurns: number
  agentTurns: number
  toolCalls: number
  agentIn: number
  agentOut: number
  userIn: number
  userOut: number
  /** List-price estimate from token counts (no caching discounts), US dollars. */
  agentUsd: number
  userUsd: number
  durationS: number
  /** The simulated user's opening message already held an order id, email or zip before the agent asked. */
  volunteered: boolean
}

export interface TranscriptLine {
  role: 'assistant' | 'user' | 'tool'
  text: string
}

export interface Transcript {
  task: string
  trial: number
  pass: boolean
  end: string
  lines: TranscriptLine[]
}

export interface CellTrace {
  id: string
  domain: string
  agent: string
  user: string
  agentKind: 'llm_agent' | 'llm_agent_gt'
  persona: 'default' | 'minimal'
  recordedAt: string
  /** Exact OpenRouter spend for the cell (gateway log + generation records), including calls in conversations
   *  that later failed. */
  exactUsd?: number
  /** Model calls the gateway forwarded for the cell. */
  calls?: number
  runs: SimRecord[]
  /** A few full conversations for the Raw view: the first pass and the first failure. */
  samples: Transcript[]
}

export interface Recording {
  tau2: string
  image: string
  domain: string
  taskIds: string[]
  models: Record<string, { id: string; label: string; vendor: string; inPerM: number; outPerM: number }>
  cells: CellTrace[]
}

/** A run of the agent simulation Stack as an arm (scripts/import-stack-runs.ts): its own `sim assay` cells, with the
 *  Stack's model keys (the lab's own keys: haiku, glm, deepseek…), and the verdict its report gave. */
export interface StackArm {
  stack: string
  domain: string
  cells: {
    id: string
    agent: string
    simulator: string
    kind: 'plain' | 'known-better'
    runs: Pick<SimRecord, 'task' | 'trial' | 'pass' | 'dbMatch' | 'end' | 'userTurns' | 'agentTurns' | 'toolCalls' | 'durationS'>[]
    exactUsd: number | null
    calls: number
    recordedAt: string
  }[]
  verdict: { winner: string | null; reason: string }
  noisePts: number
  trusted: string[]
}
