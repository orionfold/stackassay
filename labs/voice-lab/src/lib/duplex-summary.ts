import type { Arch, DuplexRun } from '../duplex/sim'
import { median } from './turn-summary'

export const ARCH_META: Record<Arch, { label: string; detail: string; color: string }> = {
  queue: { label: 'One model, change waits', detail: 'turn-based: the change is heard after the agent finishes', color: '#8a867e' },
  cancel: { label: 'One model, change cancels', detail: 'the change aborts the running call or tool', color: '#0b63b6' },
  'template-talker': { label: 'Cancel + instant acknowledgement', detail: 'a canned line the moment the user speaks', color: '#b4651b' },
  'model-talker': { label: 'Cancel + model talker', detail: 'a second Haiku call acknowledges in context', color: '#0f9d8a' },
}

export interface ArchSummary {
  arch: Arch
  runs: number
  errors: number
  /** Share of runs whose final committed action matches the latest request. */
  correct: number
  /** Runs that executed at least one stale committing action. */
  withOrphans: number
  mentioned: number
  firstResponseMs: number | null
  changeResponseMs: number | null
  totalMs: number | null
  costUsd: number
}

export function summarizeArch(runs: DuplexRun[], arch: Arch, onlyWithChange = false): ArchSummary {
  const rs = runs.filter((r) => r.arch === arch && (!onlyWithChange || r.changeAt !== null))
  const ok = rs.filter((r) => !r.error)
  return {
    arch,
    runs: rs.length,
    errors: rs.length - ok.length,
    correct: ok.length ? ok.filter((r) => r.correct).length / ok.length : 0,
    withOrphans: ok.length ? ok.filter((r) => r.orphans > 0).length / ok.length : 0,
    mentioned: ok.length ? ok.reduce((a, r) => a + r.mentioned, 0) / ok.length : 0,
    firstResponseMs: median(ok.map((r) => r.firstResponseMs).filter((x): x is number => x !== null)),
    changeResponseMs: median(ok.map((r) => r.changeResponseMs).filter((x): x is number => x !== null)),
    totalMs: median(ok.map((r) => r.totalMs)),
    costUsd: rs.reduce((a, r) => a + r.costUsd, 0),
  }
}
