import { BRIDGE, BRIDGE_PATH, BRIDGE_ROWS, bridgePart, briefBridge, ideaWords, type BridgePartLine } from '@stackassay/tracks'
import { BridgeHeatmap, HeatLegend } from './BridgeHeatmap'
import { hubUrl } from './links'

/**
 * A brief's own slice of What AI can do: the tile directly before "The machine, part by part", so the page reads
 * what a model does by itself and then what is built around it. The same heatmap as the page, at small size, with
 * the brief's rows at full strength where two readers matched it by its own task, or lighter and labelled as
 * context where the rows are only those its parts reach. It reads the light data, so the heatmap carries no citation.
 * Under it, where the brief has them, the lines on what the sources on its rows found (`ideaWords`), each as it was
 * written and checked, with a link to every source on the rows it rests on. Assay Platform hands in `own` for a
 * business whose owner changed the brief into their own version: the rows they confirmed, with their own words.
 */
export const BRIEF_BRIDGE_ID = 'can-ai'
const rows = (n: number) => `${n} ${n === 1 ? 'row' : 'rows'}`
export const BRIEF_BRIDGE_COPY = {
  title: 'Can today’s AI do this work?',
  matched: (n: number) => `Two readers, both AI models, each read this brief’s own words against the ${BRIDGE_ROWS.length} things a model does by itself. Both picked the ${rows(n)} at full strength.`,
  unshared: (n: number) => `Two readers, both AI models, each read this brief’s own words against the ${BRIDGE_ROWS.length} things a model does by itself, and they picked no row in common. The ${rows(n)} drawn lighter ${n === 1 ? 'is the one' : 'are the ones'} its parts reach, shown as context.`,
  context: (n: number) => `Nobody has matched this brief by its own task yet. The ${rows(n)} drawn lighter ${n === 1 ? 'is the one' : 'are the ones'} its parts reach, shown as context.`,
  shade: 'The shade says how well each claim about a row is sourced. It does not say how capable a model is, and no source here measures the task in this brief.',
  words: 'The words in this brief behind each row',
  all: 'See these rows with every source',
  found: 'What the sources on these rows found',
  foundNote: 'Use these to see what has been measured about each capability this work leans on. Each finding is about the source’s own task. An AI model wrote the lines from the sources behind each row. A program checked every number, name and quote in a line against the source it cites, and a second AI model read each line against it.',
  sources: (row: string) => `Sources on ${row}`,
  own: (n: number) => `Your model read your words against the ${BRIDGE_ROWS.length} things a model does by itself, and you confirmed the ${rows(n)} at full strength.`,
  ownShade: 'The shade says how well each claim about a row is sourced. It does not say how capable a model is, and no source here measures your own task.',
  ownWords: 'Your words behind each row',
}

/** A business's own read, in place of a brief's: the rows its owner confirmed, each with their words (Assay Platform). */
export interface OwnBridgeRead { rows: string[]; words: Record<string, string> }

