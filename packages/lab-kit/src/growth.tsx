import { useEffect, useState, type FormEvent } from 'react'
import { askAsReader, useKnownEmail } from './reader-account'

/** An ask's line once sent by a signed-in reader: the account proved the address, so no email to confirm. */
export const ASKED_SIGNED_IN = 'Counted, with your account. We write to you when this is out.'

/**
 * Growth slots for the public site: the in-house newsletter for the email list and the enterprise form (ADR 0033),
 * Cloudflare Web Analytics (ADR 0018) and Google Analytics 4. Each stays inert until a build sets its env var, so dev
 * builds and forks send nothing:
 *   VITE_NEWSLETTER_URL   the newsletter Worker's origin; forms POST to <origin>/subscribe and <origin>/contact
 *   VITE_ANALYTICS_TOKEN  the Cloudflare Web Analytics site token
 *   VITE_ANALYTICS_SRC    optional override of the beacon script URL
 *   VITE_GA_ID            the GA4 measurement id (G-…); funnel events go through `track()`
 * CI sets them from repository variables (.github/workflows/ci.yml). None of them is a secret: all end up in the page.
 */
type Env = { VITE_NEWSLETTER_URL?: string; VITE_ANALYTICS_SRC?: string; VITE_ANALYTICS_TOKEN?: string; VITE_GA_ID?: string }

export const CLOUDFLARE_BEACON = 'https://static.cloudflareinsights.com/beacon.min.js'

function env(): Env {
  try {
    const e = (import.meta as ImportMeta & { env?: Env }).env
    return { VITE_NEWSLETTER_URL: e?.VITE_NEWSLETTER_URL, VITE_ANALYTICS_SRC: e?.VITE_ANALYTICS_SRC, VITE_ANALYTICS_TOKEN: e?.VITE_ANALYTICS_TOKEN, VITE_GA_ID: e?.VITE_GA_ID }
  } catch {
    return {}
  }
}

/** The beacon script's src and data attributes, or null when no token is configured. */
export function analyticsScript(config: Env): { src: string; cfBeacon: string } | null {
  const token = config.VITE_ANALYTICS_TOKEN?.trim()
  if (!token) return null
  return { src: config.VITE_ANALYTICS_SRC?.trim() || CLOUDFLARE_BEACON, cfBeacon: JSON.stringify({ token }) }
}

/** The gtag.js URL for a GA4 measurement id, or null when the id is missing or malformed. Pure. */
export function gaScriptUrl(id?: string): string | null {
  const m = id?.trim()
  return m && /^G-[A-Z0-9]{4,}$/.test(m) ? `https://www.googletagmanager.com/gtag/js?id=${m}` : null
}

type Gtag = (...args: unknown[]) => void
type GaWindow = Window & { dataLayer?: unknown[]; gtag?: Gtag }

/** Events sent before the loader defined gtag, oldest first; a short list, since only page-load events land here. */
const pending: [string, Record<string, unknown>][] = []
const PENDING_MAX = 20

/**
 * Send a GA4 event (recommended names: view_item_list, select_item, begin_checkout, purchase, sign_up,
 * generate_lead). Callers never need to check: without GA configured the event goes nowhere. An event sent before
 * the loader has run is held and sent once it has: a component's mount effect runs before `useGoogleAnalytics` in
 * the page shell above it, so a page-load event (the pricing page's view_item_list) used to be dropped.
 */
export function track(event: string, params: Record<string, unknown> = {}): void {
  if (typeof window === 'undefined') return
  const g = (window as GaWindow).gtag
  if (typeof g === 'function') g('event', event, params)
  else if (pending.length < PENDING_MAX) pending.push([event, params])
}

/** Sends the held events through gtag, in order, and empties the list. The loader calls it after `config`. */
export function flushTracked(g: Gtag | undefined = typeof window === 'undefined' ? undefined : (window as GaWindow).gtag): number {
  if (typeof g !== 'function') return 0
  const held = pending.splice(0)
  for (const [event, params] of held) g('event', event, params)
  return held.length
}

/* ---- Internal traffic: the founder's own browsers and test purchases stay out of Google Analytics ---- */

export const INTERNAL_KEY = 'lk.internal'

