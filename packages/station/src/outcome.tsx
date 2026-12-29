import { Panel } from '@stackassay/lab-kit'
import { FileDown, PencilLine, Search, Target } from 'lucide-react'
import { useEffect, useId, useState, type ReactNode } from 'react'
import { Recorded } from './actions'
import { BriefBrowser } from './briefs'
import { Explain } from './explain'
import { Act, Part } from './shell'
import type { BarSlot, Basis, KitDefault, OutcomeChoice, OutcomePatch, OutcomeState } from './state'

/**
 * The outcome: what the repo is trying to get done, and what a person achieves on it today in quality, time and cost.
 * It is the bar a Stack's result is read against. The file (`.stackassay/outcome.json`) is shared by every Stack in
 * the repo, so this part is the same in every station, as Models and spend is.
 *
 * Every value says what it rests on: a page that bears it out, a judgement with its reason, or that you set it. A
 * slot with nothing behind it is empty and says why, and is never filled with a likely figure. A value you change
 * keeps the default it replaced, and one press puts it back. Changing the bar changes how the answers on file are
 * read. It starts no run and spends nothing.
 */

/** The address of this part in Settings. */
export const OUTCOME_HASH = 'outcome'

export const TIME_UNITS = { seconds: 1000, minutes: 60_000, hours: 3_600_000, days: 86_400_000 } as const
type TimeUnit = keyof typeof TIME_UNITS

/** What a value rests on, in a line. Pure. */
export function restsOn(basis: Basis | null | undefined, empty?: string): string {
  if (!basis) return empty ?? 'Empty.'
  if (basis.kind === 'yours') return `Set here on ${basis.at.slice(0, 10)}.`
  if (basis.kind === 'judged') return `Our judgement. ${basis.reason}`
  return basis.shows
}

/** The pages a sourced value cites, as links where they are addresses. */
function Sources({ basis }: { basis: Basis | null | undefined }) {
  if (basis?.kind !== 'sourced') return null
  return (
    <>
      {' '}
      {basis.sources.map((s, i) => (
        <span key={s.where}>
          {i > 0 && ', '}
          {/^https:\/\//.test(s.where) ? (
            <a href={s.where} target="_blank" rel="noreferrer" className="text-accent underline underline-offset-2 hover:text-ink">
              {s.title}
            </a>
          ) : (
            <span className="text-ink-2">{s.title}</span>
          )}
        </span>
      ))}
    </>
  )
}

/** A length of time as an amount and the largest unit that holds it whole, for the form. Pure. */
export function asAmount(ms: number | undefined): { amount: string; unit: TimeUnit } {
  if (!ms) return { amount: '', unit: 'hours' }
  for (const unit of ['days', 'hours', 'minutes', 'seconds'] as const) if (ms % TIME_UNITS[unit] === 0) return { amount: String(ms / TIME_UNITS[unit]), unit }
  return { amount: String(+(ms / 1000).toFixed(2)), unit: 'seconds' }
}

interface Draft {
  outcome: string
  unit: string
  check: string
  quality: string
  amount: string
  timeUnit: TimeUnit
  cost: string
}

const kit = (o: OutcomeState, key: string): KitDefault | undefined => o.work?.defaults.find((d) => d.key === key)

/** The form as the file stands. With no file, the unit starts from the default for this Stack's kind of work. Pure. */
export function draftOf(o: OutcomeState): Draft {
  const v = o.value
  const t = asAmount(v?.bar.latency.value?.atMostMs)
  const unit = kit(o, 'unit')?.value
  return {
    outcome: v?.outcome ?? '',
    unit: v?.unit ?? (v ? '' : typeof unit === 'string' ? unit.replace(/^one /, '') : ''),
    check: v?.check ?? '',
    quality: v?.bar.quality.value ? String(+(v.bar.quality.value.atLeast * 100).toFixed(1)) : '',
    amount: t.amount,
    timeUnit: t.unit,
    cost: v?.bar.cost.value?.usd ? String(v.bar.cost.value.usd.high) : '',
  }
}

