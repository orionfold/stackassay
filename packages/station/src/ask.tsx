import { AskFrame } from '@stackassay/lab-kit'
import { Square } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { RunView, type HostPlan, type Runs } from './host'
import { Act, UnitChip } from './shell'
import type { AskMay, May } from './state'

/**
 * Ask's panel: questions about one Stack's work, answered from its records. Shut, it is a pill at the foot of the
 * window; open, it floats over the right of the page, as Ask does on Platform, and the choice is remembered. An answer cites the records it read, and
 * every number in it must be in them, or it is held back. A Stack supplies its records and its prepared questions;
 * the rail, the check and the layout are the same in every station.
 *
 * On the buyer's machine a question can also be typed. The Stack's own `ask` command answers it on the buyer's model
 * key, from the same kind of records, and the page runs the same check on what comes back. An answer may carry a plan
 * of the Stack's commands, which runs in order on one yes with a spend stop, as far as the header's switches allow.
 */

/** A record on file, as Ask reads it: what it is called and what it holds, in words. */
export interface AskRecord {
  id: string
  /** How an answer names it under "From". */
  label: string
  text: string
}

export interface AskAnswer<K extends string = string> {
  /** The answer in words, a paragraph each. */
  says: string[]
  /** A drawing of the answer. Its label says the same in words, and is checked like the answer. */
  figure?: { label: string; node: ReactNode }
  /** Units the answer names, in groups. Each opens its unit. */
  units?: { label?: string; ids: string[] }[]
  /** The ids of the records the answer read. */
  from: string[]
  /** Set when the Stack's records cannot answer. Such an answer cites nothing and gives no number. */
  notCovered?: boolean
  /** Where the answer leads: a stage, another question, or one of the Stack's commands with its flags filled in. */
  then?: { label: string; go?: K; ask?: string; command?: AskCommand }[]
  /** Commands to run next, in order: a plan the reader may run on one yes. */
  plan?: AskPlan
}

/** One command of a plan: a verb of the Stack's, its flags, and why this step. */
export interface AskStep {
  verb: string
  values: Record<string, string | boolean>
  why?: string
}
export interface AskPlan {
  steps: AskStep[]
}

/** A command Ask has filled in for the reader to look over and run: a verb of the Stack's, its flags, and what Ask did. */
export interface AskCommand {
  verb: string
  values: Record<string, string | boolean>
  by: string
}

const NUMBER = /\d+(?:[.,]\d+)*/g
const numbers = (text: string) => (text.match(NUMBER) ?? []).map((n) => n.replace(/,/g, ''))

/**
 * What is wrong with an answer, or nothing: a cited record that is not on file, no record cited, or a number that is
 * in no cited record. Whole numbers only: "5" must itself be in a record, not part of "15". A number the question
 * itself gave (a limit, a count) may be said back. Pure.
 */
export function unbacked(a: AskAnswer, records: AskRecord[], question = ''): string[] {
  const problems: string[] = []
  const cited = a.from.flatMap((id) => {
    const r = records.find((x) => x.id === id)
    if (!r) problems.push(`The answer cites ${id}, which is not on file.`)
    return r ? [r] : []
  })
  if (!a.notCovered && !cited.length) problems.push('The answer cites no record.')
  const have = new Set([...cited.flatMap((r) => numbers(`${r.label} ${r.text}`)), ...numbers(question)])
  const said = [...a.says, a.figure?.label ?? '', ...(a.units ?? []).map((u) => u.label ?? ''), ...(a.plan?.steps ?? []).map((x) => x.why ?? '')].join(' ')
  for (const n of new Set(numbers(said))) if (!have.has(n)) problems.push(`The number ${n} is not in the records the answer cites.`)
  return problems
}

/**
 * What is wrong with the commands an answer fills in, or nothing. Ask fills in a form the Stack's own command spec
 * checks: it cannot name a verb the Stack does not have, or a flag the verb does not take. Pure.
 */
export function strays(a: AskAnswer, verbs: { name: string; flags: { name: string }[]; longRunning?: boolean }[]): string[] {
  const filled = [...(a.then ?? []).flatMap((t) => (t.command ? [{ ...t.command, plan: false }] : [])), ...(a.plan?.steps ?? []).map((x) => ({ ...x, plan: true }))]
  return filled.flatMap((c) => {
    const v = verbs.find((x) => x.name === c.verb)
    if (!v) return [`The answer fills in ${c.verb}, which is not one of this Stack’s commands.`]
    // A plan runs to its end, so it holds no command that runs until it is stopped.
    if (c.plan && v.longRunning) return [`The answer plans ${c.verb}, which runs until it is stopped.`]
    return Object.keys(c.values).flatMap((f) => (v.flags.some((x) => x.name === f) ? [] : [`The answer fills in --${f}, which ${v.name} does not take.`]))
  })
}