/**
 * `?internal=1` on any page marks this browser as internal (kept in local storage), `?internal=0` clears it. GA4's
 * Internal Traffic filter (Active) drops every event tagged `traffic_type: internal`; an IP rule in the Google tag
 * covers the founder's home network, this covers any other network. Pure apart from storage.
 */
export function isInternal(search = typeof window === 'undefined' ? '' : window.location.search): boolean {
  try {
    const flag = new URLSearchParams(search).get('internal')
    if (flag === '1') localStorage.setItem(INTERNAL_KEY, '1')
    if (flag === '0') localStorage.removeItem(INTERNAL_KEY)
    return localStorage.getItem(INTERNAL_KEY) === '1'
  } catch {
    return false
  }
}

/** Loads gtag.js once and configures the measurement id (page_view is sent by config). */
export function useGoogleAnalytics(id: string | undefined = env().VITE_GA_ID): void {
  const src = gaScriptUrl(id)
  useEffect(() => {
    if (!src || document.querySelector('script[data-lk-ga]')) return
    const w = window as GaWindow
    w.dataLayer = w.dataLayer || []
    // gtag queues into dataLayer until the script arrives; if it never does (blocked), events just stay queued.
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments)
    }
    w.gtag('js', new Date())
    // An internal browser tags every event, so GA4's Internal Traffic filter drops them.
    w.gtag('config', id!.trim(), isInternal() ? { traffic_type: 'internal' } : {})
    // Events from mount effects below this hook ran first; send them now, after config, so they carry it.
    flushTracked(w.gtag)
    const s = document.createElement('script')
    s.async = true
    s.src = src
    s.dataset.lkGa = ''
    document.head.appendChild(s)
  }, [src, id])
}

/* ---- Attribution: where a buyer came from, for the Checkout Session (the fulfilment Worker's src/ga.ts) ---- */

export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const

/**
 * A link a reader copies from one of our pages, tagged so a visit from it can be told from any other: the same four
 * tags every link back to the site carries, with the reader as the source. `content` names the thing linked to
 * (`claim-tax-agents-arithmetic`) and never a person. Pure.
 */
export function copiedLink(url: string, content: string): string {
  const u = new URL(url)
  const token = content.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '')
  u.searchParams.set('utm_source', 'reader')
  u.searchParams.set('utm_medium', 'referral')
  u.searchParams.set('utm_campaign', 'copied-link')
  u.searchParams.set('utm_content', token)
  return u.toString()
}
export type Attribution = Partial<Record<(typeof UTM_KEYS)[number] | 'ref', string>>
/** Where on the site a list form was: the placement's slug and the page's path, so the list can be read per placement. */
export type Placed = Attribution & { place?: string; page?: string }
export const ATTRIBUTION_KEY = 'lk.attribution'
/** A remembered source counts for 30 days, like GA's default campaign timeout. */
export const ATTRIBUTION_TTL_MS = 30 * 86_400_000

/**
 * What a page load says about the visit's source: its UTM tags, and the referring host when it is another site. Null
 * when it says nothing (a visit from our own pages, or typed in), so the last real source is kept. Pure.
 */
export function attributionFromLanding(search: string, referrer: string, ownHost: string): Attribution | null {
  const q = new URLSearchParams(search)
  const out: Attribution = {}
  for (const k of UTM_KEYS) {
    const v = q.get(k)?.trim().slice(0, 100)
    if (v) out[k] = v
  }
  try {
    const host = referrer ? new URL(referrer).hostname.replace(/^www\./, '') : ''
    const own = ownHost.replace(/^www\./, '')
    if (host && host !== own && !host.endsWith(`.${own}`)) out.ref = host
  } catch {
    // An unparseable referrer is no source.
  }
  return Object.keys(out).length ? out : null
}

/** Remember this page load's source, if it has one (last real source wins). Safe without storage. */
export function rememberAttribution(nowMs = Date.now()): void {
  if (typeof window === 'undefined') return
  const a = attributionFromLanding(window.location.search, document.referrer, window.location.hostname)
  if (!a) return
  try {
    localStorage.setItem(ATTRIBUTION_KEY, JSON.stringify({ ...a, at: nowMs }))
  } catch {
    // Storage blocked: no attribution, nothing else changes.
  }
}

