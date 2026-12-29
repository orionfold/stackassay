import { ACCOUNT_STORIES_COPY, YourStoriesView, yourStories } from './AccountStories'
import { accountSessionLive, forgetReadOnSignOut, Panel, plural, readCounts, requestSaveRead, setAccountSession, storyFinished, track, useReaderRead } from '@stackassay/lab-kit'
import { Bookmark, BookOpenText, UserRound, LayoutGrid, LifeBuoy, Lightbulb, Mail, MessageCircleQuestion, Scale, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { accountEmail, accountNotice, accountWho, exchangeSignIn, requestSignIn, SESSION_KEY, supportMailto } from './account-api'
import { accountWorkerUrl } from './account-worker'
import { AboutYou, HOME_COPY, heldFacts, MachineCard, SinceCard, watchesAnything, WhatWeHold } from './AccountHome'
import { ACCOUNT_ASKS_COPY, AsksCardBody, useYourAsks, YourAsks } from './AccountAsks'
import { ACCOUNT_KEPT_COPY, CallsCardBody, KeptCardBody, KeptView, yourCalls, YourCallsView, yourKept } from './AccountKept'
import { IdeasCardBody, ideasCardAction, savedIdeas, YourIdeas } from './AccountIdeas'
import { link, primary, secondary } from './ui'
import { hubUrl, IDEA_READ_COPY as READ_COPY, useIdeaChanges } from '@stackassay/pages'
import { PASSKEY_COPY, Passkeys, PasskeySignIn, passkeysSupported } from './AccountPasskeys'
import { EmailTopics, type PrefsChange } from './EmailPrefs'

/**
 * The account (ADR 0038, 0042): a reader's home for the read they saved from the idea briefs (AccountIdeas.tsx), their
 * calls, what they kept, their stories and their asks. It is free, and nothing is sold through it (2026-12-28: the
 * buyer's side, with licences, keys and billing, is gone). From a sign-in email (?signin=…) the page swaps the token
 * for a session once the person confirms the email. Signed in, it opens on an overview, one card per thing held, each
 * a summary with one step into its detail (a side list on a wide screen, a row above on a narrow one; the address
 * carries the view, #ideas, #calls…).
 */

const field = 'mt-1 block w-full rounded border border-line bg-surface px-3 py-2 text-[16px] text-ink focus:outline-2 focus:outline-accent'
const h2 = 'font-display text-[1.75rem] font-medium text-ink'
/** Shown above the sign-in form when a session ran out, so "Account" turning into "Sign in" is explained. */
export const SESSION_ENDED = 'Your sign-in on this browser has ended. A sign-in lasts 7 days. Ask for a new link below.'
/** After a reader deletes their read: nothing is left on the address, so there is no account. */
export const READ_DELETED = 'Your read is deleted from your account and from this browser. Nothing else is held on this email, so no account is left and you are signed out.'

const storedSession = () => (typeof localStorage === 'undefined' ? null : localStorage.getItem(SESSION_KEY))
const saveSession = setAccountSession

/** Read and drop one query parameter, so a reload or a shared URL does not replay it. */
function takeParam(name: string): string | null {
  const url = new URL(window.location.href)
  const v = url.searchParams.get(name)
  if (v === null) return null
  url.searchParams.delete(name)
  window.history.replaceState(null, '', url)
  return v
}

/** A build with no account Worker (account-worker.ts). */
export const NO_ACCOUNTS = 'Accounts are off in this build of the site. Your read of the idea briefs stays in this browser.'

export function Account() {
  const base = accountWorkerUrl()
  const [session, setSession] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [booted, setBooted] = useState(false)
  /** A session from a sign-in link, held until the person confirms the email: a link someone else sent cannot sign them in silently. */
  const [pending, setPending] = useState<{ session: string; email: string } | null>(null)
  const signOut = useCallback(() => {
    saveSession(null)
    setSession(null)
  }, [])
  /** A session past its 7 days, found in this browser or turned away by the Worker: say so, then show the sign-in form. */
  const sessionEnded = useCallback(() => {
    signOut()
    setNotice(SESSION_ENDED)
  }, [signOut])
  /** Sign out by choice: a read the account keeps leaves this browser too; one that was never saved stays. */
  const signOutNow = useCallback(() => {
    forgetReadOnSignOut()
    setNotice(null)
    signOut()
  }, [signOut])
  const readerGone = useCallback(() => {
    signOut()
    setNotice(READ_DELETED)
  }, [signOut])

  useEffect(() => {
    if (!base) return setBooted(true)
    void (async () => {
      const signin = takeParam('signin')
      if (signin) {
        const r = await exchangeSignIn(base, signin)
        if (r.ok && r.body.session) setPending({ session: r.body.session, email: r.body.email ?? '' })
        else setNotice(r.body.error ?? 'This sign-in link has expired. Ask for a new one below.')
      }
      const stored = storedSession()
      if (stored && !accountSessionLive(stored, Date.now())) {
        saveSession(null)
        setNotice((n) => n ?? SESSION_ENDED)
      } else setSession((s) => s ?? stored)
      setBooted(true)
    })()
  }, [base])

  if (!base) return <p className="mt-6 max-w-3xl text-[17px] text-ink-2">{NO_ACCOUNTS}</p>

  return (
    <div className="mt-4 space-y-8">
      {notice && (
        <p className="text-[16px] text-warn" role="alert">
          {notice}
        </p>
      )}
      {pending && (
        <Panel className="max-w-xl p-5">
          <h2 className="text-[18px] font-semibold text-ink">Sign in as {pending.email}?</h2>
          <p className="mt-2 text-[16px] text-ink-2">Continue only if you asked for this link. A link someone else sent you signs you in to their account.</p>
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              className={primary}
              onClick={() => {
                saveSession(pending.session)
                setSession(pending.session)
                setPending(null)
              }}
            >
              Sign in
            </button>
            <button type="button" className={secondary} onClick={() => setPending(null)}>
              Not me
            </button>
          </div>
        </Panel>
      )}
      {booted && session && !pending && <Home base={base} session={session} onSignOut={signOutNow} onEnded={sessionEnded} onReaderGone={readerGone} />}
      {booted && !session && !pending && (
        <SignIn
          base={base}
          onSession={(s) => {
            saveSession(s)
            setNotice(null)
            setSession(s)
          }}
        />
      )}
    </div>
  )
}

/**
 * Signed out, with a file in this browser that no account keeps. One form, not two (the founder, 2026-12-08): the
 * sign-in link is the Save link, which carries the browser's read and moves it into the account when used, unless
 * the account already keeps a read of its own (the fulfilment Worker's /account/read).
 */
export const UNSAVED_COPY = {
  title: 'In this browser',
  line: (what: string) => `This browser holds ${what}, and nothing of it has been sent to us. The link also saves it to your account, so it is here on any device, unless your account already keeps a read of its own.`,
}
/** Everything a file holds, in words: "3 answers, 2 calls and 1 thing kept". Pure. */
export function readLabelAll(c: ReturnType<typeof readCounts>): string {
  const parts = [c.answers && plural(c.answers, 'answer'), c.facts && plural(c.facts, 'fact about you', 'facts about you'), c.shortlist && `${plural(c.shortlist, 'idea')} on your shortlist`, c.calls && plural(c.calls, 'call'), c.kept && `${plural(c.kept, 'thing')} kept`].filter(Boolean) as string[]
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : (parts[0] ?? 'nothing')
}

function SignIn({ base, onSession }: { base: string; onSession: (session: string) => void }) {
  const { read } = useReaderRead()
  const counts = readCounts(read)
  const unsaved = counts.answers + counts.facts + counts.shortlist + counts.calls + counts.kept > 0
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [weekly, setWeekly] = useState(false)
  // Both ways in side by side, so the passkey is above the fold (the founder, 2026-12-08); a browser with no passkeys
  // gets the emailed link alone.
  const [passkeys] = useState(passkeysSupported)
  return (
    <div className="space-y-8">
      <Panel className="p-5">
        <h2 className="text-[18px] font-semibold text-ink">Sign in</h2>
        <div className={passkeys ? 'mt-3 grid gap-8 md:grid-cols-2' : 'max-w-xl'}>
        {passkeys && <PasskeySignIn base={base} onSession={onSession} />}
        <div className={passkeys ? 'border-t border-line pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-8' : ''}>
        {passkeys && <h3 className="text-[16px] font-semibold text-ink">{PASSKEY_COPY.withLink}</h3>}
        {state === 'sent' ? (
          <div className="mt-2 space-y-2 text-[16px] text-ink-2">
            <p>If {email.trim()} has an account, a sign-in link is on its way. It works for 15 minutes.</p>
            <p>
              No email after a few minutes? Check spam, or use the address you saved your read or made an ask with.{' '}
              <button type="button" className={link} onClick={() => setState('idle')}>
                Use another address
              </button>
            </p>
          </div>
        ) : (
          <form
            id="keep"
            className="mt-2 scroll-mt-32 space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              setState('sending')
              // With a read in this browser the link is the Save link, which signs in and carries the read.
              const sent = unsaved ? requestSaveRead(email.trim(), weekly) : requestSignIn(base, email.trim()).then((r) => r.ok)
              void sent.then((ok) => setState(ok ? 'sent' : 'error')).catch(() => setState('error'))
            }}
          >
            <p className="text-[16px] text-ink-2">Enter the email you saved your read or made an ask with. We send a one-time sign-in link; there is no password.</p>
            <label htmlFor="acct-email" className="block text-[15px] font-medium text-ink">
              Email
            </label>
            {/* The address and its button on one row (the founder, 2026-12-08); they stack on a narrow phone. */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <input id="acct-email" type="email" autoComplete="email" required className={`${field.replace("mt-1 ", "")} min-w-0 flex-1`} value={email} onChange={(e) => setEmail(e.target.value)} />
              <button type="submit" className={`${passkeys ? secondary : primary} shrink-0`} disabled={state === 'sending'}>
                {state === 'sending' ? 'Sending…' : 'Email me a sign-in link'}
              </button>
            </div>
            {unsaved && (
              <label className="flex items-start gap-2 text-[15px] text-ink">
                <input type="checkbox" className="mt-1" checked={weekly} onChange={(e) => setWeekly(e.target.checked)} />
                <span>
                  {READ_COPY.weekly}
                  <span className="block text-[14px] text-ink-2">{READ_COPY.weeklyNote}</span>
                </span>
              </label>
            )}
            {state === 'error' && (
              <p className="text-[15px] text-warn" role="alert">
                That did not go through. Check the address and try again.
              </p>
            )}
          </form>
        )}
        </div>
        </div>
      </Panel>
      {/* Under the box, edge to edge: what this browser holds on the left, what the account holds on the right. */}
      <div className={unsaved ? 'grid gap-8 md:grid-cols-2' : ''}>
      {unsaved && (
        <div className="text-[16px] text-ink-2">
          <h2 className="text-[18px] font-semibold text-ink">{UNSAVED_COPY.title}</h2>
          <p className="mt-2 max-w-xl">{UNSAVED_COPY.line(readLabelAll(counts))}</p>
        </div>
      )}
      <div className="text-[16px] text-ink-2">
        <h2 className="text-[18px] font-semibold text-ink">What your account holds</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>Which emails we send you</li>
          <li>Your read of the idea briefs, once you save it: your answers, what you bring and your shortlist</li>
          <li>Your calls on Signal claims and what you kept, saved with your read</li>
          <li>What you asked the lab for, and where each ask stands</li>
        </ul>
        <p className="mt-4">
          Reading the{' '}
          <a className={link} href={hubUrl('ideas/')}>
            ideas
          </a>
          ? Save your read on any brief and a free account keeps it.
        </p>
        <p className="mt-2">
          The account is free. So are the{' '}
          <a className={link} href={hubUrl('stacks/')}>
            Stacks
          </a>
          , which are open source.
        </p>
      </div>
      </div>
    </div>
  )
}

