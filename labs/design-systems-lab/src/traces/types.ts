import type { ComponentScore, TokenScore } from '../lib/score'

/** Experiment 1: how the design system was handed to the model. */
export type ContextArm = 'none' | 'guide' | 'manifest' | 'tools'

export interface ContextRun {
  brief: string
  arm: ContextArm
  run: number
  model: string
  text: string
  /** Tool calls made in the tools arm: name(args). */
  toolCalls: string[]
  calls: number
  ms: number
  inputTokens: number
  outputTokens: number
  costUsd: number
  components: ComponentScore
  tokens: Omit<TokenScore, 'values'> & { values: TokenScore['values'] }
  error: string | null
}

/** Experiment 2: production build size of each system page. */
export interface BundleReport {
  builtAt: string
  systems: { system: string; files: number; js: number; css: number; jsGzip: number; cssGzip: number }[]
}

/** Experiment 3: raw HTML vs a spec over the catalog. */
export type A11yArm = 'raw' | 'catalog'
export type A11yModel = 'haiku' | 'sonnet'
export interface A11yRun {
  brief: string
  arm: A11yArm
  model: A11yModel
  run: number
  text: string
  html: string | null
  spec: unknown
  specIssues: string[]
  ms: number
  inputTokens: number
  outputTokens: number
  costUsd: number
  error: string | null
}

/** Experiment 4: DTCG tools on a conformance fixture and on Primer's real token files. */
export interface ToolOnPrimer {
  parsed: number
  comparable: number
  agree: number
  reasons: { alpha: number; composite: number; value: number }
  samples: { name: string; shipped: string; tool: string }[]
  ms: number
  crashed: string | null
  errors: number
  warnings: number
  topMessages: { message: string; count: number }[]
}
export interface TokenReport {
  recordedAt: string
  tools: { terrazzo: string; styleDictionary: string }
  conformance: { id: string; type: string; source: string; terrazzo: string | null; styleDictionary: string | null; terrazzoDeltaE: number | null; styleDictionaryDeltaE: number | null }[]
  fixtureMessages: { terrazzo: string[]; styleDictionary: string[] }
  primer: {
    version: string
    files: number
    tokens: number
    withLlmGuidance: number
    withModeOverrides: number
    stringColors: number
    llmExample: { token: string; guidance: unknown } | null
    terrazzo: ToolOnPrimer
    styleDictionary: ToolOnPrimer
  }
  contrast: { bg: string; fg: string; rule: string; bgValue: string; fgValue: string; ratio: number | null }[]
}

/** Experiment 5: generic vs guided vs on-brand landing pages. */
/** banned: the brand DESIGN.md plus BANNED_TELLS (Experiment 6). */
export type SlopArm = 'plain' | 'guide' | 'brand' | 'banned'
export interface SlopRun {
  brief: string
  arm: SlopArm
  model: A11yModel
  run: number
  html: string
  ms: number
  inputTokens: number
  outputTokens: number
  costUsd: number
  error: string | null
  score: import('../lib/slop').SlopScore
}

/** Experiment 6: a page's AI design tells, read from computed styles (@stackassay/lab-kit/tells). */
export interface TellPage { path: string; tells: { id: string; count: number; examples: string[] }[]; distinct: number; tier: 'low' | 'medium' | 'high'; blocking: string[] }
export interface TellGeneratedRun extends Omit<TellPage, 'path'> { brief: string; arm: SlopArm; model: A11yModel; run: number }

/** Experiment 6b: a screenshot judge's verdict next to the computed-style rules for one page. */
export interface JudgeVerdict { key: string; source: 'site' | 'generated'; arm?: SlopArm; model?: A11yModel; brief?: string; dom: string[]; judge: string[] | null; machineMade: number | null; note: string; error: string | null }
