import { CornerLeftUp, File, FileCheck, Folder } from 'lucide-react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react'

/**
 * Form controls every Stack Assay settings screen shares (a Stack's station, Platform): a slider for a number with a
 * natural range, a model selector fed by the roles and the price list, and a folder picker that stays inside one
 * root. Each is plain HTML underneath (a range input with a typed value beside it, a text box with a list, buttons),
 * so the keyboard and a screen reader work without anything added. Nothing here fetches or saves: the host hands
 * in the data and takes the value.
 */

const BOX = 'rounded border bg-bg px-2.5 py-1.5 text-[15px] text-ink focus:border-ink-3 focus:outline-none disabled:bg-surface-2 disabled:opacity-70'

/** What a low value, the default and a high value of a ranged number do, a short line each. */
export interface RangeGuide {
  low: string
  mid: string
  high: string
}

/** A whole number with thousands separated, or a decimal as it stands. Pure. */
export const rangeText = (n: number): string => (Number.isInteger(n) ? n.toLocaleString('en-US') : String(n))

/** Where a value sits on a track from min to max, 0 to 100. Pure. */
export const rangeAt = (v: number, min: number, max: number): number => (max > min ? Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100)) : 0)

/** Which of the three guide lines a value stands under: at the default, below it or above it. Pure. */
export const rangeZone = (v: number, def: number): keyof RangeGuide => (v === def ? 'mid' : v < def ? 'low' : 'high')

/**
 * A number with a natural range: a slider, the value typed beside it, the default marked on the track, and the three
 * lines of the guide with the one the value stands under in full ink. The typed box takes any number, so a value
 * past the slider's end that the setting still allows can be entered; the slider then rests at its end.
 */
export function RangeField({ id, value, onChange, min, max, step = 1, def, unit, guide, compact, invalid, disabled, describedBy }: { id?: string; /** The value as text, as the form holds it. */ value: string; onChange: (text: string) => void; min: number; max: number; step?: number; /** The default, marked on the track. */ def: number; /** "seconds", "tokens". */ unit?: string; guide: RangeGuide; /** Leave the three lines out: the form says them elsewhere, as a station's Settings does in its guide. */ compact?: boolean; invalid?: boolean; disabled?: boolean; describedBy?: string }) {
  const own = useId()
  const box = id ?? own
  const n = Number(value)
  const on = value.trim() !== '' && Number.isFinite(n)
  const zone = on ? rangeZone(n, def) : null
  const line = (z: keyof RangeGuide, label: string) => (
    <li className={zone === z ? 'text-ink' : 'text-ink-3'}>
      <span className="font-medium">{label}</span> {guide[z]}
    </li>
  )
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="relative min-w-[12rem] flex-1 pb-4">
          <input type="range" min={min} max={max} step={step} value={on ? Math.max(min, Math.min(max, n)) : def} disabled={disabled} aria-label="Move to set the value" aria-describedby={compact ? undefined : `${box}-guide`} onChange={(e) => onChange(e.target.value)} className="block w-full accent-[var(--color-accent)]" />
          {/* The default, as a tick under the track with its figure. */}
          <span aria-hidden className="pointer-events-none absolute top-[1.35rem] -translate-x-1/2 text-[12.5px] leading-none whitespace-nowrap text-ink-3" style={{ left: `${rangeAt(def, min, max)}%` }}>
            default {rangeText(def)}
          </span>
        </div>
        <span className="flex items-center gap-2">
          <input id={box} type="number" inputMode="decimal" step={step} value={value} disabled={disabled} aria-invalid={invalid} aria-describedby={describedBy} onChange={(e) => onChange(e.target.value)} className={`${BOX} w-28 tabular-nums ${invalid ? 'border-warn' : 'border-line'}`} />
          {unit && <span className="text-[14.5px] text-ink-2">{unit}</span>}
        </span>
      </div>
      {!compact && (
        <ul id={`${box}-guide`} className="mt-1.5 space-y-0.5 text-[14px] leading-snug">
          {line('low', 'Low.')}
          {line('mid', 'Default.')}
          {line('high', 'High.')}
        </ul>
      )}
    </div>
  )
}

