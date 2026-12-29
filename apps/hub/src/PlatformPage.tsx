import { Panel, track, TrackMarker } from '@stackassay/lab-kit'
import { OPEN_SOURCE, PLATFORM_RELEASES, PLATFORM_UPGRADE, STACKS, TRACKS } from '@stackassay/tracks'
import { secondary } from './ui'
import { PLATFORM_COMPARISON, PLATFORM_EXPLAINER, PLATFORM_HERO, PLATFORM_INCLUDES, PLATFORM_INSTALL, PLATFORM_SENDS, PLATFORM_TOUR, platformValues } from './platform-data'
import { hubUrl } from '@stackassay/pages'
import { GetIt, InstallLine, SourceLink, PackageReleases, textLink as link, SHOT_CANVAS, StackShot, stackPage, withCode } from '@stackassay/pages'

/**
 * Assay Platform's product page (2026-11-23; refreshed for 0.2.0 on 2026-11-24; 2026-11-25: the two values and Ask lead), beside the Stack pages and to their
 * standard: why you need it, what you get and why now, then a tour of a working instance in real screenshots.
 * The screenshots come from a demo instance (a made-up business with sample runs; public/platform/screens/), never
 * from our own. Platform is free and open source (2026-12-28); the page shows the install line where a price was.
 */

export const PLATFORM_PAGE_NAV = [
  { id: 'why', label: 'Why you need it' },
  { id: 'tour', label: 'Inside an instance' },
  { id: 'included', label: 'What you get' },
  { id: 'stacks', label: 'Every Stack' },
  { id: 'compare', label: 'Platform or a Stack' },
  { id: 'sends', label: 'What it sends us' },
  { id: 'install', label: 'Install' },
  // Release notes from Platform's CHANGELOG, once a release is live (sync:releases --only platform).
  ...(PLATFORM_RELEASES?.releases.length ? [{ id: 'releases', label: 'Release notes' }] : []),
]

const h2 = 'font-display text-[28px] leading-tight font-medium text-ink'
const NAME = 'Assay Platform'
const INSTALL = `npm i -g ${OPEN_SOURCE.platformPackage}`
const screen = (name: string) => hubUrl(`platform/screens/${name}.webp`)

function Shot({ name, alt, w, h, className = '', eager = false }: { name: string; alt: string; w: number; h: number; className?: string; eager?: boolean }) {
  return <img src={screen(name)} alt={alt} width={w / 2} height={h / 2} loading={eager ? 'eager' : 'lazy'} decoding="async" className={`block h-auto w-full rounded-md border border-line bg-surface ${className}`} />
}

