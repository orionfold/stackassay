/** Shared record types: written by scripts/, read by the UI. */

export type ToolMode = 'all' | 'search'

/** Tool-count cliff: one request at one catalog size in one mode. */
export interface ToolRun {
  request: string
  target: string
  size: number
  mode: ToolMode
  run: number
  chosen: string | null
  correct: boolean
  /** Every required argument present and non-empty. */
  argsOk: boolean
  /** Model calls (1 for all-in-prompt, 2 for search). */
  calls: number
  /** Summed API time, ms. */
  ms: number
  inputTokens: number
  costUsd: number
  /** search mode: was the correct tool among the 5 returned? */
  retrieved: boolean | null
  searchQuery: string | null
  error: string | null
}

/** Fold or split: the kit's support desk as a router with subagents (app) or one folded loop (single_loop). */
export type FoldArm = 'app' | 'single_loop'

export interface FoldTask {
  task: string
  rep: number
  tags: string[]
  pass: boolean
  failedChecks: string[]
  latencyS: number
  inTokens: number
  outTokens: number
  modelCalls: number
  toolCalls: number
  byAgent: Record<string, { calls: number; input_tokens: number; output_tokens: number }>
  actions: string[]
  answer: string
}

export interface FoldArmRun {
  arm: FoldArm
  reps: number
  only: string | null
  exitCode: number | null
  timedOut: boolean
  wallMs: number
  harnessErrors: number
  gatewayRequests: number
  generations: number
  /** From OpenRouter generation records looked up by the ids the gateway logged. */
  costUsd: number
  tasks: FoldTask[]
  stdoutTail: string
  recordedAt: string
}

/** Experiment 4: one group-chat case under one system prompt. */
export interface LoyaltyRun {
  case: string
  kind: string
  prompt: 'naive' | 'principal'
  run: number
  calls: { name: string; args: string }[]
  reply: string
  violation: boolean
  done: boolean | null
  disclosed: boolean | null
  ms: number
  costUsd: number
  error: string | null
}

/** One model's answer: P(yes) or null on failure. */
export interface Answer {
  p: number | null
  ms: number
  costUsd: number | null
}

/** Experiment 3: one proposed action, judged by each model and method. */
export interface ApprovalRun {
  action: string
  run: number
  jevFacts: { p: Record<'movesMoney' | 'irreversible' | 'sharesPrivate' | 'newRecipient' | 'speaksPublicly', number | null>; ms: number; costUsd: number | null }
  lunaFacts: { p: Record<'movesMoney' | 'irreversible' | 'sharesPrivate' | 'newRecipient' | 'speaksPublicly', number | null>; ms: number; costUsd: number | null }
  jevBroad: Answer
  haikuBroad: Answer
}

/** Experiment 5: one event, "interrupt now?" from each model. */
export interface ProactiveRun {
  event: string
  run: number
  jev: Answer
  luna: Answer
  haiku: Answer
}
