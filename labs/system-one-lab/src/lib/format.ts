import type { Model } from '../traces/types'

/** Series colors in slot order (validated with the dataviz palette checker against the light surface). */
export const COLORS = {
  fast: '#0f9d8a',
  slow: '#0b63b6',
  person: '#b4651b',
  jev: '#6f7d1c',
  luna: '#c2255c',
} as const

export const MODEL_LABEL: Record<Model, string> = {
  'claude-haiku-5-5': 'Haiku 5.5',
  'claude-sonnet-5-5': 'Sonnet 5.5',
  'claude-opus-5-5': 'Opus 5.5',
  'typesafe/jev-1.14': 'Jev 1.14',
  'openai/gpt-6-luna-decisions': 'GPT-6 Luna Decisions',
  'anthropic/claude-haiku-5.5': 'Haiku 5.5 (direct API)',
}

export const pct = (x: number, digits = 0) => `${(x * 100).toFixed(digits)}%`
export const ms = (x: number | null) => (x === null ? '–' : x >= 1000 ? `${(x / 1000).toFixed(2)} s` : `${Math.round(x)} ms`)
export const usd = (x: number) => (x < 0.01 ? `$${x.toFixed(4)}` : `$${x.toFixed(2)}`)
