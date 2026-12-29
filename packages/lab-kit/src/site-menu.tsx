import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { BookOpenText, Building2, ChevronDown, Eye, FileText, FlaskConical, HelpCircle, Layers, ListChecks, Mail, Menu, MonitorCheck, Plug, Radar, Rss, ScanSearch, Send, ShoppingCart, Sigma, Signpost, Bookmark, UserRound, X, type LucideIcon } from 'lucide-react'
import { TrackMarker } from './ui'

/**
 * The site's top menus (founder, 2026-11-29; pattern studied from the Orionfold menus). Five menus read left to right
 * as what the lab does: the feed claims, the lab measures, the winner ships as code, Platform runs it on your work,
 * the story explains it. Each label is still a link to its section; a mouse opens its panel on hover. A panel holds a
 * line that says what the section is, one or two groups of links with one-line outcomes (at most five, then "All …"),
 * and ONE card on the right that shows a real thing from the lab and links to it. The panel hangs from the nearest
 * positioned ancestor (the header's container), so it starts at the page's left edge and fits a narrow window.
 * Under `lg` there is no room for the row or a panel: `SitePhoneMenu` is one Menu button that opens the same menus as
 * a list, a section at a time.
 *
 * lab-kit cannot read the research data, so the menus are registered: `@stackassay/tracks` registers them from its
 * data when it loads (every lab and the hub import it), and the hub registers them again with its stories and the
 * cards' pictures. With nothing registered the header falls back to plain links.
 */
export type SiteMenuIcon = 'read' | 'watch' | 'demo' | 'plugin' | 'calls' | 'findings' | 'claims' | 'stack' | 'timeline' | 'what' | 'compare' | 'notes' | 'questions' | 'platform' | 'inform' | 'sends' | 'story' | 'book' | 'email' | 'feed' | 'buy' | 'enterprise' | 'you' | 'shortlist'

const ICONS: Record<SiteMenuIcon, LucideIcon> = {
  read: Radar,
  watch: Eye,
  demo: FlaskConical,
  plugin: Plug,
  calls: Signpost,
  findings: Sigma,
  claims: ListChecks,
  stack: Layers,
  timeline: FileText,
  what: Layers,
  compare: ScanSearch,
  notes: FileText,
  questions: HelpCircle,
  platform: MonitorCheck,
  inform: ScanSearch,
  sends: Send,
  story: BookOpenText,
  book: BookOpenText,
  email: Mail,
  feed: Rss,
  buy: ShoppingCart,
  enterprise: Building2,
  you: UserRound,
  shortlist: Bookmark,
}

/** The card on a panel's right: one real thing from the lab, and where it leads. `key` names its picture. */
export interface SiteMenuCard {
  key: string
  title: string
  line: string
  href: string
  /** The action, as words: "Read the assay". */
  cta: string
}

export interface SiteMenuItem {
  label: string
  href: string
  /** One line under the label: what you get there. */
  line?: string
  /** A short fact beside the label (a date, a count). */
  meta?: string
  icon?: SiteMenuIcon
  /** A track's colour, drawn as its marker in place of an icon. */
  color?: string
  /** A small picture in place of an icon (a person's face beside a field of work). */
  img?: string
  /** The card shown while this item is hovered or focused; the menu's own card otherwise. */
  card?: SiteMenuCard
}

export interface SiteMenuGroup {
  title: string
  items: SiteMenuItem[]
  /** Two columns, for a long list of short items (the tracks). */
  two?: boolean
  all?: { label: string; href: string }
}

export interface SiteMenu {
  id: string
  label: string
  href: string
  /** The shell's `current` values this menu is lit for. */
  sections: string[]
  /** What this section is, in a few words: the panel's opening line. Read across the five, they say what we do. */
  line: string
  groups: SiteMenuGroup[]
  card: SiteMenuCard
}

/** A card's picture, by menu and card key; nothing when there is none (the card is then words only). */
export type SiteMenuArt = (menu: string, key: string) => ReactNode

let source: (() => SiteMenu[]) | null = null
let art: SiteMenuArt | null = null
let cached: SiteMenu[] | null = null