function Hero() {
  return (
    <header className="grid max-w-6xl items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0">
        <h1 className="font-display text-[2.4rem] leading-[1.08] font-medium text-ink sm:text-[3.2rem]">Know by morning what got worse in your AI stack</h1>
        <p className="mt-4 text-[20px] leading-relaxed text-ink-2">
          A leaderboard is a photograph of a model on someone else’s setup. {NAME} re-runs your own evals on your own machines on a schedule and names the task that got worse, with
          every Stack included and the whole lab one question away.
        </p>
        {/* The install line and the action before the detail, so a phone shows them on the first screen. */}
        <GetIt command={INSTALL} className="mt-5 lg:hidden" />
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
          <a href="#tour-ask-run" className={secondary} onClick={() => track('proof_click', { from: 'platform-page' })}>
            See a regression caught on a demo run
          </a>
        </div>
        <dl className="mt-6 space-y-4">
          {platformValues().map((v) => (
            <div key={v.title}>
              <dt className="text-[17px] font-semibold text-ink">{v.title}</dt>
              <dd className="mt-1 text-[16px] leading-relaxed text-ink-2">{v.text}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a href="#tour" className={secondary}>
            See Ask in action
          </a>
        </div>
      </div>
      <div className="lg:sticky lg:top-32">
        <Panel className="p-5">
          <p className="font-display text-[26px] leading-tight text-ink">Free and open source</p>
          <p className="mt-1 text-[15px] text-ink-2">Under the {OPEN_SOURCE.licence} licence.</p>
          <InstallLine command={INSTALL} className="mt-4" />
          <ul className="mt-4 space-y-1.5 border-t border-line pt-4 text-[15px] leading-snug text-ink-2">
            <li>Installs from the public npm registry.</li>
            <li>Includes every Stack.</li>
            <li>Runs on your hardware with your own keys. Nothing hosted by us.</li>
          </ul>
          <SourceLink className="mt-3" />
          <p className="mt-4 border-t border-line pt-4 text-[15px] text-ink-2">
            Need one Stack only?{' '}
            <a href={hubUrl('stacks/#catalog')} className={link}>
              Each installs alone
            </a>
            , free and open source too.
          </p>
        </Panel>
      </div>
      <figure className="min-w-0 lg:col-span-2">
        <Shot name={PLATFORM_HERO.id} alt={PLATFORM_HERO.alt} w={PLATFORM_HERO.w} h={PLATFORM_HERO.h} eager />
        <figcaption className="mt-2 text-[14px] text-ink-3">
          Home on a demo instance. Tallowbrook is a made-up business and its runs are sample data; everything else on these screens is Platform as it ships.
        </figcaption>
      </figure>
    </header>
  )
}

export function PlatformProduct() {
  return (
    <>
      <Hero />

      <section id="why" className="max-w-6xl scroll-mt-32">
        <h2 className={h2}>Why you need it, what you get, and why now</h2>
        <div className="mt-3 overflow-x-auto rounded-md border border-line bg-surface" role="region" aria-label="Assay Platform beside evaluating your stack yourself" tabIndex={0}>
          <table className="w-full min-w-[44rem] text-left text-[15px] leading-relaxed">
            <thead>
              <tr className="border-b border-line text-[14px] text-ink-3">
                <th scope="col" className="w-[9rem] px-4 py-2 font-medium">
                  <span className="sr-only">Question</span>
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Measuring your AI stack yourself
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Assay Platform
                </th>
              </tr>
            </thead>
            <tbody>
              {PLATFORM_EXPLAINER.map((r) => (
                <tr key={r.label} className="border-t border-line align-top first:border-t-0">
                  <th scope="row" className="px-4 py-3 font-medium text-ink">
                    {r.label}
                  </th>
                  <td className="px-4 py-3 text-ink-2">{r.category}</td>
                  <td className="px-4 py-3 text-ink">{r.platform}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="tour" className="max-w-6xl scroll-mt-32">
        <h2 className={h2}>Inside a working instance</h2>
        <p className="mt-2 max-w-3xl text-[16px] text-ink-2">
          The same demo instance, page by page. The answers under Ask are real. They come from the demo’s own model answering from the lab, the sample runs and the sample re-run, each number checked.
        </p>
        <ol className="mt-6 space-y-12">
          {PLATFORM_TOUR.map((t) => (
            <li key={t.id} id={`tour-${t.id}`} className={`scroll-mt-32 grid items-start gap-x-10 gap-y-4 ${t.narrow ? 'md:grid-cols-[minmax(0,1fr)_20rem]' : 'lg:grid-cols-[18rem_minmax(0,1fr)]'}`}>
              <div className="max-w-xl">
                <h3 className="font-display text-[22px] leading-snug font-medium text-ink">{t.title}</h3>
                <p className="mt-2 text-[16px] leading-relaxed text-ink-2">{t.text}</p>
              </div>
              <Shot name={t.id} alt={t.alt} w={t.w} h={t.h} />
            </li>
          ))}
        </ol>
      </section>

      <section id="included" className="scroll-mt-32">
        <h2 className={h2}>What you get</h2>
        <ul className="mt-3 max-w-3xl list-disc space-y-2 pl-5 text-[17px] leading-relaxed text-ink-2">
          {PLATFORM_INCLUDES.map((i) => (
            <li key={i}>{withCode(i)}</li>
          ))}
        </ul>
      </section>

      <section id="stacks" className="scroll-mt-32">
        <h2 className={h2}>Every Stack, including the ones we ship later</h2>
        <p className="mt-2 max-w-3xl text-[16px] text-ink-2">Each runs the same way it does on its own, measured as an arm in its own lab.</p>
        <ul className="mt-4 grid max-w-6xl gap-5 md:grid-cols-2 lg:grid-cols-3">
          {STACKS.map((s) => {
            const track = TRACKS.find((t) => t.id === s.track)!
            return (
              <li key={s.id} className="flex flex-col rounded-md border border-line bg-surface">
                <a href={stackPage(s.id)} className={`m-3 mb-0 ${SHOT_CANVAS}`} tabIndex={-1} aria-hidden="true">
                  <StackShot stack={s} />
                </a>
                <div className="flex flex-1 flex-col p-4">
                  <p className="flex items-center gap-2 text-[14px] text-ink-3">
                    <TrackMarker color={track.accent} size={8} />
                    {track.title}
                  </p>
                  <a href={stackPage(s.id)} className="mt-1 font-display text-[22px] font-medium text-ink hover:text-accent">
                    {s.name} Stack
                  </a>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-2">{s.summary}</p>
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <section id="compare" className="scroll-mt-32">
        <h2 className={h2}>Platform or a Stack</h2>
        <div className="mt-4 max-w-4xl overflow-x-auto rounded-md border border-line bg-surface" role="region" aria-label="Assay Platform beside a Stack" tabIndex={0}>
          <table className="w-full min-w-[34rem] text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-[14px] text-ink-3">
                <th scope="col" className="px-4 py-2 font-medium">
                  <span className="sr-only">Feature</span>
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  A Stack
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  Assay Platform
                </th>
              </tr>
            </thead>
            <tbody>
              {PLATFORM_COMPARISON.map(([f, a, b]) => (
                <tr key={f} className="border-t border-line first:border-t-0">
                  <th scope="row" className="px-4 py-2 font-medium text-ink">
                    {withCode(f)}
                  </th>
                  {[a, b].map((v, i) => (
                    <td key={i} className="px-4 py-2 text-ink-2">
                      {v === true ? 'Yes' : v === false ? 'No' : v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="sends" className="scroll-mt-32">
        <h2 className={h2}>What Platform sends us</h2>
        <p className="mt-2 max-w-3xl text-[17px] leading-relaxed text-ink-2">
          Platform runs on your machine. Your code, tasks, results, profile and model keys stay there, model calls go to the provider you choose. It calls us
          only in these ways, each for your benefit.
        </p>
        <ul className="mt-3 max-w-3xl list-disc space-y-2 pl-5 text-[16px] leading-relaxed text-ink-2">
          {PLATFORM_SENDS.map((x) => (
            <li key={x}>{withCode(x)}</li>
          ))}
        </ul>
        <p className="mt-3 max-w-3xl text-[16px] text-ink-2">
          Nothing reports usage, runs or errors to us. The full list is on{' '}
          <a href={hubUrl('privacy/#software')} className={link}>
            Privacy
          </a>
          .
        </p>
      </section>

      <section id="install" className="scroll-mt-32">
        <h2 className={h2}>Install and first start</h2>
        <p className="mt-2 max-w-3xl text-[17px] leading-relaxed text-ink-2">{OPEN_SOURCE.line} It installs from the public npm registry.</p>
        <pre className="mt-3 max-w-3xl overflow-x-auto rounded-md border border-line bg-surface p-4 font-mono text-[14px] leading-relaxed text-ink" tabIndex={0}>{PLATFORM_INSTALL.join('\n')}</pre>
        <SourceLink className="mt-3" />
      </section>

      {PLATFORM_RELEASES && <PackageReleases releases={PLATFORM_RELEASES} upgrade={PLATFORM_UPGRADE} />}
    </>
  )
}
