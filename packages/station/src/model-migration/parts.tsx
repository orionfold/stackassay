import { Panel } from '@stackassay/lab-kit'
import { Activity, ArrowRight, Ban, Check, ChevronDown, CircleCheck, CircleDashed, CircleX, LayoutGrid, Lightbulb, ListX, Table2, TrendingUp, Waves, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Answer, Dots, DotsLegend, FilterPill, How, Inset, Mark, Named, Part, Raw, Tile, type Step } from '../shell'
import type { StationCtx } from '../station'
import type { Own } from './ask-parts'
import { kindLabel, KINDS, numberWord, pct, plural, read, WAITING, type Case, type JobRow, type Kind, type PortArm, type Sample, type Side } from './sample'
import type { StageId } from './spec'
import { OutcomeFirst } from '../outcome'
import { Triangle } from '../triangle'

/**
 * The parts the Model migration station's stages share, whichever files they are drawn from: a call's first line,
 * its id as a button, one run of each model paired, and the steps of one call's "why".
 */

export const KIND_ICON: Record<Kind, LucideIcon> = {
  regression: CircleX,
  unsteady: Activity,
  fixed: CircleCheck,
  'better-unsteady': TrendingUp,
  noise: Waves,
  'fails-both': Ban,
  held: Check,
  'not-run': CircleDashed,
  'no-baseline': CircleDashed,
}

type C = StationCtx<StageId, Sample, Own>

export const firstLine = (c: Case) => c.ask.split('\n')[0].replace(/^User request: /, '')
export const caseOf = (s: Sample, id: string): Case | undefined => s.cases.find((c) => c.id === id) ?? s.cases[0]

export function whyTitle(s: Sample, id: string) {
  const c = caseOf(s, id)
  if (!c) return 'This call'
  if (c.kind === 'regression') return 'Why this call was lost'
  if (read(s).newlyLost.includes(id)) return 'Why the rewrite broke this call'
  if (c.kind === 'no-baseline') return 'This call has no baseline yet'
  return `This call ${c.kind === 'held' ? 'held' : c.kind === 'fails-both' ? 'fails on both' : `is ${kindLabel(c.kind).toLowerCase()}`}`
}

/** Every call as a tile, sorted by how it moved, with a filter over the groups. Sits beside the opened call. */
export function EveryAnswer({ c: ctx }: { c: C }) {
  const { s, open: onOpen } = ctx
  const { filter } = ctx.own
  const onFilter = (k: Kind | 'all') => ctx.setOwn({ filter: k })
  const c = caseOf(s, ctx.unit ?? '')
  const kinds = [...KINDS, ...WAITING]
  return (
    <Part title="Every answer, not an average" icon={LayoutGrid}>
      <p className="mb-4 max-w-3xl text-ink-2">One tile is one call. The top row is <Mark side="now" /> the model you run, the bottom row <Mark side="next" /> the one you would move to, {s.trials} trials each. Open any tile to see why it landed where it did.</p>
      <div className="mb-3.5 flex flex-wrap gap-2">
        <FilterPill icon={LayoutGrid} label="All calls" count={s.cases.length} on={filter === 'all'} onClick={() => onFilter('all')} />
        {kinds.filter((k) => s.counts[k.kind]).map((k) => (
          <FilterPill key={k.kind} icon={KIND_ICON[k.kind]} label={k.label} count={s.counts[k.kind]} on={filter === k.kind} onClick={() => onFilter(k.kind)} />
        ))}
      </div>
      <Panel className="px-5 py-4">
        {kinds.filter((k) => (filter === 'all' || filter === k.kind) && s.counts[k.kind]).map((k) => {
          const Icon = KIND_ICON[k.kind]
          return (
            <div key={k.kind} className="grid gap-x-4 gap-y-2 border-t border-line py-3 first:border-t-0 first:pt-0 last:pb-0 md:grid-cols-[12rem_minmax(0,1fr)] lg:grid-cols-1">
              <div>
                <h4 className="flex items-center gap-2 text-[16px] font-semibold text-ink">
                  <Icon aria-hidden="true" size={16} strokeWidth={1.75} className="shrink-0 text-ink-3" />
                  {k.label}, {s.counts[k.kind]}
                </h4>
                <p className="mt-0.5 text-[13.5px] text-ink-3">{k.says}</p>
              </div>
              <div className="flex flex-wrap content-start items-start gap-1.5">
                {s.cases
                  .filter((x) => x.kind === k.kind)
                  .map((x) => (
                    <Tile key={x.id} label={`${x.id}: ${x.before.passed} of ${x.before.trials} before, ${x.after.passed} of ${x.after.trials} now. ${firstLine(x).slice(0, 90)}`} selected={x.id === c?.id} onOpen={() => onOpen(x.id)}>
                      <Dots passed={x.before.passed} of={x.before.trials || s.trials} pending={!x.before.trials} />
                      <Dots passed={x.after.passed} of={x.after.trials || s.trials} pending={!x.after.trials} />
                    </Tile>
                  ))}
              </div>
            </div>
          )
        })}
      </Panel>
      <div className="mt-3.5">
        <DotsLegend passed="a trial that passed its checks" failed="a trial that failed" />
      </div>
    </Part>
  )
}

