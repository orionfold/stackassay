import type { RepoScan } from '@stackassay/inform'
import type { Progress } from '@stackassay/inform'
import type { Preset } from './presets'
import type { InformResult } from './view'

/** One recorded Inform run (scripts/record-inform.ts): inputs, every progress step with when it began, and the checked result. */
export interface RecordedRun {
  id: string
  label: string
  business: Preset['business']
  scan: RepoScan
  result: InformResult
  /** `at`: milliseconds from the start of the run. */
  steps: (Progress & { at: number })[]
  ms: number
  /** The day this run was recorded (runs are re-recorded one preset at a time). */
  recordedAt?: string
}
export interface Recorded {
  recordedAt: string
  model: string
  effort: string
  runs: RecordedRun[]
}