type Data = { email: string }

function Home({ base, session, onSignOut, onEnded, onReaderGone }: { base: string; session: string; onSignOut: () => void; onEnded: () => void; onReaderGone: () => void }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    void accountWho(base, session).then(
      (r) => {
        if (r.status === 401) return onEnded()
        if (!r.ok) return setError(r.body.error ?? LOAD_FAILED)
        setData({ email: r.body.email ?? '' })
      },
      () => setError(LOAD_FAILED),
    )
  }, [base, session, onEnded])

  if (error)
    return (
      <p className="text-[16px] text-warn" role="alert">
        {error}
      </p>
    )
  if (!data) return <p className="text-[16px] text-ink-3">Loading your account…</p>

  return <Signed base={base} session={session} data={data} onSignOut={onSignOut} onReaderGone={onReaderGone} />
}

const LOAD_FAILED = 'Your account could not load. Reload the page in a moment.'

/** The account's views. The overview is the bento; each other one is the detail a card opens. */
export const ACCOUNT_VIEWS = ['overview', 'ideas', 'calls', 'kept', 'stories', 'asks', 'hold', 'email', 'help'] as const
export type AccountView = (typeof ACCOUNT_VIEWS)[number]

/** The view an address names (#ideas), or the overview. Pure. */
export function accountView(hash: string, fallback: AccountView = 'overview'): AccountView {
  const v = hash.replace(/^#/, '')
  if (!v) return fallback
  return (ACCOUNT_VIEWS as readonly string[]).includes(v) ? (v as AccountView) : 'overview'
}

function useHash(): string {
  const [hash, setHash] = useState(() => (typeof window === 'undefined' ? '' : window.location.hash))
  useEffect(() => {
    const on = () => setHash(window.location.hash)
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return hash
}

const VIEW_NAV: { id: AccountView; label: string; icon: LucideIcon }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'ideas', label: 'Your ideas', icon: Lightbulb },
  { id: 'calls', label: 'Your calls', icon: Scale },
  { id: 'kept', label: 'Kept', icon: Bookmark },
  { id: 'stories', label: ACCOUNT_STORIES_COPY.title, icon: BookOpenText },
  { id: 'asks', label: 'Your asks', icon: MessageCircleQuestion },
  { id: 'hold', label: 'What we hold', icon: UserRound },
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'help', label: 'Help', icon: LifeBuoy },
]

