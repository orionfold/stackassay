import { contactEndpoint, sendInquiry, track, useKnownWho, WhoFields, type Inquiry } from '@stackassay/lab-kit'
import { useState, type FormEvent } from 'react'
import { hubUrl } from './links'

/**
 * Tell us what we missed (train D of the reader's file, decision 7): a reader who knows a sourced answer on a brief to
 * be wrong sends one line and a link to a page that shows it, with its own consent. We read the page before anything
 * on the brief changes; the reader's words are never shown on the site, and we write back to say what we did with it.
 * It goes to the team's inbox as its own kind (topic `missed`), not to the list.
 */
export const MISSED_COPY = {
  open: 'Tell us what we missed',
  title: 'Tell us what we missed',
  lede: 'If you know something on this brief to be wrong or out of date, send one line and a link to a page that shows it. We read the page before we change anything, and we write back to say what we did.',
  line: 'What we missed',
  page: 'A link to the page that shows it',
  name: 'Your name',
  email: 'Your email',
  consent: 'You may read the page I link and use what I say to correct this brief. My words and my name are never shown on the site.',
  send: 'Send it',
  sending: 'Sending',
  sent: 'Thank you. We will read the page and write back to say what we did with it.',
  note: 'This does not add you to our list.',
  close: 'Not now',
}
const C = MISSED_COPY

/** The inquiry the form sends: the brief named in the message, with its path. Pure. */
export const missedInquiry = (idea: { name: string; slug: string }, f: { line: string; url: string; name: string; email: string; website: string }): Inquiry => ({
  name: f.name,
  email: f.email,
  company: '',
  message: `What we missed on ${idea.name} (ideas/${idea.slug}/): ${f.line}`,
  website: f.website,
  topic: 'missed',
  url: f.url,
  consent: true,
})

const FIELD = 'mt-1 w-full rounded border border-line bg-surface px-3 py-2 text-[16px] text-ink'
const LABEL = 'block text-[15px] font-medium text-ink'
const LINK = 'text-left font-medium text-accent underline underline-offset-2 hover:decoration-2'

export function Missed({ idea, className = '' }: { idea: { name: string; slug: string }; className?: string }) {
  const endpoint = contactEndpoint()
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<{ s: 'idle' | 'sending' | 'sent' } | { s: 'error'; error: string }>({ s: 'idle' })
  const known = useKnownWho()
  if (!endpoint) return null
  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setState({ s: 'sending' })
    const get = (k: string) => String(f.get(k) ?? '').trim()
    const r = await sendInquiry(endpoint!, missedInquiry(idea, { line: get('line'), url: get('url'), name: get('name'), email: get('email'), website: get('website') }))
    if (r.ok) known.remember({ name: get('name') })
    if (r.ok) track('generate_lead', { method: 'missed', item: `idea-${idea.slug}`, from: 'brief-where' })
    setState(r.ok ? { s: 'sent' } : { s: 'error', error: r.error })
  }
  const id = (k: string) => `missed-${idea.slug}-${k}`
  return (
    <div className={`text-[14.5px] ${className}`}>
      <button
        type="button"
        aria-expanded={open}
        className={LINK}
        onClick={() => {
          if (!open) track('select_content', { content_type: 'missed', item_id: idea.slug, from: 'brief-where' })
          setOpen(!open)
        }}
      >
        {open ? C.close : C.open}
      </button>
      {open &&
        (state.s === 'sent' ? (
          <p role="status" className="mt-2 text-ai">
            {C.sent}
          </p>
        ) : (
          <form onSubmit={onSubmit} className="mt-2.5 space-y-2.5">
            <p className="text-ink-2">{C.lede}</p>
            <div>
              <label htmlFor={id('line')} className={LABEL}>
                {C.line}
              </label>
              <input id={id('line')} name="line" required minLength={10} maxLength={300} className={FIELD} />
            </div>
            <div>
              <label htmlFor={id('url')} className={LABEL}>
                {C.page}
              </label>
              <input id={id('url')} name="url" type="url" required maxLength={500} placeholder="https://" className={FIELD} />
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <WhoFields id={`missed-${idea.slug}`} ask={[{ key: 'name', label: C.name, required: true }, { key: 'email', label: C.email, required: true }]} field={FIELD} label={LABEL} lineClassName="sm:col-span-2" />
            </div>
            <label className="flex items-start gap-2.5 text-ink-2">
              <input name="consent" type="checkbox" required className="mt-1 size-4 shrink-0 accent-accent" />
              {C.consent}
            </label>
            {/* Honeypot: hidden from people and assistive tech. */}
            <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            <button type="submit" disabled={state.s === 'sending'} className="inline-flex justify-center rounded bg-ink px-4 py-2.5 text-[16px] font-medium text-surface hover:bg-ink-2">
              {state.s === 'sending' ? C.sending : C.send}
            </button>
            {state.s === 'error' && (
              <p role="alert" className="text-warn">
                {state.error}
              </p>
            )}
            <p className="text-[14px] text-ink-3">
              {C.note}{' '}
              <a href={hubUrl('privacy/')} className="text-accent underline">
                How we keep what you send
              </a>
            </p>
          </form>
        ))}
    </div>
  )
}
