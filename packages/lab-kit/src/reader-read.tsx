import { useEffect, useRef, useState } from 'react'
import { CircleUserRound, UserRound } from 'lucide-react'
import { ACCOUNT_URL } from './account-session'
import { track } from './growth'
import { useReaderAccount } from './reader-account'
import { plural, readCounts, readerSite, readerStory, readIdeas, readLabel, readStories, storyFinished, useReaderRead } from './reader'
import { HOVER_CLOSE_MS, HOVER_OPEN_MS, MENU_CARD, MENU_CARD_CTA, MENU_CARD_LINE, MENU_CARD_TITLE, MENU_GROUP, MENU_LINE, MENU_PANEL, SiteMenuRow, type SiteMenuIcon } from './site-menu'

/** How many of a reader's ideas the panel lists before "All your ideas". */
const MAX = 5
/** How many stories in progress the panel lists. */
const STORIES_MAX = 3

/** The reader, as a small round mark: beside their count in the header and beside each answer of theirs on a brief. */
export function YouMark({ size = 22 }: { size?: number }) {
  return (
    <span aria-hidden="true" className="inline-grid shrink-0 place-items-center rounded-full bg-you text-white" style={{ width: size, height: size }}>
      <UserRound size={Math.round(size * 0.6)} strokeWidth={2} />
    </span>
  )
}

/** What the header's panel says. One place, so a test and the prose check read the words that ship. */
export const READER_READ_COPY = {
  line: 'Your read, kept in this browser',
  ideas: 'Your ideas',
  goOn: 'Go on from where you stopped',
  shortlisted: 'On your shortlist, no answers yet',
  all: 'All your ideas',
  about: 'About you',
  brings: 'What you bring',
  bringsLine: 'Your field, how you would run it, what you already have',
  shortlist: 'Your shortlist',
  shortlistLine: 'The ideas you want to compare',
  /** The lab stories the reader is partway through. */
  story: 'Your reading',
  parts: (done: number, of: number) => `${done} of ${of} parts`,
  allStories: 'All your stories',
  /** What the reader kept and called (ADR 0043). */
  yours: 'Kept and called',
  calls: 'Your calls',
  callsLine: 'Your call beside ours on Signal claims',
  kept: 'Kept',
  keptLine: 'Claims, findings, figures and more you kept',
  cardTitle: 'Nothing has been sent to us',
  cardLine: 'Your read lives in this browser. Clear the browser or change device and it is gone. A free account keeps it.',
  cardCta: 'Save to an account',
  /** Where this build has no account behind it. */
  cardLineOff: 'Your read lives in this browser. Clear the browser or change device and it is gone.',
  cardCtaOff: 'See what is kept',
  /** Signed in, and the account keeps no read yet. */
  cardCtaIn: 'Save to my account',
  /** Save was pressed and the sign-in link is not used yet: a copy is held for the link's 15 minutes. */
  cardTitleHeld: 'Waiting for your sign-in link',
  cardLineHeld: 'We hold a copy of your read for the 15 minutes the link we emailed you works. Use it and your account keeps your read. If you never do, we delete the copy within the hour.',
  cardCtaHeld: 'See what is kept',
  /** Once the account keeps the read. */
  lineKept: 'Your read, saved to your account',
  cardTitleKept: 'Saved to your account',
  cardLineKept: 'Your answers, what you bring, your shortlist, your calls, what you kept and your place in each story are with your account. Sign in on any device and they are there.',
  cardCtaKept: 'Open your account',
  /** Signed in: the button is Account, and the panel's right side lists the account's other sections. */
  account: 'Account',
  lineAccount: 'Your account',
  sections: 'Also in your account',
  notSaved: 'Your read is in this browser only.',
}

/** The account's sections the read on the left does not already show, in its sidebar's order (AccountPage.tsx). */
export const ACCOUNT_SECTIONS: { id: string; label: string; icon: SiteMenuIcon }[] = [
  { id: 'asks', label: 'Your asks', icon: 'notes' },
  { id: 'hold', label: 'What we hold', icon: 'you' },
  { id: 'email', label: 'Email', icon: 'email' },
]

/**
 * The reader's own read, beside Sign in (2026-12-04). Nothing until the reader answers a question on an idea brief,
 * says what they bring or shortlists an idea; then a count of what they did, and on hover a panel in the menus' own
 * design that says where it is kept: in this browser, with Save, until an account keeps it (reader-account.ts). It
 * says "saved" only once that is true.
 * A mouse opens it on hover with the menus' timings, a finger or a key by pressing it, and Escape closes it. The panel
 * hangs from the header's container, as the menus do.
 */
