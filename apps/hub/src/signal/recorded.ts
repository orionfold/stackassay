/**
 * Signal's recorded reads (the Stacks repo's packages/platform/scripts/record-signal.ts): each lab read's sources,
 * read by Assay Platform's own engine for a made-up business, with every step and when it began. Types only, written
 * out here so the public site does not depend on Platform.
 */
export type SignalCall = 'ignore' | 'watch' | 'test' | 'decide'

export interface RecordedClaim {
  id: string
  text: string
  call: SignalCall
  verdict: 'supported' | 'mixed' | 'contradicted' | 'untested' | 'not-testable'
  evidence: string
  why: string
  refs: { id: string; label: string; href: string }[]
  next?: { label: string; href?: string }
}

export interface RecordedSignalRun {
  /** `<signal id>--<business id>` */
  id: string
  signal: string
  business: string
  label: string
  oneLine: string
  /** Words in the source text the engine read, and how many references it could cite. */
  words: number
  refs: number
  read: { id: string; title: string; at: string; summary: string; claims: RecordedClaim[]; attempts: number; caught?: string[] }
  /** `at`: milliseconds from the start of the read. */
  steps: { step: 'references' | 'reading' | 'checking' | 'done'; attempt?: number; detail: string; at: number }[]
  ms: number
  recordedAt: string
}

export interface RecordedSignal {
  recordedAt: string
  model: string
  effort: string
  runs: RecordedSignalRun[]
}
