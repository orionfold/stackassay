import type { Arm, ModelId, SpecVsCodeRun } from '../traces/types'

export interface Cell {
  model: ModelId
  arm: Arm
  runs: number
  /** Produced a page (code: an HTML block; spec: a scene that validated). */
  pages: number
  /** Pages with no uncaught script error. */
  noErrors: number
  /** Pages where Next reached at least 5 distinct states. */
  stepped: number
  /** Share of controls that changed the page. */
  liveControls: number
  controls: number
  /** Pages with no axe WCAG A/AA violation. */
  axeClean: number
  audited: number
  /** Facts judged correct / wrong, over all judged facts. */
  factsCorrect: number
  factsWrong: number
  facts: number
  /** Judged pages with at least one false claim. */
  withFalseClaims: number
  judged: number
  /** Spec arm: scenes with a structural problem. */
  structural: number
  /** Median estimated visible output tokens (characters ÷ 4) and median time. */
  visibleTokens: number
  ms: number
}

export const median = (xs: number[]) => {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export function summarize(runs: SpecVsCodeRun[], model: ModelId, arm: Arm): Cell {
  const rs = runs.filter((r) => r.model === model && r.arm === arm)
  const pages = rs.filter((r) => r.html && r.probe)
  const judged = pages.filter((r) => r.judge)
  const facts = judged.flatMap((r) => r.judge!.facts)
  const controls = pages.flatMap((r) => r.probe!.controls)
  const audited = pages.filter((r) => r.probe!.axe)
  return {
    model,
    arm,
    runs: rs.length,
    pages: pages.length,
    noErrors: pages.filter((r) => r.probe!.jsErrors.length === 0).length,
    stepped: pages.filter((r) => r.probe!.states >= 5).length,
    liveControls: controls.filter((c) => c.live).length,
    controls: controls.length,
    axeClean: audited.filter((r) => r.probe!.axe!.violations.length === 0).length,
    audited: audited.length,
    factsCorrect: facts.filter((f) => f.verdict === 'correct').length,
    factsWrong: facts.filter((f) => f.verdict === 'wrong').length,
    facts: facts.length,
    withFalseClaims: judged.filter((r) => r.judge!.falseClaims.length > 0).length,
    judged: judged.length,
    structural: rs.filter((r) => r.structure.length > 0).length,
    visibleTokens: median(rs.filter((r) => r.text).map((r) => Math.round(r.text.length / 4))),
    ms: median(rs.filter((r) => r.ms).map((r) => r.ms)),
  }
}