/** Set the site's menus (and, for an app that has them, the cards' pictures). The last call wins. */
export function registerSiteMenus(menus: () => SiteMenu[], pictures?: SiteMenuArt): void {
  source = menus
  art = pictures ?? null
  cached = null
}

/** The registered menus; empty when none are. */
export function siteMenus(): SiteMenu[] {
  if (!cached) cached = source ? source() : []
  return cached
}

/** Hover intent: long enough that crossing the header opens nothing, short enough to feel direct. */
export const HOVER_OPEN_MS = 80
/** Grace on leaving, so the gap between a label and its panel, or a diagonal move, does not close it. */
export const HOVER_CLOSE_MS = 220

const LABEL = 'rounded px-2.5 py-1.5 text-[16px] whitespace-nowrap transition'

/**
 * A panel's parts, shared with the one other thing that drops from the header in this design (the reader's own read,
 * reader-read.tsx): the box, its opening line, a group's title, and the card on the right.
 */
export const MENU_PANEL = 'rounded-md border border-line bg-surface p-2 shadow-[0_4px_16px_rgba(22,24,27,0.08)]'
export const MENU_LINE = 'font-display text-[1.35rem] leading-tight text-ink'
export const MENU_GROUP = 'px-2 pb-1 text-[14px] font-semibold text-ink'
export const MENU_CARD = 'group flex flex-col rounded bg-bg p-4 text-left'
export const MENU_CARD_TITLE = 'font-display text-[1.2rem] leading-snug text-ink'
export const MENU_CARD_LINE = 'mt-1.5 text-[14.5px] leading-snug text-ink-2'
export const MENU_CARD_CTA = 'mt-auto pt-3 text-[15px] font-medium text-accent underline underline-offset-2 group-hover:text-ink'

/**
 * The menus as a row of links with panels. `tail` is what follows them in the same row. The panels are in
 * the page from the start (hidden), so their links are in the built HTML.
 */
