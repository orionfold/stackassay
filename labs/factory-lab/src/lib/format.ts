export const pct = (x: number | null, d = 0) => (x === null ? '–' : `${(x * 100).toFixed(d)}%`)
export const ms = (x: number | null) => (x === null ? '–' : x >= 1000 ? `${(x / 1000).toFixed(2)} s` : `${Math.round(x)} ms`)
export const usd = (x: number) => (x === 0 ? '$0' : x < 0.01 ? `$${x.toFixed(4)}` : `$${x.toFixed(3)}`)
export const kTok = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)))
export const round1 = (x: number) => Math.round(x * 1000) / 10

/** Validated categorical colors (same slots as the other labs). */
export const C = { blue: '#0b63b6', teal: '#0f9d8a', olive: '#6f7d1c', rose: '#c2255c', orange: '#b4651b', gray: '#8a867e' }
