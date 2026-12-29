import { hubUrl } from '@stackassay/pages'
import { STACKS, TRACKS } from '@stackassay/tracks'
import { track as fire } from '@stackassay/lab-kit'
import { primary, secondary } from './ui'
import { platformValues } from './platform-data'
import { PlatformIso } from './PlatformIso'

/**
 * Assay Platform on the site's Home, right under the hero (founder, 2026-12-29): the hero's two columns the other way
 * round, so the page alternates. On a wide screen the picture is on the left (under it the pitch comes first), every track on one deck wired to the owner's projects
 * (PlatformIso), and the pitch on the right: what Platform is, its three values in a line each, and the actions.
 * The columns are the hero's own widths, swapped, so the gutter between them stays where the hero put it.
 */
export function PlatformBand() {
  const stacks = STACKS.filter((s) => s.status === 'available').length
  return (
    <section aria-labelledby="platform-band-title" className="grid items-center gap-10 py-14 lg:grid-cols-[minmax(0,1.14fr)_minmax(0,1fr)]">
      <figure className="order-last m-0 min-w-0 lg:order-first">
        <div className="overflow-hidden rounded-md border border-line bg-white">
          <PlatformIso />
        </div>
        <figcaption className="mt-2 text-[14px] text-ink-3">
          All {TRACKS.length} tracks on one install. The {stacks} with a released Stack run their assays on your projects.
        </figcaption>
      </figure>
      <div className="min-w-0">
        <h2 id="platform-band-title" className="font-display text-[2rem] leading-[1.12] font-medium text-ink sm:text-[2.4rem]">
          Run the lab on your own work
        </h2>
        <p className="mt-4 max-w-xl text-[18px] leading-relaxed text-ink-2">
          A leaderboard is a photograph of a model on someone else’s setup. Assay Platform puts the lab on your own machine and photographs your whole stack on a schedule, with every Stack included and the whole lab one question away.
        </p>
        <dl className="mt-6 max-w-xl divide-y divide-line border-y border-line">
          {platformValues().map((v) => (
            <div key={v.title} className="py-3">
              <dt className="text-[17px] font-semibold text-ink">{v.title}</dt>
              <dd className="mt-0.5 text-[16px] leading-relaxed text-ink-2">{v.short}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-7 flex flex-wrap items-center gap-3 text-[16px]">
          <a href={hubUrl('platform/')} className={primary} onClick={() => fire('select_content', { content_type: 'cta', item_id: 'home-platform' })}>
            See Assay Platform
          </a>
          <a href={hubUrl('platform/#tour')} className={secondary} onClick={() => fire('select_content', { content_type: 'cta', item_id: 'home-platform-tour' })}>
            Watch Ask answer
          </a>
        </div>
      </div>
    </section>
  )
}
