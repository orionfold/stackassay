import { copiedLink, keepReadNow, plural, readCalls, readKept, setCall, toggleKept, track, useReaderAccount, useReaderRead, type ReaderRead } from '@stackassay/lab-kit'
import { callChanges, claimOf, hubUrl, keptChanged, keptInfo, keptMarkdown, KIND_WORDS, storyDetails, type StoryUnitDetail } from '@stackassay/pages'
import { SIGNAL_ROUTES } from '@stackassay/tracks'
import { useEffect, useState } from 'react'
import { link, primary, secondary } from './ui'

/** The day as the reader's own clock has it. */
const dayOf = (ms: number): string => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

/**
 * Your calls and Kept, on the account (ADR 0043): the calls a reader made on claims of Signal reads, each beside
 * ours with a mark when ours has moved since, and the things they kept, each with its words as they stood and a
 * link back. Both are part of the reader's file: in this browser until saved, then with the account. Everything
 * shown beside a reference is read from the site's own data (packages/pages kept.ts). The two leave as one Markdown
 * file with every source.
 */

/** One place for the words, so a test and the prose check read what ships. */
export const ACCOUNT_KEPT_COPY = {
  callsTitle: 'Your calls',
  callsLede: 'The call you made on each claim, beside ours. A claim is marked when our call, our verdict or the public record has moved since you called it.',
  callsNone: 'You have made no calls yet. Every claim on a Signal read carries Your call under ours, and the calls you make are listed here.',
  callsNoneCta: 'Open the latest read',
  yours: (call: string, day: string) => `Your call, ${day}: ${call}.`,
  ours: (call: string) => `Ours: ${call}.`,
  moved: 'Moved since you called it.',
  cardCall: (yours: string, ours: string) => `Yours: ${yours}. Ours: ${ours}.`,
  moreRows: (n: number) => `and ${plural(n, 'more row')} in the story`,
  takeBack: 'Take back',
  keptTitle: 'Kept',
  keptLede: 'What you kept, in the words it had that day, with a link back to where it stands now.',
  keptNone: 'You have kept nothing yet. A claim on a Signal read, a finding, figure or table in a lab story, a row of what AI can do, a track and a Stack each carry Keep.',
  keptNoneCta: 'See what AI can do',
  keptOn: (kind: string, day: string) => `${kind}, kept ${day}.`,
  changed: 'The page’s words have changed since you kept it. Today it reads:',
  gone: 'The page no longer carries this.',
  letGo: 'Let go',
  markdown: 'Download as Markdown',
  markdownNote: 'One file with your calls and what you kept, each with a link to its source. A kept table is written out whole, and a kept figure points at its picture on this site.',
  local: 'These are kept in this browser only, and nothing of them has been sent to us. Save them to your account and they are here on any device.',
  localCta: 'Save to my account',
  failed: 'That did not go through. Try again in a moment.',
  callsCard: (n: number, moved: number) => `You have made ${plural(n, 'call')} on Signal claims.${moved ? ` Ours has moved on ${moved} of them since.` : ''}`,
  callsCardAction: 'See your calls beside ours',
  keptCard: (n: number) => `You have kept ${plural(n, 'thing')}.`,
  keptCardAction: 'Open what you kept',
}
const C = ACCOUNT_KEPT_COPY
const h2 = 'font-display text-[1.6rem] leading-tight font-medium text-ink'
const routeWord = (id: string) => SIGNAL_ROUTES.find((r) => r.id === id)?.label ?? id

/** The reader's calls with the claim each is on, newest first; a call whose claim the site no longer has is left out. Pure. */
export function yourCalls(read: ReaderRead) {
  return readCalls(read).flatMap((c) => {
    const x = claimOf(c.ref)
    return x ? [{ ...c, ...x, changes: callChanges(c, x.signal, x.claim) }] : []
  })
}

/** The reader's kept things with what each is today (null when the site no longer has it), newest first. Pure. */
export const yourKept = (read: ReaderRead) => readKept(read).map((k) => ({ ...k, info: keptInfo(k.ref) }))

/** How many of a kept table's rows the account draws, and how many things an overview card lists. */
export const KEPT_TABLE_ROWS = 3
export const CARD_ITEMS = 3

type Details = Record<string, StoryUnitDetail>
const STORY_KINDS = /^(figure|table|finding):([a-z0-9-]+)\//

/**
 * The picture of each kept figure and the rows of each kept table, read from the stories' own pages. The stories'
 * full text is fetched only when the reader has kept a unit of one, and only then.
 */