/** A plan's step as typed in a terminal. Pure. */
export const stepLine = (bin: string, x: AskStep): string =>
  [
    bin,
    x.verb,
    ...Object.entries(x.values).flatMap(([k, v]) => (v === true ? [`--${k}`] : v === false || v === '' ? [] : [`--${k} ${/^[\w./:,@=+-]+$/.test(String(v)) ? v : `'${String(v).replace(/'/g, `'\\''`)}'`}`])),
  ].join(' ')

/** One question asked and what came back, as the rail keeps it. */
export interface AskEntry<K extends string = string> {
  id: string
  /** One for each question asked, so a plan knows which answer it belongs to. */
  key?: string
  question: string
  answer: AskAnswer<K>
  /** The names of the records cited, for "From". */
  from: string[]
  /** What the check found. An answer with a problem is not shown. */
  problems: string[]
  /** A typed question still with the model. */
  pending?: boolean
  /** A typed question's estimate, stated before it is asked and shown while it is with the model. */
  estimate?: string
  /** The records the answer cites, kept with it so the check can be run again when the thread is read back. */
  records?: AskRecord[]
  /** Why a typed question got no answer, in the host's or the Stack's own words. */
  failed?: string
  /** Who answered a typed question, and what it cost. A prepared answer has none: it calls no model. */
  by?: string
  /**
   * Set on an entry nobody asked for: a plan the host was already running when the page opened. It is shown in
   * place of a question, the plan follows, and nothing is cited because nothing was answered.
   */
  note?: string
}

const isText = (x: unknown): x is string => typeof x === 'string'
const texts = (x: unknown): string[] => (Array.isArray(x) ? x.filter(isText) : [])
const flagValues = (x: unknown): Record<string, string | boolean> =>
  x !== null && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).filter((kv): kv is [string, string | boolean] => typeof kv[1] === 'string' || typeof kv[1] === 'boolean')) : {}

/**
 * The rail's entries as the host keeps them between loads of the page: what was asked and what came back, with the
 * records each answer cites. A question still with the model is left out, and a drawing is not kept (its label says
 * the same in words). Pure.
 */
export function keptEntries(entries: AskEntry[]): unknown[] {
  return entries
    .filter((e) => !e.pending)
    .map((e) => ({
      id: e.id,
      key: e.key,
      question: e.question,
      answer: { says: e.answer.says, units: e.answer.units, from: e.answer.from, notCovered: e.answer.notCovered, then: e.answer.then, plan: e.answer.plan },
      from: e.from,
      problems: e.problems,
      failed: e.failed,
      by: e.by,
      note: e.note,
      records: e.records,
    }))
}

/**
 * The entries a host kept, read back. The file is the buyer's own, and it is still read as data: an entry that is
 * not an entry is dropped, and the check is run again on the records each answer cites, so an answer the file was
 * changed under is held back like any other. Pure.
 */