/** One model a selector offers. */
export interface ModelOption {
  /** What the setting holds when this is chosen: a role's name, or a model id. */
  value: string
  /** Shown first: the role's name, or the model id. */
  name: string
  /** The group it is listed under: "Roles in this repo", "OpenRouter", "Anthropic API". */
  group: string
  /** A line beside the name: the model a role stands for, a sign-in's note. */
  detail?: string
  /** List price in US dollars a million tokens, in and out, where one is known. */
  inPerM?: number
  outPerM?: number
}

const rate = (n: number): string => `$${Number.isInteger(Math.round(n * 1e6) / 1e4) ? n.toFixed(2) : String(+n.toFixed(4))}`

/** A model's list price in a few words, or nothing when none is known. Pure. */
export const optionPrice = (o: Pick<ModelOption, 'inPerM' | 'outPerM'>): string => (o.inPerM === undefined || o.outPerM === undefined ? '' : `${rate(o.inPerM)} in, ${rate(o.outPerM)} out`)

/**
 * The options that match what was typed, in their listed order and capped, every word of the query found in the
 * name, the group or the detail. With nothing typed, the first of each group. Pure.
 */
export function matchOptions(options: ModelOption[], query: string, limit = 40): ModelOption[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) {
    // Nothing typed: a few of each group, so every group is seen before any one runs long.
    const seen = new Map<string, number>()
    return options.filter((o) => (seen.set(o.group, (seen.get(o.group) ?? 0) + 1), seen.get(o.group)! <= 6)).slice(0, limit)
  }
  return options.filter((o) => words.every((w) => `${o.name} ${o.group} ${o.detail ?? ''}`.toLowerCase().includes(w))).slice(0, limit)
}

/**
 * A model as a searchable selector: a text box that lists matching roles and models by provider, each with its list
 * price. Choosing one fills the box; an id that is not listed can still be typed, since a provider adds models faster
 * than any list. The list is a listbox the arrow keys move through, Enter chooses and Escape closes.
 */
