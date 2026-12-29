/**
 * The email a reader gets, in the site's own chrome: the /email/ page (from "Change topics or unsubscribe" in any
 * newsletter email; the link's proof arrives in the fragment and leaves the address bar on the first render) and the
 * Email section of the Account page (through the account Worker, which holds the sign-in). Both draw
 * `EmailTopics`; only where the data comes from differs.
 */
import { useEffect, useState } from 'react'
import { link, primary, secondary } from './ui'

export interface PrefsView {
  email: string
  status: 'pending' | 'confirmed' | 'unsubscribed' | 'none'
  topics: string[]
  offered: { id: string; label: string }[]
  /** What the address asked the lab for, with the day of each ask; only on the account's view (AccountAsks.tsx). */
  asks?: { key: string; at: string }[]
}
export type PrefsChange = { action: 'save' | 'subscribe'; topics: string[] } | { action: 'unsubscribe' }
type Result = { ok: true; view: PrefsView } | { ok: false; error: string }

const statusLine = (v: PrefsView) =>
  v.status === 'confirmed' ? 'subscribed' : v.status === 'pending' ? 'waiting for you to confirm' : v.status === 'unsubscribed' ? 'unsubscribed' : 'not subscribed'

export function EmailTopics({ load, change, idPrefix = 'email' }: { load: () => Promise<Result>; change: (c: PrefsChange) => Promise<Result>; idPrefix?: string }) {
  const [view, setView] = useState<PrefsView | null>(null)
  const [chosen, setChosen] = useState<string[]>([])
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    void load().then((r) => {
      if (!r.ok) return setNote({ ok: false, text: r.error })
      setView(r.view)
      setChosen(r.view.topics.length ? r.view.topics : r.view.offered.map((o) => o.id))
    })
  }, [load])
  if (!view) return note ? <p className="text-[16px] text-warn" role="alert">{note.text}</p> : <p className="text-[16px] text-ink-3">Loading your email settings…</p>
  const on = view.status === 'confirmed' || view.status === 'pending'
  async function run(c: PrefsChange, done: string) {
    setBusy(true)
    setNote(null)
    const r = await change(c)
    setBusy(false)
    if (!r.ok) return setNote({ ok: false, text: r.error })
    setView(r.view)
    if (r.view.topics.length) setChosen(r.view.topics)
    // Subscribing again from an email link needs a fresh confirmation (a link can be old or forwarded)
    setNote({ ok: true, text: c.action === 'subscribe' && r.view.status === 'pending' ? 'Check your inbox and confirm your address, and email starts again.' : done })
  }
  return (
    <div>
      <p className="text-[16px] text-ink-2">
        <span className="font-medium text-ink">{view.email}</span>: {statusLine(view)}.
      </p>
      <fieldset className="mt-4">
        <legend className="text-[15px] font-medium text-ink">{on ? 'What you get' : 'Choose what to get'}</legend>
        {view.offered.map((o) => (
          <label key={o.id} htmlFor={`${idPrefix}-${o.id}`} className="mt-2 flex items-center gap-2 text-[16px] text-ink">
            <input id={`${idPrefix}-${o.id}`} type="checkbox" className="size-4 accent-accent" checked={chosen.includes(o.id)} onChange={(e) => setChosen(e.target.checked ? [...chosen, o.id] : chosen.filter((x) => x !== o.id))} />
            {o.label}
          </label>
        ))}
      </fieldset>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {on ? (
          <>
            <button type="button" className={primary} disabled={busy} onClick={() => void run({ action: 'save', topics: chosen }, 'Saved.')}>
              Save topics
            </button>
            <button type="button" className={secondary} disabled={busy} onClick={() => void run({ action: 'unsubscribe' }, 'You are unsubscribed. We will not email you again unless you subscribe again.')}>
              Unsubscribe from everything
            </button>
          </>
        ) : (
          <button type="button" className={primary} disabled={busy} onClick={() => void run({ action: 'subscribe', topics: chosen }, 'You are subscribed.')}>
            Subscribe
          </button>
        )}
      </div>
      {note && (
        <p className={`mt-3 text-[15px] ${note.ok ? 'text-ai' : 'text-warn'}`} role={note.ok ? 'status' : 'alert'}>
          {note.text}
        </p>
      )}
      <p className="mt-4 text-[15px] text-ink-3">
        No tracking pixels in our emails. <a className={link} href="/privacy/">Privacy</a>
      </p>
    </div>
  )
}