/** The remembered source, or {} when none or older than 30 days. Pure apart from reading storage. */
export function readAttribution(nowMs = Date.now()): Attribution {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(ATTRIBUTION_KEY)
    const v = raw ? (JSON.parse(raw) as Attribution & { at?: number }) : null
    if (!v || typeof v.at !== 'number' || nowMs - v.at > ATTRIBUTION_TTL_MS) return {}
    const out: Attribution = {}
    for (const k of [...UTM_KEYS, 'ref'] as const) if (typeof v[k] === 'string') out[k] = v[k]
    return out
  } catch {
    return {}
  }
}

/**
 * GA4's client and session ids from its first-party cookies, so the Worker's server-side purchase joins the same user
 * and session. `_ga` is `GA1.1.<client id>`; `_ga_<id>` is `GS1.1.<session id>.…` or `GS2.1.s<session id>$o…`. Empty
 * when GA is off or blocked. Synchronous, so checkout never waits on it. Pure.
 */
export function gaIdsFromCookies(cookie: string, id: string | undefined): { ga_cid?: string; ga_sid?: string } {
  const jar = new Map(cookie.split(';').map((c) => c.trim().split('=') as [string, string]).filter(([k, v]) => k && v))
  const out: { ga_cid?: string; ga_sid?: string } = {}
  const cid = jar.get('_ga')?.match(/^GA\d\.\d\.(\d+\.\d+)$/)?.[1]
  if (cid) out.ga_cid = cid
  const m = id?.trim().match(/^G-([A-Z0-9]+)$/)?.[1]
  const sess = m ? jar.get(`_ga_${m}`) : undefined
  const sid = sess?.match(/^GS1\.\d\.(\d+)\./)?.[1] ?? sess?.match(/^GS2\.\d\.s(\d+)/)?.[1]
  if (sid) out.ga_sid = sid
  return out
}

/** This browser's GA ids (see gaIdsFromCookies). */
export const gaIds = (id: string | undefined = env().VITE_GA_ID) => (typeof document === 'undefined' ? {} : gaIdsFromCookies(document.cookie, id))

/** Remembers the visit's source on every page (the shell calls it once). */
export function useAttribution(): void {
  useEffect(() => rememberAttribution(), [])
}

/** The path as the list stores it: lower case, only the characters a page address here uses, 100 at most. Pure. */
export function pagePath(pathname: string): string {
  const p = pathname.toLowerCase().replace(/[^a-z0-9/_-]/g, '').slice(0, 100)
  return p.startsWith('/') ? p : '/'
}

/** The visit's remembered source with where this form is: its placement and the page it is on. */
export function placedAttribution(place: string): Placed {
  return { ...readAttribution(), place, page: pagePath(typeof window === 'undefined' ? '/' : window.location.pathname) }
}

/** The newsletter Worker's subscribe endpoint, or null when the build has none. Pure. */
export function subscribeEndpoint(origin?: string): string | null {
  const o = origin?.trim().replace(/\/+$/, '')
  return o ? `${o}/subscribe` : null
}

/** The newsletter Worker's enterprise inquiry endpoint, or null when the build has none. Pure. */
export function contactEndpoint(origin: string | undefined = env().VITE_NEWSLETTER_URL): string | null {
  const o = origin?.trim().replace(/\/+$/, '')
  return o ? `${o}/contact` : null
}

/**
 * An inquiry for the team. `topic: 'stack'` is a Stack request (`stacks`: the Stack ids chosen); `topic: 'build'` a
 * request for help building an idea brief, which names the brief in its message; otherwise enterprise.
 */
export interface Inquiry { name: string; email: string; company: string; message: string; website?: string; topic?: 'enterprise' | 'stack' | 'build' | 'missed'; /** For `missed`: the page that shows it, and the sender's consent. */ url?: string; consent?: boolean; stacks?: string[] }

/** Send an inquiry to the team. `website` is the honeypot a person never fills. */
export async function sendInquiry(endpoint: string, q: Inquiry, fetcher: typeof fetch = fetch): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const r = await fetcher(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...q, website: q.website ?? '' }) })
    if (r.ok) return { ok: true }
    const body = (await r.json().catch(() => ({}))) as { error?: string }
    return { ok: false, error: body.error ?? 'Something went wrong. Try again in a minute.' }
  } catch {
    return { ok: false, error: 'Could not reach us. Try again in a minute, or email team@stackassay.com.' }
  }
}

