import { ChevronDown, Compass, Maximize2, MessageCircleQuestion, Minimize2, X } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'

/**
 * Ask and Guide, the one floating layer every Stack Assay product carries (Assay Platform, and every Stack's
 * station): a pill split into Ask and the Guide's line, a card with the next step, and a panel with an Ask tab and a
 * Guide tab, a control to make it smaller and one to close it. `?` opens or closes the panel and Esc makes it
 * smaller. It is a white surface with the line border and one subtle neutral shadow, the only overlay that floats.
 * The person's chosen size is kept in their browser and wins over opening by itself.
 *
 * Nothing here fetches or knows a product: the host hands in what Ask shows, the Guide's journey and items, and what
 * a button does. Platform fills it from its server; a station fills it from its Stack's own state document.
 */

export type AssistMode = 'pill' | 'card' | 'panel'
export type AssistTab = 'ask' | 'guide'

const FLOAT = 'border border-line bg-surface shadow-[0_4px_16px_rgba(22,24,27,0.08)]'
// Glass, for the card and the pill, which sit over the page: the page shows through, blurred, under a mostly white
// surface with a lit top edge. The open panel stays solid, since it holds long text and stands beside the page. An
// exception to T11 (no backdrop blur): Apple liquid glass design, DESIGN.md, founder 2026-12-09. Each carries
// data-tell-ok="T11" so the audit passes it.
/** How long a card that opened by itself stays, and how long its fade takes. */
export const CARD_STAYS_MS = 6000
const CARD_FADE_MS = 500

const GLASS = 'border border-line/60 bg-surface/50 backdrop-blur-md backdrop-saturate-150 shadow-[0_8px_28px_rgba(22,24,27,0.12),inset_0_1px_0_rgba(255,255,255,0.8)]'
const ICON = 'rounded p-1 text-ink-3 hover:bg-surface-2 hover:text-ink'
const DARK = 'rounded bg-ink px-3 py-1.5 text-[15px] font-medium text-bg hover:opacity-85'
const LINK = 'text-accent underline underline-offset-2 hover:text-ink'

const readMode = (key: string): AssistMode | null => {
  try {
    const v = localStorage.getItem(key)
    return v === 'pill' || v === 'card' || v === 'panel' ? v : null
  } catch {
    return null
  }
}
const keepMode = (key: string, m: AssistMode) => {
  try {
    localStorage.setItem(key, m)
  } catch {
    // A browser that keeps nothing: the layer still works for this visit.
  }
}

/** What a Guide button does: go to an address, or do something on this page. */
export type GuideAction = { label: string; href: string; onClick?: undefined } | { label: string; onClick: () => void; href?: undefined }

/** One thing the Guide puts to the person: what it is, why, what it costs or changes, and the button that does it. */
export interface GuideEntry {
  id: string
  /** `blocking` stops the next step and cannot be hidden; `next` is the step to take; `stale` is work that is out of date. */
  kind: 'blocking' | 'next' | 'stale' | string
  title: string
  reason: string
  /** What doing it costs or changes: "Free and offline." */
  effect?: string
  action?: GuideAction
}

/** One step of the journey: done, or still to do, with where it is done. */
export interface JourneyStep {
  id: string
  title: string
  done: boolean
  href?: string
  onClick?: () => void
}

/** How many things wait, as the pill says it: "2 to fix", "1 next", "All set". Pure. */
export function waitingWords(items: Pick<GuideEntry, 'kind'>[]): string {
  const fix = items.filter((x) => x.kind === 'blocking').length
  if (fix) return `${fix} to fix`
  return items.length ? `${items.length} next` : 'All set'
}

