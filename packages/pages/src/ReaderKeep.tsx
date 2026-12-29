/**
 * Keep and Call (ADR 0043): the two presses a reader has on a page that is not an idea brief. Keep holds on to one
 * citable thing (a claim of a Signal read, a finding of a story, a row of what AI can do, a track, a Stack) by its
 * reference, with its words as they stood that day. Your call is the reader's own call on a claim, under ours and
 * never in its place. Both live in the reader's file in this browser (lab-kit reader.ts) and go to an account only
 * when the reader saves. Nothing here sends anything but an anonymous count of the press.
 */
import { ACCOUNT_URL, CALL_ICONS, copiedLink, readCalls, READER_CALLS, setCall, toggleKept, track as fire, useReaderAccount, useReaderRead, YouMark, type ReaderCall } from '@stackassay/lab-kit'
import { SIGNAL_ROUTES, type Signal } from '@stackassay/tracks'
import { Bookmark, BookmarkCheck, Check, Link2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PILL, PRESS, SaveRead, SaveSignedIn } from './IdeaRead'

/** One place for the words, so a test and the prose check read what ships. */
export const KEEP_COPY = {
  keep: 'Keep',
  kept: 'Kept',
  keepThis: (what: string) => `Keep this ${what}`,
  keptThis: (what: string) => `You kept this ${what}. Press to let it go`,
  link: (what: string) => `Link to this ${what}`,
  linked: 'Link copied',
  yourCall: 'Your call',
  callHint: 'Make it for your own business. Ours stays above with its sources, and your calls build your own read at the foot of this page.',
  same: (call: string) => `Ours is ${call}, and so is yours.`,
  differs: (ours: string, yours: string) => `Ours is ${ours}. Yours is ${yours}.`,
  listNone: 'Make your own call under any claim above, and your list builds here.',
  /** What each call asks of the reader, as the head of its group in their list. */
  heads: { decide: 'Set as your default now', test: 'Test this week', watch: 'Watch for the event that settles it', ignore: 'Ignore' } satisfies Record<ReaderCall, string>,
  browser: 'Your calls and what you keep live in this browser only, and nothing has been sent to us. Save them and they are here when you come back, on any device.',
  browserOff: 'Your calls and what you keep live in this browser only. Clear the browser or change device and they are gone.',
  signedIn: (email: string) => `You are signed in as ${email}. Your calls and what you keep are still in this browser only.`,
  saved: 'Your calls and what you keep are saved to your account.',
  account: 'See them on your account',
}
const C = KEEP_COPY

/** A claim's reference, which is also its address on the read's page. */
export const claimRef = (read: string, claim: string): string => `claim:${read}/${claim}`
export const claimAnchor = (claim: string): string => `claim-${claim}`
export { stoodToken as claimStood } from './kept'

/** The call's icon on its press, the same as everywhere on Signal (CALL_ICONS). */
function CallGlyph({ call, size = 14 }: { call: ReaderCall; size?: number }) {
  const Icon = CALL_ICONS[call]
  return <Icon aria-hidden="true" size={size} strokeWidth={1.75} className="shrink-0" />
}
const callLabel = (c: ReaderCall): string => SIGNAL_ROUTES.find((r) => r.id === c)!.label

/** Keep, on one thing: a small press where a status chip would sit. `words` are the thing's words as they stand. */
export function KeepButton({ refId, words, what, from }: { refId: string; words: string; what: string; from: string }) {
  const { read, change } = useReaderRead()
  const on = Boolean(read.kept?.[refId])
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? C.keptThis(what) : C.keepThis(what)}
      onClick={() => {
        fire('reader_keep', { action: on ? 'let_go' : 'keep', kind: what, item: refId, from })
        change((r) => toggleKept(r, refId, words))
      }}
      className={PRESS}
    >
      {on ? <BookmarkCheck aria-hidden="true" size={15} strokeWidth={1.75} className="shrink-0" /> : <Bookmark aria-hidden="true" size={15} strokeWidth={1.75} className="shrink-0" />}
      {on ? C.kept : C.keep}
    </button>
  )
}

