export const pct = (x: number) => (Number.isFinite(x) ? `${Math.round(x * 100)}%` : '–')
export const ratio = (a: number, b: number) => (b ? `${pct(a / b)} (${a}/${b})` : '–')
export const kTok = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)))
export const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`
/** Arm colors, shared with the hub palette. */
export const ARM_COLOR = { code: '#c2410c', spec: '#0f766e' } as const
export const ARM_LABEL = { code: 'Bespoke code', spec: 'Spec in a scene grammar' } as const
export const MODEL_LABEL = { haiku: 'Haiku 5.5', sonnet: 'Sonnet 5.5' } as const