export function SiteMenuBar({ menus, current, tail }: { menus: SiteMenu[]; current: string | null | undefined; tail?: ReactNode }) {
  const [open, setOpen] = useState<string | null>(null)
  const [card, setCard] = useState<SiteMenuCard | null>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const touch = useRef(false)
  const later = (ms: number, run: () => void) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(run, ms)
  }
  const show = (id: string | null) => {
    clearTimeout(timer.current)
    setOpen(id)
    setCard(null)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) show(null)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  const items = () => [...(wrap.current?.querySelectorAll<HTMLElement>(`[data-panel="${open}"] [data-menu-item]`) ?? [])]
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && open) {
      e.preventDefault()
      const id = open
      show(null)
      wrap.current?.querySelector<HTMLElement>(`[data-menu-label="${id}"]`)?.focus()
      return
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const label = (e.target as HTMLElement).closest<HTMLElement>('[data-menu-label]')?.dataset.menuLabel
    if (label && e.key === 'ArrowDown') {
      e.preventDefault()
      show(label)
      // The panel is unhidden on the next paint.
      requestAnimationFrame(() => wrap.current?.querySelector<HTMLElement>(`[data-panel="${label}"] [data-menu-item]`)?.focus())
      return
    }
    const list = items()
    if (!list.length) return
    e.preventDefault()
    const at = list.indexOf(document.activeElement as HTMLElement)
    list[(at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus()
  }

  return (
    <div
      ref={wrap}
      className="contents"
      onKeyDown={keys}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') later(HOVER_CLOSE_MS, () => show(null))
      }}
    >
      {menus.map((m) => {
        const lit = m.sections.includes(current ?? '')
        const isOpen = open === m.id
        return (
          <a
            key={m.id}
            href={m.href}
            data-menu-label={m.id}
            aria-current={lit ? 'page' : undefined}
            aria-expanded={isOpen}
            aria-controls={`site-menu-${m.id}`}
            onPointerDown={(e) => {
              touch.current = e.pointerType !== 'mouse'
            }}
            onPointerEnter={(e) => {
              if (e.pointerType !== 'mouse') return
              // With a menu already open, the next one opens at once: the reader is sweeping across them.
              if (open) show(m.id)
              else later(HOVER_OPEN_MS, () => show(m.id))
            }}
            onClick={(e) => {
              // A finger has no hover: the first tap opens the panel, and the panel's first link is the section itself.
              // Under lg there are no panels (the phone's row of links), so a tap follows the link.
              if (touch.current && !isOpen && window.matchMedia('(min-width: 1024px)').matches) {
                e.preventDefault()
                show(m.id)
              }
            }}
            className={`${LABEL} ${isOpen ? 'bg-bg text-ink' : lit ? 'font-semibold text-ink' : 'text-ink-2 hover:text-ink'}`}
          >
            {m.label}
          </a>
        )
      })}
      {tail}
      {menus.map((m) => {
        const shown = (open === m.id && card) || m.card
        const picture = art?.(m.id, shown.key)
        return (
          <div
            key={m.id}
            id={`site-menu-${m.id}`}
            data-panel={m.id}
            hidden={open !== m.id}
            onPointerEnter={() => clearTimeout(timer.current)}
            className={`absolute top-full left-4 z-40 mt-1 hidden w-[min(940px,calc(100vw-2rem))] grid-cols-[minmax(0,1fr)_19rem] gap-2 sm:left-6 sm:w-[min(940px,calc(100vw-3rem))] lg:[&:not([hidden])]:grid ${MENU_PANEL}`}
          >
            <div className="max-h-[calc(100vh-7rem)] overflow-y-auto p-2">
              <p className={MENU_LINE}>{m.line}</p>
              {m.groups.map((g) => (
                <div key={g.title} className="mt-4">
                  <p className={MENU_GROUP}>{g.title}</p>
                  <ul className={g.two ? 'grid grid-cols-2 gap-x-2' : ''}>
                    {g.items.map((it) => (
                      <li key={it.href + it.label}>
                        <SiteMenuRow item={it} onCard={setCard} onPick={() => show(null)} />
                      </li>
                    ))}
                  </ul>
                  {g.all && (
                    <a data-menu-item href={g.all.href} onClick={() => show(null)} className="mt-1 inline-block rounded px-2 py-1 text-[15px] text-accent underline underline-offset-2 hover:bg-bg">
                      {g.all.label}
                    </a>
                  )}
                </div>
              ))}
            </div>
            <a href={shown.href} onClick={() => show(null)} tabIndex={-1} className={MENU_CARD}>
              {picture && <div className="mb-3">{picture}</div>}
              <span className={MENU_CARD_TITLE}>{shown.title}</span>
              <span className={`line-clamp-4 ${MENU_CARD_LINE}`}>{shown.line}</span>
              <span className={MENU_CARD_CTA}>{shown.cta}</span>
            </a>
          </div>
        )
      })}
    </div>
  )
}

/**
 * The menus on a phone or a narrow tablet (under `lg`): one Menu button, and under the header a list of the menus.
 * Each opens in place to its opening line (the link to the section itself) and every group, so what a wide screen
 * reaches by hover (Findings under Tracks, Inform under Platform) is two taps away. One section is open at a time; the
 * one this page belongs to starts open. `tail` is what follows the menus (a plain link); `account` is the
 * account link, shown here under `sm`, where the header has room for the brand and the button alone.
 */