/** The address of one thing, copied with the tags that tell a visit from it. */
export function LinkButton({ anchor, what, item, from }: { anchor: string; what: string; item: string; from: string }) {
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => setDone(false), 2500)
    return () => clearTimeout(t)
  }, [done])
  return (
    <button
      type="button"
      onClick={() => {
        const here = new URL(window.location.href)
        here.search = ''
        here.hash = anchor
        fire('reader_keep', { action: 'link', kind: what, item, from })
        void navigator.clipboard?.writeText(copiedLink(here.toString(), item)).then(() => setDone(true))
      }}
      className={`${PILL} hover:border-ink-3`}
    >
      {done ? <Check aria-hidden="true" size={15} strokeWidth={1.75} className="shrink-0 text-you" /> : <Link2 aria-hidden="true" size={15} strokeWidth={1.75} className="shrink-0" />}
      <span role="status">{done ? C.linked : C.link(what)}</span>
    </button>
  )
}

/** The reader's own call on a claim, under ours: four presses, and a line that sets the two side by side. */
export function YourCall({ refId, ours, stood, from }: { refId: string; ours: ReaderCall; /** Where ours stands today: our call, the verdict and the public record's reading. */ stood: string; from: string }) {
  const { read, change } = useReaderRead()
  const mine = read.calls?.[refId]?.call
  return (
    <div className="mt-4 border-t border-line pt-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-ink">
          <YouMark size={18} />
          {C.yourCall}
        </span>
        <span role="group" aria-label={C.yourCall} className="flex flex-wrap gap-1.5">
          {READER_CALLS.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={mine === c}
              onClick={() => {
                fire('reader_call', { action: mine === c ? 'take_back' : 'call', call: c, ours, item: refId, from })
                change((r) => setCall(r, refId, c, Date.now(), stood))
              }}
              className={`inline-flex items-center gap-1.5 ${PRESS}`}
            >
              <CallGlyph call={c} />
              {callLabel(c)}
            </button>
          ))}
        </span>
      </div>
      <p className="mt-1.5 text-[14px] text-ink-2" role="status">
        {mine ? (mine === ours ? C.same(callLabel(ours)) : C.differs(callLabel(ours), callLabel(mine))) : C.callHint}
      </p>
    </div>
  )
}

/** Where the reader's calls and kept things are, and the way to save them: the brief's own Save, on any page. */
export function WhereKept({ from }: { from: string }) {
  const account = useReaderAccount()
  if (account.mode === 'kept')
    return (
      <p className="mt-3 text-[14.5px] text-ink-2">
        {C.saved}{' '}
        <a href={ACCOUNT_URL} className="text-accent underline underline-offset-2">
          {C.account}
        </a>
      </p>
    )
  return (
    <div className="mt-3 max-w-xl">
      <p className="text-[14.5px] text-ink-2">{account.mode === 'off' ? C.browserOff : account.mode === 'in' ? C.signedIn(account.email ?? '') : C.browser}</p>
      {account.mode === 'out' && <SaveRead slug={from} />}
      {account.mode === 'in' && <SaveSignedIn slug={from} />}
    </div>
  )
}

/** The reader's own read of a Signal read: their calls, grouped by what each asks of them, each beside ours. */
export function YourCalls({ signal }: { signal: Signal }) {
  const { read } = useReaderRead()
  const mine = readCalls(read).flatMap((c) => {
    const claim = signal.claims.find((x) => claimRef(signal.id, x.id) === c.ref)
    return claim ? [{ ...c, claim }] : []
  })
  const keptHere = signal.claims.some((x) => read.kept?.[claimRef(signal.id, x.id)])
  return (
    <div className="mt-3">
      {mine.length === 0 ? (
        <p className="max-w-3xl text-[15.5px] text-ink-2">{C.listNone}</p>
      ) : (
        <dl className="grid gap-x-8 gap-y-3 md:grid-cols-2">
          {READER_CALLS.filter((c) => mine.some((m) => m.call === c)).map((c) => (
            <div key={c}>
              <dt className="flex items-center gap-1.5 text-[15px] font-semibold text-ink">
                <CallGlyph call={c} size={16} />
                {C.heads[c]}
              </dt>
              {mine
                .filter((m) => m.call === c)
                .map((m) => (
                  <dd key={m.ref} className="mt-1 text-[15.5px] leading-snug text-ink-2">
                    <a href={`#${claimAnchor(m.claim.id)}`} className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
                      {m.claim.text}
                    </a>{' '}
                    {m.call === m.claim.route ? C.same(callLabel(m.claim.route)) : C.differs(callLabel(m.claim.route), callLabel(m.call))}
                  </dd>
                ))}
            </div>
          ))}
        </dl>
      )}
      {(mine.length > 0 || keptHere) && <WhereKept from={`signal-${signal.id}`} />}
    </div>
  )
}