export function BriefBridgeTile({ slug, own, className, titleClass, linkClass }: { slug: string; own?: OwnBridgeRead; className: string; titleClass: string; linkClass: string }) {
  const b = own ? { matched: true, read: true, ...own } : briefBridge(slug)
  if (!b.rows.length) return null
  const name = (id: string) => BRIDGE.rows.find((r) => r.id === id)?.name ?? id
  const to = (hash: string) => hubUrl(own ? `${BRIDGE_PATH}#${hash}` : `${BRIDGE_PATH}?brief=${slug}#${hash}`)
  // The lines were written for the brief's own rows and parts, so a business's own read does not carry them.
  const lines = own ? [] : ideaWords(slug)
  return (
    <section id={BRIEF_BRIDGE_ID} aria-labelledby="can-ai-title" className={className}>
      <div className="grid items-start gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div>
          <h2 id="can-ai-title" className={titleClass}>{BRIEF_BRIDGE_COPY.title}</h2>
          <p className="mt-2 text-[15px] text-ink-2">{own ? BRIEF_BRIDGE_COPY.own(b.rows.length) : b.matched ? BRIEF_BRIDGE_COPY.matched(b.rows.length) : b.read ? BRIEF_BRIDGE_COPY.unshared(b.rows.length) : BRIEF_BRIDGE_COPY.context(b.rows.length)} {own ? BRIEF_BRIDGE_COPY.ownShade : BRIEF_BRIDGE_COPY.shade}</p>
          {b.matched ? (
            <>
              <h3 className="mt-4 text-[15px] font-semibold text-ink">{own ? BRIEF_BRIDGE_COPY.ownWords : BRIEF_BRIDGE_COPY.words}</h3>
              <dl className="mt-1.5 divide-y divide-line border-y border-line text-[15px]">
                {b.rows.map((id) => (
                  <div key={id} className="grid gap-x-4 gap-y-0.5 py-2 sm:grid-cols-[11rem_minmax(0,1fr)]">
                    <dt className="font-medium text-ink">{name(id)}</dt>
                    <dd className="text-ink-2">“{b.words[id]}”</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : null}
          <p className="mt-4">
            <a href={to('map')} className={linkClass}>{BRIEF_BRIDGE_COPY.all}</a>
          </p>
        </div>
        <div className="min-w-0">
          <div className="mb-4"><HeatLegend /></div>
          <BridgeHeatmap rows={BRIDGE_ROWS} lit={b.rows} context={!b.matched} compact rowHref={(id) => to(`row-${id}`)} />
        </div>
      </div>
      {lines.length ? (
        <div className="mt-7 border-t border-line pt-5">
          <h3 id="can-ai-found" className="text-[17px] font-semibold text-ink">{BRIEF_BRIDGE_COPY.found}</h3>
          <p className="mt-1.5 max-w-[80ch] text-[15px] text-ink-2">{BRIEF_BRIDGE_COPY.foundNote}</p>
          <ol aria-labelledby="can-ai-found" className="mt-3 divide-y divide-line border-y border-line text-[16px]">
            {lines.map((l) => (
              <li key={l.says} className="grid gap-x-6 gap-y-1 py-3 lg:grid-cols-[14rem_minmax(0,1fr)]">
                <p className="max-w-[80ch] text-ink lg:order-2">{l.says}</p>
                <p className="text-[14px] leading-snug text-ink-3 lg:order-1 lg:pt-0.5">
                  {l.rows.map((id) => (
                    <a key={id} href={to(`row-${id}`)} className={`block ${LINK}`}>{BRIEF_BRIDGE_COPY.sources(name(id))}</a>
                  ))}
                </p>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  )
}

const said = (o: BridgePartLine) => (o.type === 'track' ? `${o.name} track` : o.name)
const LINK = 'underline decoration-line underline-offset-2 hover:decoration-ink'

function Line({ label, items, none }: { label: string; items: BridgePartLine[]; none: string }) {
  return (
    <span className="block">
      <span className="font-medium text-ink-2">{label}. </span>
      {items.length ? items.map((o, i) => <span key={o.path + o.name}>{i ? ', ' : ''}<a href={hubUrl(o.path.replace(/^\//, ''))} className={LINK}>{said(o)}</a></span>) : none}
    </span>
  )
}

/** Under a part in a brief's parts table: what the lab publishes to decide with and ships to deliver with, or "nothing yet". */
export function PartOfferings({ part }: { part: string }) {
  const p = bridgePart(part)
  // A part with neither says so once already, in the line above this one.
  if (!p.publish.length && !p.ship.length) return null
  return (
    <span className="mt-1.5 block text-[14px] leading-snug text-ink-3">
      <Line label="To decide with" items={p.publish} none="Nothing yet" />
      <Line label="To deliver with" items={p.ship} none="Nothing yet" />
    </span>
  )
}
