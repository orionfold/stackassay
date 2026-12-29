import { ACCOUNT_URL, ASKED_SIGNED_IN, askAsReader, NotifyForm, noteAsk, signupEnabled, track, useReaderAccount, useReaderRead } from '@stackassay/lab-kit'
import { useState } from 'react'

/**
 * An ask made where the reader meets the gap (train D of the reader's file, 2026-12-07): "Ask us to check this" on a
 * claim of a brief, "Ask the lab to run this" on an untested claim of a Signal read, and the rest. The same record as
 * the form on What AI can do: one press opens an address field under the link, and the ask goes with the address as
 * an interest of kind `want`, which the newsletter Worker keeps only for an ask the site lists and that is not out
 * (/data/asks.json). This browser notes it, so the link reads Asked on the next visit. Where the list is off, the
 * press is counted as an event and nothing else (decision 3).
 */
export const ASK_HERE_COPY = {
  check: 'Ask us to check this',
  gate: 'Ask us to read who can stop it',
  run: 'Ask the lab to run this',
  read: 'Ask us to read this next',
  field: (field: string) => `Ask for more briefs in ${field}`,
  stack: 'Ask for it',
  counted: 'Counted. Thank you.',
  asked: (day: string) => `Asked ${day}.`,
  close: 'Not now',
  sending: 'Asking',
  /** Shared with the form on What AI can do. */
  button: 'Count me in',
  note: 'We count your ask and you join our list. It is at most one email a week, and it says when what you asked for is out.',
  yours: 'See your asks',
  /** Once sent. Right whether or not the address was already on the list, which the Worker never says. */
  sent: 'Counted. If your address is new to us, confirm it from the email we just sent, and we write when this is out.',
}

/** "7 December", as the account writes a day. */
export const askDay = (at: number | string): string => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const C = ASK_HERE_COPY
const LINK = 'text-left font-medium text-accent underline underline-offset-2 hover:decoration-2'

export function AskHere({ askKey, label, from, className = '' }: { askKey: string; label: string; /** Where it was pressed, for the count. */ from: string; className?: string }) {
  const { read, change } = useReaderRead()
  const account = useReaderAccount()
  const [open, setOpen] = useState(false)
  const [counted, setCounted] = useState(false)
  // Sent from here: the form keeps its own line about the confirmation email until the page is left.
  const [sent, setSent] = useState(false)
  const [sending, setSending] = useState(false)
  const at = read.asks?.[askKey]
  if (at !== undefined && !sent)
    return (
      <p className={`text-[14.5px] text-ink-2 ${className}`}>
        {C.asked(askDay(at))}{' '}
        {account.mode === 'in' || account.mode === 'kept' ? (
          <a href={`${ACCOUNT_URL}#asks`} className={LINK}>
            {C.yours}
          </a>
        ) : null}
      </p>
    )
  if (!signupEnabled())
    return counted ? (
      <p role="status" className={`text-[14.5px] text-ink-2 ${className}`}>
        {C.counted}
      </p>
    ) : (
      <button
        type="button"
        className={`text-[14.5px] ${LINK} ${className}`}
        onClick={() => {
          track('select_content', { content_type: 'ask', item_id: askKey, from })
          setCounted(true)
        }}
      >
        {label}
      </button>
    )
  // Signed in: one press asks, through the account, with no form and no email to confirm (2026-12-08). A failure opens
  // the form, which says what went wrong when it is tried again.
  const signedIn = (account.mode === 'in' || account.mode === 'kept') && Boolean(account.email)
  if (signedIn && !open)
    return sent ? (
      <p role="status" className={`text-[14.5px] text-ai ${className}`}>
        {ASKED_SIGNED_IN}
      </p>
    ) : (
      <button
        type="button"
        disabled={sending}
        className={`text-[14.5px] ${LINK} disabled:opacity-60 ${className}`}
        onClick={async () => {
          track('select_content', { content_type: 'ask', item_id: askKey, from })
          setSending(true)
          const r = await askAsReader(askKey)
          setSending(false)
          if (!r.ok) return setOpen(true)
          track('generate_lead', { method: 'notify', item: `want-${askKey}`, from: `want-${askKey}` })
          setSent(true)
          change((x) => noteAsk(x, askKey))
        }}
      >
        {sending ? C.sending : label}
      </button>
    )
  return (
    <div className={`text-[14.5px] ${className}`}>
      {!sent && (
        <button
          type="button"
          aria-expanded={open}
          className={LINK}
          onClick={() => {
            if (!open) track('select_content', { content_type: 'ask', item_id: askKey, from })
            setOpen(!open)
          }}
        >
          {open ? C.close : label}
        </button>
      )}
      {open && (
        <div className={`max-w-md ${sent ? "" : "mt-2"}`}>
          <NotifyForm
            item={`want-${askKey}`}
            place={`want-${askKey}`}
            idPrefix={`ask-${askKey}`}
            label={C.button}
            note={C.note}
            sentLine={C.sent}
            interest={{ want: askKey }}
            onSent={() => {
              setSent(true)
              change((r) => noteAsk(r, askKey))
            }}
          />
        </div>
      )}
    </div>
  )
}