export function SitePhoneMenu({ menus, current, tail, account }: { menus: SiteMenu[]; current: string | null | undefined; tail?: ReactNode; account?: ReactNode }) {
  const lit = menus.find((m) => m.sections.includes(current ?? ''))?.id ?? null
  const [open, setOpen] = useState(false)
  const [section, setSection] = useState<string | null>(lit)
  const wrap = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const close = () => setOpen(false)
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) close()
    }
    const escape = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return
      close()
      button.current?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return (
    <div ref={wrap} className="lg:hidden">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="site-phone-menu"
        onClick={() => {
          setSection(lit)
          setOpen(!open)
        }}
        className="inline-flex items-center gap-1.5 rounded border border-line bg-surface px-2.5 py-1.5 text-[16px] whitespace-nowrap text-ink hover:border-ink-3"
      >
        {open ? <X aria-hidden="true" size={17} strokeWidth={1.75} /> : <Menu aria-hidden="true" size={17} strokeWidth={1.75} />}
        {open ? 'Close' : 'Menu'}
      </button>
      <div id="site-phone-menu" data-phone-menu hidden={!open} className="absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-b border-line bg-surface px-4 pb-3 shadow-[0_4px_16px_rgba(22,24,27,0.08)] sm:px-6">
        <ul>
          {menus.map((m) => {
            const isOpen = section === m.id
            return (
              <li key={m.id} className="border-t border-line">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`site-phone-menu-${m.id}`}
                  onClick={() => setSection(isOpen ? null : m.id)}
                  className={`flex w-full items-center justify-between gap-3 py-3 text-left text-[18px] ${m.id === lit ? 'font-semibold text-ink' : 'font-medium text-ink'}`}
                >
                  {m.label}
                  <ChevronDown aria-hidden="true" size={18} strokeWidth={1.75} className={`shrink-0 text-ink-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                <div id={`site-phone-menu-${m.id}`} hidden={!isOpen} className="pb-3">
                  <a href={m.href} onClick={close} className="block font-display text-[1.2rem] leading-snug text-accent underline underline-offset-2">
                    {m.line}
                  </a>
                  {m.groups.map((g) => (
                    <div key={g.title} className="mt-3">
                      <p className="pb-1 text-[14px] font-semibold text-ink">{g.title}</p>
                      <ul className={`-mx-2 ${g.two ? 'grid gap-x-2 sm:grid-cols-2' : ''}`}>
                        {g.items.map((it) => (
                          <li key={it.href + it.label}>
                            <SiteMenuRow item={it} onCard={noCard} onPick={close} />
                          </li>
                        ))}
                      </ul>
                      {g.all && (
                        <a href={g.all.href} onClick={close} className="mt-1 inline-block rounded py-1 text-[15px] text-accent underline underline-offset-2">
                          {g.all.label}
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </li>
            )
          })}
        </ul>
        {tail && <div className="flex flex-wrap items-center gap-x-2 border-t border-line pt-2">{tail}</div>}
        {account && (
          <div className="-mx-2.5 border-t border-line pt-2 sm:hidden" onClick={close}>
            {account}
          </div>
        )}
      </div>
    </div>
  )
}

const noCard = () => {}

/** One row of a panel: a picture, a track's marker or an icon, the label with a short fact beside it, and a line under it. */
export function SiteMenuRow({ item, onCard = noCard, onPick }: { item: SiteMenuItem; onCard?: (c: SiteMenuCard | null) => void; onPick: () => void }) {
  const Icon = item.icon ? ICONS[item.icon] : null
  const lead = item.img || item.color || Icon
  // The lead spans the label and its line; with no line it takes the label's row alone, so the label sits centred on
  // it (the founder, 2026-12-08: labels with no line sat above their icons in the account panel).
  const span = item.line ? 'row-span-2 ' : ''
  return (
    <a
      data-menu-item
      href={item.href}
      onClick={onPick}
      onPointerEnter={() => item.card && onCard(item.card)}
      onFocus={() => item.card && onCard(item.card)}
      className={`grid w-full items-center gap-x-3 rounded px-2 py-1.5 text-left hover:bg-bg focus-visible:bg-bg ${lead ? 'grid-cols-[2rem_minmax(0,1fr)]' : 'grid-cols-1'}`}
    >
      {item.img ? (
        <img src={item.img} alt="" loading="lazy" className={`${span}size-8 rounded-md object-cover object-[50%_18%]`} />
      ) : lead && (
        <span className={`${span}grid size-8 place-items-center rounded-md bg-bg text-ink-2`}>
          {item.color ? <TrackMarker color={item.color} size={10} /> : Icon && <Icon className="size-[17px]" strokeWidth={1.75} aria-hidden="true" />}
        </span>
      )}
      <span className="flex items-baseline gap-2 text-[15.5px] leading-tight font-medium text-ink">
        <span className="min-w-0 truncate">{item.label}</span>
        {item.meta && <span className="shrink-0 text-[13.5px] font-normal text-ink-3">{item.meta}</span>}
      </span>
      {item.line && <span className="line-clamp-1 text-[14px] leading-snug text-ink-3">{item.line}</span>}
    </a>
  )
}