export function restoredEntries<K extends string>(kept: unknown[]): AskEntry<K>[] {
  return kept.flatMap((x): AskEntry<K>[] => {
    if (x === null || typeof x !== 'object') return []
    const e = x as { id?: unknown; key?: unknown; question?: unknown; answer?: unknown; from?: unknown; problems?: unknown; failed?: unknown; by?: unknown; note?: unknown; records?: unknown }
    const a = (e.answer ?? {}) as { says?: unknown; units?: unknown; from?: unknown; notCovered?: unknown; then?: unknown; plan?: { steps?: unknown } }
    if (!isText(e.id) || !isText(e.question)) return []
    const steps = (Array.isArray(a.plan?.steps) ? a.plan.steps : []).flatMap((s: { verb?: unknown; values?: unknown; why?: unknown }): AskStep[] => (s && isText(s.verb) ? [{ verb: s.verb, values: flagValues(s.values), ...(isText(s.why) ? { why: s.why } : {}) }] : []))
    const then = (Array.isArray(a.then) ? a.then : []).flatMap((t: { label?: unknown; go?: unknown; ask?: unknown; command?: { verb?: unknown; values?: unknown; by?: unknown } }): NonNullable<AskAnswer<K>['then']> =>
      t && isText(t.label) ? [{ label: t.label, ...(isText(t.go) ? { go: t.go as K } : {}), ...(isText(t.ask) ? { ask: t.ask } : {}), ...(t.command && isText(t.command.verb) ? { command: { verb: t.command.verb, values: flagValues(t.command.values), by: isText(t.command.by) ? t.command.by : '' } } : {}) }] : [],
    )
    const units = (Array.isArray(a.units) ? a.units : []).flatMap((u: { label?: unknown; ids?: unknown }) => (u && texts(u.ids).length ? [{ ...(isText(u.label) ? { label: u.label } : {}), ids: texts(u.ids) }] : []))
    const answer: AskAnswer<K> = { says: texts(a.says), from: texts(a.from), ...(a.notCovered === true ? { notCovered: true } : {}), ...(units.length ? { units } : {}), ...(then.length ? { then } : {}), ...(steps.length ? { plan: { steps } } : {}) }
    const records = (Array.isArray(e.records) ? e.records : []).flatMap((r: { id?: unknown; label?: unknown; text?: unknown }): AskRecord[] => (r && isText(r.id) && isText(r.label) && isText(r.text) ? [{ id: r.id, label: r.label, text: r.text }] : []))
    const note = isText(e.note) ? e.note : undefined
    const failed = isText(e.failed) ? e.failed : undefined
    // Nothing was answered under a note or a failure, so there is nothing to check again.
    const again = note || failed ? [] : unbacked(answer, records, e.question)
    return [{ id: e.id, ...(isText(e.key) ? { key: e.key } : {}), question: e.question, answer, from: records.map((r) => r.label), problems: [...new Set([...texts(e.problems), ...again])], ...(failed ? { failed } : {}), ...(isText(e.by) ? { by: e.by } : {}), ...(note ? { note } : {}), records }]
  })
}

/** What the rail needs to show a plan and run it. Without `run` the plan is only shown (a recording). */
export interface PlanControls {
  bin: string
  /** Which of the Stack's verbs spend, so the plan knows whether it needs a stop. */
  spends: (verb: string) => boolean
  /** How far Ask goes here, and what the station may do. */
  ask: AskMay
  may: May
  /** The spend stop a plan starts with, in US dollars. */
  stop: number
  /** The plan the host holds, and the entry it belongs to. */
  now: { entry: string; plan: HostPlan } | null
  problem: string | null
  runs?: Runs
  exit: Record<string, string>
  /** Starts this entry's plan: for real with a stop, or each paid step's dry run. */
  run?: (entry: string, steps: AskStep[], o: { maxUsd?: number; dryRun?: boolean }) => void
  halt?: () => void
}

const STEP_SAYS: Record<HostPlan['steps'][number]['state'], string> = { waiting: 'Waiting', running: 'Running', done: 'Done', skipped: 'Not started' }