export function ModelSelect({ id, value, onChange, options, placeholder = 'Type to search, or type a model id', disabled, invalid, describedBy, label }: { id?: string; value: string; onChange: (value: string) => void; options: ModelOption[]; placeholder?: string; disabled?: boolean; invalid?: boolean; describedBy?: string; /** The control's name for a screen reader, when no label element points at `id`. */ label?: string }) {
  const own = useId()
  const box = id ?? own
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0)
  // The whole list while the box holds a listed value untouched; what was typed narrows it.
  const [typed, setTyped] = useState(false)
  const shown = useMemo(() => matchOptions(options, typed ? value : ''), [options, value, typed])
  const wrap = useRef<HTMLDivElement>(null)
  const chosen = options.find((o) => o.value === value)
  useEffect(() => {
    if (!open) return
    const away = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', away)
    return () => document.removeEventListener('mousedown', away)
  }, [open])
  const pick = (o: ModelOption) => {
    onChange(o.value)
    setTyped(false)
    setOpen(false)
  }
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return setOpen(true)
      setAt((i) => (shown.length ? (i + (e.key === 'ArrowDown' ? 1 : shown.length - 1)) % shown.length : 0))
    } else if (e.key === 'Enter' && open && shown[at]) {
      e.preventDefault()
      pick(shown[at])
    } else if (e.key === 'Escape' && open) {
      e.preventDefault()
      setOpen(false)
    }
  }
  let group = ''
  return (
    <div ref={wrap} className="relative max-w-md">
      <input
        id={box}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={`${box}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && shown[at] ? `${box}-o${at}` : undefined}
        aria-label={label}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
        value={value}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value)
          setTyped(true)
          setAt(0)
          setOpen(true)
        }}
        onKeyDown={keys}
        className={`${BOX} w-full ${invalid ? 'border-warn' : 'border-line'}`}
      />
      {(chosen?.detail || (chosen && optionPrice(chosen))) && <p className="mt-1 text-[13.5px] text-ink-2">{[chosen.detail, chosen.group, optionPrice(chosen)].filter(Boolean).join(', ')}</p>}
      {open && !disabled && (
        <ul id={`${box}-list`} role="listbox" aria-label={label ?? 'Models'} className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-md border border-line bg-surface py-1 shadow-[0_4px_16px_rgba(22,24,27,0.08)]">
          {shown.length === 0 && <li className="px-3 py-2 text-[14.5px] text-ink-2">No listed model matches. What you typed is kept as the model id.</li>}
          {shown.map((o, i) => {
            const head = o.group !== group ? ((group = o.group), o.group) : null
            return (
              <li key={`${o.group}-${o.value}`} role="presentation">
                {head && (
                  <p role="presentation" className="px-3 pt-2 pb-1 text-[13px] font-semibold text-ink-3">
                    {head}
                  </p>
                )}
                <div
                  id={`${box}-o${i}`}
                  role="option"
                  aria-selected={i === at}
                  onMouseEnter={() => setAt(i)}
                  // mousedown, so the box does not lose focus before the choice lands.
                  onMouseDown={(e) => {
                    e.preventDefault()
                    pick(o)
                  }}
                  className={`flex cursor-pointer flex-wrap items-baseline justify-between gap-x-3 px-3 py-1.5 text-[14.5px] ${i === at ? 'bg-highlight text-ink' : 'text-ink'}`}
                >
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    {o.name}
                    {o.detail && <span className="ml-2 text-[13.5px] text-ink-2">{o.detail}</span>}
                  </span>
                  <span className="text-[13.5px] whitespace-nowrap text-ink-2 tabular-nums">{optionPrice(o)}</span>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/** One folder as a picker lists it. */
export interface FolderView {
  /** From the root, `/` between parts; empty for the root itself. */
  path: string
  /** The folder above, or null at the root. */
  parent: string | null
  folders: string[]
  files: string[]
}

/** Whether a file is one the setting reads: its name ends with one of the endings given. With no endings, none is marked. Pure. */
export const validFile = (name: string, endings: string[] = []): boolean => endings.some((e) => name.toLowerCase().endsWith(e.toLowerCase()))

/** A path from the root joined with a name under it. Pure. */
export const joinPath = (path: string, name: string): string => (path ? `${path}/${name}` : name)

/**
 * A folder picker that stays inside one root (a repo): the folders of the place in view as buttons to step into,
 * a way back up, the files there so the right folder can be told, and Choose for the folder in view. Each row has
 * its icon: a folder, a file the setting reads (`reads`, by its ending) and any other file, which is greyed.
 * `list` reads one folder; the host answers only for paths inside the root. With `files`, a file can be chosen too.
 */
export function FolderPicker({ root, start, list, onChoose, onClose, files = false, reads = [] }: { /** The root's name, as the picker's first crumb: the repo's folder. */ root: string; /** The folder to open on, from the root. */ start: string; list: (path: string) => Promise<FolderView>; onChoose: (path: string) => void; onClose: () => void; /** Let a file be chosen, not only a folder. */ files?: boolean; /** The endings of the files the setting reads in the folder it names: `.json`. Those are marked; the rest are greyed. */ reads?: string[] }) {
  const [view, setView] = useState<FolderView | null>(null)
  const [problem, setProblem] = useState('')
  const go = (path: string) =>
    list(path).then(
      (v) => {
        setView(v)
        setProblem('')
      },
      (e: Error) => setProblem(e.message),
    )
  // Open on the folder the setting names; when it is not there yet, on the root.
  useEffect(() => {
    list(start).then(setView, () => go(''))
  }, [])
  const here = view ? (view.path ? `${root}/${view.path}` : root) : root
  const row = 'flex w-full items-center gap-2 rounded px-2 py-1 text-left text-[14.5px] hover:bg-surface-2'
  return (
    <div role="group" aria-label="Choose a folder" className="mt-2 max-w-md rounded-md border border-line bg-surface p-3">
      <p className="text-[14px] text-ink-2">
        In <span className="font-mono text-[13.5px] text-ink [overflow-wrap:anywhere]">{here}</span>
      </p>
      {problem && (
        <p role="alert" className="mt-1 text-[14px] text-warn">
          {problem}
        </p>
      )}
      <ul className="mt-2 max-h-56 overflow-y-auto">
        {view?.parent !== null && view && (
          <li>
            <button type="button" onClick={() => void go(view.parent!)} aria-label={`Up to ${view.parent ? view.parent.split('/').pop() : root}`} className={`${row} text-ink-2`}>
              <CornerLeftUp aria-hidden size={16} strokeWidth={1.75} className="shrink-0 text-ink-3" />
              {view.parent ? view.parent.split('/').pop() : root}
            </button>
          </li>
        )}
        {view?.folders.map((f) => (
          <li key={f}>
            <button type="button" onClick={() => void go(joinPath(view.path, f))} className={`${row} font-medium text-ink`}>
              <Folder aria-hidden size={16} strokeWidth={1.75} className="shrink-0 text-accent" />
              {f}
            </button>
          </li>
        ))}
        {view?.files.map((f) => {
          const good = validFile(f, reads)
          const Icon = good ? FileCheck : File
          const inner = (
            <>
              <Icon aria-hidden size={16} strokeWidth={1.75} className={`shrink-0 ${good ? 'text-ai' : 'text-ink-3'}`} />
              {f}
              {good && <span className="sr-only">, a file this setting reads</span>}
            </>
          )
          return files ? (
            <li key={f}>
              <button type="button" onClick={() => onChoose(joinPath(view.path, f))} className={`${row} ${good ? 'text-ink' : 'text-ink-3'}`}>
                {inner}
              </button>
            </li>
          ) : (
            <li key={f} data-file={good ? 'reads' : 'other'} className={`flex items-center gap-2 px-2 py-1 text-[14.5px] ${good ? 'text-ink' : 'text-ink-3'}`}>
              {inner}
            </li>
          )
        })}
        {view && !view.folders.length && !view.files.length && <li className="px-2 py-1 text-[14.5px] text-ink-2">Nothing in this folder yet.</li>}
        {!view && !problem && <li className="px-2 py-1 text-[14.5px] text-ink-3">Reading.</li>}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" disabled={!view} onClick={() => view && onChoose(view.path || '.')} className="rounded bg-ink px-3 py-1.5 text-[15px] font-medium text-bg hover:opacity-85 disabled:opacity-40">
          Choose this folder
        </button>
        <button type="button" onClick={onClose} className="rounded border border-line bg-surface px-3 py-1.5 text-[15px] font-medium text-ink hover:bg-surface-2">
          Cancel
        </button>
      </div>
    </div>
  )
}

/**
 * A row of chips kept on one line: how many of the `count` chips marked `data-fits` fit beside the ones that always
 * show (marked `data-fixed`: All fields, a More select). Every chip is drawn once to be measured and its width is
 * kept; the number follows the row's width, and `dep` when a fixed chip comes or goes. Off, every chip shows and the
 * caller lets the row wrap. The caller draws the first `fit` chips and puts the rest under its More control.
 */
export function useChipsThatFit(on: boolean, count: number, dep?: unknown): { row: RefObject<HTMLDivElement | null>; fit: number } {
  const row = useRef<HTMLDivElement | null>(null)
  const widths = useRef<number[]>([])
  const [fit, setFit] = useState(count)
  const [round, setRound] = useState(0)
  // A new list of chips is drawn whole once, so each can be measured.
  useLayoutEffect(() => {
    widths.current = []
    setFit(count)
    setRound((r) => r + 1)
  }, [count])
  useLayoutEffect(() => {
    const el = row.current
    if (!on || !el) return
    const GAP = 8
    const measure = () => {
      el.querySelectorAll<HTMLElement>('[data-fits]').forEach((c, k) => (widths.current[k] = c.offsetWidth))
      let left = el.clientWidth - [...el.querySelectorAll<HTMLElement>('[data-fixed]')].reduce((n, c) => n + c.offsetWidth + GAP, 0)
      let n = 0
      for (const w of widths.current) {
        if (w + GAP > left) break
        left -= w + GAP
        n++
      }
      setFit(n)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [on, dep, round])
  return { row, fit }
}