/** One Guide item: its title, why, what it costs, its dark button, and a control to hide it unless it blocks. */
export function GuideItem({ item, onHide }: { item: GuideEntry; onHide?: () => void }) {
  return (
    <div data-guide-item={item.kind}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[16px] font-medium text-ink">{item.title}</p>
        {onHide && item.kind !== 'blocking' && (
          <button type="button" onClick={onHide} className={ICON} aria-label={`Hide: ${item.title}`}>
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>
      <p className="mt-1 text-[15px] leading-snug text-ink-2">{item.reason}</p>
      {item.effect && <p className="mt-1 text-[14.5px] text-ink-3">{item.effect}</p>}
      {item.action &&
        (item.action.href !== undefined ? (
          <a href={item.action.href} className={`${DARK} mt-3 inline-block`}>
            {item.action.label}
          </a>
        ) : (
          <button type="button" onClick={item.action.onClick} className={`${DARK} mt-3`}>
            {item.action.label}
          </button>
        ))}
    </div>
  )
}

/**
 * One section of the Guide: its title is a control that opens and shuts it. `shut` is what the host asks for, as when
 * the Guide is speaking of the form field in view and the rest should stand back; the person's own press wins until
 * the host's wish changes. `count` is said beside the title while it is shut.
 */
export function GuideSection({ title, shut = false, count, children }: { title: string; shut?: boolean; count?: string; children: ReactNode }) {
  const id = useId()
  const [open, setOpen] = useState(!shut)
  useEffect(() => setOpen(!shut), [shut])
  return (
    <section aria-labelledby={id} data-guide-section={open ? 'open' : 'shut'}>
      <h3 className="text-[15px] font-semibold text-ink">
        <button type="button" id={id} aria-expanded={open} aria-controls={`${id}-body`} onClick={() => setOpen((x) => !x)} className="-mx-1.5 flex w-[calc(100%+0.75rem)] items-center gap-2 rounded px-1.5 py-0.5 text-left hover:bg-surface-2">
          <span className="min-w-0 flex-1">{title}</span>
          {!open && count && <span className="text-[13.5px] font-normal text-ink-3">{count}</span>}
          <ChevronDown className={`size-4 shrink-0 text-ink-3 ${open ? 'rotate-180' : ''}`} aria-hidden />
        </button>
      </h3>
      <div id={`${id}-body`} hidden={!open} className="mt-2">
        {children}
      </div>
    </section>
  )
}

/** The journey: "Your journey: 2 of 6", each step with Done or a way to it. */
export function GuideJourney({ steps, title = 'Your journey', shut }: { steps: JourneyStep[]; title?: string; /** Drawn shut, its title still saying how far along. */ shut?: boolean }) {
  const done = steps.filter((s) => s.done).length
  return (
    <GuideSection title={`${title}: ${done} of ${steps.length}`} shut={shut}>
      <ol className="space-y-1.5">
        {steps.map((s, i) => (
          <li key={s.id} className="flex items-baseline gap-2 text-[15px]">
            <span className="w-4 shrink-0 text-ink-3">{i + 1}</span>
            {s.href !== undefined ? (
              <a href={s.href} className={s.done ? 'text-ink-2 hover:text-ink' : LINK}>
                {s.title}
              </a>
            ) : s.onClick ? (
              <button type="button" onClick={s.onClick} className={`text-left ${s.done ? 'text-ink-2 hover:text-ink' : LINK}`}>
                {s.title}
              </button>
            ) : (
              <span className={s.done ? 'text-ink-2' : 'text-ink'}>{s.title}</span>
            )}
            {s.done && <span className="text-[13.5px] font-medium text-accent">Done</span>}
          </li>
        ))}
      </ol>
    </GuideSection>
  )
}

/** A titled list of Guide items, or a line when it holds none. */
export function GuideList({ title, items, empty, onHide, shut }: { title: string; items: GuideEntry[]; empty?: string; onHide?: (id: string) => void; /** Drawn shut, with how many it holds beside its title. */ shut?: boolean }) {
  if (!items.length && !empty) return null
  return (
    <GuideSection title={title} shut={shut} count={items.length ? String(items.length) : undefined}>
      {items.length ? (
        <ul className="space-y-5">
          {items.map((x) => (
            <li key={x.id}>
              <GuideItem item={x} onHide={onHide && (() => onHide(x.id))} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[15px] text-ink-2">{empty}</p>
      )}
    </GuideSection>
  )
}

/** Opens the layer's panel on Ask with the question box focused, from anywhere on the page (a button, a link). */
export const OPEN_ASSIST_ASK = 'assay-guide-ask'
export const openAssistAsk = () => window.dispatchEvent(new Event(OPEN_ASSIST_ASK))

/**
 * The floating layer. `ask` and `guide` are the two tabs' bodies; `card` is what the small card shows (the next
 * step), and `pill` the Guide's line in the pill. `opens` asks for the card by itself on a first visit or when
 * something new waits; the person's kept choice of the panel is left alone.
 */
export function Assist({
  storageKey,
  ask,
  guide,
  card,
  cardLabel = 'Next for you',
  cardName = 'Guide',
  pill,
  busy,
  opens = false,
  start = 'pill',
  startTab = 'guide',
  lifted = false,
  askLabel = 'Ask about this page',
  askFocus = '#ask-q',
  onShown,
  onMode,
  footer = 'Press ? to open or close this panel, Esc to make it smaller.',
  peek,
}: {
  /** Where the chosen size is kept in this browser, so two products on one address do not share it. */
  storageKey: string
  ask: ReactNode
  guide: ReactNode
  /** The card's body: the next step. With none, the card says all is set. */
  card?: ReactNode
  cardLabel?: string
  /** The card's name for a screen reader. */
  cardName?: string
  /** The Guide's words in the pill: "2 to fix". */
  pill: string
  /** What Ask is doing while shut, in a few words: "a plan is running". */
  busy?: string
  opens?: boolean
  /** The size it is first drawn at, before the person's kept choice is read. */
  start?: AssistMode
  startTab?: AssistTab
  /** Sit above another pill in the same corner. */
  lifted?: boolean
  askLabel?: string
  /** The question box, as a selector inside the panel, focused when Ask is opened. */
  askFocus?: string
  /** Called once, the first time the layer is shown larger than the pill. */
  onShown?: () => void
  /** Called with the size the layer is drawn at, so a page can make room beside the open panel. */
  onMode?: (mode: AssistMode) => void
  footer?: string
  /**
   * A card shown over the pill whatever size was chosen, in place of the next step: help for the form field in focus.
   * While there is one, the pill's Guide half says `pill` ("See help") and opens or shuts this card, so a card the
   * person shut (`shut`, kept by the host) comes back on a press through `onOpen`, in place of the next step.
   */
  peek?: { label: string; name: string; body: ReactNode; onClose: () => void; pill?: string; shut?: boolean; onOpen?: () => void } | null
}) {
  const [mode, setMode] = useState<AssistMode>(start)
  const [tab, setTab] = useState<AssistTab>(startTab)
  const [focusAsk, setFocusAsk] = useState(false)
  const shown = useRef(false)
  // A card that opened by itself is a notice, like a toast: it stays a few seconds, fades and leaves the pill, which
  // still says what waits. Pointing at it or focusing in it holds it; a card the person opened stays until they close it.
  const auto = useRef(false)
  const [held, setHeld] = useState(false)
  const [fading, setFading] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const ids = useId()

  // The kept choice is read after the first paint (a server render has no browser). The card opens by itself only
  // when the host asks and the person has not chosen the panel.
  useEffect(() => {
    const kept = readMode(storageKey)
    const byItself = Boolean(opens) && kept !== 'panel'
    auto.current = byItself
    setMode(byItself ? 'card' : (kept ?? start))
  }, [storageKey, opens])

  const choose = useCallback(
    (m: AssistMode) => {
      auto.current = false
      setFading(false)
      setMode(m)
      keepMode(storageKey, m)
    },
    [storageKey],
  )

  // A button or a #ask link elsewhere on the page opens the panel on Ask, with the box focused.
  useEffect(() => {
    const open = () => {
      setFocusAsk(true)
      setTab('ask')
      choose('panel')
    }
    if (location.hash === '#ask') open()
    window.addEventListener(OPEN_ASSIST_ASK, open)
    return () => window.removeEventListener(OPEN_ASSIST_ASK, open)
  }, [choose])

  // ? opens or closes the panel (not while typing); Esc makes it smaller.
  useEffect(() => {
    const on = (e: globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
        setTab('guide')
        choose(mode === 'panel' ? 'card' : 'panel')
      } else if (e.key === 'Escape' && mode === 'panel') choose('card')
    }
    document.addEventListener('keydown', on)
    return () => document.removeEventListener('keydown', on)
  }, [mode, choose])

  useEffect(() => {
    onMode?.(mode)
  }, [mode])

  useEffect(() => {
    if (mode !== 'card' || peek || !auto.current || held) return setFading(false)
    let leave: ReturnType<typeof setTimeout> | undefined
    const fade = setTimeout(() => {
      setFading(true)
      leave = setTimeout(() => {
        auto.current = false
        setFading(false)
        setMode('pill')
      }, CARD_FADE_MS)
    }, CARD_STAYS_MS)
    return () => {
      clearTimeout(fade)
      clearTimeout(leave)
    }
  }, [mode, Boolean(peek), held, cardLabel, cardName])

  useEffect(() => {
    if (mode !== 'pill' && !shown.current) {
      shown.current = true
      onShown?.()
    }
    if (mode === 'panel') panel.current?.querySelector<HTMLElement>(focusAsk && tab === 'ask' ? askFocus : '[role=tab][aria-selected=true]')?.focus()
    if (mode !== 'panel') setFocusAsk(false)
  }, [mode, focusAsk, tab])

  const openAsk = () => {
    setFocusAsk(true)
    setTab('ask')
    choose('panel')
  }
  const openGuide = () => {
    setTab('guide')
    choose('panel')
  }
  const TAB = (on: boolean) => `rounded px-2.5 py-1 font-display text-[1.25rem] font-medium ${on ? 'text-ink' : 'text-ink-3 hover:text-ink'}`

  if (mode === 'panel')
    return (
      <div ref={panel} role="dialog" aria-modal="false" aria-labelledby={`${ids}-title`} data-assist="panel" className={`fixed inset-y-3 right-3 z-40 flex w-[min(480px,calc(100vw-1.5rem))] flex-col rounded-md ${FLOAT}`}>
        <div className="flex items-center justify-between border-b border-line px-3 py-2">
          <h2 id={`${ids}-title`} className="sr-only">
            Ask and Guide
          </h2>
          <div role="tablist" aria-label="Ask or Guide" className="flex gap-1">
            <button type="button" role="tab" id={`${ids}-tab-ask`} aria-selected={tab === 'ask'} aria-controls={`${ids}-pane-ask`} onClick={() => setTab('ask')} className={TAB(tab === 'ask')}>
              Ask
            </button>
            <button type="button" role="tab" id={`${ids}-tab-guide`} aria-selected={tab === 'guide'} aria-controls={`${ids}-pane-guide`} onClick={() => setTab('guide')} className={TAB(tab === 'guide')}>
              Guide
            </button>
          </div>
          <div className="flex gap-1">
            <button type="button" onClick={() => choose('card')} className={ICON} aria-label="Make the Guide smaller">
              <Minimize2 className="size-4" aria-hidden />
            </button>
            <button type="button" onClick={() => choose('pill')} className={ICON} aria-label="Close the Guide">
              <X className="size-4" aria-hidden />
            </button>
          </div>
        </div>
        {tab === 'ask' && (
          <div role="tabpanel" id={`${ids}-pane-ask`} aria-labelledby={`${ids}-tab-ask`} className="flex min-h-0 flex-1 flex-col">
            {ask}
          </div>
        )}
        <div role="tabpanel" id={`${ids}-pane-guide`} aria-labelledby={`${ids}-tab-guide`} hidden={tab !== 'guide'} className="flex-1 space-y-7 overflow-y-auto px-5 py-5">
          {guide}
          {footer && <p className="text-[14px] text-ink-3">{footer}</p>}
        </div>
      </div>
    )

  return (
    <div data-guide-pill data-assist={mode} className={`fixed right-4 ${lifted ? 'bottom-[4.25rem] sm:bottom-[4.75rem]' : 'bottom-4 sm:bottom-6'} z-40 flex flex-col items-end gap-2 sm:right-6`}>
      {(peek ? !peek.shut : mode === 'card') && (
        <section aria-label={peek ? peek.name : cardName} data-tell-ok="T11" data-fading={fading || undefined} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocusCapture={() => setHeld(true)} onBlurCapture={() => setHeld(false)} className={`w-[min(360px,calc(100vw-2rem))] rounded-md p-4 transition-[opacity,translate] duration-500 ease-out motion-reduce:transition-none ${fading ? 'translate-y-2 opacity-0' : 'opacity-100'} ${GLASS}`}>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[14px] text-ink-3">{peek ? peek.label : cardLabel}</p>
            <div className="flex gap-1">
              {!peek && (
                <button type="button" onClick={openGuide} className={ICON} aria-label="Open the full Guide">
                  <Maximize2 className="size-4" aria-hidden />
                </button>
              )}
              <button type="button" onClick={() => (peek ? peek.onClose() : choose('pill'))} className={ICON} aria-label={peek ? `Hide ${peek.name.toLowerCase()}` : 'Close the Guide'}>
                <X className="size-4" aria-hidden />
              </button>
            </div>
          </div>
          {peek ? peek.body : (card ?? <p className="text-[15px] text-ink-2">All set. Nothing waits on you here.</p>)}
        </section>
      )}
      <div data-tell-ok="T11" className={`flex items-stretch overflow-hidden rounded-full text-[15px] font-medium text-ink ${GLASS}`}>
        <button type="button" onClick={openAsk} aria-label={askLabel} className="flex items-center gap-2 py-2 pr-3 pl-3.5 hover:bg-surface-2">
          <MessageCircleQuestion className="size-4 text-accent" aria-hidden />
          Ask
          {busy && <span className="text-[13.5px] font-normal text-ink-2">{busy}</span>}
        </button>
        <span className="my-2 w-px bg-line" aria-hidden />
        <button type="button" onClick={() => (peek ? (peek.shut ? peek.onOpen?.() : peek.onClose()) : choose(mode === 'pill' ? 'card' : 'pill'))} aria-expanded={peek ? !peek.shut : mode !== 'pill'} className="flex items-center gap-2 py-2 pr-3.5 pl-3 hover:bg-surface-2">
          <Compass className="size-4 text-accent" aria-hidden />
          {(peek && peek.pill) || pill}
        </button>
      </div>
    </div>
  )
}

/**
 * The Ask tab's frame, a chat layout: what Ask is asked about, the feed (the host's own entries, newest at the
 * bottom), suggested questions for the screen in view, the question box, and one short line on who answers. No text
 * sits under the box beyond that line. The host draws its entries as children and owns what a question does.
 */
export function AskFrame({
  about,
  onClear,
  empty,
  children,
  suggestions = [],
  onSuggest,
  ask,
  busy = false,
  error,
  model,
  placeholder = 'Ask a question about this page',
  max = 2000,
  boxId = 'ask-q',
  feedRef,
}: {
  /** The screen or page in view, after "Asking about:". */
  about: string
  /** Clears the feed; shown only when given. */
  onClear?: () => void
  /** What an empty feed says: where answers come from and how they are checked. */
  empty?: ReactNode
  children?: ReactNode
  suggestions?: { id: string; question: string }[]
  /** A suggested question was chosen. Without `fill`, it is asked at once. */
  onSuggest?: (id: string, question: string) => 'fill' | void
  /** Sends a typed question. Without it the box is shut. */
  ask?: (question: string) => void
  busy?: boolean
  error?: string
  /** One short line by the Ask button: who answers, or the action that names a model. */
  model?: ReactNode
  placeholder?: string
  max?: number
  boxId?: string
  feedRef?: React.RefObject<HTMLDivElement | null>
}) {
  const [q, setQ] = useState('')
  const input = useRef<HTMLTextAreaElement>(null)
  const send = () => {
    const question = q.replace(/\s+/g, ' ').trim()
    if (!question || busy || !ask) return
    ask(question)
    setQ('')
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    send()
  }
  // Enter sends, Shift+Enter starts a new line.
  const keys = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      send()
    }
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col" data-ask-frame>
      <div className="flex items-baseline justify-between gap-3 border-b border-line px-5 py-2.5">
        <p className="text-[14.5px] text-ink-2">
          Asking about: <span className="font-medium text-ink">{about}</span>
        </p>
        {onClear && (
          <button type="button" onClick={onClear} className="rounded px-1.5 py-0.5 text-[14px] text-ink-3 underline underline-offset-2 hover:text-ink">
            Clear
          </button>
        )}
      </div>
      <div ref={feedRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-4" aria-live="polite">
        {empty && <div className="text-[14.5px] leading-snug text-ink-3">{empty}</div>}
        {children}
      </div>
      <form onSubmit={submit} className="border-t border-line px-5 py-3">
        {suggestions.length > 0 && !busy && (
          <ul aria-label="Suggested questions" className="mb-2.5 flex flex-wrap gap-1.5">
            {suggestions.map((x) => (
              <li key={x.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (onSuggest?.(x.id, x.question) === 'fill') {
                      setQ(x.question)
                      input.current?.focus()
                    }
                  }}
                  className="rounded-full border border-line bg-surface px-3 py-1 text-left text-[13.5px] leading-snug text-ink-2 hover:border-ink-3 hover:text-ink"
                >
                  {x.question}
                </button>
              </li>
            ))}
          </ul>
        )}
        {error && (
          <p role="alert" className="mb-2 text-[14.5px] text-warn">
            {error}
          </p>
        )}
        <label htmlFor={boxId} className="sr-only">
          Your question about {about}
        </label>
        <textarea ref={input} id={boxId} value={q} maxLength={max} rows={2} disabled={!ask} onKeyDown={keys} onChange={(e) => setQ(e.target.value)} className="w-full resize-none rounded border border-line bg-bg px-3 py-2 text-[15.5px] text-ink placeholder:text-ink-3 focus:border-ink-3 focus:outline-none disabled:bg-surface-2" placeholder={ask ? placeholder : ''} />
        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="text-[13px] leading-snug text-ink-3">{model}</span>
          <button type="submit" className="rounded bg-ink px-3.5 py-1.5 text-[15px] font-medium text-bg hover:opacity-85 disabled:opacity-50" disabled={busy || !ask || !q.trim()}>
            Ask
          </button>
        </div>
      </form>
    </div>
  )
}