/**
 * What a reader told us with a form: the brief they asked about, the field they picked, whether they said they would
 * build the brief, and (`want`) the key of something they asked the lab for. Kept with their address, so the weekly
 * email can carry briefs from their field and their account can list what they asked for.
 */
export interface Interest { idea?: string; field?: string; build?: boolean; want?: string }

/**
 * Ask the Worker to send a confirmation email. `website` is the honeypot a person never fills; `attribution` the visit's
 * remembered UTM tags and referring site, if any, so list growth can be read per channel (as book requests already are).
 */
export async function subscribe(endpoint: string, email: string, website = '', attribution: Placed = {}, fetcher: typeof fetch = fetch, interest?: Interest): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const r = await fetcher(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, website, topics: ['stories', 'stacks'], attribution, ...(interest ? { interest } : {}) }) })
    if (r.ok) return { ok: true }
    const body = (await r.json().catch(() => ({}))) as { error?: string }
    return { ok: false, error: body.error ?? 'Something went wrong. Try again in a minute.' }
  } catch {
    return { ok: false, error: 'Could not reach the sign-up service. Try again in a minute.' }
  }
}

/** The newsletter Worker's book endpoint, or null when the build has none. Pure. */
export function bookEndpoint(origin: string | undefined = env().VITE_NEWSLETTER_URL): string | null {
  const o = origin?.trim().replace(/\/+$/, '')
  return o ? `${o}/book` : null
}

/**
 * Ask for a lab book (EPUB and PDF). The Worker emails a download link once the address is confirmed (double opt-in;
 * at once for an address already confirmed). `website` is the honeypot; `attribution` the visit's UTMs, if any.
 */
export async function requestBook(endpoint: string, email: string, book: string, website = '', attribution: Placed = {}, fetcher: typeof fetch = fetch): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const r = await fetcher(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, book, website, topics: ['stories', 'stacks'], attribution }) })
    if (r.ok) return { ok: true }
    const body = (await r.json().catch(() => ({}))) as { error?: string }
    return { ok: false, error: body.error ?? 'Something went wrong. Try again in a minute.' }
  } catch {
    return { ok: false, error: 'Could not reach the sign-up service. Try again in a minute.' }
  }
}

/**
 * The book confirmation lands on the book's page with `?got=<code>` (an hour, signed by the newsletter Worker). Read it
 * once and take it out of the address bar during the first render, before analytics reads the page's URL. Browser only.
 */
let claimTaken: string | null | undefined
export function takeBookClaim(): string | null {
  if (typeof window === 'undefined') return null
  // Once per page load: React may run a state initializer twice (StrictMode), and the URL is clean after the first
  if (claimTaken !== undefined) return claimTaken
  const u = new URL(window.location.href)
  claimTaken = u.searchParams.get('got')
  if (claimTaken) {
    u.searchParams.delete('got')
    window.history.replaceState(null, '', u.pathname + u.search + u.hash)
  }
  return claimTaken
}

interface BookLinkView { slug: string; name: string; epub: string; pdf: string }