/** The change the form holds, as the host takes it: only what differs from the file. Pure. */
export function outcomePatch(o: OutcomeState, d: Draft): OutcomePatch {
  const was = draftOf(o)
  const patch: OutcomePatch = {}
  if (d.outcome.trim() !== was.outcome || !o.value) patch.outcome = d.outcome.trim()
  // With no file yet the unit shown is a default, so it is written with the first save.
  if (d.unit.trim() !== (o.value ? was.unit : '')) patch.unit = d.unit.trim()
  if (d.check.trim() !== was.check) patch.check = d.check.trim()
  const bar: NonNullable<OutcomePatch['bar']> = {}
  if (d.quality.trim() !== was.quality && d.quality.trim()) bar.quality = { atLeast: Number(d.quality) / 100 }
  if ((d.amount.trim() !== was.amount || d.timeUnit !== was.timeUnit) && d.amount.trim()) bar.latency = { amount: Number(d.amount), unit: d.timeUnit }
  if (d.cost.trim() !== was.cost && d.cost.trim()) bar.cost = { usd: Number(d.cost) }
  if (Object.keys(bar).length) patch.bar = bar
  if (!o.value && !patch.outcome) return {}
  return patch
}

const SLOT_SAYS = {
  quality: { title: 'Quality', ask: 'Of a hundred units a person does, how many are right?' },
  latency: { title: 'Time', ask: 'How long does a person take on one unit?' },
  cost: { title: 'Cost', ask: 'What does one unit cost, done by a person?' },
} as const

/** One slot as it stands: its words, or that it is empty and why, then what it rests on. */
function Stands({ slot, crisp, children }: { slot: BarSlot<{ words?: string }> | undefined; /** In a form with a guide: an empty slot with no reason of its own says only that it is empty. */ crisp?: boolean; children?: ReactNode }) {
  return (
    <p className="mt-1 text-[14.5px] leading-snug text-ink-2">
      {slot?.value ? <span className="text-ink">On file: {slot.value.words ?? 'a figure'}. </span> : <span className="text-ink">Empty. </span>}
      {crisp && !slot?.value && !slot?.basis && !slot?.empty ? null : restsOn(slot?.basis, slot?.empty ?? 'Nobody has said what a person achieves on this today.')}
      <Sources basis={slot?.basis} />
      {children}
    </p>
  )
}