export function ReaderReadLink({ className = '', signedIn = false, onAccount = false, accountClass = 'hidden sm:inline-flex' }: { className?: string; signedIn?: boolean; onAccount?: boolean; accountClass?: string }) {
  const { read } = useReaderRead()
  const account = useReaderAccount()
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const later = (ms: number, to: boolean) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(to), ms)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  const counts = readCounts(read)
  const label = readLabel(counts)
  // Signed in, this is the one Account menu (the founder, 2026-12-08): the read on the left, the account's other
  // sections on the right. Signed out it shows only once there is a read.
  if (!label && !signedIn) return null
  const site = readerSite()
  const C = READER_READ_COPY
  const ideas = readIdeas(read).flatMap((i) => {
    const info = site?.idea(i.slug)
    return info ? [{ ...i, info }] : []
  })
  const last = (read.last && site?.idea(read.last)) || ideas[0]?.info
  // Up to three stories the reader is partway through, newest first, where the pages know them and they got past
  // the opening; a story read to its end drops out (the founder, 2026-12-08).
  const stories = readStories(read)
    .filter((s) => !storyFinished(s) && (s.part !== 'abstract' || s.done.length > 0))
    .flatMap((s) => {
      const info = readerStory(s.slug)
      return info ? [{ ...info, slug: s.slug, part: s.part, done: s.done.length, of: s.of }] : []
    })
    .slice(0, STORIES_MAX)
  const close = () => {
    clearTimeout(timer.current)
    setOpen(false)
  }
  const kept = account.mode === 'kept'
  // The second column (stories, calls, kept) only when it has something: with none the panel stays narrow, one
  // column, and nothing waits empty beside the lists (the founder, 2026-12-08).
  const side = stories.length > 0 || counts.calls + counts.kept > 0
  const where = kept ? 'saved to your account' : 'kept in this browser'
  const hasRead = Boolean(label)
  return (
    <div
      ref={wrap}
      className={`flex items-center gap-1 ${className}`}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') later(open ? 0 : HOVER_OPEN_MS, true)
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') later(HOVER_CLOSE_MS, false)
      }}
    >
      {/* Signed in, the read's button and Account sit side by side and share one hover target, which opens this
          panel (the founder, 2026-12-08). Account stays a link to the account. */}
      {hasRead && (
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls="reader-read-panel"
          aria-label={`${label}, ${where}`}
          onClick={(e) => {
            clearTimeout(timer.current)
            // A mouse has already opened it by hovering, so its click keeps it open; a finger or a key toggles.
            setOpen(e.detail > 0 && (e.nativeEvent as PointerEvent).pointerType === 'mouse' ? true : !open)
          }}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded px-2.5 py-1.5 text-[16px] whitespace-nowrap transition ${open ? 'bg-bg text-ink' : 'text-ink-2 hover:text-ink'}`}
        >
          <YouMark />
          <span className="hidden sm:inline">{label}</span>
          <span className="sm:hidden">{counts.answers || counts.facts || counts.shortlist || counts.calls || counts.kept}</span>
        </button>
      )}
      {signedIn && (
        <a href={ACCOUNT_URL} aria-current={onAccount ? 'page' : undefined} className={`${accountClass} shrink-0 items-center gap-1.5 rounded px-2.5 py-1.5 text-[16px] whitespace-nowrap ${onAccount ? 'font-semibold text-ink' : 'text-ink-2 hover:text-ink'}`}>
          <CircleUserRound aria-hidden="true" size={17} strokeWidth={1.75} />
          {C.account}
        </a>
      )}
      <div id="reader-read-panel" hidden={!open} className={`absolute top-full right-4 z-40 mt-1 w-[min(40rem,calc(100vw-2rem))] gap-2 sm:right-6 sm:w-[min(40rem,calc(100vw-3rem))] ${side ? 'md:w-[min(60rem,calc(100vw-3rem))]' : ''} sm:grid-cols-[minmax(0,1fr)_15rem] [&:not([hidden])]:grid ${MENU_PANEL}`}>
        <div className="max-h-[calc(100dvh-7rem)] overflow-y-auto p-2">
          <p className={MENU_LINE}>{!hasRead ? C.lineAccount : kept ? C.lineKept : C.line}</p>
          {/* Two columns, so the panel grows wider rather than longer (the founder, 2026-12-08). */}
          <div className={`grid gap-x-4 ${side ? 'md:grid-cols-2' : ''}`}>
            <div className="min-w-0">
              {ideas.length > 0 && (
                <div className="mt-4">
                  <p className={MENU_GROUP}>{C.ideas}</p>
                  <ul>
                    {ideas.slice(0, MAX).map((i) => (
                      <li key={i.slug}>
                        <SiteMenuRow item={{ label: i.info.name, href: `${i.info.href}#questions`, img: i.info.img, meta: i.answers ? `${i.answers} of ${i.info.questions}` : undefined, line: i.answers ? C.goOn : C.shortlisted }} onPick={close} />
                      </li>
                    ))}
                  </ul>
                  {site && ideas.length > MAX && (
                    <a data-menu-item href={site.yours} onClick={close} className="mt-1 inline-block rounded px-2 py-1 text-[15px] text-accent underline underline-offset-2 hover:bg-bg">
                      {C.all}
                    </a>
                  )}
                </div>
              )}
              <div className="mt-4">
                <p className={MENU_GROUP}>{C.about}</p>
                <ul>
                  {last && (
                    <li>
                      <SiteMenuRow item={{ label: C.brings, href: `${last.href}#build`, icon: 'you', meta: counts.facts ? plural(counts.facts, 'fact') : undefined, line: C.bringsLine }} onPick={close} />
                    </li>
                  )}
                  {site && (
                    <li>
                      <SiteMenuRow item={{ label: C.shortlist, href: site.yours, icon: 'shortlist', meta: counts.shortlist ? plural(counts.shortlist, 'idea') : undefined, line: C.shortlistLine }} onPick={close} />
                    </li>
                  )}
                </ul>
              </div>
            </div>
            {side && (
            <div className="min-w-0">
              {stories.length > 0 && (
                <div className="mt-4">
                  <p className={MENU_GROUP}>{C.story}</p>
                  <ul>
                    {stories.map((s) => (
                      <li key={s.slug}>
                        <SiteMenuRow item={{ label: s.title, href: `${s.href}#${s.part}`, icon: 'story', meta: s.of ? C.parts(s.done, s.of) : undefined, line: C.goOn }} onPick={close} />
                      </li>
                    ))}
                  </ul>
                  {/* The account lists every story, read to the end or not. */}
                  {kept && (
                    <a data-menu-item href={`${ACCOUNT_URL}#stories`} onClick={close} className="mt-1 inline-block rounded px-2 py-1 text-[15px] text-accent underline underline-offset-2 hover:bg-bg">
                      {C.allStories}
                    </a>
                  )}
                </div>
              )}
              {counts.calls + counts.kept > 0 && (
                <div className="mt-4">
                  <p className={MENU_GROUP}>{C.yours}</p>
                  <ul>
                    {counts.calls > 0 && (
                      <li>
                        <SiteMenuRow item={{ label: C.calls, href: `${ACCOUNT_URL}#calls`, icon: 'you', meta: plural(counts.calls, 'claim'), line: C.callsLine }} onPick={close} />
                      </li>
                    )}
                    {counts.kept > 0 && (
                      <li>
                        <SiteMenuRow item={{ label: C.kept, href: `${ACCOUNT_URL}#kept`, icon: 'shortlist', meta: plural(counts.kept, 'thing'), line: C.keptLine }} onPick={close} />
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </div>
            )}
          </div>
        </div>
        {signedIn ? (
          <div className="flex flex-col rounded bg-bg p-2">
            {hasRead && !kept && (
              <a href={last ? `${last.href}#keep` : `${ACCOUNT_URL}#keep`} onClick={close} className="mb-2 rounded px-2 py-1.5 text-[14.5px] leading-snug text-ink-2 hover:bg-surface">
                {C.notSaved} <span className="font-medium text-accent underline underline-offset-2">{C.cardCtaIn}</span>
              </a>
            )}
            <p className={`${MENU_GROUP} pt-1`}>{C.sections}</p>
            <ul>
              {ACCOUNT_SECTIONS.map((m) => (
                <li key={m.id}>
                  <SiteMenuRow item={{ label: m.label, href: `${ACCOUNT_URL}#${m.id}`, icon: m.icon }} onPick={close} />
                </li>
              ))}
            </ul>
            <a data-menu-item href={ACCOUNT_URL} onClick={close} className="mt-auto rounded px-2 pt-3 pb-1 text-[15px] font-medium text-accent underline underline-offset-2 hover:text-ink">
              {C.cardCtaKept}
            </a>
          </div>
        ) : (
        <a
          href={kept ? ACCOUNT_URL : last ? `${last.href}#keep` : `${ACCOUNT_URL}#keep`}
          onClick={() => {
            track('idea_read', { action: kept ? 'account' : 'keep', from: 'header' })
            close()
          }}
          className={MENU_CARD}
        >
          <span className={MENU_CARD_TITLE}>{kept ? C.cardTitleKept : account.held ? C.cardTitleHeld : C.cardTitle}</span>
          <span className={MENU_CARD_LINE}>{kept ? C.cardLineKept : account.held ? C.cardLineHeld : account.mode === 'off' ? C.cardLineOff : C.cardLine}</span>
          <span className={MENU_CARD_CTA}>{kept ? C.cardCtaKept : account.held ? C.cardCtaHeld : account.mode === 'off' ? C.cardCtaOff : account.mode === 'in' ? C.cardCtaIn : C.cardCta}</span>
        </a>
        )}
      </div>
    </div>
  )
}
