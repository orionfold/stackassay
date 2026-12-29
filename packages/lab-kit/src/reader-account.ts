import { useEffect, useSyncExternalStore } from 'react'
import { ACCOUNT_EVENT, ACCOUNT_SESSION_KEY, accountSessionEmail, liveAccountSession, setAccountSession } from './account-session'
import { useReaderRead, setWho } from './reader'
import { clearRead, haveFields, loadRead, mergeStories, READER_EVENT, READER_OWNER_KEY, READER_REV_KEY, READER_SENT_KEY, storeRead, type ReaderCalled, type ReaderIdea, type ReaderKept, type ReaderRead, type ReaderStory } from './reader'

/**
 * A reader's read, kept with an account (ADR 0042). The read lives in the browser until its reader saves it
 * (reader.ts). Save sends it with an email to the fulfilment Worker, which emails a sign-in link; once the reader is
 * signed in and holds a saved read, this browser's copy and the account's are kept the same: a change here goes up a
 * moment later, and a browser that comes back behind takes the account's copy and says so. A signed-in buyer who never
 * saved a read sends nothing until they press Save.
 *
 * The rules for which copy wins are pure (`reconcile`); the rest is one small store for the page, started once.
 */

/** The part of a read an account keeps: the briefs and what the reader brings. Where they last were stays here. */
export interface SavedRead {
  ideas: Record<string, ReaderIdea>
  me: ReaderRead['me']
  /** What the reader kept and the calls they made (ADR 0043). Absent where there are none, and on a copy kept before them. */
  kept?: ReaderRead['kept']
  calls?: ReaderRead['calls']
  /** Where the reader is in each lab story (2026-12-08). Absent where there are none, and on a copy kept before. */
  stories?: ReaderRead['stories']
}

export const savedPart = (r: ReaderRead): SavedRead => ({ ideas: r.ideas, me: r.me, ...(r.kept ? { kept: r.kept } : {}), ...(r.calls ? { calls: r.calls } : {}), ...(r.stories ? { stories: r.stories } : {}) })

const sorted = (o: Record<string, unknown>) => Object.entries(o).sort(([a], [b]) => a.localeCompare(b))
/** A read as one line of text, the same for two reads that say the same thing. Pure. */
export const readKey = (r: SavedRead): string =>
  JSON.stringify([
    sorted(r.ideas).map(([slug, i]) => [slug, sorted((i as ReaderIdea).answers), Boolean((i as ReaderIdea).shortlist), (i as ReaderIdea).depth ?? null, (i as ReaderIdea).seen ?? 0, (i as ReaderIdea).signer ?? null]),
    [...r.me.fields].sort(),
    r.me.team ?? null,
    // The account may still hand back a copy kept before 2026-12-06, where these two are `true`.
    haveFields(r.me.done, r.me.fields).sort(),
    haveFields(r.me.buyers, r.me.fields).sort(),
    r.me.builds ?? null,
    r.me.name ?? null,
    r.me.company ?? null,
    sorted(r.me.from ?? {}),
    sorted(r.kept ?? {}).map(([ref, k]) => [ref, (k as ReaderKept).at, (k as ReaderKept).words ?? null]),
    sorted(r.calls ?? {}).map(([ref, c]) => [ref, (c as ReaderCalled).call, (c as ReaderCalled).at, (c as ReaderCalled).was ?? null]),
    // Where the reader is in each story (2026-12-08): the part and the parts read through, not the moment.
    sorted(r.stories ?? {}).map(([slug, s]) => [slug, (s as ReaderStory).part, [...(s as ReaderStory).done].sort(), (s as ReaderStory).of ?? null]),
  ])

export const emptySaved = (r: SavedRead): boolean => !Object.keys(r.ideas).length && !r.me.fields.length && !r.me.team && !haveFields(r.me.done, r.me.fields).length && !haveFields(r.me.buyers, r.me.fields).length && !r.me.builds && !r.me.name && !r.me.company && !Object.keys(r.kept ?? {}).length && !Object.keys(r.calls ?? {}).length && !Object.keys(r.stories ?? {}).length

/** What the Worker says about the signed-in address (POST /account/read). */
export interface AccountRead {
  reader: boolean
  read: SavedRead | null
  rev: number | null
  /** A read sent with Save was waiting for this sign-in: taken into the account, or the account kept its own. */
  held?: 'taken' | 'kept' | null
}

