import { readAsks, useReaderRead } from '@stackassay/lab-kit'
import { hubUrl } from '@stackassay/pages'
import { ASKS_PATH, askStandingWord, BRIDGE_PATH, type Ask } from '@stackassay/tracks'
import { useEffect, useState } from 'react'
import { accountEmail, longDate } from './account-api'
import { link } from './ui'

/**
 * Your asks, on the account (2026-12-07): what the signed-in address asked the lab for on the ask form, and where
 * each ask stands. The asks come from the list, which keeps them with the address (the newsletter Worker's interest
 * of kind `want`, through the fulfilment Worker's /account/email); an ask made in this browser that the address does
 * not hold is listed too and says so. A standing is never kept per reader: it is read from the site's own list of
 * asks (/data/asks.json, written from the rows and parts themselves), so it cannot drift from the pages. No count of
 * who else asked is shown.
 */

/** One place for the words, so a test and the prose check read what ships. */
export const ACCOUNT_ASKS_COPY = {
  title: 'Your asks',
  lede: 'What you asked the lab for, and where each ask stands today.',
  none: 'You have not asked for anything yet. Where a page shows a gap, a claim no page bears out yet, a claim the lab has not run, a trend not read or a part not built, it carries a link to ask for it, and what you ask for is listed here.',
  noneCta: 'See what you can ask for',
  onBriefs: (name: string) => `On an idea brief this part reads “${name}”.`,
  asked: (day: string) => `Asked ${day}.`,
  standing: (word: string) => `Standing: ${word}.`,
  out: 'Out. What answers it:',
  here: 'Asked from this browser, and not kept with this address.',
  key: 'Asked means we have counted it. A part shows its own standing once the lab takes it up. Out links to what answers it.',
  where: 'Where you asked',
  failed: 'Your asks did not load. Try again in a moment.',
  more: 'Ask for something else',
  cardAction: 'See where each stands',
}
const C = ACCOUNT_ASKS_COPY

/** The overview card's line: how many asks, and where the newest stands. Before the list has loaded, the count alone. Pure. */
export function askCardLine(count: number, rows: YourAsk[] | null): string {
  const things = count === 1 ? 'one thing' : `${count} things`
  const newest = rows?.[0]?.ask
  if (!newest) return `You have asked the lab for ${things}.`
  const state = newest.standing === 'out' ? 'is out' : newest.standing === 'taken' ? `stands at ${askStandingWord(newest).toLowerCase()}` : 'is counted and not taken up yet'
  return count === 1 ? `You asked the lab for ${newest.name}. It ${state}.` : `You have asked the lab for ${things}. The newest, ${newest.name}, ${state}.`
}

/** An ask as the site serves it: what answers it carries its page as a path. */
export type ServedAsk = Ask
export interface YourAsk {
  ask: ServedAsk
  /** When it was asked, as an ISO time. */
  at: string
  /** Made in this browser and not held with the signed-in address. */
  here: boolean
}

/**
 * The asks to show: those the address holds, then those only this browser knows, newest first. An ask whose key the
 * site no longer lists has no name to show and is left out. Pure.
 */
export function yourAsks(held: { key: string; at: string }[], browser: { key: string; at: number }[], list: ServedAsk[]): YourAsk[] {
  const by = new Map(list.map((a) => [a.key, a]))
  const out = new Map<string, YourAsk>()
  for (const h of held) {
    const ask = by.get(h.key)
    if (ask) out.set(h.key, { ask, at: h.at, here: false })
  }
  for (const b of browser) {
    const ask = by.get(b.key)
    if (ask && !out.has(b.key)) out.set(b.key, { ask, at: new Date(b.at).toISOString(), here: true })
  }
  return [...out.values()].sort((a, b) => b.at.localeCompare(a.at) || a.ask.key.localeCompare(b.ask.key))
}

/** The served list, read into asks: anything that is not one is left out. Pure. */
export function servedAsks(data: unknown): ServedAsk[] {
  const asks = data && typeof data === 'object' ? (data as { asks?: unknown }).asks : null
  return (Array.isArray(asks) ? asks : []).filter((a): a is ServedAsk => {
    const x = a as Partial<ServedAsk> | null
    return Boolean(x) && typeof x!.key === 'string' && typeof x!.says === 'string' && typeof x!.name === 'string' && (x!.standing === 'open' || x!.standing === 'taken' || x!.standing === 'out')
  })
}

export interface YourAsksState {
  /** How many asks there are to show, known before the site's list has loaded. */
  count: number
  /** Null while loading. */
  rows: YourAsk[] | null
  failed: boolean
}

