import { Search } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import { useChipsThatFit } from '@stackassay/lab-kit'
import { Act } from './shell'
import type { OutcomeChoice } from './state'

/**
 * The idea briefs to start from, drawn the way the site's home page draws them: the fields as chips, the briefs of a
 * field as a table with their three first reads, and the brief in view as a tile with who pays, what they pay, why
 * now and the risk. Choosing one starts the repo's outcome file from that brief's.
 *
 * Every word and figure is the release's own data (the kit's published outcomes, each with the listing the site wrote
 * for it), read on this machine. Nothing here names a brief or a field, so the list serves every brief on file and
 * every one still to come.
 */

/** The people's photos, by the id a brief's listing names. Small copies of the site's own, carried with the page. */
let found: Record<string, string> = {}
try {
  found = (import.meta as unknown as { glob: (pattern: string, o: object) => Record<string, string> }).glob('./faces/*.jpg', { eager: true, query: '?url', import: 'default' })
} catch {
  // Read outside the page's build (a script, a test with no bundler): the list shows without photos.
}
const FACES: Record<string, string> = Object.fromEntries(Object.entries(found).map(([path, url]) => [path.replace(/^.*\/|\.jpg$/g, ''), url]))
export const faceOf = (id: string | undefined): string | undefined => (id ? FACES[id] : undefined)

const ALL = 'all'
const CHIP = 'inline-flex items-center gap-2 rounded border border-line bg-surface px-3 py-1.5 text-[15px] text-ink-2 hover:border-ink-3 hover:text-ink aria-pressed:border-accent aria-pressed:bg-highlight aria-pressed:font-semibold aria-pressed:text-ink'
const FACE = 'object-cover object-[50%_18%]'

/** The fields the briefs name, most briefs first, each with the photo the site shows for it. Pure. */
export function briefFields(list: OutcomeChoice[]): { id: string; name: string; count: number; face?: string }[] {
  const out = new Map<string, { id: string; name: string; count: number; face?: string }>()
  for (const c of list)
    for (const f of c.card?.fields ?? []) {
      const at = out.get(f.id) ?? { id: f.id, name: f.name, count: 0, face: f.face }
      at.count++
      out.set(f.id, at)
    }
  return [...out.values()].sort((a, b) => b.count - a.count)
}

/** The briefs a field and a search leave, in the site's own order. Pure. */
export function briefRows(list: OutcomeChoice[], field: string, typed: string): OutcomeChoice[] {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean)
  return list
    .filter((c) => field === ALL || c.card?.fields.some((f) => f.id === field))
    .filter((c) => words.every((w) => `${c.name} ${c.outcome} ${c.price ?? ''} ${c.card?.buyer ?? ''}`.toLowerCase().includes(w)))
    .sort((a, b) => (a.card?.rank ?? Infinity) - (b.card?.rank ?? Infinity) || a.name.localeCompare(b.name))
}

/** A first read in four steps over its word, as the site's table draws it. */
function Read({ level, word }: { level: number; word: string }) {
  return (
    <span className="inline-flex flex-col items-start gap-1.5 pt-[0.45em] text-[15px] leading-none text-ink">
      <span aria-hidden="true" className="inline-flex gap-[3px]">
        {[1, 2, 3, 4].map((k) => (
          <span key={k} className={`h-1.5 w-3 ${k <= level ? 'bg-ink-2' : 'bg-surface-2'}`} />
        ))}
      </span>
      {word}
    </span>
  )
}

const weekAs = (who: string): string => `A week as ${who.charAt(0).toLowerCase()}${who.slice(1)}`
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s)