/** A call's id as a button that opens its "why". */
export function IdChip({ id, onOpen }: { id: string; onOpen: (id: string) => void }) {
  return (
    <button type="button" onClick={() => onOpen(id)} className="rounded border border-line bg-surface px-1.5 font-mono text-[13.5px] hover:border-accent hover:bg-highlight">
      {id}
    </button>
  )
}
export const chips = (ids: string[], onOpen: (id: string) => void) =>
  ids.map((id) => (
    <span key={id}>
      {' '}
      <IdChip id={id} onOpen={onOpen} />
    </span>
  ))

/* The same calls by job */

/** The counts of a job's row that name calls, in the order the table shows them. */
export const JOB_COUNTS = [
  { what: 'lost', label: 'Lost' },
  { what: 'fixed', label: 'Fixed' },
  { what: 'steadied', label: 'Steadied' },
  { what: 'unsteady', label: 'Unsteady now' },
] as const
export type JobCount = (typeof JOB_COUNTS)[number]['what']

/**
 * The calls behind one count of a job's row. Lost, fixed and steadied are the ids the Stack lists on the row. The
 * calls unsteady now, and the steadied ones on a document that lists none, are read from the job each call carries.
 * Pure.
 */
export function jobCases(s: Sample, j: JobRow, what: JobCount): string[] {
  const mine = (f: (c: Case) => boolean) => s.cases.filter((c) => c.job === j.job && f(c)).map((c) => c.id)
  if (what === 'lost') return j.lost
  if (what === 'fixed') return j.fixed
  if (what === 'steadied') return j.steadied ?? mine((c) => c.kind === 'noise' && c.after.trials > 0 && c.after.passed === c.after.trials)
  return mine((c) => c.kind === 'unsteady')
}

/**
 * One side of a job in words. A job the Stack calls small is given in the cases that passed every trial and never as
 * a percentage. Pure.
 */
export function jobSide(j: JobRow, x: JobRow['before']): string {
  if (!x.trials) return 'no answer on file'
  return j.small || x.passRate === null ? `${x.steady} of ${plural(j.cases, 'case')} passed every trial` : `${pct(x.passRate)} of trials, ${x.passed} of ${x.trials}`
}

/** One side of a job as a bar before its words: the share the words give, so a row is compared by eye. */
function SideBar({ j, x, side }: { j: JobRow; x: JobRow['before']; side: 'now' | 'next' }) {
  const share = !x.trials ? null : j.small || x.passRate === null ? (j.cases ? x.steady / j.cases : 0) : x.passRate
  return (
    <span className="flex items-center gap-2.5">
      {share !== null && (
        <span aria-hidden="true" className="inline-block h-2 w-14 shrink-0 bg-surface-2" data-bar={Math.round(share * 100)}>
          <span className={`block h-full ${side === 'now' ? 'bg-ink-3' : 'bg-accent'}`} style={{ width: `${Math.round(share * 100)}%` }} />
        </span>
      )}
      <span>{jobSide(j, x)}</span>
    </span>
  )
}