/** The link's proof (a token, or a signed id), read from the fragment once and removed before analytics reads the URL. */
let proofTaken: string | null | undefined
export function takeEmailProof(): string | null {
  if (typeof window === 'undefined') return null
  if (proofTaken !== undefined) return proofTaken
  const h = new URLSearchParams(window.location.hash.slice(1))
  const t = h.get('t')
  const id = h.get('id')
  const s = h.get('s')
  proofTaken = t ? `t=${encodeURIComponent(t)}` : id && s ? `id=${encodeURIComponent(id)}&s=${encodeURIComponent(s)}` : null
  if (window.location.hash) window.history.replaceState(null, '', window.location.pathname + window.location.search)
  return proofTaken
}

const newsletterBase = () => ((import.meta.env.VITE_NEWSLETTER_URL as string | undefined) ?? '').trim().replace(/\/+$/, '')

async function viaNewsletter(proof: string, c?: PrefsChange): Promise<Result> {
  try {
    const r = await fetch(`${newsletterBase()}/preferences/data?${proof}`, c ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(c) } : undefined)
    const j = (await r.json().catch(() => ({}))) as PrefsView & { error?: string }
    return r.ok && !j.error ? { ok: true, view: j } : { ok: false, error: j.error ?? 'Something went wrong. Try again in a minute.' }
  } catch {
    return { ok: false, error: 'Could not reach the email service. Try again in a minute.' }
  }
}

/** /email/: the page every "Change topics or unsubscribe" link opens. */
/** Where the newsletter's confirmation sent the reader: ?welcome=1 after confirming, ?link=expired|invalid otherwise. */
function arrival(): 'welcome' | 'expired' | 'invalid' | null {
  if (typeof window === 'undefined') return null
  const q = new URLSearchParams(window.location.search)
  if (q.get('welcome') === '1') return 'welcome'
  const l = q.get('link')
  return l === 'expired' || l === 'invalid' ? l : null
}

export function EmailPage() {
  const [proof] = useState(takeEmailProof)
  const [came] = useState(arrival)
  // Just confirmed, settings that cannot load are no error (2026-12-08): the confirmation stands, and the panel gives
  // way to where the settings are. Seen on sandbox, whose confirmations land on the live site's page.
  const [settingsGone, setSettingsGone] = useState(false)
  const [load] = useState(() => async (): Promise<Result> => {
    const r = proof && newsletterBase() ? await viaNewsletter(proof) : ({ ok: false, error: 'Open this page from the link in any email from us.' } as const)
    if (!r.ok && came === 'welcome') setSettingsGone(true)
    return r
  })
  return (
    <div className="max-w-2xl pb-10">
      <h1 className="font-display text-[2.3rem] leading-[1.1] font-medium text-ink sm:text-[3rem]">{came === 'welcome' ? 'You are subscribed' : 'Your email'}</h1>
      {came === 'welcome' ? (
        <p className="mt-3 text-[18px] text-ink-2">
          Thanks for confirming. A welcome email is on its way with the stories to start with. Or start now with <a className={link} href="/stories/">the lab stories</a>.
        </p>
      ) : (
        <p className="mt-3 text-[18px] text-ink-2">Choose what we send you, or stop it all. With an account you can also change this on your Account page.</p>
      )}
      {came === 'expired' || came === 'invalid' ? (
        <div className="mt-8 rounded-md border border-line bg-surface p-5" role="status">
          <h2 className="font-semibold text-ink">{came === 'expired' ? 'That confirmation link has expired' : 'That link does not work'}</h2>
          <p className="mt-1 text-[16px] text-ink-2">
            {came === 'expired' ? 'Links work for seven days.' : 'It may be old, or replaced by a newer email.'} Sign up again with the form below and we will send a new one.
          </p>
        </div>
      ) : settingsGone ? (
        <p className="mt-6 text-[16px] text-ink-2">
          To change what we send, use the link at the foot of any email from us, or <a className={link} href="/account/">your account</a>.
        </p>
      ) : (
        <div className="mt-8 rounded-md border border-line bg-surface p-5">
          <EmailTopics load={load} change={(c) => viaNewsletter(proof ?? '', c)} />
        </div>
      )}
    </div>
  )
}