/** A plan under its answer: the commands in order, then the estimate, the one yes with its stop, and each step as it goes. */
function PlanView({ entry, plan, c, onCommand }: { entry: string; plan: AskPlan; c: PlanControls; onCommand: (a: AskCommand) => void }) {
  const id = useId()
  const [stop, setStop] = useState(String(c.stop))
  const mine = c.now && c.now.entry === entry ? c.now.plan : null
  const going = Boolean(c.now && !c.now.plan.endedAt)
  const paid = plan.steps.some((x) => c.spends(x.verb) && x.values['dry-run'] !== true)
  const max = Number(stop)
  const canRun = Boolean(c.run) && c.ask === 'run' && c.may === 'run'
  const canEstimate = Boolean(c.run) && c.may !== 'show' && paid
  return (
    <div className="space-y-2.5 rounded border border-line px-3 py-3">
      <p className="text-[15px] font-semibold text-ink">
        A plan of {plan.steps.length} {plan.steps.length === 1 ? 'command' : 'commands'}, in order
      </p>
      <ol className="space-y-2">
        {plan.steps.map((x, i) => {
          const at = mine?.steps[i]
          const run = at?.run && c.runs?.of(x.verb)?.id === at.run ? c.runs.of(x.verb) : undefined
          return (
            <li key={`${x.verb}-${i}`} className="space-y-1">
              <p className="font-mono text-[13.5px] break-words text-ink">
                {i + 1}. {at?.line ?? stepLine(c.bin, x)}
              </p>
              {x.why && <p className="text-[14.5px] leading-snug text-ink-2">{x.why}</p>}
              {at && (
                <p className="text-[14px] text-ink-2">
                  <strong className={`font-semibold ${at.state === 'running' ? 'text-accent' : at.code === 0 || at.state !== 'done' ? 'text-ink' : 'text-warn'}`}>{at.state === 'done' && at.code !== null ? `Exit ${at.code}: ${(c.exit[String(at.code)] ?? '').split(';')[0]}.` : STEP_SAYS[at.state]}</strong> {at.note}
                </p>
              )}
              {run && (at?.state === 'running' || mine?.dryRun || (at?.code !== null && at?.code !== 0)) && <RunView run={run} exit={c.exit} onStop={() => c.halt?.()} />}
              {c.ask !== 'answer' && !mine && <Act onClick={() => onCommand({ verb: x.verb, values: x.values, by: x.why ?? 'A step of the plan Ask proposed. Change anything before you run it.' })}>Open it in commands</Act>}
            </li>
          )
        })}
      </ol>
      {mine && (
        <p className="text-[14.5px] text-ink" aria-live="polite">
          {mine.endedAt ? (mine.why ?? (mine.dryRun ? 'The estimate is above. Nothing was spent.' : 'The plan ran to its end.')) : mine.dryRun ? 'Estimating. Nothing is spent.' : 'Running.'}
          {!mine.dryRun && mine.maxUsd !== null ? ` Spent $${mine.spentUsd.toFixed(4)} of the $${mine.maxUsd.toFixed(2)} stop.` : ''}
        </p>
      )}
      {mine && !mine.endedAt && (
        <Act icon={Square} onClick={() => c.halt?.()}>
          Stop the plan
        </Act>
      )}
      {(!mine || mine.endedAt) && (canRun || canEstimate) && (
        <div className="flex flex-wrap items-end gap-2">
          {canRun && paid && (
            <div>
              <label htmlFor={id} className="block text-[13.5px] text-ink-2">
                Stop at, in US dollars
              </label>
              <input id={id} type="number" inputMode="decimal" min={0} step={0.5} value={stop} onChange={(e) => setStop(e.target.value)} className="mt-0.5 w-24 rounded border border-line bg-bg px-2 py-1.5 font-mono text-[14.5px] text-ink focus:border-ink-3 focus:outline-none" />
            </div>
          )}
          {canRun && (
            <Act primary disabled={going || (paid && !(max > 0))} onClick={() => c.run?.(entry, plan.steps, paid ? { maxUsd: max } : {})}>
              {paid && max > 0 ? `Run the plan, up to $${max.toFixed(2)}` : 'Run the plan'}
            </Act>
          )}
          {canEstimate && (
            <Act disabled={going} onClick={() => c.run?.(entry, plan.steps, { dryRun: true })}>
              Estimate, spend nothing
            </Act>
          )}
        </div>
      )}
      {c.problem && c.now === null && (
        <p className="text-[14.5px] text-warn" role="alert">
          {c.problem}
        </p>
      )}
      {!c.run ? (
        <p className="text-[13.5px] leading-snug text-ink-3">This page is a recording, so nothing runs here. In the station on your own machine, the plan runs in order on one yes and stops at the spend stop you set.</p>
      ) : !canRun ? (
        <p className="text-[13.5px] leading-snug text-ink-3">{c.may !== 'run' ? `The station is set to ${c.may === 'show' ? 'show only' : 'propose'}, so the plan does not run from here.` : 'Ask is set to fill in. Set it to run in the station’s header, and a plan runs on one yes.'}</p>
      ) : (
        <p className="text-[13.5px] leading-snug text-ink-3">The plan stops at the first command that does not end in a yes, and no paid command starts past the stop.</p>
      )}
    </div>
  )
}