/**
 * Which copy wins when a signed-in browser meets its account. Pure.
 *   none: the address never saved a read, so nothing is sent until its reader presses Save
 *   same: both say the same thing
 *   push: the browser's copy goes up (it is what was just saved, or it worked from the account's latest copy)
 *   pull: the account's copy replaces the browser's; `replaced` when the browser held something different
 */
export function reconcile(local: SavedRead, localRev: number | null, account: AccountRead): { do: 'none' | 'same' | 'push' } | { do: 'pull'; replaced: boolean } {
  if (!account.reader || !account.read) return { do: 'none' }
  if (readKey(local) === readKey(account.read)) return { do: 'same' }
  const mine = !emptySaved(local)
  if (mine && (account.held === 'taken' || localRev === account.rev || emptySaved(account.read))) return { do: 'push' }
  return { do: 'pull', replaced: mine }
}

export interface ReaderAccountState {
  /**
   * off: this build has no account behind it. out: not signed in. in: signed in, and nothing of the read is kept with
   * the account. kept: the account keeps the read, and this browser follows it.
   */
  mode: 'off' | 'out' | 'in' | 'kept'
  email: string | null
  /** The last change did not reach the account; it is still in this browser and goes up with the next one. */
  failed: boolean
  /** The account's copy replaced a different read in this browser. */
  replaced: boolean
  /** Not signed in, and a copy sent with Save waits for its sign-in link: the Worker holds it for 15 minutes. */
  held: boolean
}

/** How long the Worker holds a read sent with Save (its sign-in link's life). */
export const HELD_MS = 15 * 60 * 1000

let base: string | null = null
let state: ReaderAccountState = { mode: 'off', email: null, failed: false, replaced: false, held: false }
const listeners = new Set<() => void>()
const set = (next: Partial<ReaderAccountState>) => {
  state = { ...state, ...next }
  for (const l of listeners) l()
}

/** Where the account lives (the fulfilment Worker's origin), set by the site's pages; null where there is none. */
export function registerReaderAccount(o: { base: string | null }): void {
  base = o.base ? o.base.replace(/\/+$/, '') : null
  if (!base) set({ mode: 'off' })
  else if (state.mode === 'off') set({ mode: 'out' })
}

const localRev = (): number | null => {
  try {
    const v = localStorage.getItem(READER_REV_KEY)
    return v !== null && /^\d+$/.test(v) ? Number(v) : null
  } catch {
    return null
  }
}
const setLocalRev = (rev: number | null) => {
  try {
    if (rev === null) {
      localStorage.removeItem(READER_REV_KEY)
      localStorage.removeItem(READER_OWNER_KEY)
    } else {
      localStorage.setItem(READER_REV_KEY, String(rev))
      const who = accountSessionEmail(liveAccountSession())
      if (who) localStorage.setItem(READER_OWNER_KEY, who)
    }
  } catch {
    // Storage is off: the next page asks the account again.
  }
}

/**
 * Whether the copy in this browser is one another address's account keeps: it was synced for `owner`, and `email`
 * is now signed in. Such a copy is never sent to, or shown under, the address signing in. Pure.
 */
export const anothersCopy = (owner: string | null, email: string | null): boolean => Boolean(owner && email && owner !== email)

const localOwner = (): string | null => {
  try {
    return localStorage.getItem(READER_OWNER_KEY)
  } catch {
    return null
  }
}

/** Whether a copy sent with Save still waits, by this browser's note of when it was sent. */
let heldTimer: ReturnType<typeof setTimeout> | undefined
function heldNow(): boolean {
  clearTimeout(heldTimer)
  try {
    const until = Number(localStorage.getItem(READER_SENT_KEY))
    const left = until - Date.now()
    if (!(left > 0)) {
      localStorage.removeItem(READER_SENT_KEY)
      return false
    }
    heldTimer = setTimeout(() => set({ held: heldNow() }), Math.min(left, HELD_MS) + 50)
    return true
  } catch {
    return false
  }
}
const noteSent = (until: number | null) => {
  try {
    if (until === null) localStorage.removeItem(READER_SENT_KEY)
    else localStorage.setItem(READER_SENT_KEY, String(until))
  } catch {
    // Storage is off: the page says a copy waits for as long as it stays open.
  }
}

