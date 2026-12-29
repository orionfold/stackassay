import { KeepButton } from './ReaderKeep'
import { ASK_HERE_COPY, askDay } from './AskHere'
import { ACCOUNT_URL, NotifyForm, noteAsk, Panel, SectionHeader, signupEnabled, track, useReaderAccount, useReaderRead } from '@stackassay/lab-kit'
import { BRIDGE, BRIDGE_ROWS, BRIDGE_SCENE, IDEA_FIELDS, IDEA_PARTS, IDEAS, IDEAS_PUBLISHED, bridgeStandingWord, briefBridge, fieldName, ideaBySlug, type BridgeRowLite } from '@stackassay/tracks'
import { BRIDGE_FULL, bridgeSource, type BridgeCite, type BridgeRow } from '@stackassay/tracks/bridge'
import { ASKS_OPEN, type Ask } from '@stackassay/tracks/asks'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { BridgeHeatmap, DemandHeatmap, HeatLegend, heatCellStyle, type PickedCell } from './BridgeHeatmap'
import { NAV_OPEN, markTyped, navBriefs, type NavBrief, type NavFilters, type NavMatch } from './bridge-nav'
import { hubUrl } from './links'
import { ScenePanel } from './ScenePanel'

/**
 * What AI can do, row by row (2026-12-05): the page behind the claim every idea brief makes, that today's AI can do
 * its core task. Twelve capabilities a model has by itself, each with five claims and where each stands by its
 * sources; the heatmap of all of them, with a brief's rows lit; the same rows as a ledger with every citation; what
 * is built around a model and what the briefs ask of it by field; and the sources. Standings are shown as they are.
 * The shade is how well a cell is sourced, never how capable a model is.
 */
const FULL = new Map(BRIDGE_FULL.rows.map((r) => [r.id, r]))
const LINK = 'underline decoration-line underline-offset-4 hover:decoration-ink'
const month = (asOf: string) => {
  const [y, m] = asOf.split('-')
  return m ? new Date(Date.UTC(Number(y), Number(m) - 1, 1)).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : y
}

function Cite({ c }: { c: BridgeCite }) {
  const s = bridgeSource(c.source)
  return (
    <li className="text-[15px] leading-snug text-ink-2">
      {c.label ? <span className="font-medium text-ink">{c.label}. </span> : null}
      {c.says}{' '}
      <span className="text-[13.5px] text-ink-3">
        {s ? <a href={s.url} className={LINK}>{s.publisher}</a> : c.source}, {month(c.asOf)}
        {c.join === 'ours' ? '. The source describes it; we placed it on this row' : ''}
      </span>
    </li>
  )
}

const NAV: NavBrief[] = IDEAS.map((i) => ({ slug: i.slug, name: i.name, buyer: i.buyer, fields: i.fields, matched: !!BRIDGE.briefs[i.slug]?.byTask?.length, rows: briefBridge(i.slug).rows }))
const NAV_FIELDS = IDEA_FIELDS.filter((f) => NAV.some((b) => b.fields.includes(f)))
const NAV_MATCH: [NavMatch, string][] = [['all', 'All'], ['task', 'Matched by task'], ['parts', 'Through parts']]
const FILTER = 'w-full rounded border border-line bg-surface px-2 py-1.5 text-[14.5px] text-ink'

/**
 * The briefs beside the map: a search box that narrows the list as you type, filters by how a brief is matched, its
 * field and the capability it leans on, and the list itself, where picking a brief lights its rows. The box is a
 * combobox over the list: the arrow keys move through it, Enter picks and Escape clears what was typed.
 */