/** The one overlay that floats: a white surface, the line border and a soft neutral shadow, as on Platform. */
export function AskRail<K extends string>({
  screen,
  entries,
  suggestions,
  onAsk,
  onClear,
  onOpen,
  onGo,
  onCommand,
  typed,
  plans,
  may = 'fill',
}: {
  /** The screen in view, after "Asking about:": a stage's name, Commands or Settings. */
  screen: string
  entries: AskEntry<K>[]
  suggestions: { id: string; question: string }[]
  onAsk: (id: string) => void
  onClear: () => void
  onOpen: (unit: string) => void
  onGo: (stage: K) => void
  onCommand: (c: AskCommand) => void
  /** The box a question is typed into. With no `ask` it is shut, and `says` is the one line beside it: who answers, or the action that names a model. */
  typed?: { ask?: (question: string) => void; says: ReactNode }
  /** What a plan under an answer is shown and run with. */
  plans?: PlanControls
  /** How far Ask goes: at `answer` no command is filled in and no plan is shown. */
  may?: AskMay
}) {
  const feed = useRef<HTMLDivElement>(null)
  const last = useRef<HTMLLIElement>(null)
  // The newest question comes to the top of the feed. Only the feed scrolls, never the page.
  useEffect(() => {
    const f = feed.current
    const l = last.current
    if (f && l && f.scrollHeight > f.clientHeight) f.scrollTop = l.offsetTop - f.offsetTop - 14
  }, [entries.length])

  // The Ask tab of the shared layer (lab-kit AskFrame, the one Platform draws): the scope line, this station's own
  // entries, the suggested questions for the screen in view, the box and one line on who answers.
  return (
    <AskFrame
      about={screen}
      onClear={entries.length ? onClear : undefined}
      feedRef={feed}
      empty={entries.length === 0 ? 'Ask reads this Stack’s records and nothing else. Every number in an answer is checked against the records it cites, and an answer that fails the check is not shown.' : undefined}
      suggestions={suggestions}
      onSuggest={(id: string) => onAsk(id)}
      ask={typed?.ask}
      model={typed?.says}
      placeholder="Ask in your own words"
    >
        <ol className="space-y-5">
          {entries.map((e, i) => (
            <li key={`${e.id}-${i}`} ref={i === entries.length - 1 ? last : undefined} className="space-y-2.5">
              {e.note ? <p className="text-[15px] leading-snug text-ink-2">{e.note}</p> : <p className="ml-auto w-fit max-w-[88%] rounded-md bg-surface-2 px-3 py-2 text-[15px] text-ink">{e.question}</p>}
              {e.note ? (
                e.answer.plan && plans && <PlanView entry={e.key ?? `${e.id}-${i}`} plan={e.answer.plan} c={plans} onCommand={onCommand} />
              ) : e.pending ? (
                <p className="text-[15px] text-ink-2">{e.estimate ? `${e.estimate} ` : ''}Reading this repo’s records.</p>
              ) : e.failed ? (
                <p className="text-[15px] text-ink-2">Ask could not answer. {e.failed}</p>
              ) : e.problems.length ? (
                <p className="text-[15px] text-ink-2">
                  Ask held this answer back. {e.problems[0]} {e.by}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {e.answer.says.map((p) => (
                    <p key={p} className={`text-[15.5px] leading-relaxed ${e.answer.notCovered ? 'text-ink-2' : 'text-ink'}`}>
                      {p}
                    </p>
                  ))}
                  {e.answer.figure && (
                    <div role="img" aria-label={e.answer.figure.label}>
                      {e.answer.figure.node}
                    </div>
                  )}
                  {e.answer.units?.map((u) => (
                    <div key={`${u.label}-${u.ids[0]}`}>
                      {u.label && <p className="text-[14px] text-ink-2">{u.label}</p>}
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {u.ids.map((unit) => (
                          <UnitChip key={unit} id={unit} onOpen={onOpen} />
                        ))}
                      </div>
                    </div>
                  ))}
                  {e.answer.plan && plans && may !== 'answer' && <PlanView entry={e.key ?? `${e.id}-${i}`} plan={e.answer.plan} c={plans} onCommand={onCommand} />}
                  {e.answer.then && (
                    <div className="flex flex-wrap gap-2">
                      {e.answer.then.filter((t) => may !== 'answer' || !t.command).map((t) => (
                        <Act key={t.label} onClick={() => (t.command ? onCommand(t.command) : t.go ? onGo(t.go) : t.ask ? onAsk(t.ask) : undefined)}>
                          {t.label}
                        </Act>
                      ))}
                    </div>
                  )}
                  <p className="text-[13px] leading-snug text-ink-3">
                    {e.answer.notCovered ? 'Not covered here. No number was given because none is on file.' : `From ${e.from.join('; ')}. Checked: every number above is in them.`} {e.by}
                  </p>
                </div>
              )}
            </li>
          ))}
        </ol>
    </AskFrame>
  )
}
