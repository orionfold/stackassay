import type { ContextArm, ContextRun } from '../traces/types'
import { mean, median } from './format'

export interface ArmSummary {
  arm: ContextArm
  runs: number
  errors: number
  /** Runs whose TSX parsed. */
  parsed: number
  /** Share of runs with at least one import or element that Primer does not have. */
  inventedComponentRate: number
  /** Mean props per run that are not in Primer's manifest. */
  inventedPropsPerRun: number
  /** Share of runs with no invented import, element, prop or token. */
  cleanRate: number
  tokenValues: number
  inventedTokens: number
  rawValues: number
  nearMiss: number
  /** Real tokens ÷ all scored style values (null when nothing was scored). */
  tokenShare: number | null
  meanInputTokens: number
  meanCalls: number
  medianMs: number | null
  costUsd: number
}

export const ARMS: ContextArm[] = ['none', 'guide', 'manifest', 'tools']

export function armSummary(runs: ContextRun[], arm: ContextArm): ArmSummary {
  const rs = runs.filter((r) => r.arm === arm)
  const ok = rs.filter((r) => !r.error)
  const comp = (r: ContextRun) => r.components.unknownImports.length + r.components.unknownElements.length
  const tokens = ok.reduce((n, r) => n + r.tokens.token, 0)
  const invented = ok.reduce((n, r) => n + r.tokens.invented, 0)
  const raw = ok.reduce((n, r) => n + r.tokens.raw, 0)
  return {
    arm,
    runs: rs.length,
    errors: rs.length - ok.length,
    parsed: ok.filter((r) => r.components.parsed).length,
    inventedComponentRate: ok.length ? ok.filter((r) => comp(r) > 0).length / ok.length : 0,
    inventedPropsPerRun: mean(ok.map((r) => r.components.unknownProps.length)),
    cleanRate: ok.length ? ok.filter((r) => r.components.parsed && comp(r) === 0 && r.components.unknownProps.length === 0 && r.tokens.invented === 0).length / ok.length : 0,
    tokenValues: tokens,
    inventedTokens: invented,
    rawValues: raw,
    nearMiss: ok.reduce((n, r) => n + r.tokens.nearMiss, 0),
    tokenShare: tokens + invented + raw ? tokens / (tokens + invented + raw) : null,
    meanInputTokens: mean(ok.map((r) => r.inputTokens)),
    meanCalls: mean(ok.map((r) => r.calls)),
    medianMs: median(ok.map((r) => r.ms)),
    costUsd: rs.reduce((n, r) => n + r.costUsd, 0),
  }
}

/** Every invented thing across runs, counted: name → occurrences. */
export function inventions(runs: ContextRun[], arm: ContextArm) {
  const count = (xs: string[]) => {
    const m = new Map<string, number>()
    for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }
  const rs = runs.filter((r) => r.arm === arm && !r.error)
  return {
    components: count(rs.flatMap((r) => [...new Set([...r.components.unknownImports, ...r.components.unknownElements])])),
    props: count(rs.flatMap((r) => r.components.unknownProps)),
    tokens: count(rs.flatMap((r) => r.tokens.values.filter((v) => v.kind === 'invented').map((v) => v.value))),
  }
}