function BriefNav({ slug, onPick }: { slug: string; onPick: (slug: string) => void }) {
  const id = useId()
  const [f, setF] = useState<NavFilters>(NAV_OPEN)
  const [at, setAt] = useState(-1)
  const shown = useMemo(() => navBriefs(NAV, f), [f])
  const list = useRef<HTMLUListElement>(null)
  const set = (next: Partial<NavFilters>) => (setF((x) => ({ ...x, ...next })), setAt(-1))
  const filtered = f.query !== '' || f.match !== 'all' || f.field !== '' || f.row !== ''
  useEffect(() => {
    if (at >= 0) list.current?.children[at]?.scrollIntoView({ block: 'nearest' })
  }, [at])
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setAt((i) => (shown.length ? (e.key === 'ArrowDown' ? (i + 1) % shown.length : (i <= 0 ? shown.length : i) - 1) : -1))
    } else if (e.key === 'Enter' && shown[at]) {
      e.preventDefault()
      onPick(shown[at].slug)
    } else if (e.key === 'Escape' && f.query) {
      e.preventDefault()
      set({ query: '' })
    }
  }
  return (
    <nav aria-label="Briefs to light on the map" className="flex min-h-0 flex-col gap-3">
      <div>
        <label htmlFor={`${id}-q`} className="text-[15px] font-semibold text-ink">Light the rows of a brief</label>
        <input
          id={`${id}-q`}
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={shown[at] ? `${id}-o-${shown[at].slug}` : undefined}
          autoComplete="off"
          spellCheck={false}
          value={f.query}
          placeholder="Search the briefs by name or buyer"
          onChange={(e) => set({ query: e.target.value })}
          onKeyDown={keys}
          className={`mt-1.5 ${FILTER} focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent`}
        />
      </div>
      <div role="group" aria-label="How the brief is matched" className="flex flex-wrap gap-1.5">
        {NAV_MATCH.map(([m, word]) => (
          <button key={m} type="button" aria-pressed={f.match === m} onClick={() => set({ match: m })} className={`rounded-full border px-2.5 py-1 text-[13.5px] ${f.match === m ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-ink-2 hover:border-ink-3'}`}>
            {word}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-1 lg:grid-cols-2">
        <select aria-label="Field" value={f.field} onChange={(e) => set({ field: e.target.value })} className={FILTER}>
          <option value="">Any field</option>
          {NAV_FIELDS.map((x) => <option key={x} value={x}>{fieldName(x)}</option>)}
        </select>
        <select aria-label="Capability the brief leans on" value={f.row} onChange={(e) => set({ row: e.target.value })} className={FILTER}>
          <option value="">Any capability</option>
          {BRIDGE_ROWS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </div>
      <p aria-live="polite" className="flex items-baseline justify-between gap-2 text-[13.5px] text-ink-3">
        <span>{shown.length} of {NAV.length} briefs</span>
        <span className="flex gap-3">
          {filtered ? <button type="button" onClick={() => set(NAV_OPEN)} className={LINK}>Clear filters</button> : null}
          {slug ? <button type="button" onClick={() => onPick('')} className={LINK}>Unpick the brief</button> : null}
        </span>
      </p>
      <ul ref={list} id={`${id}-list`} role="listbox" aria-label="Briefs" className="-mx-1 max-h-64 min-h-0 flex-1 overflow-y-auto md:max-h-[26.5rem]">
        {shown.length === 0 ? <li className="px-2 py-2 text-[14.5px] text-ink-2">No brief fits. Try fewer words or clear a filter.</li> : null}
        {shown.map((b, i) => {
          const on = b.slug === slug
          return (
            <li key={b.slug} id={`${id}-o-${b.slug}`} role="option" aria-selected={on} onClick={() => onPick(on ? '' : b.slug)} onMouseEnter={() => setAt(i)} className={`cursor-pointer rounded px-2 py-1.5 ${on ? 'bg-surface-2' : ''} ${i === at ? 'outline-2 -outline-offset-2 outline-accent' : ''}`}>
              <span className={`block text-[14.5px] leading-snug ${on ? 'font-semibold text-ink' : 'text-ink'}`}>
                {markTyped(b.name, f.query).map((p, k) => (p.hit ? <mark key={k} className="rounded-[2px] bg-[#bfdafc] text-ink">{p.text}</mark> : <span key={k}>{p.text}</span>))}
              </span>
              <span className="block text-[13px] text-ink-3">{b.matched ? 'Matched by its task' : 'Through its parts'}, {b.rows.length} {b.rows.length === 1 ? 'row' : 'rows'}</span>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/** The whole in steps, before the map: how the claim that AI can do the work gets checked. */
function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-32">
      <SectionHeader title="How we check that AI can do the work">
        {BRIDGE_SCENE.steps.length} steps, from the pages we read to the rows an idea leans on and what our lab publishes and ships for them. The last step says what is still open. Switch how the same story is drawn.
      </SectionHeader>
      <ScenePanel
        scene={BRIDGE_SCENE}
        frameTitle={`Explainer: ${BRIDGE_SCENE.title}`}
        footer={<p className="p-4 text-[14px] text-ink-3">Every number in these steps is counted from the rows, sources and briefs on this page, as of {BRIDGE.asOf}.</p>}
      />
    </section>
  )
}

function TheMap() {
  const [slug, setSlug] = useState('')
  const [picked, setPicked] = useState<PickedCell | null>(null)
  // A brief's page links here with its slug, so the map opens with that brief's rows lit.
  useEffect(() => {
    const from = new URLSearchParams(window.location.search).get('brief')
    if (from && ideaBySlug(from)) setSlug(from)
  }, [])
  const brief = slug ? briefBridge(slug) : undefined
  const idea = slug ? ideaBySlug(slug) : undefined
  const cell = picked ? FULL.get(picked.row)?.cells[picked.claim] : undefined
  return (
    <section id="map" className="scroll-mt-32">
      <SectionHeader title="The map">
        One row for each thing a model does by itself, one column for each claim about it. The shade says how well the cell is sourced. It does not say how capable a model is. A dark cell has two or more publishers behind it, and a white one has none.
      </SectionHeader>
      <Panel className="p-4 sm:p-5">
        <div className="grid gap-x-6 gap-y-5 md:grid-cols-[minmax(15rem,19rem)_minmax(0,1fr)]">
          <div className="border-b border-line pb-4 md:border-r md:border-b-0 md:pr-5 md:pb-0">
            <BriefNav slug={slug} onPick={setSlug} />
          </div>
          <div className="min-w-0">
            <div className="mb-4"><HeatLegend /></div>
            <BridgeHeatmap rows={BRIDGE.rows} lit={brief?.rows} context={brief ? !brief.matched : undefined} picked={picked} onPick={setPicked} rowHref={(id) => `#row-${id}`} />
          </div>
        </div>
        {idea && brief ? (
          <p className="mt-1 border-t border-line pt-3 text-[15px] text-ink-2">
            <a href={hubUrl(`ideas/${idea.slug}/`)} className={`font-semibold text-ink ${LINK}`}>{idea.name}</a>
            {brief.matched
              ? `. Two readers each read the brief’s own words against these rows, and both picked the ${brief.rows.length} at full strength.`
              : brief.read
                ? `. Two readers each read the brief’s own words against these rows and picked no row in common. The ${brief.rows.length} lighter rows are the ones its parts reach, shown as context.`
                : `. Nobody has matched this brief by its own task yet. The ${brief.rows.length} lighter rows are the ones its parts reach, shown as context.`}
          </p>
        ) : null}
        {cell && picked ? (
          <div className="mt-3 border-t border-line pt-3">
            <h3 className="text-[16px] font-semibold text-ink">
              {FULL.get(picked.row)?.name}, {BRIDGE.claims[picked.claim].name.toLowerCase()}: {bridgeStandingWord(cell.standing).toLowerCase()}
            </h3>
            {cell.cites.length ? <ul className="mt-2 space-y-2">{cell.cites.map((c, k) => <Cite key={k} c={c} />)}</ul> : <p className="mt-1 text-[15px] text-ink-3">No source we have read speaks to this yet.</p>}
          </div>
        ) : null}
      </Panel>
    </section>
  )
}

/**
 * What a reader can ask us for: every place on this page where we have nothing yet (`@stackassay/tracks/asks`, which
 * also says where each ask stands and is what the site publishes as /data/asks.json).
 */
export type BridgeWant = Ask
export const BRIDGE_WANTS: BridgeWant[] = ASKS_OPEN
const WANT_KEYS = new Set(BRIDGE_WANTS.map((w) => w.key))
export const WANT_ID = 'want'
/** The event that carries a picked ask from a cell's link to the form. */
const WANT_EVENT = 'bridge:want'
export const WANT_COPY = {
  link: 'Tell us you want it',
  title: 'Tell us what you want next',
  intro: 'Ask for a row or a part we have nothing on yet, and we write to you when it is out. Every ask is counted, and the counts weigh on what the lab takes up next.',
  picked: 'You are asking for',
  /** Beside a part's name where an idea brief calls it something else. */
  onBriefs: (name: string) => `On an idea brief this part reads “${name}”.`,
  asked: 'Asked',
  /** Once asked from this browser, with the day. */
  askedOn: (day: string) => `You asked for this on ${day}.`,
  kept: 'We keep the ask with your address, and write when it is out.',
  yours: ASK_HERE_COPY.yours,
  pick: 'Pick what you want',
  change: 'Or ask for something else',
  button: ASK_HERE_COPY.button,
  note: ASK_HERE_COPY.note,
}

/** The link in a cell where we have nothing: it picks that ask on the form and goes there. Drawn only where the list is on and the ask is real. */
function WantLink({ want }: { want: string }) {
  if (!signupEnabled() || !WANT_KEYS.has(want)) return null
  return (
    <a
      href={`#${WANT_ID}`}
      onClick={() => {
        track('select_content', { content_type: 'ask', item_id: want, from: 'bridge-cell' })
        window.dispatchEvent(new CustomEvent(WANT_EVENT, { detail: want }))
      }}
      className={`font-medium text-ink ${LINK}`}
    >
      {WANT_COPY.link}
    </a>
  )
}

export { askDay } from './AskHere'

const WANT_GROUPS: [BridgeWant['kind'], string][] = [['decide', 'To decide with'], ['deliver', 'To deliver with'], ['part', 'A part built around a model']]
const WANT_CHIP = 'rounded-full border px-2.5 py-1 text-[13.5px] border-line bg-surface text-ink-2 hover:border-ink-3 aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent'

/**
 * The ask form: one thing we do not have yet, and an address. A cell's link picks the ask; `?want=<key>` in the
 * address picks it too, for links from other pages (a part on an idea brief). The ask goes with the address as an
 * interest of its own kind, which the list keeps for any address and the account shows back as Your asks, and as the
 * form's placement and the item of the lead event, so asks can be counted per thing. This browser notes the ask too,
 * so its chip reads Asked on the next visit. Draws nothing where the list is off.
 */
function Want() {
  const [key, setKey] = useState('')
  const [sent, setSent] = useState('')
  const { read, change } = useReaderRead()
  const account = useReaderAccount()
  const pick = (k: string) => {
    if (k) track('select_content', { content_type: 'ask', item_id: k, from: 'ask-form' })
    setKey(k)
  }
  useEffect(() => {
    const from = new URLSearchParams(window.location.search).get('want')
    if (from && WANT_KEYS.has(from)) setKey(from)
    // A link from another page names the form in its address; the form is drawn after the browser looked for it.
    if (window.location.hash === `#${WANT_ID}`) requestAnimationFrame(() => document.getElementById(WANT_ID)?.scrollIntoView())
    const onPick = (e: Event) => {
      const k = (e as CustomEvent<string>).detail
      if (WANT_KEYS.has(k)) setKey(k)
    }
    window.addEventListener(WANT_EVENT, onPick)
    return () => window.removeEventListener(WANT_EVENT, onPick)
  }, [])
  if (!signupEnabled() || !BRIDGE_WANTS.length) return null
  const want = BRIDGE_WANTS.find((w) => w.key === key)
  const askedAt = want ? read.asks?.[want.key] : undefined
  return (
    <section id={WANT_ID} className="scroll-mt-32">
      <SectionHeader title={WANT_COPY.title}>{WANT_COPY.intro}</SectionHeader>
      <Panel className="grid gap-x-8 gap-y-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div>
          <p className="text-[15px] font-semibold text-ink">{want ? WANT_COPY.change : WANT_COPY.pick}</p>
          {WANT_GROUPS.map(([kind, word]) => {
            const items = BRIDGE_WANTS.filter((w) => w.kind === kind)
            return items.length ? (
              <div key={kind} role="group" aria-label={word} className="mt-3">
                <p className="text-[13.5px] text-ink-3">{word}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {items.map((w) => (
                    <button key={w.key} type="button" aria-pressed={w.key === key} onClick={() => pick(w.key === key ? '' : w.key)} className={WANT_CHIP}>
                      {w.name}
                      {read.asks?.[w.key] !== undefined && <span className="ml-1.5 text-[12.5px] opacity-75">{WANT_COPY.asked}</span>}
                    </button>
                  ))}
                </div>
              </div>
            ) : null
          })}
        </div>
        <div aria-live="polite">
          {want ? (
            <>
              <p className="text-[13.5px] text-ink-3">{WANT_COPY.picked}</p>
              <p className="text-[16.5px] font-semibold text-ink">{want.says}</p>
              {want.onBriefs && <p className="mt-0.5 text-[14px] text-ink-3">{WANT_COPY.onBriefs(want.onBriefs)}</p>}
              {askedAt !== undefined && sent !== want.key ? (
                <p className="mt-3 text-[15px] text-ink-2">
                  {WANT_COPY.askedOn(askDay(askedAt))} {WANT_COPY.kept}
                  {account.mode === 'in' || account.mode === 'kept' ? (
                    <>
                      {' '}
                      <a href={`${ACCOUNT_URL}#asks`} className={`font-medium text-ink ${LINK}`}>
                        {WANT_COPY.yours}
                      </a>
                    </>
                  ) : null}
                </p>
              ) : (
                <div className="mt-3">
                  {/* Keyed by the ask, so a second ask after the first was sent gets a fresh form. */}
                  <NotifyForm
                    key={want.key}
                    item={`want-${want.key}`}
                    place={`want-${want.key}`}
                    idPrefix="bridge-want"
                    label={WANT_COPY.button}
                    note={WANT_COPY.note}
                    interest={{ want: want.key }}
                    onSent={() => {
                      setSent(want.key)
                      change((r) => noteAsk(r, want.key))
                    }}
                  />
                </div>
              )}
            </>
          ) : (
            <p className="text-[15px] text-ink-2">Pick one and the form opens here.</p>
          )}
        </div>
      </Panel>
    </section>
  )
}

/** How many citations a claim shows before the rest wait behind "Show more". */
const CITES_SHOWN = 3
const citeCount = (n: number) => `${n} ${n === 1 ? 'citation' : 'citations'}`
const sourcedOf = (r: BridgeRow) => r.cells.filter((c) => c.cites.length).length
const offerings = (list: BridgeRow['publish'], none: string, want: string) =>
  list.length ? list.map((o, i) => <span key={o.path + o.name}>{i ? ', ' : ''}<a href={hubUrl(o.path.replace(/^\//, ''))} className={LINK}>{o.name}</a></span>) : <>{none} <WantLink want={want} /></>

/**
 * One row's five claims, each a line that opens. Closed, a claim says where it stands and how many citations it has;
 * open, it shows the first few, and the rest on asking. The first claim with a source starts open, so a row never
 * opens on nothing. A claim with no source has nothing to open and says so.
 */
function RowClaims({ r }: { r: BridgeRow }) {
  const id = useId()
  const first = r.cells.findIndex((c) => c.cites.length)
  const [open, setOpen] = useState<number[]>(first < 0 ? [] : [first])
  const [all, setAll] = useState<number[]>([])
  const flip = (list: number[], k: number) => (list.includes(k) ? list.filter((x) => x !== k) : [...list, k])
  return (
    <ul className="divide-y divide-line border-y border-line">
      {r.cells.map((c, k) => {
        const claim = BRIDGE.claims[k]
        const shade = <span aria-hidden="true" className="mt-1 inline-block size-3.5 shrink-0 rounded-[2px]" style={heatCellStyle(c.step)} />
        const head = (
          <span className="min-w-0 flex-1">
            <span className="block text-[15.5px] font-medium text-ink">{claim.name}</span>
            <span className="block text-[13.5px] text-ink-3">{claim.says}</span>
          </span>
        )
        if (!c.cites.length)
          return (
            <li key={c.claim} className="flex items-start gap-3 px-1 py-3">
              {shade}
              {head}
              <span className="shrink-0 text-right text-[13.5px] text-ink-3">No source yet</span>
            </li>
          )
        const on = open.includes(k)
        const shown = all.includes(k) ? c.cites : c.cites.slice(0, CITES_SHOWN)
        return (
          <li key={c.claim}>
            <button type="button" aria-expanded={on} aria-controls={`${id}-${k}`} onClick={() => setOpen((x) => flip(x, k))} className="flex w-full items-start gap-3 rounded px-1 py-3 text-left hover:bg-bg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
              {shade}
              {head}
              <span className="shrink-0 text-right text-[13.5px]">
                <span className={`block font-medium ${c.step >= 2 ? 'text-ai' : 'text-ink-2'}`}>{bridgeStandingWord(c.standing)}</span>
                <span className="block text-ink-3">{citeCount(c.cites.length)}, {on ? 'hide' : 'show'}</span>
              </span>
            </button>
            <div id={`${id}-${k}`} hidden={!on} className="pb-4 pl-[1.625rem]">
              <ul className="space-y-2">{shown.map((x, i) => <Cite key={i} c={x} />)}</ul>
              {c.cites.length > CITES_SHOWN ? (
                <button type="button" onClick={() => setAll((x) => flip(x, k))} className={`mt-2 text-[14px] text-ink-2 ${LINK}`}>
                  {all.includes(k) ? `Show the first ${CITES_SHOWN}` : `Show ${c.cites.length - CITES_SHOWN} more`}
                </button>
              ) : null}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

const ROW_TAB = 'flex shrink-0 flex-col items-start gap-1 rounded border border-transparent px-3 py-2 text-left text-[15px] leading-snug text-ink-2 hover:border-line hover:bg-bg aria-selected:border-accent aria-selected:bg-highlight aria-selected:font-semibold aria-selected:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent'

/**
 * The rows in one viewer: a tab per row, the picked row's claims beside it. Every row's panel is in the page under
 * `row-<id>`, the address the maps link to, and only the picked one shows; an address that names a row picks it.
 */
function RowByRow() {
  const rows = BRIDGE_FULL.rows
  const [at, setAt] = useState(rows[0].id)
  const view = useRef<HTMLDivElement>(null)
  const tabs = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const fromHash = () => {
      const id = window.location.hash.replace(/^#row-/, '')
      if (!window.location.hash.startsWith('#row-') || !rows.some((r) => r.id === id)) return
      setAt(id)
      // The browser cannot scroll to a panel that was hidden when it looked, so the viewer is brought up here.
      requestAnimationFrame(() => view.current?.scrollIntoView({ block: 'start' }))
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    return () => window.removeEventListener('hashchange', fromHash)
  }, [rows])
  // Keep the picked tab in sight inside its own list, without moving the page.
  useEffect(() => {
    const list = tabs.current
    const tab = list?.querySelector<HTMLElement>(`[data-row="${at}"]`)
    if (!list || !tab) return
    const l = list.getBoundingClientRect()
    const t = tab.getBoundingClientRect()
    if (t.top < l.top) list.scrollTop -= l.top - t.top + 8
    else if (t.bottom > l.bottom) list.scrollTop += t.bottom - l.bottom + 8
    if (t.left < l.left) list.scrollLeft -= l.left - t.left + 8
    else if (t.right > l.right) list.scrollLeft += t.right - l.right + 8
  }, [at])
  const pick = (id: string, focus = false) => {
    setAt(id)
    window.history.replaceState(null, '', `#row-${id}`)
    if (focus) tabs.current?.querySelector<HTMLElement>(`[data-row="${id}"]`)?.focus({ preventScroll: true })
  }
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = rows.findIndex((r) => r.id === at)
    const to = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? (i + 1) % rows.length : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? (i + rows.length - 1) % rows.length : e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : -1
    if (to < 0) return
    e.preventDefault()
    pick(rows[to].id, true)
  }
  return (
    <section id="rows" className="scroll-mt-32">
      <SectionHeader title="Row by row">
        The same cells with their words. Pick a row, then open a claim to read what its sources say, in our words, with the publisher and the date the fact describes. Where a source describes a technology and we placed it on a row, the line says so.
      </SectionHeader>
      <Panel className="overflow-hidden">
        <div ref={view} className="grid scroll-mt-32 md:grid-cols-[17rem_minmax(0,1fr)]">
          <div ref={tabs} role="tablist" aria-label="Rows" aria-orientation="vertical" onKeyDown={keys} className="flex gap-1 overflow-x-auto border-b border-line p-2 md:max-h-[40rem] md:flex-col md:overflow-x-visible md:overflow-y-auto md:border-r md:border-b-0">
            {rows.map((r) => (
              <button key={r.id} type="button" role="tab" id={`tab-row-${r.id}`} data-row={r.id} aria-selected={r.id === at} aria-controls={`row-${r.id}`} tabIndex={r.id === at ? 0 : -1} onClick={() => pick(r.id)} className={ROW_TAB}>
                <span className="whitespace-nowrap md:whitespace-normal">{r.name}</span>
                <span className="flex items-center gap-2 text-[13px] font-normal text-ink-3">
                  <span aria-hidden="true" className="flex gap-0.5">{r.cells.map((c) => <span key={c.claim} className="inline-block size-2.5 rounded-[1px]" style={heatCellStyle(c.step)} />)}</span>
                  <span className="whitespace-nowrap">{sourcedOf(r)} of {r.cells.length} sourced</span>
                </span>
              </button>
            ))}
          </div>
          {rows.map((r) => (
            <div key={r.id} role="tabpanel" id={`row-${r.id}`} aria-labelledby={`tab-row-${r.id}`} hidden={r.id !== at} className="min-w-0 scroll-mt-52 p-4 sm:p-5 md:scroll-mt-32">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h3 className="text-[19px] font-semibold text-ink">{r.name}</h3>
                {!r.physical && <KeepButton refId={`row:${r.id}`} words={`${r.name}. ${r.means}`} what="row" from="bridge" />}
              </div>
              <p className="mt-0.5 mb-4 max-w-3xl text-[15.5px] text-ink-2">{r.means}{r.physical ? ' Physical work, outside what software does. Shown for the whole picture and left out of the counts.' : ''}</p>
              <RowClaims r={r} />
              {r.physical ? null : (
                <div className="mt-4 grid gap-x-8 gap-y-2 text-[14.5px] text-ink-2 lg:grid-cols-2">
                  <p><span className="font-medium text-ink">To decide with. </span>{offerings(r.publish, 'Nothing published yet.', `decide-${r.id}`)}</p>
                  <p><span className="font-medium text-ink">To deliver with. </span>{offerings(r.ship, 'Nothing shipped yet.', `deliver-${r.id}`)}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </Panel>
    </section>
  )
}

const PACKAGED: Record<string, string> = { both: 'Published and shipped', code: 'Shipped', content: 'Published', none: 'Not yet' }

function BuiltAround() {
  const rowName = (id: string) => BRIDGE.rows.find((r) => r.id === id)?.name ?? id
  const techs = [...BRIDGE_FULL.techs].sort((a, b) => b.briefs - a.briefs)
  return (
    <section id="around" className="scroll-mt-32">
      <SectionHeader title="What gets built around a model">
        A model alone stops somewhere on every row. These are the parts teams build around it, the rows a source ties each one to, and how many of the {IDEAS_PUBLISHED} published briefs need it. Count the parts across the ideas and you see what to build next.
      </SectionHeader>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[52rem] border-collapse text-left text-[15px]">
          <thead>
            <tr className="border-y border-line text-ink">
              <th scope="col" className="py-2 pr-4 font-medium">Part</th>
              <th scope="col" className="py-2 pr-4 font-medium">Briefs that need it</th>
              <th scope="col" className="py-2 pr-4 font-medium">Rows it is tied to</th>
              <th scope="col" className="py-2 font-medium">From the lab</th>
            </tr>
          </thead>
          <tbody>
            {techs.map((t) => {
              const p = IDEA_PARTS[t.id]
              return (
                <tr key={t.id} className="border-b border-line align-top">
                  <th scope="row" className="py-2 pr-4 font-normal">
                    <span className="font-medium text-ink">{p?.path ? <a href={hubUrl(p.path)} className={LINK}>{t.name}</a> : t.name}</span>
                    <span className="block text-[13.5px] text-ink-3">{t.means}</span>
                  </th>
                  <td className="py-2 pr-4 font-mono text-ink">{t.briefs}</td>
                  <td className="py-2 pr-4 text-ink-2">{t.rows.length ? t.rows.map(rowName).join(', ') : <span className="text-ink-3">No source ties it to a row yet</span>}</td>
                  <td className="py-2 text-ink-2">
                    <span className={t.packaged === 'none' ? 'text-ink-3' : 'font-medium text-ink'}>{PACKAGED[t.packaged]}</span>
                    {t.publish.length + t.ship.length ? <span className="block text-[13.5px] text-ink-3">{[...t.ship, ...t.publish].join(', ')}</span> : null}
                    {t.packaged === 'none' ? <span className="block text-[14px]"><WantLink want={`part-${t.id}`} /></span> : null}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Demand() {
  const d = BRIDGE.demand
  const common = BRIDGE_FULL.common.map((id) => BRIDGE_FULL.techs.find((t) => t.id === id)?.name ?? id)
  return (
    <section id="demand" className="scroll-mt-32">
      <SectionHeader title="What each field asks of a model">
        Each cell counts the briefs in a field whose parts reach a capability. A brief can sit in more than one field. {common.length ? `${common.join(' and ')} ${common.length > 1 ? 'are' : 'is'} a part of nearly every brief, so ${common.length > 1 ? 'they are' : 'it is'} left out here: ${common.length > 1 ? 'they' : 'it'} would darken every cell alike.` : ''} This map comes from each brief’s parts list, which is a looser link than a match by the brief’s own task.
      </SectionHeader>
      <div className="mb-3">
        <HeatLegend label="Briefs in the field that need the capability" words={['None', 'Up to a third of the most', 'Up to two thirds', 'The most']} />
      </div>
      <DemandHeatmap rows={BRIDGE_ROWS as BridgeRowLite[]} fields={d.fields} counts={d.counts} briefsIn={d.briefsIn} fieldName={fieldName} />
    </section>
  )
}

function Sources() {
  return (
    <section id="sources" className="scroll-mt-32">
      <SectionHeader title="Sources">
        {BRIDGE_FULL.sources.length} sources so far, each with how much of it we read. Our own lab counts as one publisher and is never the only one behind a cell we call well sourced.
      </SectionHeader>
      <ul className="divide-y divide-line border-y border-line text-[15.5px]">
        {BRIDGE_FULL.sources.map((s) => (
          <li key={s.id} className="grid gap-x-4 gap-y-0.5 py-2.5 md:grid-cols-[minmax(0,1fr)_16rem]">
            <span><a href={s.url} className={`font-medium text-ink ${LINK}`}>{s.title}</a><span className="text-ink-2">, {s.publisher}</span></span>
            <span className="text-[14px] text-ink-3">Published {s.published}. {s.depth === 'full' ? 'Read in full' : 'Read in part'} on {s.read}.</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Reading() {
  const t = BRIDGE.totals
  return (
    <section id="reading" className="scroll-mt-32">
      <SectionHeader title="How to read it" />
      <div className="max-w-3xl space-y-3 text-[16.5px] leading-relaxed text-ink-2">
        <p>A cell stands on two or more publishers, on one, on a tie we placed ourselves, or on nothing. We keep no figure that describes a date more than a year back, because the field moves too fast for it to say anything about today. We count a row as {`${t.completion}`} of 100 complete on average, which is the share of its five claims with anything cited. We count its quality at {t.quality} of 100, which asks more: sources read in full, ties the source states itself, and two publishers on a cell. Quality is low because most sources are read in part so far.</p>
        <p>A level here is measured on the source’s own tasks. No source on this page measures the task in a particular brief, so a brief’s rows tell you which capabilities its work leans on and how well each is evidenced. They do not promise the work can be done.</p>
        <p>{t.matched} of {t.briefs} briefs are matched to rows by their own task. Two readers each read the brief’s published words against the rows, every pick quotes the brief, and a row counts only where both picked it. Both readers are AI models, so agreement between them is not the word of a person who does the work. The other briefs show the rows their parts reach, drawn lighter.</p>
      </div>
      <p className="mt-6 flex flex-wrap gap-3 text-[16px]">
        <a href={hubUrl('ideas/')} className="inline-flex justify-center rounded bg-ink px-4 py-2.5 font-medium text-surface hover:bg-ink-2">Pick an idea and see its rows</a>
        <a href={hubUrl('tracks/')} className="inline-flex justify-center rounded border border-line bg-surface px-4 py-2.5 font-medium text-ink hover:border-ink-3">See the parts measured in the lab</a>
      </p>
    </section>
  )
}

/** The page's body, after its title. */
export function BridgeBody() {
  return (
    <>
      <HowItWorks />
      <TheMap />
      <RowByRow />
      <BuiltAround />
      <Demand />
      <Sources />
      <Want />
      <Reading />
    </>
  )
}