/** The signed-in address's asks and this browser's, with the site's list fetched only when there is one to name. */
export function useYourAsks(base: string, session: string): YourAsksState {
  const { read } = useReaderRead()
  const [held, setHeld] = useState<{ key: string; at: string }[] | null>(null)
  const [list, setList] = useState<ServedAsk[] | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    // An account with no list behind it (503) holds no asks; this browser's are still shown.
    accountEmail(base, session).then(
      (r) => live && setHeld(r.ok && Array.isArray(r.body.asks) ? r.body.asks.filter((a) => typeof a?.key === 'string' && typeof a?.at === 'string') : []),
      () => live && setHeld([]),
    )
    return () => {
      live = false
    }
  }, [base, session])
  const browser = readAsks(read)
  const keys = new Set([...(held ?? []).map((a) => a.key), ...browser.map((a) => a.key)])
  const wanted = held !== null && keys.size > 0
  useEffect(() => {
    if (!wanted) return
    let live = true
    fetch(hubUrl(ASKS_PATH))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(
        (d) => live && setList(servedAsks(d)),
        () => live && setFailed(true),
      )
    return () => {
      live = false
    }
  }, [wanted])
  if (held === null) return { count: 0, rows: null, failed: false }
  if (!keys.size) return { count: 0, rows: [], failed: false }
  const rows = list ? yourAsks(held, browser, list) : null
  return { count: rows ? rows.length : keys.size, rows, failed }
}

const h2 = 'font-display text-[1.75rem] font-medium text-ink'
const wantUrl = hubUrl(`${BRIDGE_PATH}#want`)

/** One ask's standing as a sentence, with the pages that answer it once it is out. */
function Standing({ ask }: { ask: ServedAsk }) {
  if (ask.standing !== 'out') return <>{C.standing(askStandingWord(ask).toLowerCase())}</>
  return (
    <>
      {C.out}{' '}
      {(ask.answers ?? []).map((o, i) => (
        <span key={o.path + o.name}>
          {i ? ', ' : ''}
          <a className={link} href={hubUrl(o.path)}>
            {o.name}
          </a>
        </span>
      ))}
      {ask.answers?.length ? '.' : ''}
    </>
  )
}

/** The overview's card: the line on the newest ask, and the newest three with where each stands. */
export function AsksCardBody({ state }: { state: YourAsksState }) {
  return (
    <>
      <p>{askCardLine(state.count, state.rows)}</p>
      {state.rows && state.rows.length > 1 && (
        <ul className="mt-3 divide-y divide-line border-t border-line">
          {state.rows.slice(0, 3).map((r) => (
            <li key={r.ask.key} className="py-2.5 last:pb-0">
              <p className="text-[15.5px] font-medium text-ink">{r.ask.name}</p>
              <p className="mt-0.5 text-[14.5px] text-ink-2">
                {C.asked(longDate(r.at))} {askStandingWord(r.ask)}.
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

export function YourAsks({ state }: { state: YourAsksState }) {
  return (
    <section aria-labelledby="asks-title">
      <h2 id="asks-title" className={h2}>
        {C.title}
      </h2>
      {state.failed ? (
        <p className="mt-3 text-[15px] text-warn" role="alert">
          {C.failed}
        </p>
      ) : state.rows === null ? (
        <p className="mt-3 text-[16px] text-ink-3" role="status">
          Loading
        </p>
      ) : state.rows.length === 0 ? (
        <div className="mt-3 max-w-3xl space-y-4 text-[16px] text-ink-2">
          <p>{C.none}</p>
          <p>
            <a className={link} href={wantUrl}>
              {C.noneCta}
            </a>
          </p>
        </div>
      ) : (
        <>
          <p className="mt-3 max-w-3xl text-[16px] text-ink-2">{C.lede}</p>
          <ul className="mt-5 max-w-3xl divide-y divide-line border-y border-line">
            {state.rows.map((r) => (
              <li key={r.ask.key} className="py-3.5">
                <p className="text-[16.5px] font-semibold text-ink">{r.ask.says}</p>
                {r.ask.onBriefs && <p className="text-[14.5px] text-ink-3">{C.onBriefs(r.ask.onBriefs)}</p>}
                <p className="mt-1 text-[15px] text-ink-2">
                  {C.asked(longDate(r.at))} <Standing ask={r.ask} />
                  {r.ask.on && r.ask.standing !== 'out' && (
                    <>
                      {' '}
                      <a className={link} href={hubUrl(r.ask.on)}>
                        {C.where}
                      </a>
                    </>
                  )}
                </p>
                {r.here && <p className="mt-1 text-[14.5px] text-ink-3">{C.here}</p>}
              </li>
            ))}
          </ul>
          <p className="mt-3 max-w-3xl text-[14.5px] text-ink-3">{C.key}</p>
          <p className="mt-5">
            <a className={link} href={wantUrl}>
              {C.more}
            </a>
          </p>
        </>
      )}
    </section>
  )
}
