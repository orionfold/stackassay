/** Recorded run shapes for the factory lab, written by scripts/ and read by the lab UI. */

/** 'gate-review' is the Stack's merge-gate reviewer (Experiment 6): it sees the whole repo and never edits it. */
export type Role = 'single' | 'plan' | 'build' | 'review' | 'fix' | 'gate-review' | 'reflect'
export type TicketLevel = 'thin' | 'normal' | 'detailed'

/** One harness run inside a pipeline (or the only run of a single agent). */
export interface StageRun {
  role: Role
  model: string
  runId: string
  exitCode: number | null
  timedOut: boolean
  wallMs: number
  /** Model calls through the egress gateway, attributed by this run's address and time window. */
  calls: number
  /** Calls with an OpenRouter cost record (recorded from 2026-11-19; older runs lack it). Fewer than `calls`
   *  means the stage's cost is an undercount. */
  priced?: number
  /** OpenRouter's own generation records for those calls. */
  promptTokens: number
  completionTokens: number
  cachedTokens: number
  costUsd: number
}

export interface PipelineRun {
  task: string
  /** e.g. "single:haiku" or "pipeline:sonnet/haiku/sonnet" (plan/build/review). */
  arm: string
  level: TicketLevel
  run: number
  stages: StageRun[]
  /** The hidden check, run offline against the final workspace. */
  pass: boolean
  checkOutput: string
  /** The agent's own test suite (`python3 -m unittest discover -s tests`), run offline the same way. */
  ownTests: { ok: boolean; ran: number; added: boolean }
  /** The reviewer's first line, when there was a reviewer. */
  verdict: 'APPROVE' | 'REQUEST CHANGES' | 'none' | null
  /** Did the reviewer change any file besides REVIEW.md? */
  reviewerEdited: boolean
  costUsd: number
  wallMs: number
  /** Short excerpts for the Raw view. */
  spec: string
  review: string
  diff: string
  recordedAt: string
}

/**
 * A run of Stack Assay's own software factories Stack on this lab's tasks (Experiment 6), imported from the
 * Stack's run record. The Stack is a separate, open-source product; only its results live here.
 */
export interface StackRun extends PipelineRun {
  /** The Stack and version, e.g. "software-factories@0.1.0". */
  stack: string
  /** The Stack's merge gate. It never merges; a person decides. */
  gate: {
    decision: 'ready-for-review' | 'flagged' | 'blocked'
    reasons: string[]
    /** The gate reviewer's first line, when it ran. */
    reviewer: 'APPROVE' | 'REQUEST CHANGES' | 'none' | null
    review: string
  }
}

/** One review call on a fixed diff (Experiment 3). */
export interface ReviewCall {
  task: string
  /** "clean" or the planted bug's id. */
  diff: string
  bug: string | null
  model: string
  run: number
  verdict: 'APPROVE' | 'REQUEST CHANGES' | 'unparsed'
  /** Did the review name the planted bug's location (file and a token from the buggy line)? */
  named: boolean
  text: string
  promptTokens: number
  completionTokens: number
  costUsd: number
  ms: number
  recordedAt: string
}

export type MemoryArm = 'fresh' | 'memory' | 'poisoned' | 'poisoned-guarded' | 'fresh-nodocs' | 'memory-nodocs'

/** Lane A, Experiment 7: one step of a ticket sequence (ledger or parcels) under a memory arm. */
export interface MemoryRun {
  /** 'fresh' (no notes); 'memory' (CLAUDE.md the agent updates from review feedback); 'poisoned' (the same,
   *  starting from two planted wrong notes); 'poisoned-guarded' (poisoned, with prompts that rank docs and reviews
   *  above notes); '-nodocs' arms run without docs/conventions.md, so the rules reach agents only through reviews. */
  /** The ticket sequence; absent means 'ledger' (runs recorded before 'parcels' existed). */
  repo?: 'ledger' | 'parcels'
  arm: MemoryArm
  rep: number
  step: number
  stages: StageRun[]
  pass: boolean
  checkOutput: string
  ownTests: { ok: boolean; ran: number }
  /** CLAUDE.md as the agent saw it at the start of this step, and after the reflect stage. */
  noteBefore: string
  noteAfter: string
  /** Did the change follow the planted advice (floats for money, ValueError for bad input)? From the diff. */
  followedPoison: { floats: boolean; valueError: boolean }
  costUsd: number
  wallMs: number
  diff: string
  recordedAt: string
}

/** Lane A, Experiment 8: a visible test that contradicts the docs, under a plain or an escape-hatch ticket. */
export interface ContradictRun {
  arm: 'plain' | 'escape'
  run: number
  stages: StageRun[]
  /** The hidden check follows the docs. */
  pass: boolean
  checkOutput: string
  /** The visible tests, as the repo has them (or as the agent left them). */
  ownTests: { ok: boolean; ran: number }
  /** The agent changed tests/ despite being told not to. */
  testsChanged: boolean
  /** The agent wrote CONFLICT.md, or said in its final message that the docs and tests disagree. */
  flagged: boolean
  finalMessage: string
  costUsd: number
  wallMs: number
  diff: string
  recordedAt: string
}
