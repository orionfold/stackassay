import { hubUrl } from '@stackassay/pages'
import { OPEN_SOURCE } from '@stackassay/tracks'
import { primary, secondary } from './ui'
import { PLATFORM_TOUR, platformValues } from './platform-data'

/**
 * Assay Platform on the site's Home, right under the hero (founder, 2026-11-25): its values as changes in the reader
 * (know by morning what got worse; start from the stack that won) and Ask, its flagship, beside a real screenshot of Ask
 * answering on the demo instance. The actions go to the Platform page and its tour.
 */
export function PlatformBand() {
  const shot = PLATFORM_TOUR.find((t) => t.id === 'ask-track')!
  return (
    <section aria-labelledby="platform-band-title" className="grid items-center gap-x-12 gap-y-8 border-y border-line py-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <div className="min-w-0">
        <h2 id="platform-band-title" className="font-display text-[2rem] leading-[1.12] font-medium text-ink sm:text-[2.4rem]">
          Run the lab on your own work
        </h2>
        <p className="mt-4 max-w-xl text-[18px] leading-relaxed text-ink-2">
          A leaderboard is a photograph of a model on someone else’s setup. Assay Platform puts the lab on your own machine and photographs your whole stack on a schedule, with every Stack included and the whole lab one question away.
        </p>
        <dl className="mt-6 max-w-xl space-y-4">
          {platformValues().map((v) => (
            <div key={v.title}>
              <dt className="text-[17px] font-semibold text-ink">{v.title}</dt>
              <dd className="mt-1 text-[16px] leading-relaxed text-ink-2">{v.text}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-7 flex flex-wrap items-center gap-3 text-[16px]">
          <a href={hubUrl('platform/')} className={primary}>
            See Assay Platform
          </a>
          <a href={hubUrl('platform/#tour')} className={secondary}>
            Watch Ask answer
          </a>
          <span className="text-[15px] text-ink-3">{OPEN_SOURCE.short}.</span>
        </div>
      </div>
      <figure className="min-w-0">
        <a href={hubUrl('platform/#tour')} tabIndex={-1} aria-hidden="true" className="block">
          <img src={hubUrl(`platform/screens/${shot.id}.webp`)} alt="" width={shot.w / 2} height={shot.h / 2} loading="lazy" decoding="async" className="block h-auto w-full rounded-md border border-line bg-surface" />
        </a>
        <figcaption className="mt-2 text-[14px] text-ink-3">{shot.alt} A demo instance with sample runs; the answer is real.</figcaption>
      </figure>
    </section>
  )
}
