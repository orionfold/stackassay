import type { AskAnswer, AskRecord } from '../ask'
import { cannotYetSays, jobCases, jobSide, modelName } from './parts'
import { KINDS, read, type Case, type Kind, type Sample } from './sample'
import type { StageId } from './spec'

/** What Ask on the Model migration station shares, whichever files it answers from: the reader's choices, a lost call's cause, and two figures. */

type Answer = AskAnswer<StageId>

/** The reader's own choices on screen: trials a call, the verdict's filter, and a move drawn up. */
export interface Own {
  trials: number
  filter: Kind | 'all'
  routes: Record<Case['set'], 'current' | 'candidate'>
  /** On a buyer's machine: the model chosen to answer a name, where it differs from the one on file. */
  serve: Record<string, string>
}
/** Why a call's trials failed, in a few words, from its first failed check. */
export function cause(c: Case): string {
  const reason = c.after.reasons[0] ?? ''
  const field = reason.match(/^field (\w+)/)
  if (field) return `The ${field[1]} field changed`
  if (/^called \w+, not /.test(reason)) return 'A different tool was called'
  if (/rejected the request/.test(reason)) return 'The endpoint rejected the request'
  return reason || 'No failed check on file'
}

/** The lost calls grouped by cause, the largest group first. */
export function causes(s: Sample): { cause: string; ids: string[] }[] {
  const groups = new Map<string, string[]>()
  for (const c of read(s).lost) groups.set(cause(c), [...(groups.get(cause(c)) ?? []), c.id])
  return [...groups].map(([k, ids]) => ({ cause: k, ids })).sort((a, b) => b.ids.length - a.ids.length)
}

const BAR: Record<Kind, string> = { regression: 'bg-warn', unsteady: 'bg-warn/45', fixed: 'bg-ai', 'better-unsteady': 'bg-ai/45', noise: 'bg-ink-3/40', 'fails-both': 'bg-ink-3', held: 'bg-line', 'not-run': 'bg-line', 'no-baseline': 'bg-line' }

/** Every call as one bar, by how it moved. */
export function moved(s: Sample): Answer['figure'] {
  const shown = KINDS.filter((k) => s.counts[k.kind])
  return {
    label: `${shown.map((k) => `${k.label} ${s.counts[k.kind]}`).join(', ')}.`,
    node: (
      <div className="space-y-2">
        <div className="flex h-5 overflow-hidden rounded border border-line">
          {shown.map((k) => (
            <i key={k.kind} className={`block ${BAR[k.kind]}`} style={{ width: `${(s.counts[k.kind] / s.cases.length) * 100}%` }} />
          ))}
        </div>
        <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[14px] text-ink-2">
          {shown.map((k) => (
            <li key={k.kind} className="flex items-center gap-1.5">
              <i className={`block size-[9px] shrink-0 ${BAR[k.kind]}`} />
              {k.label} <span className="font-mono text-[13.5px]">{s.counts[k.kind]}</span>
            </li>
          ))}
        </ul>
      </div>
    ),
  }
}

/** Two counts side by side, each with what it counts. */
export function pair(left: [number, string], right: [number, string]): Answer['figure'] {
  return {
    label: `${left[0]} ${left[1]}; ${right[0]} ${right[1]}.`,
    node: (
      <div className="grid grid-cols-2 gap-2.5">
        {[left, right].map(([n, says]) => (
          <div key={says} className="rounded bg-surface-2 px-3 py-2.5">
            <b className="block font-display text-[1.6rem] leading-[1.1] font-semibold text-ink">{n}</b>
            <span className="text-[14px] leading-snug text-ink-2">{says}</span>
          </div>
        ))}
      </div>
    ),
  }
}


/* A model per job: the two records and the two answers both hosts share */

const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

/**
 * The job map and the fails-today list as records, in words: the Stack's own sentence and counts, with the calls
 * behind each count. None on a document that holds no job. Pure.
 */
export function jobRecords(s: Sample): AskRecord[] {
  const out: AskRecord[] = []
  if (s.jobs.length && s.current && s.candidate)
    out.push({
      id: 'jobs',
      label: 'the same calls by job',
      text: [
        `${s.candidate.label} against ${s.current.label}, by the job each call belongs to.`,
        s.gain,
        'This sentence stands beside the verdict and does not change it.',
        ...s.jobs.map((j) => {
          const of = (what: Parameters<typeof jobCases>[2], word: string) => {
            const ids = jobCases(s, j, what)
            return `${ids.length} ${word}${ids.length ? ` (${ids.join(', ')})` : ''}`
          }
          return `${j.job}, ${j.cases} cases: ${jobSide(j, j.before)} before and ${jobSide(j, j.after)} now; ${of('lost', 'lost')}, ${of('fixed', 'fixed')}, ${of('steadied', 'steadied')}, ${of('unsteady', 'unsteady now')}.`
        }),
      ]
        .filter(Boolean)
        .join(' '),
    })
  const f = s.failsToday
  if (f?.count)
    out.push({
      id: 'fails-today',
      label: `what ${modelName(s, f.current)} cannot do yet`,
      text: [...cannotYetSays(s), ...f.cases.map((c) => `${c.id} (${c.job}): ${c.passedBy.length ? `passed on every trial by ${c.passedBy.map((m) => modelName(s, m)).join(', ')}` : 'no candidate passes it on every trial'}${c.partly.length ? `; passed on some trials by ${c.partly.map((m) => modelName(s, m)).join(', ')}` : ''}.`)].join(' '),
    })
  return out
}

/** Whether the job map has anything to answer from: a judged pair and at least one job. */
export const hasJobs = (s: Sample): boolean => s.verdict !== 'none' && s.jobs.length > 0 && Boolean(s.gain)

/** "Where does the switch help and where does it hurt?": the Stack's sentence, each job in trials or cases, and the calls. Pure. */
export function jobsAnswer(s: Sample): Answer {
  const many = s.jobs.length > 1
  const went = s.jobs.map((j) => (j.small || j.before.passRate === null || j.after.passRate === null ? `${many ? j.job : 'it'} went from ${j.before.steady} of ${j.cases} ${j.cases === 1 ? 'case' : 'cases'} passing every trial to ${j.after.steady}` : `${many ? j.job : 'it'} went from ${j.before.passed} of ${j.before.trials} trials passed to ${j.after.passed}`))
  const at = (j: { job: string }) => (many ? ` at ${j.job}` : '')
  return {
    says: [s.gain, `Counted out, ${list(went)}.`, 'The verdict is read from the lost calls alone, so a gain in one job never offsets a loss in another.'],
    units: s.jobs.flatMap((j) => [
      ...(j.lost.length ? [{ label: `Lost${at(j)}, ${j.lost.length}`, ids: j.lost }] : []),
      ...(j.fixed.length ? [{ label: `Fixed${at(j)}, ${j.fixed.length}`, ids: j.fixed }] : []),
    ]),
    from: ['jobs'],
  }
}

/** "What can the model I run not do yet?": the count line, and the calls a candidate passes beside those none does. Pure. */
export function cannotYetAnswer(s: Sample): Answer {
  const f = s.failsToday!
  const some = f.cases.filter((c) => c.passedBy.length).map((c) => c.id)
  const none = f.cases.filter((c) => !c.passedBy.length).map((c) => c.id)
  return {
    says: cannotYetSays(s),
    units: [...(some.length ? [{ label: `A candidate passes on every trial, ${some.length}`, ids: some }] : []), ...(none.length ? [{ label: `No candidate passes on every trial, ${none.length}`, ids: none }] : [])],
    from: ['fails-today'],
  }
}