function Signed({ base, session, data, onSignOut, onReaderGone }: { base: string; session: string; data: Data; onSignOut: () => void; onReaderGone: () => void }) {
  const { read } = useReaderRead()
  const view = accountView(useHash())
  const asks = useYourAsks(base, session)
  const calls = yourCalls(read)
  const kept = yourKept(read)
  const stories = yourStories(read)
  const counts: Partial<Record<AccountView, number>> = { ideas: savedIdeas(read).length, calls: calls.length, kept: kept.length, stories: stories.length, asks: asks.count, hold: heldFacts(read).length }
  // The account as a home (train C): what changed on what the reader holds, and the parts their ideas need.
  const asked = new Set([...(asks.rows ?? []).map((a) => a.ask.key), ...Object.keys(read.asks ?? {})])
  const record = useIdeaChanges(Object.keys(read.ideas).length > 0)
  const watches = watchesAnything(read, asks.count)
  const machine = Object.keys(read.ideas).length > 0
  // Each view a signed-in person opens, the first included: the account's steps were not in the funnel before.
  useEffect(() => {
    track('select_content', { content_type: 'account_view', item_id: view, from: 'account' })
  }, [view])
  const nav = VIEW_NAV

  // A step into a view from far down the overview starts at the view's top.
  const top = useRef<HTMLDivElement>(null)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) return void (first.current = false)
    const el = top.current
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' })
  }, [view])

  const ideasCard = (
    <Card key="ideas" title="Your ideas" href="#ideas" action={ideasCardAction(read)} className="lg:col-span-3">
      <IdeasCardBody />
    </Card>
  )
  // Under the ideas, a bento of three columns: a card that lists two things or more (or shows a picture) takes two rows, a card of one line takes
  // one, and the grid packs the short ones into the gaps beside the tall (dense flow), so no row waits on its tallest.
  const small = 'lg:col-span-2'
  const tall = `${small} lg:row-span-2`
  return (
    <div className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-x-10">
      <aside className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-3 lg:sticky lg:top-24 lg:block lg:self-start">
        <p className="min-w-0 text-[15px] text-ink-2">
          Signed in as{' '}
          <span className="font-medium break-all text-ink lg:block" title={data.email}>
            {data.email}
          </span>
        </p>
        <nav aria-label="Account" className="order-last -mx-2 flex w-full gap-1 overflow-x-auto lg:mx-0 lg:mt-4 lg:-ml-2 lg:block lg:w-auto lg:space-y-0.5">
          {nav.map((v) => {
            const on = v.id === view
            const Icon = v.icon
            return (
              <a
                key={v.id}
                href={`#${v.id}`}
                aria-current={on ? 'page' : undefined}
                className={`flex shrink-0 items-center gap-2 rounded px-2 py-1.5 text-[15.5px] whitespace-nowrap transition ${on ? 'bg-highlight font-medium text-ink' : 'text-ink-2 hover:text-ink'}`}
              >
                <Icon aria-hidden="true" size={16} strokeWidth={1.75} className={on ? 'text-accent' : 'text-ink-3'} />
                {v.label}
                {counts[v.id] ? <span className="font-mono text-[13px] text-ink-3 lg:ml-auto">{counts[v.id]}</span> : null}
              </a>
            )
          })}
        </nav>
        <button type="button" className={`${link} text-[15px] lg:mt-4`} onClick={onSignOut}>
          Sign out
        </button>
      </aside>

      <div ref={top} className="mt-6 min-w-0 scroll-mt-24 lg:mt-0">
        {view === 'overview' && (
          <div className="space-y-10">
            <h2 className="sr-only">Overview</h2>
            <div className="grid gap-4 lg:grid-flow-row-dense lg:grid-cols-6">
              {watches && <SinceCard record={record} asks={asks.rows} />}
              {machine && <MachineCard asked={asked} />}
              {ideasCard}
              {calls.length > 0 && (
                <Card title={ACCOUNT_KEPT_COPY.callsTitle} href="#calls" action={ACCOUNT_KEPT_COPY.callsCardAction} className={calls.length > 1 ? tall : small}>
                  <CallsCardBody read={read} />
                </Card>
              )}
              {kept.length > 0 && (
                <Card title={ACCOUNT_KEPT_COPY.keptTitle} href="#kept" action={ACCOUNT_KEPT_COPY.keptCardAction} className={kept.length > 1 || kept[0]?.ref.startsWith('figure:') ? tall : small}>
                  <KeptCardBody read={read} />
                </Card>
              )}
              {!read.me.name && (
                <Card title={HOME_COPY.about.title} href="#hold" action={HOME_COPY.about.cardAction} className={small}>
                  <p>{HOME_COPY.about.cardBody}</p>
                </Card>
              )}
              {stories.length > 0 && (
                <Card title={ACCOUNT_STORIES_COPY.title} href="#stories" action={ACCOUNT_STORIES_COPY.cardAction} className={small}>
                  <p>{ACCOUNT_STORIES_COPY.card(stories.length, stories.filter(storyFinished).length)}</p>
                </Card>
              )}
              {asks.count > 0 && (
                <Card title={ACCOUNT_ASKS_COPY.title} href="#asks" action={ACCOUNT_ASKS_COPY.cardAction} className={(asks.rows?.length ?? 0) > 1 ? tall : small}>
                  <AsksCardBody state={asks} />
                </Card>
              )}
              <Card title="Email" href="#email" action="Choose your emails" className={small}>
                <p>Lab stories and Stack release notes from the newsletter, each with its own switch.</p>
              </Card>
              <Card title="Help" href="#help" action="Get help" className={small}>
                <p>Write to us at support@stackassay.com.</p>
              </Card>
            </div>
          </div>
        )}

        {view === 'ideas' && <YourIdeas email={data.email} onDeleted={onReaderGone} />}

        {view === 'calls' && <YourCallsView />}
        {view === 'kept' && <KeptView />}
        {view === 'stories' && <YourStoriesView />}
        {view === 'asks' && <YourAsks state={asks} />}

        {view === 'hold' && (
          <div className="space-y-12">
            <AboutYou />
            <WhatWeHold />
            <Passkeys base={base} session={session} />
          </div>
        )}
        {view === 'email' && <AccountEmail base={base} session={session} />}
        {view === 'help' && <Help email={data.email} />}
      </div>
    </div>
  )
}