/** The outcome as it stands, to read: on Set up, and wherever a stage says what a result is held to. */
export function OutcomeStands({ outcome, onChange }: { outcome: OutcomeState; /** Opens the form. Without one the page is a recording. */ onChange?: () => void }) {
  const v = outcome.value
  const row = 'grid gap-x-6 gap-y-1 border-t border-line py-3 first:border-t-0 first:pt-0 md:grid-cols-[9rem_minmax(0,1fr)]'
  return (
    <Panel className="px-5 py-4" data-outcome-stands>
      {outcome.problem ? (
        <p className="text-[15.5px] text-warn" role="alert">
          {outcome.file} does not load. {outcome.problem}
        </p>
      ) : v ? (
        <>
          <p className="text-[17px] leading-snug text-ink">{v.outcome}</p>
          <p className="mt-1 text-[14.5px] text-ink-2">
            {v.unit ? `One unit is one ${v.unit}.` : 'No unit is named.'} {v.check ? `A finished unit is checked by ${v.check}.` : ''}
          </p>
          {v.from && (
            <p className="mt-1 text-[14.5px] text-ink-2" data-outcome-from>
              Started from the idea brief <span className="font-medium text-ink">{v.from.name}</span>.
            </p>
          )}
          <div className="mt-4">
            {(['quality', 'latency', 'cost'] as const).map((k) => (
              <div key={k} className={row}>
                <p className="text-[15px] font-semibold text-ink">{SLOT_SAYS[k].title}</p>
                <div className="[&>p]:mt-0">
                  <Stands slot={v.bar[k]} />
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <p className="text-[15.5px] leading-snug text-ink">
          No outcome is on file yet. The Stack runs without one, and then sets the model you run against the candidate and against no bar. With one, every result is also read against what a person achieves today.
        </p>
      )}
      {onChange && (
        <div className="mt-4">
          <Act icon={Target} onClick={onChange}>
            {v ? 'Change the outcome or its bar' : 'Say what you are trying to get done'}
          </Act>
        </div>
      )}
    </Panel>
  )
}

/**
 * The outcome in a line under the station's title, on every screen: what the repo works toward and the idea brief it
 * started from, or the way to start one. It opens Set up, where the outcome and the briefs are.
 */
/** Brings the briefs on Set up into view, once the stage has drawn. */
const toBriefs = () => setTimeout(() => document.querySelector('[data-outcome-first]')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)

export function OutcomeLine({ outcome }: { outcome: OutcomeState | undefined }) {
  if (!outcome || outcome.problem) return null
  const v = outcome.value
  return (
    <div className={`mt-2 flex min-w-0 gap-2 text-[15px] text-ink-2 ${v ? 'items-baseline' : 'items-center'}`} data-outcome-line>
      <Target aria-hidden="true" size={15} strokeWidth={1.75} className={`shrink-0 text-ink-3 ${v ? 'translate-y-[2px]' : ''}`} />
      {v ? (
        <span className="min-w-0">
          {v.from ? (
            <>
              Working toward the idea brief <span className="font-medium text-ink">{v.from.name}</span>.
            </>
          ) : (
            <>
              Working toward <span className="text-ink">{v.outcome}</span>
            </>
          )}{' '}
          <a href="#setup" onClick={toBriefs} className="whitespace-nowrap text-accent underline underline-offset-2 hover:text-ink">
            Change
          </a>
        </span>
      ) : (
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          No outcome on file yet.
          <a href="#setup" onClick={toBriefs} className="inline-flex items-center gap-1.5 rounded bg-ink px-3 py-1 text-[15px] font-medium text-bg hover:opacity-85">
            <FileDown aria-hidden="true" size={15} strokeWidth={1.75} />
            Start from an idea brief
          </a>
        </span>
      )}
    </div>
  )
}

/**
 * What the work is for, first on Set up: the outcome the repo works toward, and the idea briefs to start it from.
 * Stack Assay researches outcomes as idea briefs and its Stacks deliver them, and this is where the two meet: a brief
 * chosen here becomes the bar every result in the station is read against. With no outcome on file the briefs are
 * open; with one, they open on a press. A recording shows the outcome as it stands.
 */
export function OutcomeFirst({ title, outcome, outcomes, onChange }: { title: string; outcome: OutcomeState; /** The published outcomes and the write, from the host. */ outcomes?: { choices: () => Promise<OutcomeChoice[]>; /** Absent on a recording, which writes nothing. */ start?: (id: string, replace: boolean) => Promise<void>; /** Where a brief is read, by its id. */ href?: (id: string) => string }; /** Opens the form in Settings. */ onChange?: () => void }) {
  const v = outcome.value
  const [open, setOpen] = useState(false)
  const browsing = Boolean(outcomes) && !outcome.problem && (!v || open)
  return (
    <Part title={title} icon={Target}>
      <div className="scroll-mt-44 space-y-4" data-outcome-first>
        {(v || !outcomes || outcome.problem) && <OutcomeStands outcome={outcome} onChange={onChange} />}
        {outcomes && !outcome.problem && (
          <>
            {!v && <p className="max-w-3xl text-[16px] leading-snug text-ink">Stack Assay researches these business outcomes as idea briefs, and its Stacks deliver them. Building one? Start from its brief. Every result here is then read against that outcome, and a run’s cost sits beside what the work sells for today, where the brief carries a price.</p>}
            {v && (
              <div>
                <Act icon={FileDown} onClick={() => setOpen((x) => !x)}>
                  {open ? 'Close the idea briefs' : v.from ? 'Start from another idea brief' : 'Start from an idea brief'}
                </Act>
              </div>
            )}
            {browsing && <BriefBrowser choices={outcomes.choices} onFile={Boolean(v)} from={v?.from?.id} href={outcomes.href} start={outcomes.start && ((id) => outcomes.start!(id, Boolean(v)).then(() => setOpen(false)))} />}
            {!v && onChange && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <Act icon={PencilLine} onClick={onChange}>
                  Say it in your own words
                </Act>
                <span className="text-[14.5px] text-ink-2">The Stack also runs with no outcome, and then reads its results against no bar.</span>
              </div>
            )}
          </>
        )}
      </div>
    </Part>
  )
}

/** The choices a search leaves: every word typed is in the name, the outcome or the price. Pure. */
export function matching(list: OutcomeChoice[], typed: string): OutcomeChoice[] {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean)
  return words.length ? list.filter((c) => words.every((w) => `${c.name} ${c.outcome} ${c.price ?? ''}`.toLowerCase().includes(w))) : list
}

/**
 * Start the outcome file from a published one: the outcome files the Stack's release carries, one for each idea
 * brief Stack Assay has researched. The list is read from this machine. Choosing one writes it whole, with what
 * each value rests on, and every value can be changed after.
 */
export function OutcomeStart({ choices, onFile, start }: { choices: () => Promise<OutcomeChoice[]>; /** A file is already here. */ onFile: boolean; start: (id: string) => Promise<void> }) {
  const searchId = useId()
  const [list, setList] = useState<OutcomeChoice[] | null>(null)
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [picked, setPicked] = useState<string | null>(null)
  const [wrong, setWrong] = useState<string | null>(null)
  const show = () => {
    setOpen(true)
    if (!list) choices().then(setList, (e: Error) => setWrong(`The list could not be read. ${e.message}`))
  }
  const found = matching(list ?? [], typed)
  const one = list?.find((c) => c.id === picked)
  return (
    <div data-outcome-start>
      {!open ? (
        <Act icon={FileDown} onClick={show}>
          Choose an idea brief
        </Act>
      ) : (
        <div className="rounded border border-line bg-bg">
          <div className="flex items-center gap-2 border-b border-line px-3 py-2">
            <Search aria-hidden="true" size={15} strokeWidth={1.75} className="shrink-0 text-ink-3" />
            <label htmlFor={searchId} className="sr-only">
              Search the idea briefs
            </label>
            <input id={searchId} autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Search by work, buyer or price" className="w-full min-w-0 bg-transparent text-[15.5px] text-ink focus:outline-none" />
            <span className="shrink-0 text-[14px] text-ink-2">{list ? `${found.length} of ${list.length}` : ''}</span>
          </div>
          <ul className="max-h-72 overflow-y-auto" aria-label="Idea briefs with an outcome file">
            {found.map((c) => (
              <li key={c.id} className="border-b border-line last:border-b-0">
                <button type="button" aria-pressed={c.id === picked} onClick={() => (setPicked(c.id), setWrong(null))} className="block w-full px-3 py-2 text-left hover:bg-surface-2 aria-pressed:bg-highlight">
                  <span className="block text-[15.5px] font-semibold text-ink">{c.name}</span>
                  <span className="block text-[14.5px] leading-snug text-ink-2">{c.price ? `Sells for ${c.price}.` : 'No price is carried.'}</span>
                </button>
              </li>
            ))}
            {list && !found.length && <li className="px-3 py-3 text-[15px] text-ink-2">No idea brief in this release matches that.</li>}
            {!list && !wrong && <li className="px-3 py-3 text-[15px] text-ink-2">Reading the list.</li>}
          </ul>
          {one && (
            <div className="space-y-2 border-t border-line px-3 py-3">
              <p className="text-[15.5px] leading-snug text-ink">{one.outcome}</p>
              <p className="text-[14.5px] leading-snug text-ink-2">
                {one.unit ? `One unit is one ${one.unit}. ` : ''}
                {one.check ? `A finished unit is checked by ${one.check}. ` : ''}
                Quality and time come empty where no page states them, and each says so.
                {onFile ? ' This replaces the outcome on file here, with any value you set.' : ''}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Act primary onClick={() => start(one.id).then(() => (setOpen(false), setPicked(null), setTyped('')), (e: Error) => setWrong(`Not saved. ${e.message}`))}>
                  {onFile ? 'Replace with this brief’s outcome' : 'Start from this brief'}
                </Act>
                <Act onClick={() => (setOpen(false), setPicked(null))}>Close</Act>
              </div>
            </div>
          )}
          {!one && (
            <div className="border-t border-line px-3 py-2">
              <Act onClick={() => setOpen(false)}>Close</Act>
            </div>
          )}
        </div>
      )}
      {wrong && (
        <p className="mt-2 text-[15.5px] text-warn" role="alert">
          {wrong}
        </p>
      )}
    </div>
  )
}

export function OutcomeSettings({ outcome, save, choices }: { outcome: OutcomeState; /** Resolves when saved; rejects with what is wrong. Without one the page is a recording. */ save?: (patch: OutcomePatch) => Promise<void>; /** The published outcomes to start from, where the host carries them. */ choices?: () => Promise<OutcomeChoice[]> }) {
  const ids = { outcome: useId(), unit: useId(), check: useId(), quality: useId(), amount: useId(), timeUnit: useId(), cost: useId() }
  const [d, setD] = useState<Draft>(() => draftOf(outcome))
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null)
  // The file as it is read again after a save is what the form shows, unless a new change was begun meanwhile.
  const stamp = JSON.stringify(outcome.value)
  useEffect(() => {
    setD(draftOf(outcome))
  }, [stamp])
  const patch = outcomePatch(outcome, d)
  const changed = Object.keys(patch).length > 0
  const set = (to: Partial<Draft>) => (setD((x) => ({ ...x, ...to })), setSaid(null))
  const v = outcome.value
  const bar = v?.bar
  const send = (p: OutcomePatch, done: string) => save!(p).then(() => setSaid({ ok: true, text: done }), (e: Error) => setSaid({ ok: false, text: `Not saved. ${e.message}` }))
  const box = 'w-full min-w-0 rounded border border-line bg-bg px-2 py-1.5 text-[15.5px] text-ink focus:border-ink-3 focus:outline-none disabled:bg-surface-2'
  const num = 'w-28 rounded border border-line bg-bg px-2 py-1.5 font-mono text-[15px] text-ink focus:border-ink-3 focus:outline-none disabled:bg-surface-2'
  const row = 'grid items-start gap-x-6 gap-y-2 border-t border-line py-3.5 first:border-t-0 first:pt-0 @3xl:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]'
  const label = 'text-[15px] font-semibold text-ink'
  // What the guide says of every slot of the bar, after the slot's own words.
  const barSays = (
    <>
      <p>Every value says what it rests on: a page that bears it out, a judgement with its reason, or that you set it. A slot nobody has spoken for stays empty and is never filled with a likely figure.</p>
      <p>Changing the bar changes how the answers on file are read. It starts no run and spends nothing.</p>
    </>
  )
  const help = 'mt-0.5 text-[14.5px] leading-snug text-ink-2'
  const back = (k: 'quality' | 'latency' | 'cost') =>
    save && bar?.[k].was ? (
      <>
        {' '}
        <button type="button" onClick={() => send({ bar: { [k]: null } }, `Put back to the default in ${outcome.file}.`)} className="text-accent underline underline-offset-2 hover:text-ink">
          Put the default back
        </button>
      </>
    ) : null
  const timed = kit(outcome, 'latency.measured')
  const matters = kit(outcome, 'latency.matters')
  return (
    <Part title="The outcome and its bar" icon={Target} aside={<span className="font-mono text-[14px] text-ink-2">{outcome.file}</span>}>
      <Panel className="px-5 py-4">
        {outcome.problem && (
          <p className="mb-3 text-[15.5px] text-warn" role="alert">
            The file does not load. {outcome.problem}
          </p>
        )}
        {save && choices && (
          <Explain
            className={row}
            title="Start from an idea brief"
            more={
              <>
                <p>Each idea brief Stack Assay has researched comes with an outcome file: its outcome, the check it names and what the work sells for today, with the pages that price rests on.</p>
                <p>This release carries them, so choosing one calls nothing. Change any value after.</p>
              </>
            }
          >
            <div>
              <p className={label}>Start from an idea brief</p>
              <p className={help}>A researched outcome, its check and its price.</p>
            </div>
            <OutcomeStart choices={choices} onFile={Boolean(v)} start={(id) => save({ from: id, ...(v ? { replace: true } : {}) }).then(() => setSaid({ ok: true, text: `Written to ${outcome.file}. The answers on file are read against it now, and nothing was run.` }))} />
          </Explain>
        )}
        <Explain id={OUTCOME_HASH} className={`scroll-mt-48 ${row}`} title="What you are trying to get done" more={<p>One sentence, in your customer’s words. Every Stack in this repo reads its results against it. The Stack runs without one.</p>}>
          <div>
            <label htmlFor={ids.outcome} className={label}>
              What you are trying to get done
            </label>
            <p className={help}>One sentence, in your customer’s words.</p>
          </div>
          <textarea id={ids.outcome} rows={2} disabled={!save} value={d.outcome} onChange={(e) => set({ outcome: e.target.value })} placeholder="Every support email answered correctly within the hour." className={box} />
        </Explain>
        <Explain
          className={row}
          title="One unit of the work"
          more={
            <p>
              What is counted, timed and costed. {outcome.work ? `For ${outcome.work.name.toLowerCase()}, this Stack’s kind of work, it starts as ${String(kit(outcome, 'unit')?.value ?? 'one unit')}.` : ''}
              {timed?.value ? ` Time is measured on ${String(timed.value)}.` : ''}
            </p>
          }
        >
          <div>
            <label htmlFor={ids.unit} className={label}>
              One unit of the work
            </label>
            <p className={help}>What is counted, timed and costed.</p>
          </div>
          <div className="space-y-2">
            <input id={ids.unit} disabled={!save} value={d.unit} onChange={(e) => set({ unit: e.target.value })} placeholder="call" className={box} />
            <label htmlFor={ids.check} className="block text-[14.5px] text-ink-2">
              How a finished unit is checked
            </label>
            <input id={ids.check} disabled={!save} value={d.check} onChange={(e) => set({ check: e.target.value })} placeholder="the customer’s reply" className={box} />
          </div>
        </Explain>
        <Explain className={row} title="Quality: what a person achieves" more={barSays}>
          <div>
            <label htmlFor={ids.quality} className={label}>
              {SLOT_SAYS.quality.title}: what a person achieves
            </label>
            <p className={help}>{SLOT_SAYS.quality.ask}</p>
          </div>
          <div>
            <div className="flex items-center gap-2 text-[15.5px] text-ink">
              <input id={ids.quality} inputMode="decimal" disabled={!save} value={d.quality} onChange={(e) => set({ quality: e.target.value })} placeholder="95" className={num} />
              <span>in a hundred</span>
            </div>
            <Stands crisp slot={bar?.quality}>{back('quality')}</Stands>
          </div>
        </Explain>
        <Explain
          className={row}
          title="Time: what a person achieves"
          more={
            <>
              <p>A day is 24 hours.{matters?.value ? ` For this kind of work, time counts ${String(matters.value)}.` : ''}</p>
              {barSays}
            </>
          }
        >
          <div>
            <label htmlFor={ids.amount} className={label}>
              {SLOT_SAYS.latency.title}: what a person achieves
            </label>
            <p className={help}>{SLOT_SAYS.latency.ask}</p>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <input id={ids.amount} inputMode="decimal" disabled={!save} value={d.amount} onChange={(e) => set({ amount: e.target.value })} placeholder="4" className={num} />
              <label htmlFor={ids.timeUnit} className="sr-only">
                Unit of time
              </label>
              <select id={ids.timeUnit} disabled={!save} value={d.timeUnit} onChange={(e) => set({ timeUnit: e.target.value as TimeUnit })} className="rounded border border-line bg-bg px-2 py-1.5 text-[15.5px] text-ink focus:border-ink-3 focus:outline-none disabled:bg-surface-2">
                {Object.keys(TIME_UNITS).map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <Stands crisp slot={bar?.latency}>{back('latency')}</Stands>
          </div>
        </Explain>
        <Explain className={row} title="Cost: what a person achieves" more={barSays}>
          <div>
            <label htmlFor={ids.cost} className={label}>
              {SLOT_SAYS.cost.title}: what a person achieves
            </label>
            <p className={help}>{SLOT_SAYS.cost.ask}</p>
          </div>
          <div>
            <div className="flex items-center gap-2 text-[15.5px] text-ink">
              <span>$</span>
              <input id={ids.cost} inputMode="decimal" disabled={!save} value={d.cost} onChange={(e) => set({ cost: e.target.value })} placeholder="3.50" className={num} />
              <span>a {d.unit.trim() || 'unit'}</span>
            </div>
            <Stands crisp slot={bar?.cost}>{back('cost')}</Stands>
          </div>
        </Explain>
        <div className="space-y-2 border-t border-line pt-3.5" aria-live="polite">
          {save ? (
            <div className="flex flex-wrap items-center gap-2">
              <Act primary disabled={!changed} onClick={() => send(patch, `Saved to ${outcome.file}. The answers on file are read against it now, and nothing was run.`)}>
                Save
              </Act>
              {changed && <Act onClick={() => (setD(draftOf(outcome)), setSaid(null))}>Discard</Act>}
              {!v && !d.outcome.trim() && <span className="text-[14.5px] text-ink-2">Say what you are trying to get done first. The bar can wait.</span>}
            </div>
          ) : (
            <Recorded>In the station on your own machine, this is saved to {outcome.file}, and every result is then read against your bar.</Recorded>
          )}
          {said && (
            <p className={`text-[15.5px] ${said.ok ? 'text-ink' : 'text-warn'}`} role={said.ok ? undefined : 'alert'}>
              {said.text}
            </p>
          )}
        </div>
      </Panel>
    </Part>
  )
}