const perCall = (x: number | null) => (x === null ? null : `$${x.toFixed(5)}`)
const TH = 'py-1.5 pr-3 font-semibold'
const TD = 'py-2 pr-3'

/**
 * The drawn pair cut by the job each call belongs to, a row a job, as the Stack counted it. In full on the verdict,
 * where a count opens the calls behind it. `compact` is the run's few columns. Draws nothing when the document holds
 * no job.
 */
export function JobTable({ c, compact, initial }: { c: C; compact?: boolean; initial?: { job: string; what: JobCount } }) {
  const { s } = c
  const [at, setAt] = useState<{ job: string; what: JobCount } | null>(initial ?? null)
  if (!s.jobs.length) return null
  const picked = at ? s.jobs.find((j) => j.job === at.job) : undefined
  const shown = at && picked ? jobCases(s, picked, at.what) : []
  const priced = s.jobs.some((j) => j.before.usdPerCall !== null || j.after.usdPerCall !== null)
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className={`w-full border-collapse text-[15.5px] ${compact ? 'min-w-[30rem]' : 'min-w-[52rem]'}`}>
          <thead>
            <tr className="text-left text-[13.5px] text-ink-3">
              <th className={TH}>Job</th>
              <th className={TH}>Cases</th>
              <th className={TH}>
                <span className="inline-flex items-center gap-1.5">
                  <Mark side="now" />
                  Before
                </span>
              </th>
              <th className={TH}>
                <span className="inline-flex items-center gap-1.5">
                  <Mark side="next" />
                  Now
                </span>
              </th>
              {JOB_COUNTS.filter((k) => !compact || k.what === 'lost' || k.what === 'fixed').map((k) => (
                <th key={k.what} className={TH}>
                  {k.label}
                </th>
              ))}
              {!compact && priced && <th className="py-1.5 font-semibold">Cost a call</th>}
            </tr>
          </thead>
          <tbody>
            {s.jobs.map((j) => (
              <tr key={j.job} className="border-t border-line align-top">
                <th scope="row" className={`${TD} text-left font-semibold`}>
                  {j.job}
                </th>
                <td className={`${TD} font-mono text-[14px]`}>{j.cases}</td>
                <td className={TD}>
                  <SideBar j={j} x={j.before} side="now" />
                </td>
                <td className={TD}>
                  <SideBar j={j} x={j.after} side="next" />
                </td>
                {JOB_COUNTS.filter((k) => !compact || k.what === 'lost' || k.what === 'fixed').map((k) => {
                  const ids = jobCases(s, j, k.what)
                  const on = at?.job === j.job && at.what === k.what
                  return (
                    <td key={k.what} className={`${TD} font-mono text-[14px]`}>
                      {compact || !ids.length ? (
                        <span className={ids.length ? '' : 'text-ink-3'}>{ids.length}</span>
                      ) : (
                        <button
                          type="button"
                          aria-expanded={on}
                          aria-label={`${k.label} at ${j.job}, ${plural(ids.length, 'call')}. ${on ? 'Hide them' : 'Show them'}`}
                          onClick={() => setAt(on ? null : { job: j.job, what: k.what })}
                          className={`rounded border px-1.5 hover:border-accent hover:bg-highlight ${on ? 'border-accent bg-highlight' : 'border-line bg-surface'}`}
                        >
                          {ids.length}
                        </button>
                      )}
                    </td>
                  )
                })}
                {!compact && priced && (
                  <td className="py-2">
                    {perCall(j.before.usdPerCall) && perCall(j.after.usdPerCall) ? (
                      <>
                        <span className="font-mono text-[14px]">{perCall(j.before.usdPerCall)}</span> before, <span className="font-mono text-[14px]">{perCall(j.after.usdPerCall)}</span> now
                      </>
                    ) : (
                      'not priced'
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!compact && at && picked && shown.length > 0 && (
        <p className="flex flex-wrap items-center gap-1.5 text-[15.5px]" aria-live="polite">
          {JOB_COUNTS.find((k) => k.what === at.what)!.label}
          {s.jobs.length > 1 ? ` at ${picked.job}` : ''} {chips(shown, c.open)}
        </p>
      )}
    </div>
  )
}

/**
 * The verdict's part by job: the table, what its columns count, and the notes the Stack's own report prints under it.
 * With one job the row is kept, since it holds what no other part of the stage does (the steadied calls, the cost of
 * a call, a small job read in cases), and the heading says there is one.
 */
export function ByJob({ c }: { c: C }) {
  const { s } = c
  if (!s.jobs.length) return null
  const one = s.jobs.length === 1
  const small = s.jobs.some((j) => j.small)
  const derived = s.jobs.some((j) => j.named < j.cases)
  return (
    <Part title={one ? 'One job on file' : 'The same calls, by job'} icon={Table2}>
      <How>
        {one
          ? `Every case here belongs to one job, ${s.jobs[0].job}, so this row is the whole run. Write a job on a case, a short label of your own, and each job gets a row.`
          : `A switch can help one job and hurt another. Each row is the calls of one job, ${s.trials} trials a side.`}{' '}
        Steadied is a call that passed only sometimes before and passes every time now. Unsteady now is the reverse. Choose a count to see its calls.
      </How>
      <Panel className="space-y-3 px-5 py-4">
        <JobTable c={c} />
        {small && <p className="text-[15.5px] text-ink-2">A job with fewer than {s.smallJob ?? 'twenty'} cases is given in cases. One case moves its pass rate by more than five points.</p>}
        {derived && <p className="text-[15.5px] text-ink-2">A case with no job of its own is placed by what its checks grade, as tool calls, typed answers or text answers.</p>}
      </Panel>
    </Part>
  )
}

/* What the model you run cannot do yet */

/** A model as the stages name it: the lab's label on the recording, the config's own name on a buyer's machine. */
export const modelName = (s: Sample, m: string): string => (s.current?.model === m ? s.current.label : (s.alternatives.find((a) => a.to === m)?.label ?? m))

/**
 * The count line of the fails-today list, from the Stack's own counts: how many calls the model run today fails on
 * every trial, how many some candidate passes on every trial and how many none does. Pure.
 */
export function cannotYetSays(s: Sample): string[] {
  const f = s.failsToday
  if (!f?.count) return []
  const cur = modelName(s, f.current)
  const head = `${plural(f.count, 'call')} ${f.count === 1 ? 'fails' : 'fail'} on every trial of ${cur}.`
  if (!f.candidates.length) return [head, `No candidate has been run on ${f.count === 1 ? 'it' : 'them'} yet.`]
  const one = f.candidates.length === 1 ? modelName(s, f.candidates[0]) : null
  const none = 'A call no candidate passes points at the case or its check.'
  if (!f.passedBySome) return [head, `${one ? `${one} passes` : `None of the ${numberWord(f.candidates.length)} candidates passes`} ${f.count === 1 ? 'it' : 'any of them'} on every trial.`, none]
  if (!f.passedByNone) return [head, one ? `${one} passes ${f.count === 1 ? 'it' : `all ${f.count}`} on every trial.` : `At least one candidate passes ${f.count === 1 ? 'it' : `each of the ${f.count}`} on every trial.`]
  return [head, one ? `${one} passes ${f.passedBySome} of them on every trial and not the other ${f.passedByNone}.` : `At least one candidate passes ${f.passedBySome} of them on every trial. No candidate passes the other ${f.passedByNone}.`, none]
}

/** The list under "What needs you": each call the model run today fails on every trial, its job and who passes it. */
export function CannotYet({ c }: { c: C }) {
  const { s } = c
  const f = s.failsToday
  if (!f?.count) return null
  const says = cannotYetSays(s)
  const who = (ids: string[]) => (ids.length > 1 && ids.length === f.candidates.length ? `all ${numberWord(ids.length)} candidates` : ids.map((m) => modelName(s, m)).join(', '))
  const line = (id: string, title?: string) => title ?? (s.cases.find((x) => x.id === id) ? firstLine(s.cases.find((x) => x.id === id)!).slice(0, 90) : '')
  return (
    <Part title={`What ${modelName(s, f.current)} cannot do yet`} icon={ListX}>
      <Panel className="space-y-3 px-5 py-4">
        <p className="max-w-3xl text-[16.5px] text-ink">{says.slice(0, 2).join(' ')}</p>
        <p className="max-w-3xl text-[15.5px] text-ink-2">
          The verdict counts what a switch would lose. This list is what your product gets wrong today, and which model gets it right. {says[2] ?? ''}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-[15.5px]">
            <thead>
              <tr className="text-left text-[13.5px] text-ink-3">
                <th className={TH}>Call</th>
                <th className={TH}>Job</th>
                <th className="py-1.5 font-semibold">Passes it on every trial</th>
              </tr>
            </thead>
            <tbody>
              {f.cases.map((x) => (
                <tr key={x.id} className="border-t border-line align-top">
                  <td className={TD}>
                    <IdChip id={x.id} onOpen={c.open} /> <span className="text-ink-2">{line(x.id, x.title)}</span>
                  </td>
                  <td className={TD}>{x.job}</td>
                  <td className="py-2">
                    {x.passedBy.length ? who(x.passedBy) : <span className="text-ink-2">no candidate</span>}
                    {x.partly.length > 0 && <span className="block text-[13.5px] text-ink-3">on some trials, {x.partly.map((m) => modelName(s, m)).join(', ')}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </Part>
  )
}

/** What `swap doctor` checks, a line each. */
export const DOCTOR_CHECKS = ['The config names a model you run and at least one candidate.', 'A key is set for each model’s provider. A key is sent only to its own provider.', 'Both models answer a one-call check.', 'The cases folder holds cases, and each one’s checks hold.']

export const RULE_SAYS: Record<string, string> = {
  prefill: 'Send no prefilled answer, and ask for the opening in the instruction.',
  'forced tool': 'Send the request without forcing the tool, and ask for the tool in the instruction.',
  'reply limit': 'Raise the reply limit to one the model’s answer fits in.',
}
export const ARM_SAYS: Record<PortArm, string> = {
  informed: 'Shown the lost calls',
  blind: 'Not shown them',
}

/** What one run of each model would have shown: the 16 ways to pair a run of each, and how many calls look lost in each. */
export function OneRun({ s, lost }: { s: Sample; lost: number }) {
  const [at, setAt] = useState<number | null>(null)
  const one = s.oneRun
  if (!one) return null
  const t = s.trials
  const say =
    at === null
      ? `${t * t} ways to pair one run of each model. Each shows ${one.min === one.max ? one.min : `${one.min} or ${one.max}`} ${one.max === 1 ? 'call that looks' : 'calls that look'} lost. ${t} trials a side show ${lost}. Choose a pairing.`
      : (() => {
          const k = one.apparentLosses[at]
          return `Run ${Math.floor(at / t) + 1} of the old model beside run ${(at % t) + 1} of the new one shows ${k} ${k === 1 ? 'call that looks' : 'calls that look'} lost. ${t} trials a side show ${lost} that are lost every time. The other ${k - lost} ${k - lost === 1 ? 'is' : 'are'} one model passing only sometimes.`
        })()
  return (
    <Part title="What one run of each would have told you" icon={Lightbulb}>
      <Panel className="grid items-center gap-6 px-5 py-4 md:grid-cols-[max-content_minmax(0,1fr)]">
        <table className="border-separate border-spacing-1 text-[14.5px]">
          <thead>
            <tr>
              <td />
              {Array.from({ length: t }, (_, j) => (
                <th key={j} scope="col" className="px-1 text-center text-[13.5px] font-normal text-ink-3">
                  new, run {j + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: t }, (_, i) => (
              <tr key={i}>
                <th scope="row" className="pr-1.5 text-right text-[13.5px] font-normal text-ink-3">
                  old, run {i + 1}
                </th>
                {Array.from({ length: t }, (_, j) => {
                  const k = i * t + j
                  return (
                    <td key={j}>
                      <button
                        type="button"
                        aria-pressed={at === k}
                        aria-label={`Old run ${i + 1} beside new run ${j + 1}: ${one.apparentLosses[k]} look lost`}
                        onClick={() => setAt(k)}
                        onMouseEnter={() => setAt(k)}
                        onFocus={() => setAt(k)}
                        className={`h-10 w-full min-w-[3.2rem] rounded border font-mono text-[15px] transition ${at === k ? 'border-accent bg-highlight' : 'border-line bg-surface hover:bg-surface-2'}`}
                      >
                        {one.apparentLosses[k]}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[15.5px] text-ink-2" aria-live="polite">
          {say}
        </p>
      </Panel>
    </Part>
  )
}

/* Why: one call, a step at a time */

const parse = (t: string): unknown => {
  try {
    return JSON.parse(t)
  } catch {
    return null
  }
}

const BAD = 'font-semibold text-warn underline decoration-2 underline-offset-[3px]'

/** An answer with what differs from a right one marked: a wrong field of a JSON answer, or the wrong tool. */
function Marked({ text, want }: { text: string; want: string }) {
  const got = parse(text)
  const exp = parse(want)
  if (got && exp && typeof got === 'object' && typeof exp === 'object') {
    const g = got as Record<string, unknown>
    const e = exp as Record<string, unknown>
    return (
      <Raw>
        {'{ '}
        {Object.keys(g).map((k, i) => (
          <span key={k}>
            {i ? ', ' : ''}
            {`"${k}": `}
            <span className={JSON.stringify(g[k]) === JSON.stringify(e[k]) ? '' : BAD}>{JSON.stringify(g[k])}</span>
          </span>
        ))}
        {' }'}
      </Raw>
    )
  }
  const tool = /^(\w+)\(/.exec(text)
  const wantTool = /calls (\w+)/.exec(want)
  if (tool && wantTool && tool[1] !== wantTool[1])
    return (
      <Raw>
        <span className={BAD}>{tool[1]}</span>
        {text.slice(tool[1].length)}
      </Raw>
    )
  return <Raw>{text}</Raw>
}

function Answers({ side, want }: { side: Side; want?: string }) {
  return (
    <div className="grid gap-1.5">
      {side.answers.map((a, i) => (
        <div key={i} className="grid items-start gap-x-3 gap-y-1 sm:grid-cols-[6rem_minmax(0,1fr)]">
          <span className="pt-2 text-[14.5px] text-ink-2">
            {a.n} of {plural(side.trials, 'trial')}
          </span>
          <Inset>{want ? <Marked text={a.text} want={want} /> : <Raw>{a.text}</Raw>}</Inset>
        </div>
      ))}
    </div>
  )
}

export function whySteps(s: Sample, c: Case, onOpen: (id: string) => void): Step[] {
  const r = read(s)
  const P = ({ children }: { children: ReactNode }) => <p className="text-[16.5px]">{children}</p>
  const Small = ({ children }: { children: ReactNode }) => <p className="text-[15.5px] text-ink-2">{children}</p>
  const reason = c.after.reasons[0] ?? ''
  const cur = s.current?.label ?? 'The model you run'
  const cand = s.candidate?.label ?? 'The candidate'
  const steps: Step[] = [
    {
      title: 'The call',
      body: (
        <>
          <P>What the product sends, word for word.</P>
          <Inset>
            <Raw>{c.ask}</Raw>
          </Inset>
          <P>
            A right answer is <code className="font-mono text-[14px] [overflow-wrap:anywhere]">{c.want}</code>
          </P>
        </>
      ),
    },
    {
      title: 'The model you run',
      body: c.before.trials ? (
        <>
          <P>
            <strong className="font-semibold">{cur}</strong> passed {c.before.passed} of {plural(c.before.trials, 'trial')}. Its answers are kept on file.
          </P>
          <Answers side={c.before} want={c.before.passed < c.before.trials ? c.want : undefined} />
        </>
      ) : (
        <P>
          <strong className="font-semibold">{cur}</strong> has no answer on file for this call yet.
        </P>
      ),
    },
    {
      title: 'The model you would move to',
      body: c.after.trials ? (
        <>
          <P>
            <strong className="font-semibold">{cand}</strong> passed {c.after.passed} of {c.after.trials}.{c.after.passed < c.after.trials ? ' What differs from a right answer is marked.' : ''}
          </P>
          <Answers side={c.after} want={c.want} />
        </>
      ) : (
        <P>
          <strong className="font-semibold">{cand}</strong> has not answered this call yet.
        </P>
      ),
    },
    {
      title: 'The check that caught it',
      body: c.after.reasons.length ? (
        <>
          <P>The check is typed and runs offline. No model judged this.</P>
          <Inset>
            <Raw>{c.after.reasons.join('\n')}</Raw>
          </Inset>
          {/^field /.test(reason) && <Small>A field like this is one a product routes on. The answer is well-formed and reads fine, which is why a pass rate and a quick look both miss it.</Small>}
          {/^called \w+, not /.test(reason) && c.before.passed === c.before.trials && <Small>The new model reached for a different tool. The old model called the right one on every trial.</Small>}
        </>
      ) : c.after.trials ? (
        <P>Every trial passed its checks on the model you would move to.</P>
      ) : (
        <P>Nothing is checked yet. The check is typed and runs offline, the moment an answer is on file.</P>
      ),
    },
  ]
  const p = r.portOf(c.id)
  const broke = r.newlyLost.includes(c.id)
  const informed = s.port.prompts.filter((x) => x.arm === 'informed')
  // The lab's prompts go by its two sets of calls. A buyer's go by the lost calls each rewrite was shown.
  const prompt = s.lab ? informed.find((x) => x.suite === c.set) : (informed.find((x) => x.shown.includes(c.id)) ?? (informed.length === 1 ? informed[0] : undefined))
  if (p && (c.kind === 'regression' || broke))
    steps.push({
      title: 'The fix on file',
      body: (
        <>
          <P>{broke ? `This call was not lost before the prompt was rewritten. The rewrite that won back ${r.wonBack} lost calls broke this one.` : s.lab ? `A stronger model rewrote the system prompt after seeing the lost calls, and ${cand} answered every call again on the new prompt.` : `${s.port.by || 'The model you named'} rewrote the system prompt after it was shown the lost calls, and ${cand} answered every call again on the new prompt.`}</P>
          <p className="flex flex-wrap items-center gap-2 text-[16.5px]">
            On the rewritten prompt this call passed <Dots passed={p.after} of={p.trials} /> {p.after} of {p.trials}.
          </p>
          {!broke && (
            <Small>
              Across all {s.cases.length}, {r.wonBack} of {r.lost.length} lost calls came back, and {plural(r.newlyLost.length, 'call')} that {cur} always passed {r.newlyLost.length === 1 ? 'was' : 'were'} newly lost
              {r.newlyLost.map((id) => (
                <span key={id}>
                  {' '}
                  <button type="button" onClick={() => onOpen(id)} className="rounded border border-line bg-surface px-1.5 font-mono text-[13.5px] hover:border-accent hover:bg-highlight">
                    {id}
                  </button>
                </span>
              ))}
              . A rewrite is judged on every call, not only the ones it was shown, {s.lab ? `so the verdict is still ${s.verdict}` : r.fixes.portAccepted ? 'and this one is accepted' : 'so this one is not accepted'}.
            </Small>
          )}
          {prompt && (
            <details>
              <summary className="cursor-pointer text-[15.5px] text-accent">Read the prompt before and after</summary>
              <div className="mt-2 grid gap-3 lg:grid-cols-2">
                <Inset>
                  <p className="mb-1 text-[13.5px] text-ink-3">As the product sends it</p>
                  <Raw>{prompt.before}</Raw>
                </Inset>
                <Inset>
                  <p className="mb-1 text-[13.5px] text-ink-3">Rewritten</p>
                  <Raw>{prompt.after}</Raw>
                </Inset>
              </div>
            </details>
          )}
        </>
      ),
    })
  return steps
}

/**
 * The switch as quality, time and cost, under the verdict's own words: the trade in a sentence, then the candidate
 * beside the model run today on each corner, read against the repo's bar where it has one. Nothing where the
 * document carries no triangle. `onBar` opens where the bar is set; the site's recording has none.
 */
export function SwitchCorners({ c, onBar, lead }: { c: C; onBar?: () => void; /** The verdict, as the row's first cell. */ lead?: ReactNode }) {
  const { s } = c
  if (!s.triangle || !s.current || !s.candidate) return lead ? <div className="grid gap-4">{lead}</div> : null
  // The sentence is the Stack's own and names each model as the config does. Where the page has a fuller name for a
  // model, the sentence uses it, as every other part of the stage does.
  const says = s.triangle.trade.says.split(s.current.model).join(s.current.label).split(s.candidate.model).join(s.candidate.label)
  return <Triangle a={s.triangle.current} b={s.triangle.candidate} trade={{ ...s.triangle.trade, says }} names={{ a: s.current.label, b: s.candidate.label }} ids={{ a: s.current.model, b: s.candidate.model }} unit="call" outcome={s.outcome?.value ?? null} onBar={onBar} lead={lead} />
}

/** What the switch is for: the outcome on file and its bar, as Set up opens on it. Nothing where the document carries none. */
export function SwitchOutcome({ c, onChange }: { c: C; onChange?: () => void }) {
  if (!c.s.outcome) return null
  return <OutcomeFirst title="What the switch is for" outcome={c.s.outcome} outcomes={c.outcomes} onChange={onChange} />
}

/**
 * The verdict as the first cell of its row: the word in its colour, the count behind it, the two models by their
 * marks, and the one thing to do next. The three corners sit beside it (`SwitchCorners`, `lead`).
 */
export function VerdictLead({ verdict, lost, of, now, next, gain, pick, children }: { verdict: Sample['verdict']; /** Where a repo holds more than one candidate: a dropdown that draws another, in place of this one's name. */ pick?: ReactNode; lost: number; of: number; /** The Stack's own sentence on which jobs gained and which lost. */ gain?: string | null; now: { label: string; model: string }; next: { label: string; model: string }; /** The next step's button. */ children?: ReactNode }) {
  const no = verdict === 'no-go'
  return (
    <Answer tone={no ? 'no' : 'yes'} word={no ? 'No-go' : 'Go'} mark={verdict} actions={children}>
      <p className="mt-2 text-[17px] leading-snug text-ink">
        {no ? (
          <>
            <strong className="font-semibold">
              {lost} of {plural(of, 'call')}
            </strong>{' '}
            lost on every trial.
          </>
        ) : (
          <>
            None of your <strong className="font-semibold">{plural(of, 'call')}</strong> lost on every trial.
          </>
        )}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[14.5px] text-ink-2">
        <Named side="now" name={now.label} id={now.model} />
        <ArrowRight aria-hidden="true" size={14} strokeWidth={1.75} className="shrink-0 text-ink-3" />
        <span className="sr-only">to</span>
        {pick ?? <Named side="next" name={next.label} id={next.model} />}
      </div>
      {gain && <p className="mt-3 text-[14.5px] leading-snug text-ink-2">{gain}</p>}
    </Answer>
  )
}

/** The reasons behind a verdict, one click under its row: the verdict's row is read first, and the words are there for whoever wants them. */
export function Why({ children }: { children: ReactNode }) {
  return (
    <details className="group" data-why>
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-[15.5px] font-medium text-accent hover:text-ink [&::-webkit-details-marker]:hidden">
        <ChevronDown aria-hidden="true" size={15} strokeWidth={1.75} className="transition group-open:rotate-180" />
        Why this verdict
      </summary>
      {children}
    </details>
  )
}