export function BriefBrowser({ choices, onFile, start, from, href }: { choices: () => Promise<OutcomeChoice[]>; /** A file is already here, so choosing replaces it. */ onFile: boolean; /** Absent on a recording: the tile then says what a press does on your machine. */ start?: (id: string) => Promise<void>; /** Where a brief is read, by its id. */ href?: (id: string) => string; /** The brief the file on hand was started from, marked in the list. */ from?: string }) {
  const searchId = useId()
  const [list, setList] = useState<OutcomeChoice[] | null>(null)
  const [wrong, setWrong] = useState<string | null>(null)
  const [field, setField] = useState(ALL)
  const [typed, setTyped] = useState('')
  const [pick, setPick] = useState<string | null>(from ?? null)
  const [busy, setBusy] = useState(false)
  // The fields stay on one line, as on the site's listing: as many as fit, the rest under More fields.
  const { row, fit } = useChipsThatFit(true, list ? briefFields(list).length : 0)
  useEffect(() => {
    choices().then(setList, (e: Error) => setWrong(`The list could not be read. ${e.message}`))
  }, [])
  if (wrong && !list)
    return (
      <p className="text-[15.5px] text-warn" role="alert">
        {wrong}
      </p>
    )
  if (!list) return <p className="text-[15.5px] text-ink-2">Reading the idea briefs this release carries.</p>
  const fields = briefFields(list)
  const chips = fields.slice(0, fit)
  const more = fields.slice(fit)
  const rows = briefRows(list, field, typed)
  const picked = rows.find((c) => c.id === pick) ?? rows[0]
  const asks = list.find((c) => c.card)?.card?.reads.map((r) => r.asks) ?? []
  const TH = 'border-b border-line py-2 pr-3 text-left align-bottom text-[14px] font-semibold text-ink-3'
  const N = 'hidden text-left whitespace-nowrap @2xl:table-cell'
  const face = faceOf(picked?.card?.person.face)
  return (
    <div className="overflow-hidden rounded-md border border-line bg-surface" data-briefs>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-surface-2 px-4 py-2">
        <p className="font-mono text-[14px] text-ink-2">stackassay.com/ideas</p>
        <p className="text-[14px] text-ink-2">
          {rows.length === list.length ? `${list.length} idea briefs in this release` : `${rows.length} of ${list.length} idea briefs`}
        </p>
        <div className="ml-auto flex min-w-[12rem] flex-1 items-center gap-2 rounded border border-line bg-bg px-2.5 py-1 @2xl:max-w-xs">
          <Search aria-hidden="true" size={15} strokeWidth={1.75} className="shrink-0 text-ink-3" />
          <label htmlFor={searchId} className="sr-only">
            Search the idea briefs
          </label>
          <input id={searchId} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Search by work, buyer or price" className="w-full min-w-0 bg-transparent text-[15px] text-ink focus:outline-none" />
        </div>
      </div>
      <div className="px-4 py-4">
        <div ref={row} role="group" aria-label="Your field" className="mb-4 flex flex-nowrap items-center gap-2 overflow-hidden">
          <button type="button" data-fixed aria-pressed={field === ALL} onClick={() => setField(ALL)} className={`${CHIP} shrink-0 whitespace-nowrap`}>
            All fields
          </button>
          {chips.map((f) => (
            <button key={f.id} type="button" data-fits aria-pressed={f.id === field} onClick={() => setField(f.id)} className={`${CHIP} shrink-0 whitespace-nowrap ${faceOf(f.face) ? 'py-1 pl-1' : ''}`}>
              {faceOf(f.face) && <img src={faceOf(f.face)} alt="" loading="lazy" className={`size-[26px] rounded-[3px] ${FACE}`} />}
              {f.name}
            </button>
          ))}
          {more.length > 0 && (
            <select data-fixed aria-label="More fields" value={more.some((f) => f.id === field) ? field : ''} onChange={(e) => e.target.value && setField(e.target.value)} className="min-w-0 shrink-0 rounded border border-line bg-surface px-2.5 py-1.5 text-[15px] text-ink-2">
              <option value="">More fields</option>
              {more.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          )}
        </div>
        {!rows.length ? (
          <p className="text-[15.5px] text-ink-2">No idea brief in this release matches that.</p>
        ) : (
          <div className="grid gap-6 @4xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            {/* Beside the tile the list is as tall as the tile and scrolls inside it; stacked, it keeps a height of its own. */}
            <div className="relative @4xl:min-h-[27rem]">
            <div className="max-h-[27rem] overflow-y-auto @4xl:absolute @4xl:inset-0 @4xl:max-h-none">
              <table className="w-full border-collapse text-[16px]">
                <thead className="sticky top-0 bg-surface">
                  <tr>
                    <th scope="col" className={`${TH} pl-2.5`}>
                      Idea
                    </th>
                    {asks.map((a) => (
                      <th key={a} scope="col" className={`${TH} ${N}`}>
                        {a}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((x) => {
                    const on = x.id === picked.id
                    const TD = `border-b border-line py-3 pr-3 align-top ${on ? 'bg-highlight' : 'group-hover:bg-bg'}`
                    return (
                      <tr key={x.id} onClick={() => setPick(x.id)} className="group cursor-pointer">
                        <td className={`${TD} pl-2.5`}>
                          <button type="button" aria-pressed={on} className="text-left font-semibold text-ink">
                            {x.name}
                          </button>
                          {x.id === from && <div className="text-[14px] text-accent">The outcome on file started from this brief</div>}
                        </td>
                        {asks.map((a, i) => (
                          <td key={a} className={`${TD} ${N}`}>
                            {x.card?.reads[i] && <Read level={x.card.reads[i].level} word={x.card.reads[i].word} />}
                          </td>
                        ))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            </div>
            <aside aria-live="polite" className="rounded-md border border-line bg-bg p-4.5">
              {picked.card && (
                <div className={`mb-3.5 grid items-start gap-3.5 border-b border-line pb-3.5 ${face ? 'grid-cols-[4.5rem_minmax(0,1fr)]' : ''}`}>
                  {face && <img src={face} alt="" loading="lazy" className={`h-[5.25rem] w-[4.5rem] rounded-md ${FACE}`} />}
                  <div>
                    <p className="text-[14px] text-ink-3">{picked.card.person.said ? weekAs(picked.card.person.who) : `${picked.card.person.who} could build this`}</p>
                    {picked.card.person.said && <p className="mt-0.5 font-display text-[16.5px] leading-[1.4] font-medium text-ink">{picked.card.person.said}</p>}
                  </div>
                </div>
              )}
              <h4 className="font-display text-[20px] leading-[1.3] font-semibold text-ink">{picked.name}</h4>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {start ? (
                  <Act
                    primary
                    disabled={busy || picked.id === from}
                    onClick={() => {
                      setBusy(true)
                      setWrong(null)
                      start(picked.id).then(
                        () => setBusy(false),
                        (e: Error) => (setBusy(false), setWrong(`Not saved. ${e.message}`)),
                      )
                    }}
                  >
                    {picked.id === from ? 'The outcome on file' : onFile ? 'Replace with this brief’s outcome' : 'Start from this brief'}
                  </Act>
                ) : (
                  href && (
                    <a href={href(picked.id)} className="inline-flex items-center gap-1.5 rounded bg-ink px-3.5 py-1.5 text-[15.5px] font-medium text-bg hover:opacity-85">
                      Read this brief
                    </a>
                  )
                )}
              </div>
              {wrong && (
                <p className="mt-2 text-[15px] text-warn" role="alert">
                  {wrong}
                </p>
              )}
              <dl className="mt-3.5 grid grid-cols-[5.4rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 border-t border-line pt-3 text-[15px]">
                {(
                  [
                    ['Outcome', picked.outcome],
                    ['Who pays', picked.card?.buyer],
                    ['They pay', picked.price ?? 'No price is carried.'],
                    ['Why now', picked.card?.why],
                    ['The risk', picked.card ? cap(picked.card.risk) : undefined],
                    ['Checked by', picked.check],
                  ] as [string, string | undefined][]
                )
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-[14px] text-ink-3">{k}</dt>
                      <dd className="text-ink">{v}</dd>
                    </div>
                  ))}
              </dl>
              <p className="mt-3 border-t border-line pt-3 text-[14px] leading-snug text-ink-3">{start ? 'Starting writes this brief’s outcome into the repo’s outcome file. It calls nothing and runs nothing, and every value can be changed after.' : 'On your machine, one press starts the repo’s outcome from this brief. This page is a recording, so nothing is written here.'}</p>
            </aside>
          </div>
        )}
      </div>
    </div>
  )
}
