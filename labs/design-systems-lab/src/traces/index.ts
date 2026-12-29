import type { A11yRun, BundleReport, ContextRun, JudgeVerdict, SlopRun, TellGeneratedRun, TellPage, TokenReport } from './types'

const files = import.meta.glob<{ default: unknown }>('./*.json', { eager: true })
const get = <T,>(name: string, fallback: T): T => (files[`./${name}.json`]?.default as T | undefined) ?? fallback

export const CONTEXT = get<{ model: string; primer: Record<string, string>; runs: ContextRun[] }>('context', { model: '', primer: {}, runs: [] })
export const BUNDLES = get<BundleReport>('bundles', { builtAt: '', systems: [] })
export const A11Y = get<{ runs: A11yRun[] }>('a11y', { runs: [] })
export const TOKENS = get<TokenReport | null>('tokens', null)
export const SLOP = get<{ runs: SlopRun[] }>('slop', { runs: [] })
/** Experiment 6: tells on our own site before and after the restyle, and on every generated page. */
export const TELLS_BEFORE = get<{ auditedAt: string; pages: TellPage[] }>('tells-site-before', { auditedAt: '', pages: [] })
export const TELLS_AFTER = get<{ auditedAt: string; pages: TellPage[] }>('tells-site-after', { auditedAt: '', pages: [] })
export const TELLS_GENERATED = get<{ scoredAt: string; runs: TellGeneratedRun[] }>('tells-generated', { scoredAt: '', runs: [] })
export const TELLS_JUDGE = get<{ model: string; judgedAt: string; tells: { id: string; name: string }[]; verdicts: JudgeVerdict[] }>('tells-judge', { model: '', judgedAt: '', tells: [], verdicts: [] })