/** One bento card: what it holds in a few lines, and one step into its view. Never a panel inside (DESIGN.md, T10). */
function Card({ title, href, action, className = '', children }: { title: string; href: string; action: string; className?: string; children: ReactNode }) {
  return (
    <Panel className={`flex flex-col p-5 ${className}`}>
      <h3 className="text-[18px] font-semibold text-ink">{title}</h3>
      <div className="mt-2 flex-1 text-[15.5px] text-ink-2">{children}</div>
      <p className="mt-4 text-[15px]">
        <a className={link} href={href}>
          {action}
        </a>
      </p>
    </Panel>
  )
}

/** The newsletter email this address gets, and the saved read's own notice. */
function AccountEmail({ base, session }: { base: string; session: string }) {
  const call = useCallback(
    async (c?: PrefsChange) => {
      try {
        const r = await accountEmail(base, session, c)
        return r.ok && !r.body.error ? { ok: true as const, view: r.body } : { ok: false as const, error: r.body.error ?? 'Your email settings did not load. Try again in a moment.' }
      } catch {
        return { ok: false as const, error: 'Your email settings did not load. Try again in a moment.' }
      }
    },
    [base, session],
  )
  const load = useCallback(() => call(), [call])
  return (
    <section aria-labelledby="email-title">
      <h2 id="email-title" className={h2}>
        Email
      </h2>
      <p className="mt-3 max-w-3xl text-[16px] text-ink-2">
        Lab stories and Stack release notes from the newsletter.
      </p>
      <div className="mt-4">
        <EmailTopics load={load} change={call} idPrefix="account-email" />
      </div>
      <ReadNotice base={base} session={session} />
    </section>
  )
}

