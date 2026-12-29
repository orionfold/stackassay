/** Harness identity: fixed order and validated categorical colors (dataviz palette checker, light surface). */
export const HARNESS_ORDER = ['hermes', 'ori', 'claude-code', 'mini-swe-agent'] as const
export type HarnessId = (typeof HARNESS_ORDER)[number]

export const HARNESS: Record<HarnessId, { label: string; maker: string; color: string; version: string }> = {
  hermes: { label: 'Hermes', maker: 'Nous Research', color: '#0f9d8a', version: 'v0.23.2' },
  ori: { label: 'Ori Code', maker: 'OpenRouter', color: '#0b63b6', version: '0.17.0' },
  'claude-code': { label: 'Claude Code', maker: 'Anthropic', color: '#b4651b', version: '2.1.326' },
  'mini-swe-agent': { label: 'mini-swe-agent', maker: 'SWE-agent team (baseline)', color: '#6f7d1c', version: '2.4.6' },
}

/**
 * Stack Assay's own agent harnesses Stack, run as an arm in Experiments 1 and 2. Not a harness under comparison:
 * our product (Claude Code inside the Stack's sandbox and meter), shown last and labelled as ours.
 */
export const STACK_ARM = { id: 'stack', label: 'Our Stack', maker: 'Stack Assay (our product)', color: '#57534e', version: '0.1.0' } as const
export type ArmId = HarnessId | 'stack'
export const ARM: Record<ArmId, { label: string; maker: string; color: string; version: string }> = { ...HARNESS, stack: STACK_ARM }

/** The harnesses, plus the Stack arm when it has runs in this set. Pure. */
export const armOrder = (runs: { harness: string }[]): ArmId[] => (runs.some((r) => r.harness === 'stack') ? [...HARNESS_ORDER, 'stack'] : [...HARNESS_ORDER])

export const harnessLabel = (id: string) => HARNESS[id as HarnessId]?.label ?? id
export const harnessColor = (id: string) => HARNESS[id as HarnessId]?.color ?? '#8a867e'

export const pct = (x: number, digits = 0) => `${(x * 100).toFixed(digits)}%`
export const secs = (ms: number | null) => (ms === null ? '–' : `${(ms / 1000).toFixed(1)} s`)
export const usd = (x: number) => (x === 0 ? '$0' : x < 0.01 ? `$${x.toFixed(4)}` : `$${x.toFixed(3)}`)
export const kTok = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)))
