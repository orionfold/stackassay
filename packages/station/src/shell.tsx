import { Check, ChevronDown, Compass, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

/**
 * The station's shell: the parts every Stack's station shares. A Stack supplies its stages, its tile and the steps of
 * its "why"; the journey bar, the tiles' marks, the stepper and the meters are the same everywhere. Built from the
 * design system's tokens and lab-kit's primitives; nothing here knows which Stack it is showing.
 */

export type Tone = 'ok' | 'no' | 'now' | 'none'

export interface Stage<K extends string = string> {
  id: K
  label: string
  icon: LucideIcon
  /** Where this stage stands, in a few words under its name. */
  word: string
  tone?: Tone
}

const TONE: Record<Tone, string> = { ok: 'text-ai', no: 'text-warn', now: 'text-accent font-medium', none: 'text-ink-3' }

/** The journey: the Stack's work in order, one stage on screen at a time. */
export function Journey<K extends string>({ label, stages, current, onGo, tools }: { label: string; stages: Stage<K>[]; current: K | null; onGo: (k: K) => void; tools?: ReactNode }) {
  return (
    <nav aria-label={label} className="flex flex-wrap items-stretch gap-1 rounded-md border border-line bg-surface p-1.5">
      <ol className="flex min-w-0 flex-1 basis-64 flex-wrap gap-1">
        {stages.map((s, i) => {
          const on = s.id === current
          return (
            <li key={s.id} className="min-w-[8.25rem] flex-1">
              <button
                type="button"
                aria-current={on ? 'step' : undefined}
                onClick={() => onGo(s.id)}
                className={`flex h-full w-full items-start gap-2 rounded px-2.5 py-2 text-left transition ${on ? 'bg-highlight' : 'hover:bg-surface-2'}`}
              >
                <span className="pt-0.5 font-mono text-[13px] font-semibold text-ink-3">{i + 1}</span>
                <s.icon aria-hidden="true" size={16} strokeWidth={1.75} className={`mt-1 shrink-0 ${on ? 'text-accent' : 'text-ink-3'}`} />
                <span className="min-w-0">
                  <span className={`block text-[16px] leading-snug font-semibold ${on ? 'text-ink' : 'text-ink-2'}`}>{s.label}</span>
                  <span className={`block text-[13.5px] leading-snug ${TONE[s.tone ?? 'none']}`}>{s.word}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      {/* The screens beside the journey are not steps, so a rule sets them apart from the numbered ones. */}
      {tools && <div className="flex flex-wrap items-center gap-1.5 border-l border-line py-1 pr-1.5 pl-3">{tools}</div>}
    </nav>
  )
}

/** A rail's name for a first look: a short title and one line on what it holds, close above the rail. */
export function RailHead({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
      <h2 className="text-[16px] font-semibold text-ink">{title}</h2>
      <p className="text-[14.5px] text-ink-2">{children}</p>
    </div>
  )
}

/** A stage's opening: its title and what happens in it. */
export function StageHead({ title, children, once }: { title: string; children: ReactNode; /** A name for this opening. With one, the words under the title are read once: open on a first visit, closed under "About this step" after it. */ once?: string }) {
  const [open, setOpen] = useState(true)
  useEffect(() => {
    if (!once) return
    const key = `station.read.${once}`
    try {
      if (localStorage.getItem(key)) setOpen(false)
      else localStorage.setItem(key, '1')
    } catch {
      // No storage: the words stay open.
    }
  }, [once])
  return (
    <header className="max-w-3xl">
      <h2 className="font-display text-[1.75rem] leading-[1.15] font-medium text-ink sm:text-[2.1rem]">{title}</h2>
      {once ? (
        <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="group mt-2" data-once={once}>
          <summary className={SUMMARY}>
            <ChevronDown aria-hidden="true" size={15} strokeWidth={1.75} className="transition group-open:rotate-180" />
            About this step
          </summary>
          <div className="mt-1.5 text-[16.5px] leading-relaxed text-ink-2">{children}</div>
        </details>
      ) : (
        <div className="mt-3 text-[17.5px] leading-relaxed text-ink-2">{children}</div>
      )}
    </header>
  )
}

const SUMMARY = 'inline-flex cursor-pointer list-none items-center gap-1.5 text-[14.5px] font-medium text-accent hover:text-ink [&::-webkit-details-marker]:hidden'

/** What a part's columns or marks mean, for whoever asks: closed until opened, so the part itself is read first. */
export function How({ children }: { children: ReactNode }) {
  return (
    <details className="group mb-3 max-w-3xl" data-how>
      <summary className={SUMMARY}>
        <ChevronDown aria-hidden="true" size={15} strokeWidth={1.75} className="transition group-open:rotate-180" />
        How to read this
      </summary>
      <p className="mt-1.5 text-[15.5px] leading-relaxed text-ink-2">{children}</p>
    </details>
  )
}

/** A part of a stage: a smaller title over its body. */
export function Part({ title, icon: Icon, aside, children }: { title: string; icon?: LucideIcon; aside?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h3 className="flex items-center gap-2 text-[18px] font-semibold text-ink">
          {Icon && <Icon aria-hidden="true" size={17} strokeWidth={1.75} className="shrink-0 text-ink-3" />}
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  )
}

/** A row inside a panel: a short name on the left, its content on the right. */
export function Row({ title, icon: Icon, note, children }: { title: string; icon?: LucideIcon; note?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-x-4 gap-y-2 border-t border-line py-4 first:border-t-0 first:pt-0 last:pb-0 md:grid-cols-[12rem_minmax(0,1fr)]">
      <div>
        <h3 className="flex items-center gap-2 text-[16px] font-semibold text-ink">
          {Icon && <Icon aria-hidden="true" size={16} strokeWidth={1.75} className="shrink-0 text-ink-3" />}
          {title}
        </h3>
        {note && <p className="mt-0.5 text-[13.5px] text-ink-3">{note}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

/** A verdict or a state as a word in its colour, after a small square. */
export function Status({ tone, children }: { tone: 'yes' | 'no'; children: ReactNode }) {
  return (
    <span className={`font-semibold ${tone === 'yes' ? 'text-ai' : 'text-warn'}`}>
      <span aria-hidden className="mr-1.5 inline-block size-2 bg-current" />
      {children}
    </span>
  )
}

/** One mark an attempt at a unit: filled when it passed, a ring when it failed, dashed when it has not run. */
export function Dots({ passed, of, pending }: { passed: number; of: number; pending?: boolean }) {
  return (
    <span className="flex gap-[3px]" aria-hidden>
      {Array.from({ length: of }, (_, i) => (
        <i key={i} className={`block size-[9px] rounded-full ${pending ? 'border-[1.5px] border-dashed border-ink-3' : i < passed ? 'bg-ai' : 'border-2 border-warn'}`} />
      ))}
    </span>
  )
}

/** What the marks mean, under a grid, in the Stack's words for a mark that passed and one that failed. */
export function DotsLegend({ passed, failed }: { passed: string; failed: string }) {
  const item = 'inline-flex items-center gap-2'
  return (
    <p className="flex flex-wrap gap-x-5 gap-y-1 text-[14.5px] text-ink-2">
      <span className={item}>
        <Dots passed={1} of={1} />
        {passed}
      </span>
      <span className={item}>
        <Dots passed={0} of={1} />
        {failed}
      </span>
      <span className={item}>
        <Dots passed={0} of={1} pending />
        not run yet
      </span>
    </p>
  )
}

/** One unit of the Stack's work on the grid (a call, a ticket, a task), with its marks. Opens that unit. */
export function Tile({ label, selected, onOpen, children }: { label: string; selected?: boolean; onOpen: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={selected}
      onClick={onOpen}
      className={`grid gap-1 rounded border px-1.5 py-[5px] transition ${selected ? 'border-accent bg-highlight ring-1 ring-accent' : 'border-line bg-surface hover:bg-surface-2'}`}
    >
      {children}
    </button>
  )
}

/** A unit's id as a button that opens it. */
export function UnitChip({ id, onOpen }: { id: string; onOpen: (id: string) => void }) {
  return (
    <button type="button" onClick={() => onOpen(id)} className="rounded border border-line bg-surface px-1.5 font-mono text-[13.5px] hover:border-accent hover:bg-highlight">
      {id}
    </button>
  )
}

/** A filter over the grid: a pill with its count. */
export function FilterPill({ icon: Icon, label, count, on, onClick }: { icon: LucideIcon; label: string; count: number; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[14.5px] transition ${on ? 'border-accent bg-highlight text-ink' : 'border-line bg-surface text-ink-2 hover:border-ink-3 hover:text-ink'}`}
    >
      <Icon aria-hidden="true" size={15} strokeWidth={1.75} className={on ? 'text-accent' : 'text-ink-3'} />
      {label}
      <span className="font-mono text-[13.5px]">{count}</span>
    </button>
  )
}

/** Progress toward a total, with the figure beside it. */
export function Meter({ label, value, max, text }: { label: string; value: number; max: number; text: string }) {
  const id = useId()
  return (
    <div className="grid items-center gap-x-4 gap-y-1 py-1.5 text-[15.5px] sm:grid-cols-[10rem_minmax(0,1fr)_12rem]">
      <span id={id}>{label}</span>
      <div role="progressbar" aria-labelledby={id} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)} aria-valuetext={text} className="h-1.5 overflow-hidden rounded-full bg-surface-2">
        <i className="block h-full bg-accent" style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} />
      </div>
      <span className="font-mono text-[14px] text-ink-2">{text}</span>
    </div>
  )
}

/** The primary action (dark) and the plain one, at the size the station uses. */
export function Act({ children, onClick, primary, disabled, icon: Icon }: { children: ReactNode; onClick?: () => void; primary?: boolean; disabled?: boolean; icon?: LucideIcon }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded px-3.5 py-1.5 text-[15.5px] font-medium transition disabled:cursor-default disabled:opacity-40 ${primary ? 'bg-ink text-bg hover:opacity-85' : 'border border-line bg-surface text-ink hover:bg-surface-2'}`}
    >
      {Icon && <Icon aria-hidden="true" size={16} strokeWidth={1.75} />}
      {children}
    </button>
  )
}

/** The foot of a stage: where to go next. */
export function NextBar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">{children}</div>
}

/** Text as it was written by whatever the Stack records, kept whole. */
export function Inset({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded bg-surface-2 px-3 py-2.5 ${className}`}>{children}</div>
}
export function Raw({ children }: { children: ReactNode }) {
  return <pre className="font-mono text-[14px] leading-normal [overflow-wrap:anywhere] whitespace-pre-wrap text-ink">{children}</pre>
}

export interface Step {
  title: string
  body: ReactNode
}

/**
 * The stepper that plays a "why": one failed unit, a step at a time. The list of steps is on the left, the current
 * step's body on the right; Back and Next and the left and right arrow keys move through it. `stacked` puts the list
 * above the body, for a stepper that sits in a column beside the grid it explains.
 */
export function Stepper({ label, steps, at, onAt, stacked }: { label: string; steps: Step[]; at: number; onAt: (i: number) => void; stacked?: boolean }) {
  const i = Math.min(at, steps.length - 1)
  const keys = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).matches('input, select, textarea')) return
    if (e.key === 'ArrowRight' && i < steps.length - 1) onAt(i + 1)
    if (e.key === 'ArrowLeft' && i > 0) onAt(i - 1)
  }
  return (
    <div role="group" aria-label={label} onKeyDown={keys} className={`grid rounded-md border border-line bg-surface ${stacked ? '' : 'md:grid-cols-[15rem_minmax(0,1fr)]'}`}>
      <ol className={`border-b border-line p-3 ${stacked ? 'flex flex-wrap gap-x-1' : 'md:border-r md:border-b-0'}`}>
        {steps.map((s, n) => (
          <li key={s.title}>
            <button
              type="button"
              aria-current={n === i ? 'step' : undefined}
              onClick={() => onAt(n)}
              className={`block rounded px-2.5 py-1.5 text-left text-[15.5px] transition ${stacked ? '' : 'w-full'} ${n === i ? 'bg-highlight font-semibold text-ink' : 'text-ink-2 hover:text-ink'}`}
            >
              {n + 1}. {s.title}
            </button>
          </li>
        ))}
      </ol>
      <div className="flex min-h-[22rem] min-w-0 flex-col gap-3 px-5 pt-4 pb-4" aria-live="polite">
        <h4 className="text-[18px] font-semibold text-ink">{steps[i].title}</h4>
        {steps[i].body}
        <div className="flex-1" />
        <div className="flex flex-wrap items-center gap-2">
          <Act disabled={i === 0} onClick={() => onAt(i - 1)}>
            Back
          </Act>
          <Act primary disabled={i === steps.length - 1} onClick={() => onAt(i + 1)}>
            Next
          </Act>
          <span className="text-[13.5px] text-ink-3">
            Step {i + 1} of {steps.length}. The arrow keys work too.
          </span>
        </div>
      </div>
    </div>
  )
}

/* What is run today and what it is set against, told apart at a glance */

/** A model's or a set-up's short name: what follows the provider in `provider/model`. Pure. */
export const shortName = (id: string): string => id.split('/').pop() || id

/**
 * One mark for each side of a comparison, the same on every part of a station: an open square for what runs today,
 * a filled one in the accent for what it is set against. The words beside it still say which is which.
 */
export function Mark({ side }: { side: 'now' | 'next' }) {
  return <span aria-hidden="true" data-mark={side} className={`inline-block size-2.5 shrink-0 ${side === 'now' ? 'border-[1.5px] border-ink-2' : 'bg-accent'}`} />
}

/** A side by its mark and short name, with the whole id on hover and for a screen reader. */
export function Named({ side, name, id }: { side: 'now' | 'next'; name: string; id?: string }) {
  const short = shortName(name)
  const whole = id ?? name
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 align-baseline" title={whole !== short ? whole : undefined}>
      <Mark side={side} />
      <span className="sr-only">{side === 'now' ? 'Run today: ' : 'Set against it: '}</span>
      <span className="font-mono text-[0.94em] [overflow-wrap:anywhere]">{short}</span>
    </span>
  )
}

/* A rich dropdown: one setting with a few named stops, each with an icon and a line on what it does */

export interface Stop<T extends string> {
  value: T
  label: string
  says: string
  icon: LucideIcon
}

export function Choose<T extends string>({ label, icon: Icon, stops, value, shown = value, disabled, onChange, side = 'right' }: { label: string; icon: LucideIcon; stops: Stop<T>[]; value: T; /** The edge of the button the menu lines up with. */ side?: 'left' | 'right'; /** What holds now, when something else narrows this setting. */ shown?: T; disabled?: boolean; onChange: (v: T) => void }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    const away = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', away)
    wrap.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus()
    return () => document.removeEventListener('mousedown', away)
  }, [open])
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      setOpen(false)
      button.current?.focus()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const items = [...(wrap.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])]
      const at = items.indexOf(document.activeElement as HTMLElement)
      items[(at + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus()
    }
  }
  const now = stops.find((x) => x.value === shown) ?? stops[0]
  return (
    <div ref={wrap} className="relative max-w-full" data-choose>
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        disabled={disabled}
        onClick={() => setOpen((x) => !x)}
        className="inline-flex max-w-full items-center gap-2 rounded border border-line bg-surface px-3 py-1.5 text-left text-[15px] text-ink transition hover:bg-surface-2 disabled:cursor-default disabled:opacity-60 disabled:hover:bg-surface"
      >
        <Icon aria-hidden="true" size={15} strokeWidth={1.75} className="shrink-0 text-ink-3" />
        <span className="shrink-0 text-ink-2">{label}</span>
        <span className="min-w-0 font-semibold [overflow-wrap:anywhere]">{now.label}</span>
        <ChevronDown aria-hidden="true" size={15} strokeWidth={1.75} className="shrink-0 text-ink-3" />
      </button>
      {open && (
        <div id={id} role="menu" aria-label={label} onKeyDown={keys} className={`absolute ${side === 'left' ? 'left-0' : 'right-0'} z-[45] mt-1 w-[21rem] max-w-[calc(100vw-2rem)] rounded-md border border-line bg-surface p-1 shadow-[0_4px_16px_rgba(22,24,27,0.08)]`}>
          {stops.map((x) => {
            const on = x.value === value
            return (
              <button
                key={x.value}
                type="button"
                role="menuitemradio"
                aria-checked={on}
                onClick={() => {
                  onChange(x.value)
                  setOpen(false)
                  button.current?.focus()
                }}
                className={`flex w-full items-start gap-2.5 rounded px-2.5 py-2 text-left ${on ? 'bg-highlight' : 'hover:bg-surface-2'}`}
              >
                <x.icon aria-hidden="true" size={16} strokeWidth={1.75} className={`mt-0.5 shrink-0 ${on ? 'text-accent' : 'text-ink-3'}`} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold [overflow-wrap:anywhere] text-ink">{x.label}</span>
                  <span className="block text-[13.5px] leading-snug text-ink-2">{x.says}</span>
                </span>
                {on && <Check aria-hidden="true" size={15} strokeWidth={2} className="mt-0.5 shrink-0 text-accent" />}
              </button>
            )
          })}
          {shown !== value && <p className="mt-1 border-t border-line px-2.5 pt-2 pb-1 text-[13.5px] leading-snug text-ink-2">Held at {now.label} for now. {now.says}</p>}
        </div>
      )}
    </div>
  )
}

/* The choices at the end of a stage, as cards to pick from */

/** A row of choices. It sits in a stage, so it counts columns by the room the stage has. */
export function Cards({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 @2xl:grid-cols-2 @6xl:grid-cols-4">{children}</div>
}

/**
 * One choice: what it is, one or two lines on what it does, what it costs to try, and its button. `lead` marks the
 * one the Stack's own standing points to, in words, and the caller gives that card the page's primary button.
 */
export function Card({ title, icon: Icon, lead, cost, children, actions }: { title: string; icon: LucideIcon; lead?: boolean; /** What trying it costs, in a few words. */ cost?: string; children: ReactNode; actions: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col rounded-md border border-line bg-surface px-4 py-3.5" data-card={lead ? 'lead' : undefined}>
      <h4 className="flex items-center gap-2 text-[16px] font-semibold text-ink">
        <Icon aria-hidden="true" size={16} strokeWidth={1.75} className={`shrink-0 ${lead ? 'text-accent' : 'text-ink-3'}`} />
        {title}
        {lead && <span className="ml-auto text-[13.5px] font-medium text-accent">Next</span>}
      </h4>
      <div className="mt-1.5 space-y-1.5 text-[14.5px] leading-snug text-ink-2">{children}</div>
      <div className="mt-auto pt-3">
        {cost && <p className="mb-2 text-[13.5px] text-ink-3">{cost}</p>}
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      </div>
    </div>
  )
}

/* What every Stack's station says the same way: where the work stands, and the answer a stage is for */

/**
 * Where the work stands, as `status` reports it, in one strip: the reason in a sentence, what waits on a person, the
 * one next command as its line, and the buttons beside it. A Stack hands in its own words and buttons.
 */
export function NextStep({ title, step, why, waits, also, line, children }: { title: string; /** The step `status` names, with the command that reports it. */ step: ReactNode; why: string; waits: string[]; /** Something else the Stack reports, such as a config that does not read. */ also?: string | null; /** The next command as typed. */ line?: string | null; children?: ReactNode }) {
  return (
    <section className="rounded-md border border-line bg-surface px-4 py-3" data-next-step>
      <div className="flex flex-wrap items-start gap-x-5 gap-y-3">
        <Compass aria-hidden="true" size={17} strokeWidth={1.75} className="mt-1 shrink-0 text-accent" />
        <div className="min-w-0 flex-1 basis-96 space-y-1.5">
          <h3 className="text-[15px] font-semibold text-ink">
            {title} <span className="ml-1.5 font-normal text-ink-2">{step}</span>
          </h3>
          <p className="max-w-3xl text-[15.5px] leading-relaxed text-ink [overflow-wrap:anywhere]">{why}</p>
          {waits.length > 0 && (
            <ul className="list-disc space-y-0.5 pl-5 text-[15px] text-ink-2 marker:text-ink-3">
              {waits.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
          {also && (
            <p className="max-w-3xl text-[15px] text-ink-2 [overflow-wrap:anywhere]">
              <span className="font-semibold text-ink">The Stack also reports this.</span> {also}
            </p>
          )}
          {line && <p className="font-mono text-[13.5px] [overflow-wrap:anywhere] text-ink-3">{`$ ${line}`}</p>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </section>
  )
}

/**
 * The answer a stage is for, as the first cell of its row: the word in its colour, what stands behind it, and the one
 * thing to do next. A short word is set large; a longer one, such as a sentence naming a winner, a size down.
 */
export function Answer({ tone, word, children, actions, mark }: { tone: 'yes' | 'no'; word: string; children?: ReactNode; /** The next step's button. */ actions?: ReactNode; /** Named in the markup, for a test or a style. */ mark?: string }) {
  return (
    <div className="flex min-w-0 flex-col rounded-md border border-line bg-surface px-5 py-4" data-answer={mark ?? tone}>
      <h2 className={`flex items-start gap-2.5 font-display font-medium ${word.length > 12 ? 'text-[1.5rem] leading-tight' : 'text-[2.1rem] leading-none'} ${tone === 'no' ? 'text-warn' : 'text-ai'}`}>
        <span aria-hidden="true" className={`inline-block shrink-0 bg-current ${word.length > 12 ? 'mt-[0.4em] size-3' : 'mt-[0.28em] size-3.5'}`} />
        {word}
      </h2>
      {children}
      {actions && <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">{actions}</div>}
    </div>
  )
}
