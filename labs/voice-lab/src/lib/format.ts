/** Strategy identity: fixed order and validated categorical colors (dataviz validator, light surface). */
export const STRATEGIES = ['smart-turn', 'haiku', 'jev', 'luna', 'combined'] as const
export type StrategyId = (typeof STRATEGIES)[number] | 'silence'

export const STRATEGY: Record<StrategyId, { label: string; detail: string; color: string }> = {
  'smart-turn': { label: 'Smart Turn v3.2', detail: 'audio model, on this machine’s CPU', color: '#0b63b6' },
  haiku: { label: 'Haiku 5.5', detail: 'reads the transcript (chat API)', color: '#0f9d8a' },
  jev: { label: 'Jev 1.14', detail: 'reads the transcript (Decisions API)', color: '#6f7d1c' },
  luna: { label: 'Luna Decisions', detail: 'reads the transcript (Decisions API)', color: '#c2255c' },
  combined: { label: 'Smart Turn, then Jev if unsure', detail: 'asks Jev only in the uncertain band', color: '#b4651b' },
  silence: { label: 'Silence timeout', detail: 'answers every pause that outlasts it', color: '#8a867e' },
}

export const pct = (x: number | null, digits = 0) => (x === null ? '–' : `${(x * 100).toFixed(digits)}%`)
export const ms = (x: number | null) => (x === null ? '–' : x >= 1000 ? `${(x / 1000).toFixed(2)} s` : `${Math.round(x)} ms`)
export const usd = (x: number) => (x === 0 ? '$0' : x < 0.01 ? `$${x.toFixed(4)}` : `$${x.toFixed(3)}`)
