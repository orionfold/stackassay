import { BRIDGE, BRIDGE_PATH, BRIDGE_ROWS, IDEAS, bridgeTwoPublishers, briefBridge } from '@stackassay/tracks'
import { useState } from 'react'
import { BridgeHeatmap, HeatLegend } from './BridgeHeatmap'
import { hubUrl } from './links'

/**
 * The map of What AI can do, as the home page shows it: the rows in scope against the five claims, with the briefs
 * two readers matched by their own task to pick from, and one link to the page that holds every citation. It reads
 * the light data only, so the home page carries no citation text.
 */
export const TEASER_COPY = {
  title: 'Can today’s AI do the work?',
  pick: 'Pick an idea to light its rows',
  all: 'See every row and its sources',
}

/** How many ideas the home page offers to pick: a short list beside the map. The page itself lists every brief. */
export const TEASER_PICKS = 6

/** Six briefs matched by their own task, the one that lights the most rows first. */
export const teaserBriefs = () =>
  IDEAS.filter((i) => BRIDGE.briefs[i.slug]?.byTask?.length)
    .map((i, k) => ({ idea: i, rows: briefBridge(i.slug).rows, k }))
    .sort((a, b) => b.rows.length - a.rows.length || a.k - b.k)
    .slice(0, TEASER_PICKS)

export function BridgeTeaser({ headingClass, ledeClass, chipClass }: { headingClass: string; ledeClass: string; chipClass: string }) {
  const briefs = teaserBriefs()
  const [slug, setSlug] = useState(briefs[0]?.idea.slug ?? '')
  const at = briefs.find((b) => b.idea.slug === slug)
  const t = bridgeTwoPublishers()
  return (
    <section id="can-ai" aria-labelledby="can-ai-title" className="scroll-mt-32 py-14">
      <div className="grid items-start gap-x-11 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <h2 id="can-ai-title" className={headingClass}>{TEASER_COPY.title}</h2>
          <p className={ledeClass}>
            Every idea here claims it can. So we check, in the open. {BRIDGE_ROWS.length} things a model does by itself, and for each one how well models do it, where they stop, what gets built around them and how much that helped. The shade says how well a cell is sourced. {t.two} of {t.of} have two or more publishers so far, and a cell with no source stays empty.
          </p>
          {briefs.length ? (
            <>
              <h3 id="can-ai-pick" className="mt-6 text-[15px] font-semibold text-ink">{TEASER_COPY.pick}</h3>
              <div role="group" aria-labelledby="can-ai-pick" className="mt-2 flex flex-col items-start gap-2">
                {briefs.map((b) => (
                  <button key={b.idea.slug} type="button" aria-pressed={b.idea.slug === slug} onClick={() => setSlug(b.idea.slug === slug ? '' : b.idea.slug)} className={`${chipClass} text-left`}>
                    {b.idea.name}
                  </button>
                ))}
              </div>
            </>
          ) : null}
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
            <a href={hubUrl(`${BRIDGE_PATH}${at ? `?brief=${at.idea.slug}` : ''}#map`)} className="rounded border border-line bg-surface px-4 py-2.5 font-medium text-ink hover:border-ink-3">
              {TEASER_COPY.all}
            </a>
            <span className="text-[15px] text-ink-3">{BRIDGE.totals.cites} citations from {BRIDGE.totals.sources} sources.</span>
          </div>
        </div>
        <div className="rounded-lg border border-line bg-surface p-4 sm:p-5">
          <div className="mb-4"><HeatLegend /></div>
          <BridgeHeatmap rows={BRIDGE_ROWS} lit={at?.rows} compact rowHref={(id) => hubUrl(`${BRIDGE_PATH}#row-${id}`)} />
          {at ? (
            <p className="mt-1 border-t border-line pt-3 text-[14.5px] text-ink-2">
              Two readers each read this idea’s own words against the rows, and both picked the {at.rows.length} at full strength.
            </p>
          ) : null}
        </div>
      </div>
    </section>
  )
}