export function useKeptDetails(read: ReaderRead): Details {
  const slugs = [...new Set(readKept(read).flatMap((k) => STORY_KINDS.exec(k.ref)?.[2] ?? []))].sort().join(' ')
  const [details, setDetails] = useState<Details>({})
  useEffect(() => {
    if (!slugs) return
    let live = true
    void import('@stackassay/pages/stories').then(({ STORIES }) => {
      if (!live) return
      const out: Details = {}
      for (const slug of slugs.split(' ')) {
        const body = STORIES.stories.find((s) => s.slug === slug)?.body
        if (body) Object.assign(out, storyDetails(new DOMParser().parseFromString(body, 'text/html'), slug))
      }
      setDetails(out)
    })
    return () => {
      live = false
    }
  }, [slugs])
  return details
}

/** A kept figure's picture, small; a kept table's head and first rows. Nothing for any other kind. */
function KeptExtra({ d, small = false }: { d?: StoryUnitDetail; small?: boolean }) {
  if (d?.img) return <img src={d.img.src} alt={d.img.alt} loading="lazy" decoding="async" className={`rounded border border-line bg-surface ${small ? 'mt-1.5 w-28' : 'mt-2.5 w-full max-w-sm'}`} />
  if (!d?.table) return null
  const more = d.table.rows.length - KEPT_TABLE_ROWS
  return (
    <div className="mt-2.5 max-w-xl overflow-x-auto">
      <table className={`w-full border-collapse text-left ${small ? 'text-[13.5px]' : 'text-[14.5px]'}`}>
        <thead>
          <tr className="border-b border-line text-ink-3">
            {d.table.head.map((h, i) => (
              <th key={i} scope="col" className="py-1 pr-3 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {d.table.rows.slice(0, KEPT_TABLE_ROWS).map((r, i) => (
            <tr key={i} className="border-b border-line text-ink-2">
              {r.map((c, j) => (
                <td key={j} className="py-1 pr-3">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {more > 0 && <p className="mt-1 text-[13.5px] text-ink-3">{C.moreRows(more)}</p>}
    </div>
  )
}

const listCls = 'mt-3 divide-y divide-line border-t border-line'
const clamp = 'line-clamp-2'

/** The overview's card: how many calls, and the newest three beside ours. */
export function CallsCardBody({ read }: { read: ReaderRead }) {
  const rows = yourCalls(read)
  return (
    <>
      <p>{C.callsCard(rows.length, rows.filter((c) => c.changes.length).length)}</p>
      <ul className={listCls}>
        {rows.slice(0, CARD_ITEMS).map((r) => (
          <li key={r.ref} className="py-2.5 last:pb-0">
            <a className={`${link} ${clamp} text-[15.5px] font-medium`} href={hubUrl(`signal/${r.signal.id}/#claim-${r.claim.id}`)}>
              {r.claim.text}
            </a>
            <p className="mt-0.5 text-[14.5px] text-ink-2">
              {C.cardCall(routeWord(r.call), routeWord(r.claim.route))}
              {r.changes.length > 0 && <span className="ml-2 font-semibold text-ink">{C.moved}</span>}
            </p>
          </li>
        ))}
      </ul>
    </>
  )
}

/** The overview's card: how many things kept, and the newest three, a figure with its picture. */
export function KeptCardBody({ read }: { read: ReaderRead }) {
  const rows = yourKept(read)
  const details = useKeptDetails(read)
  return (
    <>
      <p>{C.keptCard(rows.length)}</p>
      <ul className={listCls}>
        {rows.slice(0, CARD_ITEMS).map((r) => {
          const d = details[r.ref]
          return (
            <li key={r.ref} className="py-2.5 last:pb-0">
              <p className={`${clamp} text-[15.5px] text-ink`}>{r.words ?? r.info?.words}</p>
              {d?.img && <KeptExtra d={d} small />}
              {r.info && (
                <p className="mt-0.5 text-[14.5px] text-ink-2">
                  {KIND_WORDS[r.info.kind]},{' '}
                  <a className={link} href={hubUrl(r.info.path)}>
                    {r.info.where === 'Lab story' ? 'in its story' : r.info.page}
                  </a>
                </p>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}

function downloadMarkdown(read: ReaderRead, details: Details) {
  const text = keptMarkdown({ kept: readKept(read), calls: readCalls(read), at: new Date(), details, asset: (src) => new URL(src, window.location.origin).toString(), link: (path, content) => copiedLink(new URL(hubUrl(path), window.location.origin).toString(), content) })
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'stackassay-kept-and-calls.md'
  a.click()
  URL.revokeObjectURL(url)
  track('reader_keep', { action: 'markdown', from: 'account' })
}

/** Until the account keeps the file: say so, and one press to save. */
function Local() {
  const account = useReaderAccount()
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  if (account.mode === 'kept') return null
  return (
    <div className="mt-4 max-w-3xl space-y-3 text-[15.5px] text-ink-2">
      <p>{C.local}</p>
      <button type="button" className={primary} disabled={state === 'busy'} onClick={() => (setState('busy'), void keepReadNow().then((ok) => setState(ok ? 'idle' : 'failed')))}>
        {C.localCta}
      </button>
      {state === 'failed' && (
        <p className="text-[15px] text-warn" role="alert">
          {C.failed}
        </p>
      )}
    </div>
  )
}

function Markdown({ read }: { read: ReaderRead }) {
  const details = useKeptDetails(read)
  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
      <button type="button" className={secondary} onClick={() => downloadMarkdown(read, details)}>
        {C.markdown}
      </button>
      <p className="text-[14.5px] text-ink-3">{C.markdownNote}</p>
    </div>
  )
}

export function YourCallsView() {
  const { read, change } = useReaderRead()
  const rows = yourCalls(read)
  return (
    <section aria-labelledby="calls-title">
      <h2 id="calls-title" className={h2}>
        {C.callsTitle}
      </h2>
      {rows.length === 0 ? (
        <div className="mt-3 max-w-3xl space-y-4 text-[16px] text-ink-2">
          <p>{C.callsNone}</p>
          <p>
            <a className={link} href={hubUrl('signal/')}>
              {C.callsNoneCta}
            </a>
          </p>
        </div>
      ) : (
        <>
          <p className="mt-3 max-w-3xl text-[16px] text-ink-2">{C.callsLede}</p>
          <Local />
          <ul className="mt-5 max-w-3xl divide-y divide-line border-y border-line">
            {rows.map((r) => (
              <li key={r.ref} className="py-3.5">
                <p className="text-[16.5px] font-semibold text-ink">
                  <a className="underline decoration-line underline-offset-4 hover:decoration-ink" href={hubUrl(`signal/${r.signal.id}/#claim-${r.claim.id}`)}>
                    {r.claim.text}
                  </a>
                </p>
                <p className="text-[14.5px] text-ink-3">{r.signal.title}</p>
                <p className="mt-1 text-[15px] text-ink-2">
                  {C.yours(routeWord(r.call), dayOf(r.at))} {C.ours(routeWord(r.claim.route))}
                  <button type="button" className={`${link} ml-3`} onClick={() => change((x) => setCall(x, r.ref, r.call))}>
                    {C.takeBack}
                  </button>
                </p>
                {r.changes.length > 0 && (
                  <p className="mt-1 text-[15px] text-ink">
                    <span className="font-semibold">{C.moved}</span> {r.changes.join(' ')}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <Markdown read={read} />
        </>
      )}
    </section>
  )
}

export function KeptView() {
  const { read, change } = useReaderRead()
  const rows = yourKept(read)
  const details = useKeptDetails(read)
  return (
    <section aria-labelledby="kept-title">
      <h2 id="kept-title" className={h2}>
        {C.keptTitle}
      </h2>
      {rows.length === 0 ? (
        <div className="mt-3 max-w-3xl space-y-4 text-[16px] text-ink-2">
          <p>{C.keptNone}</p>
          <p>
            <a className={link} href={hubUrl('what-ai-can-do/')}>
              {C.keptNoneCta}
            </a>
          </p>
        </div>
      ) : (
        <>
          <p className="mt-3 max-w-3xl text-[16px] text-ink-2">{C.keptLede}</p>
          <Local />
          <ul className="mt-5 max-w-3xl divide-y divide-line border-y border-line">
            {rows.map((r) => (
              <li key={r.ref} className="py-3.5">
                <p className="text-[16.5px] text-ink">{r.words ?? r.info?.words}</p>
                <KeptExtra d={details[r.ref]} />
                <p className="mt-1 text-[15px] text-ink-2">
                  {C.keptOn(r.info ? KIND_WORDS[r.info.kind] : 'Kept thing', dayOf(r.at))}{' '}
                  {r.info && (
                    <a className={link} href={hubUrl(r.info.path)}>
                      {r.info.page}
                    </a>
                  )}
                  <button type="button" className={`${link} ml-3`} onClick={() => change((x) => toggleKept(x, r.ref))}>
                    {C.letGo}
                  </button>
                </p>
                {!r.info && <p className="mt-1 text-[14.5px] text-ink-3">{C.gone}</p>}
                {r.info && keptChanged(r, r.info) && (
                  <p className="mt-1 text-[15px] text-ink-2">
                    <span className="font-semibold text-ink">{C.changed}</span> {r.info.words}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <Markdown read={read} />
        </>
      )}
    </section>
  )
}