/** After confirming: the download links for the book(s) just confirmed, swapped from the claim code. */
export function BookReady({ code, origin = env().VITE_NEWSLETTER_URL }: { code: string; origin?: string }) {
  const base = origin?.trim().replace(/\/+$/, '')
  const [state, setState] = useState<{ s: 'loading' } | { s: 'ready'; books: BookLinkView[]; days: number } | { s: 'error'; error: string }>({ s: 'loading' })
  useEffect(() => {
    if (!base) return setState({ s: 'error', error: 'Your book links are in your email.' })
    fetch(`${base}/books/claim?c=${encodeURIComponent(code)}`)
      .then(async (r) => {
        const j = (await r.json().catch(() => ({}))) as { books?: BookLinkView[]; days?: number; error?: string }
        if (!r.ok || !j.books) throw new Error(j.error ?? 'Your book links are in your email.')
        setState({ s: 'ready', books: j.books, days: j.days ?? 7 })
        track('book_download_ready', { books: j.books.map((b) => b.slug).join(',') })
      })
      .catch((e: Error) => setState({ s: 'error', error: e.message }))
  }, [base, code])
  return (
    <div role="status">
      <h2 className="font-semibold text-ink">You are subscribed. Your book is ready.</h2>
      {state.s === 'loading' && <p className="mt-1 text-sm text-ink-2">Getting your download links.</p>}
      {state.s === 'error' && <p className="mt-1 text-sm text-ink-2">{state.error}</p>}
      {state.s === 'ready' && (
        <>
          <p className="mt-1 text-sm text-ink-2">The same links are in your email, and they work for {state.days} days.</p>
          {state.books.map((b) => (
            <div key={b.slug} className="mt-3">
              {state.books.length > 1 && <p className="text-sm font-medium text-ink">{b.name}</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                <a href={b.epub} className="rounded bg-ink px-4 py-2 text-sm font-medium text-bg hover:opacity-85">Download the EPUB</a>
                <a href={b.pdf} className="rounded border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-accent">Download the PDF</a>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  )
}

/** The form that gives a lab book: email in, a link to the EPUB and PDF by email after confirming. */
export function BookForm({ book, title, origin = env().VITE_NEWSLETTER_URL, idPrefix = 'book', place = 'book-page' }: { book: string; title: string; origin?: string; idPrefix?: string; place?: string }) {
  const endpoint = bookEndpoint(origin)
  const [state, setState] = useState<{ s: 'idle' | 'sending' | 'sent' } | { s: 'error'; error: string }>({ s: 'idle' })
  if (!endpoint) return <p className="text-sm text-ink-2">The book form is not set up in this build.</p>
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setState({ s: 'sending' })
    const r = await requestBook(endpoint!, String(f.get('email') ?? ''), book, String(f.get('website') ?? ''), placedAttribution(place))
    if (r.ok) track('generate_lead', { method: 'book', book, from: place })
    setState(r.ok ? { s: 'sent' } : { s: 'error', error: r.error })
  }
  if (state.s === 'sent')
    return <p className="text-sm text-ai" role="status">Check your inbox. Confirm your address and the link to {title} (EPUB and PDF) follows by email.</p>
  return (
    <form onSubmit={onSubmit}>
      <div className="flex flex-wrap gap-2">
        <EmailField id={`${idPrefix}-email`} className="min-w-[12rem] flex-1 rounded border border-line bg-surface px-3 py-2 text-sm text-ink" />
        {/* Honeypot: hidden from people and assistive tech; bots that fill it are ignored by the Worker. */}
        <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <button type="submit" disabled={state.s === 'sending'} className="rounded bg-ink px-4 py-2 text-sm font-medium text-bg hover:opacity-85 disabled:opacity-60">
          {state.s === 'sending' ? 'Sending' : 'Email me the book'}
        </button>
      </div>
      {state.s === 'error' && <p className="mt-2 text-sm text-warn" role="alert">{state.error}</p>}
      <p className="mt-2 text-xs text-ink-3"><a href="/privacy/" className="text-accent underline">How we keep your address</a></p>
    </form>
  )
}

/** Loads the analytics beacon once per page when configured. */
export function useAnalytics(config: Env = env()): void {
  const script = analyticsScript(config)
  const src = script?.src
  const cfBeacon = script?.cfBeacon
  useEffect(() => {
    if (!src || !cfBeacon || document.querySelector('script[data-lk-analytics]')) return
    const s = document.createElement('script')
    s.defer = true
    s.src = src
    s.dataset.lkAnalytics = ''
    s.dataset.cfBeacon = cfBeacon
    document.head.appendChild(s)
  }, [src, cfBeacon])
}

/**
 * "Tell me when it is ready", for a product that is not sold yet or is off sale: the same double opt-in as the sign-up
 * (the list already carries a note when a Stack ships, so nothing new is stored), counted per product in analytics.
 * Renders nothing until VITE_NEWSLETTER_URL is set, so an app without the list (an instance) shows no form.
 */
export function NotifyForm({ item, label = 'Email me when it is ready', origin = env().VITE_NEWSLETTER_URL, idPrefix = 'notify', interest, place = 'notify', note = 'You join our list: one email per lab story and a note when a Stack ships.', sentLine = 'Check your inbox for a confirmation link.', onSent }: { item: string; /** The line once sent; the Worker never says whether an address is already on the list. */ sentLine?: string; label?: string; origin?: string; idPrefix?: string; /** What the reader is asking about, kept with their address. */ interest?: Interest; place?: string; /** What joining means, under the form. */ note?: string; /** Called once the Worker took the form. */ onSent?: () => void }) {
  const endpoint = subscribeEndpoint(origin)
  const [state, setState] = useState<{ s: 'idle' | 'sending' | 'sent' } | { s: 'error'; error: string }>({ s: 'idle' })
  const known = useKnownEmail()
  // Signed in, an ask goes through the account: no confirmation email, so the sent line says so (2026-12-08).
  const viaAccount = Boolean(known && interest?.want)
  if (!endpoint) return null
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setState({ s: 'sending' })
    const r = viaAccount ? await askAsReader(interest!.want!) : await subscribe(endpoint!, String(f.get('email') ?? ''), String(f.get('website') ?? ''), placedAttribution(place), fetch, interest)
    if (r.ok) {
      track('generate_lead', { method: 'notify', item, from: place })
      onSent?.()
    }
    setState(r.ok ? { s: 'sent' } : { s: 'error', error: r.error })
  }
  if (state.s === 'sent')
    return <p className="text-[15px] text-ai" role="status">{viaAccount ? ASKED_SIGNED_IN : sentLine}</p>
  return (
    <form onSubmit={onSubmit}>
      <div className="flex flex-wrap gap-2">
        <EmailField id={`${idPrefix}-email`} className="min-w-[13rem] flex-1 rounded border border-line bg-surface px-3 py-2.5 text-[16px] text-ink" />
        {/* Honeypot: hidden from people and assistive tech; bots that fill it are ignored by the Worker. */}
        <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <button type="submit" disabled={state.s === 'sending'} className="grow rounded bg-ink px-4 py-2.5 text-[16px] font-medium whitespace-nowrap text-bg hover:opacity-85 disabled:opacity-60 sm:grow-0">
          {state.s === 'sending' ? 'Sending' : label}
        </button>
      </div>
      {state.s === 'error' && <p className="mt-2 text-[15px] text-warn" role="alert">{state.error}</p>}
      <p className="mt-2 text-[14px] text-ink-3">
        {note} <a href="/privacy/" className="text-accent underline">How we keep your address</a>
      </p>
    </form>
  )
}

/** Is the email sign-up configured in this build? (It renders at the foot of every page when it is.) */
export function signupEnabled(): boolean {
  return Boolean(subscribeEndpoint(env().VITE_NEWSLETTER_URL))
}

/** One email per lab story, double opt-in. Renders nothing until VITE_NEWSLETTER_URL is set. */
export function SignUp({ origin = env().VITE_NEWSLETTER_URL }: { origin?: string }) {
  const endpoint = subscribeEndpoint(origin)
  const [state, setState] = useState<{ s: 'idle' | 'sending' | 'sent' } | { s: 'error'; error: string }>({ s: 'idle' })
  if (!endpoint) return null
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setState({ s: 'sending' })
    const r = await subscribe(endpoint!, String(f.get('email') ?? ''), String(f.get('website') ?? ''), placedAttribution('footer'))
    if (r.ok) track('sign_up', { method: 'newsletter', from: 'footer' })
    setState(r.ok ? { s: 'sent' } : { s: 'error', error: r.error })
  }
  return (
    <section id="signup" aria-labelledby="signup-title" className="mx-auto max-w-7xl scroll-mt-32 px-4 pb-10 sm:px-6">
      <div className="rounded-md border border-line bg-surface p-5 sm:flex sm:items-center sm:gap-6">
        <div className="sm:flex-1">
          <h2 id="signup-title" className="font-semibold text-ink">One email per lab story</h2>
          <p className="mt-1 text-sm text-ink-2">Why a trend matters, who the players are and what our lab measured, and a note when a Stack ships. No vendor money, and no tracking pixels in the emails.</p>
        </div>
        {state.s === 'sent' ? (
          <p className="mt-3 text-sm text-ai sm:mt-0" role="status">Check your inbox for a confirmation link.</p>
        ) : (
          <form onSubmit={onSubmit} className="mt-3 sm:mt-0">
            <div className="flex gap-2">
              <EmailField id={"signup-email"} className="min-w-0 flex-1 rounded border border-line bg-bg px-3 py-2 text-sm text-ink sm:w-64" />
              {/* Honeypot: hidden from people and assistive tech; bots that fill it are ignored by the Worker. */}
              <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
              <button type="submit" disabled={state.s === 'sending'} className="rounded bg-ink px-4 py-2 text-sm font-medium text-bg hover:opacity-85 disabled:opacity-60">
                {state.s === 'sending' ? 'Sending' : 'Subscribe'}
              </button>
            </div>
            {state.s === 'error' && <p className="mt-2 text-sm text-warn" role="alert">{state.error}</p>}
          </form>
        )}
      </div>
    </section>
  )
}

/**
 * A list ask inside a page, at the point the reader has got its value (a Signal read's claims, say): the same double
 * opt-in as the sign-up at the foot, with where it sits (`place`) sent along so the list can be read per placement.
 * Renders nothing until VITE_NEWSLETTER_URL is set, so an app without the list (an instance) shows no form.
 */
export function ListAsk({ place, title = 'Get the lab’s next result by email', note = 'At most one email a week, with each new Signal read and lab story, and a note when a Stack ships. No vendor money, and no tracking pixels in the emails.', origin = env().VITE_NEWSLETTER_URL, idPrefix = 'list-ask', interest, wide }: { place: string; title?: string; /** What the email is, under the title. */ note?: string; origin?: string; idPrefix?: string; /** What the reader is asking about, kept with their address. */ interest?: Interest; /** Fill the width of the page's content, words on the left and the form on the right, in place of the narrow box. */ wide?: boolean }) {
  const endpoint = subscribeEndpoint(origin)
  const [state, setState] = useState<{ s: 'idle' | 'sending' | 'sent' } | { s: 'error'; error: string }>({ s: 'idle' })
  if (!endpoint) return null
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setState({ s: 'sending' })
    const r = await subscribe(endpoint!, String(f.get('email') ?? ''), String(f.get('website') ?? ''), placedAttribution(place), fetch, interest)
    if (r.ok) track('sign_up', { method: 'newsletter', from: place })
    setState(r.ok ? { s: 'sent' } : { s: 'error', error: r.error })
  }
  return (
    <section aria-labelledby={`${idPrefix}-title`} className={`rounded-md border border-line bg-surface p-5 ${wide ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:items-center lg:gap-8' : 'max-w-3xl'}`}>
      <div>
        <h2 id={`${idPrefix}-title`} className="text-[17px] font-semibold text-ink">{title}</h2>
        <p className="mt-1 text-[15px] text-ink-2">{note}</p>
      </div>
      {state.s === 'sent' ? (
        <p className="mt-3 text-[15px] text-ai" role="status">Check your inbox for a confirmation link.</p>
      ) : (
        <form onSubmit={onSubmit} className={wide ? 'mt-3 lg:mt-0' : 'mt-3'}>
          <div className="flex flex-wrap gap-2">
            <EmailField id={`${idPrefix}-email`} className="min-w-[13rem] flex-1 rounded border border-line bg-bg px-3 py-2.5 text-[16px] text-ink" />
            {/* Honeypot: hidden from people and assistive tech; bots that fill it are ignored by the Worker. */}
            <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            <button type="submit" disabled={state.s === 'sending'} className="rounded bg-ink px-4 py-2.5 text-[16px] font-medium whitespace-nowrap text-bg hover:opacity-85 disabled:opacity-60">
              {state.s === 'sending' ? 'Sending' : 'Subscribe'}
            </button>
          </div>
          {state.s === 'error' && <p className="mt-2 text-[15px] text-warn" role="alert">{state.error}</p>}
          <p className="mt-2 text-[14px] text-ink-3"><a href="/privacy/" className="text-accent underline">How we keep your address</a></p>
        </form>
      )}
    </section>
  )
}

/**
 * A list form's address: the field, or for a signed-in reader their account's address as a line and a hidden value,
 * so a signed-in reader never types it again (the founder, 2026-12-08).
 */
export function EmailField({ id, className }: { id: string; className: string }) {
  const known = useKnownEmail()
  if (known)
    return (
      <span className="inline-flex min-w-0 flex-1 items-center text-[15px] text-ink-2">
        <input type="hidden" name="email" value={known} />
        <span className="truncate">As {known}</span>
      </span>
    )
  return (
    <>
      <label htmlFor={id} className="sr-only">
        Email address
      </label>
      <input id={id} name="email" type="email" required autoComplete="email" placeholder="you@company.com" className={className} />
    </>
  )
}