/** One place for the words, so a test and the prose check read what ships. */
export const READ_NOTICE_COPY = {
  legend: 'Your saved read',
  label: 'Email me when something changes on an idea brief in my saved read, or on a claim I called',
  note: 'At most one email in seven days, with what changed on each brief and claim. It is off until you turn it on, and every one has a link that turns it off.',
  failed: 'That did not go through. Try again in a moment.',
}

/**
 * The switch for the "your saved read changed" email, for a reader who saved a read: off until they turn it on, and
 * changed the moment it is pressed. Nothing is drawn for an address with no saved
 * read, or while the Worker has not answered.
 */
function ReadNotice({ base, session }: { base: string; session: string }) {
  const [on, setOn] = useState<boolean | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    accountNotice(base, session).then(
      (r) => live && r.ok && r.body.reader && setOn(Boolean(r.body.on)),
      () => undefined,
    )
    return () => {
      live = false
    }
  }, [base, session])
  if (on === null) return null
  const toggle = async (next: boolean) => {
    setOn(next)
    setFailed(false)
    const r = await accountNotice(base, session, next).catch(() => null)
    if (!r?.ok || r.body.on !== next) {
      setOn(!next)
      setFailed(true)
    }
  }
  return (
    <fieldset className="mt-6 max-w-3xl">
      <legend className="text-[15px] font-medium text-ink">{READ_NOTICE_COPY.legend}</legend>
      <label htmlFor="account-read-notice" className="mt-2 flex items-start gap-2 text-[16px] text-ink">
        <input id="account-read-notice" type="checkbox" className="mt-1 size-4 accent-accent" checked={on} onChange={(e) => void toggle(e.target.checked)} />
        {READ_NOTICE_COPY.label}
      </label>
      <p className="mt-2 text-[15px] text-ink-3">{READ_NOTICE_COPY.note}</p>
      {failed && (
        <p className="mt-2 text-[15px] text-warn" role="alert">
          {READ_NOTICE_COPY.failed}
        </p>
      )}
    </fieldset>
  )
}

function Help({ email }: { email: string }) {
  return (
    <section aria-labelledby="help-title">
      <h2 id="help-title" className={h2}>
        Help
      </h2>
      <p className="mt-3 text-[16px] text-ink-2">Write to us about anything. The email below already names your account, so we can find it straight away.</p>
      <a className={`${secondary} mt-4`} href={supportMailto(email)}>
        Email support
      </a>
      <p className="mt-3 text-[15px] text-ink-3">support@stackassay.com</p>
    </section>
  )
}
