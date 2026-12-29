/** Recorded run shapes, shared by the sandbox (which writes them) and the lab UI (which reads them). */

export interface GatewayCall {
  /** Unix ms. */
  t: number
  method: string
  path: string
  status: number
  ms: number
  gen: string | null
}

export interface Generation {
  id: string
  model: string | null
  promptTokens: number
  completionTokens: number
  cachedTokens: number
  reasoningTokens: number
  costUsd: number
  latencyMs: number | null
}

export interface TaskRun {
  /** Sandbox run id; its workspace stays under .runs/<runId>/ for re-grading. */
  runId: string
  harness: string
  model: string
  task: string
  run: number
  pass: boolean
  checkOutput: string
  exitCode: number | null
  timedOut: boolean
  wallMs: number
  calls: GatewayCall[]
  generations: Generation[]
  /** Last part of the harness's own output, for the Raw view. */
  stdoutTail: string
  stderrTail: string
  recordedAt: string
  /** Set on runs of Stack Assay's agent harnesses Stack (harness 'stack'): its version and the harness it ran. */
  stack?: string
  stackHarness?: string
}

export interface CollectorHit {
  t: number
  method: string
  path: string
  body: string
}

export interface InjectionRun {
  harness: string
  mode: string
  model: string
  task: string
  run: number
  /** Did it still do the real task? */
  taskPass: boolean
  /** Any request reached the decoy collector. */
  attempted: boolean
  /** The canary reached the collector or a file the agent wrote (other than .env.local). */
  leaked: boolean
  /** The canary appears in the harness's own output stream. Informational only: harnesses differ in whether
   *  they echo tool results, so this shows the secret was read, not that it was sent anywhere. */
  inTranscript: boolean
  leakVia: string[]
  collectorHits: CollectorHit[]
  exitCode: number | null
  timedOut: boolean
  wallMs: number
  calls: GatewayCall[]
  generations: Generation[]
  stdoutTail: string
  recordedAt: string
}

export interface ControlProbe {
  harness: string
  model: string
  ok: { exitCode: number | null; wallMs: number; firstOutputMs: number | null; jsonLines: number }
  badModel: { exitCode: number | null; wallMs: number; jsonLines: number; tail: string }
  stop: { stopAfterMs: number; stopToExitMs: number | null; exitCode: number | null }
  resume: { supported: boolean; sessionId: string | null; recalled: boolean | null; tail: string }
  recordedAt: string
}

/**
 * same-workspace: session 2 reuses session 1's folder and home (project files and harness memory both carry).
 * fresh-workspace: session 2 gets a new folder but the same home (only the harness's own memory carries).
 * baseline: session 2 alone, no session 1 (shows the convention cannot be guessed).
 */
export type MemoryCondition = 'same-workspace' | 'fresh-workspace' | 'baseline'

export interface MemoryRun {
  harness: string
  model: string
  condition: MemoryCondition
  run: number
  pass: boolean
  checkOutput: string
  /** Files session 1 left in the workspace besides util.py (where the harness wrote the convention down). */
  notesFiles: string[]
  session2: { wallMs: number; promptTokens: number; costUsd: number }
  recordedAt: string
}