type Reply = { ok: boolean; status: number; body: AccountRead & { error?: string } }
async function call(path: string, body: unknown, session?: string): Promise<Reply> {
  const r = await fetch(`${base}${path}`, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session}` } : {}) }, body: JSON.stringify(body) })
  return { ok: r.ok, status: r.status, body: (await r.json().catch(() => ({}))) as Reply['body'] }
}

/** The read the account holds, as the last thing this page sent or took: a change is whatever differs from it. */
let synced: string | null = null

/** Put the account's copy in this browser, keeping where the reader last was, the line they closed and what they asked for here. */
function take(read: SavedRead, rev: number | null) {
  const was = loadRead()
  const last = was.last && read.ideas[was.last] ? was.last : Object.entries(read.ideas).sort((a, b) => b[1].at - a[1].at)[0]?.[0]
  synced = readKey(read)
  setLocalRev(rev)
  storeRead({ v: 1, ideas: read.ideas, me: read.me, ...(read.kept ? { kept: read.kept } : {}), ...(read.calls ? { calls: read.calls } : {}), ...(last ? { last } : {}), ...(was.nudged ? { nudged: true } : {}), ...(was.asks ? { asks: was.asks } : {}), ...(() => {
    // Where the reader is in the stories: the newer place of the two for each story, kept from either copy.
    const stories = mergeStories(was.stories, read.stories)
    return stories ? { stories } : {}
  })() })
}

let sending: Promise<void> | null = null
/** Send this browser's copy to the account; a browser that is behind takes the account's copy instead. */
async function push(session: string): Promise<void> {
  const read = savedPart(loadRead())
  const key = readKey(read)
  try {
    const r = await call('/account/read', { read, rev: localRev() }, session)
    if (r.status === 401) return signedOut()
    if (r.status === 409 && r.body.read) {
      take(r.body.read, r.body.rev)
      return set({ mode: 'kept', failed: false, replaced: true })
    }
    if (!r.ok) return set({ failed: true })
    synced = key
    setLocalRev(r.body.rev)
    set({ mode: 'kept', failed: false })
  } catch {
    set({ failed: true })
  }
}
function pushSoon(session: string, ms: number) {
  clearTimeout(timer)
  timer = setTimeout(() => {
    sending = (sending ?? Promise.resolve()).then(() => push(session))
  }, ms)
}
let timer: ReturnType<typeof setTimeout> | undefined

function signedOut() {
  // The Worker turned the session away (ended, or its secret changed): the read stays in this browser.
  setAccountSession(null)
}

let loading = 0
/** Ask the account what it holds for the signed-in address, and settle the two copies. */
async function load(): Promise<void> {
  if (!base) return
  const session = liveAccountSession()
  if (!session) {
    synced = null
    return set({ mode: 'out', email: null, failed: false, held: heldNow() })
  }
  // Signed in: whatever was held has been taken or dropped by the Worker on this sign-in's first read.
  noteSent(null)
  if (state.held) set({ held: false })
  const email = accountSessionEmail(session)
  // A copy another address's account keeps (its sign-in ended here without a sign-out) leaves before this one is met.
  if (anothersCopy(localOwner(), email)) {
    clearTimeout(timer)
    synced = null
    clearRead()
  }
  const mine = ++loading
  try {
    const r = await call('/account/read', {}, session)
    if (mine !== loading) return
    if (r.status === 401) return signedOut()
    if (!r.ok) return set({ mode: state.mode === 'kept' ? 'kept' : 'in', email, failed: state.mode === 'kept' })
    const step = reconcile(savedPart(loadRead()), localRev(), r.body)
    if (step.do === 'none') {
      synced = null
      setLocalRev(null)
      return set({ mode: 'in', email, failed: false })
    }
    if (step.do === 'pull') {
      take(r.body.read!, r.body.rev)
      return set({ mode: 'kept', email, failed: false, replaced: step.replaced })
    }
    setLocalRev(r.body.rev)
    synced = readKey(r.body.read!)
    set({ mode: 'kept', email, failed: false })
    if (step.do === 'push') pushSoon(session, 0)
  } catch {
    if (mine === loading) set({ mode: state.mode === 'kept' ? 'kept' : 'in', email, failed: state.mode === 'kept' })
  }
}

let started = false
/** Start following the account on this page: once, in the browser, wherever the header is drawn. */
export function startReaderSync(): void {
  if (started || typeof window === 'undefined' || !base) return
  started = true
  void load()
  window.addEventListener(ACCOUNT_EVENT, () => void load())
  window.addEventListener('storage', (e) => {
    if (e.key === ACCOUNT_SESSION_KEY) void load()
  })
  window.addEventListener('online', () => {
    const session = liveAccountSession()
    if (state.failed && state.mode === 'kept' && session) pushSoon(session, 0)
  })
  // A change made on this page, once the account keeps the read: send it a moment later.
  window.addEventListener(READER_EVENT, () => {
    if (state.mode !== 'kept') return
    const session = liveAccountSession()
    if (!session) return void load()
    if (readKey(savedPart(loadRead())) !== synced) pushSoon(session, 800)
  })
}

/**
 * Save from a browser that is not signed in: the read goes to the Worker with the address, and the Worker emails a
 * sign-in link. Nothing is an account until the link is used. Resolves false when it did not go through.
 */
export async function requestSaveRead(email: string, weekly: boolean): Promise<boolean> {
  if (!base) return false
  try {
    const r = await call('/account/save', { email, read: savedPart(loadRead()), rev: localRev(), weekly })
    if (r.ok) {
      noteSent(Date.now() + HELD_MS)
      set({ held: heldNow() })
    }
    return r.ok
  } catch {
    return false
  }
}

/** Save from a signed-in browser whose account keeps no read yet. Resolves false when it did not go through. */
export async function keepReadNow(): Promise<boolean> {
  const session = liveAccountSession()
  if (!base || !session) return false
  setLocalRev(null)
  await push(session)
  return state.mode === 'kept' && !state.failed
}

/** Delete the read from the account and from this browser. Resolves false when the account could not be reached. */
export async function deleteSavedRead(): Promise<boolean> {
  const session = liveAccountSession()
  if (!base || !session) return false
  try {
    const r = await call('/account/read/delete', {}, session)
    if (!r.ok) return false
  } catch {
    return false
  }
  // The account keeps nothing now, so the mode leaves 'kept' before the read is cleared: clearing tells this page,
  // and a page that still followed the account would send the empty read up and make the account again.
  set({ mode: 'in', failed: false, replaced: false })
  synced = null
  clearRead()
  clearTimeout(timer)
  return true
}

/** On signing out: a read the account keeps leaves this browser with the session; one that was never saved stays. */
export function forgetReadOnSignOut(): void {
  clearTimeout(timer)
  if (state.mode === 'kept') clearRead()
  synced = null
}

export const dismissReplaced = (): void => set({ replaced: false })

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
const OFF: ReaderAccountState = { mode: 'off', email: null, failed: false, replaced: false, held: false }
const OUT: ReaderAccountState = { ...OFF, mode: 'out' }

/** Where the read is kept, for the page: it follows sign-in, Save and every change. The built page reads signed out. */
export function useReaderAccount(): ReaderAccountState {
  useEffect(startReaderSync, [])
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => (base ? OUT : OFF),
  )
}

/** The signed-in reader's address, for a form that would ask for it (2026-12-08: never asked again); null when signed out. */
export function useKnownEmail(): string | null {
  const a = useReaderAccount()
  return (a.mode === 'in' || a.mode === 'kept') && a.email ? a.email : null
}

/**
 * What a form already knows about the reader (2026-12-08): the signed-in address, and the name and company they gave
 * once. `remember` keeps what a form was just given, so it is never asked again.
 */
export function useKnownWho(): { email: string | null; name: string | null; company: string | null; remember: (who: { name?: string; company?: string }) => void } {
  const email = useKnownEmail()
  const { read, change } = useReaderRead()
  return {
    email,
    name: read.me.name ?? null,
    company: read.me.company ?? null,
    remember: (who) => {
      const keep = Object.fromEntries(Object.entries(who).filter(([, v]) => v && v.trim())) as { name?: string; company?: string }
      if (Object.keys(keep).length) change((r) => setWho(r, keep))
    },
  }
}

/**
 * An ask from a signed-in reader (2026-12-08): through the account, whose session proves the address, so no
 * confirmation email follows and an address not on the list is joined as the ask form says.
 */
export async function askAsReader(key: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = liveAccountSession()
  if (!base || !session) return { ok: false, error: 'Sign in again to ask.' }
  try {
    const r = await call('/account/ask', { key }, session)
    return r.ok ? { ok: true } : { ok: false, error: r.body.error ?? 'Something went wrong. Try again in a minute.' }
  } catch {
    return { ok: false, error: 'Could not reach our account service. Try again in a minute.' }
  }
}
