import type { Judgement } from '../lib/prompts'
import type { View } from '@stackassay/scenes'

/** What the headless probe saw when it opened an explainer and used it like a reader. */
export interface Probe {
  /** The page loaded and drew something. */
  rendered: boolean
  /** Uncaught script errors. */
  jsErrors: string[]
  /** A Next-style control was found. */
  hasNext: boolean
  /** Distinct states reached by pressing Next until nothing changed (1 = stuck on the first view). */
  states: number
  /** Visible text at each state, trimmed. */
  transcript: string[]
  /** Every interactive control, and whether using it changed the page. */
  controls: { name: string; tag: string; live: boolean }[]
  /** The page changes on its own (animation), so control checks compared text and attributes, not timing. */
  animates: boolean
  /** axe-core WCAG 2.2 A/AA on the first view. */
  axe: { violations: { id: string; impact: string | null; nodes: number }[]; passes: number } | null
  ms: number
}

export type Arm = 'code' | 'spec'
export type ModelId = 'haiku' | 'sonnet'

export interface SpecVsCodeRun {
  brief: string
  arm: Arm
  model: ModelId
  run: number
  text: string
  /** The page that was probed: the model's HTML (code) or the renderer's output for the model's scene (spec). */
  html: string | null
  /** Spec arm only: grammar validation and structural problems. */
  schema: string[]
  structure: string[]
  ms: number
  inputTokens: number
  outputTokens: number
  costUsd: number
  error: string | null
  probe: Probe | null
  judge: (Judgement & { model: string }) | null
}

/** Experiment 2: one recorded scene drawn by one HTML view, probed. */
export interface ViewRun {
  brief: string
  model: ModelId
  run: number
  view: View
  bytes: number
  states: number
  controls: number
  liveControls: number
  /** axe-core WCAG A/AA rule ids that failed; null if the audit did not run. */
  axe: string[] | null
  jsErrors: number
}
