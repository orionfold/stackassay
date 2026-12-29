/**
 * Progress for Inform's recommend run, streamed to the browser as NDJSON while the model works. Browser-safe:
 * the hub imports these types and the step labels.
 */
export type StepId = 'inputs' | 'thinking' | 'writing' | 'checking' | 'fixing' | ScanStepId
/** Scanning a project: get it, read its files, match technologies, find what it says about itself, prefill the form. */
export type ScanStepId = 'fetching' | 'reading' | 'matching' | 'about' | 'prefill'

export interface Progress {
  step: StepId
  /** 1 for the first draft, 2 for the correction round. */
  attempt: number
  /** What the step is doing right now, in plain words (counts update while the model writes). */
  detail: string
}

/** What the scan stream sends: progress, the scan as soon as it is ready, then the prefilled business fields. */
export type ScanEvent<S, B> =
  | { type: 'progress'; progress: Progress }
  | { type: 'scan'; scan: S }
  | { type: 'business'; fields: Partial<B>; from: string; note?: string }
  | { type: 'done' }
  | { type: 'error'; message: string }

export type RecommendEvent<R> = { type: 'progress'; progress: Progress } | { type: 'result'; result: R } | { type: 'error'; message: string }

export const STEP_LABEL: Record<StepId, string> = {
  inputs: 'Reading your inputs',
  thinking: 'Model is thinking',
  writing: 'Writing the plan',
  checking: 'Checking every pick against the tracks',
  fixing: 'Correcting what failed',
  fetching: 'Getting the project',
  reading: 'Reading files',
  matching: 'Matching technologies',
  about: 'Finding what the project says about itself',
  prefill: 'Prefilling your business model',
}

/** The steps a scan takes for each kind of source, with labels that name what actually happens. */
export function scanPlan(kind: 'folder' | 'github' | 'website'): { id: ScanStepId; label: string }[] {
  const tail = [
    { id: 'matching' as const, label: STEP_LABEL.matching },
    { id: 'about' as const, label: kind === 'website' ? 'Reading the home, about and pricing pages' : 'Reading the README' },
    { id: 'prefill' as const, label: STEP_LABEL.prefill },
  ]
  if (kind === 'folder') return [{ id: 'reading', label: 'Reading files' }, ...tail]
  if (kind === 'github') return [{ id: 'fetching', label: 'Cloning the repo' }, { id: 'reading', label: 'Reading files' }, ...tail]
  return [{ id: 'fetching', label: 'Fetching the page' }, { id: 'reading', label: 'Fetching its scripts' }, ...tail]
}

/** The steps a run always takes, in order; a correction round adds `fixing` and a second `checking`. */
export const FIRST_PASS: StepId[] = ['inputs', 'thinking', 'writing', 'checking']

const SECTIONS = ['stages', 'picks', 'insights'] as const
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/**
 * What the model has written so far, read from its partial JSON reply: which section it is on and how many items
 * that section holds. Sections are found by key, so a model that reorders them still reads right.
 */
export function draftProgress(text: string): string {
  const starts = SECTIONS.map((k) => ({ k, at: text.search(new RegExp(`"${k}"\\s*:`)) })).filter((s) => s.at >= 0).sort((a, b) => a.at - b.at)
  if (!starts.length) return 'Starting the plan'
  const cur = starts[starts.length - 1]
  const body = text.slice(cur.at)
  if (cur.k === 'stages') return `Business stages: ${plural(count(body, /"label"\s*:/g), 'stage')} and ${plural(count(body, /"detect"\s*:/g), 'need')} so far`
  if (cur.k === 'picks') return `Stack picks: ${count(body, /"recommended"\s*:/g)} so far`
  return `Insights: ${count(body, /"title"\s*:/g)} so far`
}

/** Read an NDJSON body into events; a trailing partial line waits for the rest. */
export async function* ndjson<T>(body: ReadableStream<Uint8Array>): AsyncGenerator<T> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buf = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (value) buf += decoder.decode(value, { stream: !done })
    let nl: number
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim()
      buf = buf.slice(nl + 1)
      if (line) yield JSON.parse(line) as T
    }
    if (done) break
  }
  if (buf.trim()) yield JSON.parse(buf) as T
}
