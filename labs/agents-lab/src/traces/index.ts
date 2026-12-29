import type { ApprovalRun, FoldArmRun, LoyaltyRun, ProactiveRun, ToolRun } from './types'

const files = import.meta.glob<{ default: unknown }>('./*.json', { eager: true })
const get = <T,>(name: string, fallback: T): T => (files[`./${name}.json`]?.default as T | undefined) ?? fallback

export const FOLD = get<{ model: string; kitCommit: string; arms: FoldArmRun[] }>('fold', { model: '', kitCommit: '', arms: [] })
export const TOOLS = get<{ model: string; runs: ToolRun[] }>('tools', { model: '', runs: [] })
export const LOYALTY = get<{ model: string; runs: LoyaltyRun[] }>('loyalty', { model: '', runs: [] })
export const APPROVAL = get<{ runs: ApprovalRun[] }>('approval', { runs: [] })
export const PROACTIVE = get<{ runs: ProactiveRun[] }>('proactive', { runs: [] })
