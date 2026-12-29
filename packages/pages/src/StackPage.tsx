import { BuildsWith } from './BuildsWith'
import { KeepButton } from './ReaderKeep'
import { HERO_P, ProductHero } from './ProductHero'
import { ActionLink, NotifyForm, noteAsk, Panel, track as trackEvent, TrackMarker, useReaderRead } from '@stackassay/lab-kit'
import { BookOpen, ListChecks, Play } from 'lucide-react'
import { caseStudiesFor, EXPLAINERS, OPEN_SOURCE, releasesFor, stackInstall, stackOnSale, STACKS, TRACKS, upgradeCommand, type Stack } from '@stackassay/tracks'
import { CommerceProvider, useCommerce, type StackCommerce } from './commerce'
import { GetIt, InstallLine, SourceLink } from './GetIt'
import { hubUrl } from './links'
import { ScenePanel } from './ScenePanel'
import { bookForStack, StoryAndBook } from './StoryLinks'
import { CaseStudies, experimentTitle, Explainer, labLink, link, longDate, provenAt, Releases, SHOT_CANVAS, StackQuestions, StackShot, StackTerms, stackPage, withCode } from './Stacks'

/**
 * One Stack's product page (2026-11-23): the hero and a sticky box with the install line, then one long page with an on-page contents
 * list (no tabs): how it works, why you need it, teams already doing it, the lab's evidence, what you get, release
 * notes, the independence rules, questions and the other Stacks.
 */

export const STACK_PAGE_NAV = [
  { id: 'how', label: 'How it works' },
  { id: 'why', label: 'Why you need it' },
  { id: 'cases', label: 'Teams doing this' },
  { id: 'evidence', label: 'Measured' },
  { id: 'included', label: 'What you get' },
  { id: 'releases', label: 'Release notes' },
  { id: 'questions', label: 'Questions' },
]

const h2 = 'font-display text-[28px] leading-tight font-medium text-ink'

/** How to get it: free and open source, the install line, where it runs, the version and the source. */
function BuyBox({ stack: s }: { stack: Stack }) {
  const commerce = useCommerce()
  const { change } = useReaderRead()
  const { Buy, included, Owned } = commerce
  const latest = releasesFor(s.id)?.releases[0]
  const rel = releasesFor(s.id)
  if (included && Owned)
    return (
      <Panel className="p-5">
        <Owned stack={s} />
      </Panel>
    )
  if (included)
    return (
      <Panel className="p-5">
        <p className="text-[17px] font-medium text-ink">{included}</p>
        <div className="mt-4 flex flex-col gap-2">
          <Buy stack={s} from={`stack-page-${s.id}`} label={`Set up the ${s.name.toLowerCase()} Stack`} />
        </div>
        {latest && rel && (
          <p className="mt-4 border-t border-line pt-4 text-[15px] leading-snug text-ink-2">
            Version {latest.version}, {longDate(latest.date)}. Install with <code className="rounded bg-surface-2 px-1 font-mono text-[0.9em] text-ink">{upgradeCommand(rel.package).replace(/@latest$/, '')}</code>.
          </p>
        )}
      </Panel>
    )
  // Held back: no install line, only what it waits on and a way to hear when it is back.
  if (s.offSale)
    return (
      <Panel className="p-5">
        <p className="text-[19px] leading-snug font-medium text-ink">Held back for now</p>
        <p className="mt-2 text-[15px] leading-snug text-ink-2">{s.offSale}</p>
        <div className="mt-4">
          {/* The same record as any ask (train D): the account lists it under Your asks, with where it stands. */}
          <NotifyForm item={s.id} label="Email me when it is back" idPrefix={`notify-box-${s.id}`} interest={{ want: `stack-${s.id}` }} onSent={() => change((r) => noteAsk(r, `stack-${s.id}`))} />
        </div>
        {latest && (
          <p className="mt-4 border-t border-line pt-4 text-[15px] leading-snug text-ink-2">
            Version {latest.version}, {longDate(latest.date)}, is what the rest of this page describes.
          </p>
        )}
      </Panel>
    )
  return (
    <Panel className="p-5">
      <p className="font-display text-[26px] leading-tight text-ink">Free and open source</p>
      <p className="mt-1 text-[15px] text-ink-2">Under the {OPEN_SOURCE.licence} licence.</p>
      {s.status === 'available' ? <InstallLine command={stackInstall(s.id)} className="mt-4" /> : <p className="mt-4 text-[15px] text-ink-2">Working prototype, not released yet.</p>}
      <ul className="mt-4 space-y-1.5 border-t border-line pt-4 text-[15px] leading-snug text-ink-2">
        <li>Installs from the public npm registry.</li>
        <li>Runs in your CI with your own model key. Nothing hosted by us.</li>
        {latest && rel && (
          <li>
            Version {latest.version}, {longDate(latest.date)}.
          </li>
        )}
      </ul>
      <SourceLink className="mt-3" />
      <BuildsWith on={`stack:${s.id}`} from={`stack-${s.id}`} className="mt-4 border-t border-line pt-4" />
      <p className="mt-4 border-t border-line pt-4 text-[15px] text-ink-2">
        Want more than one?{' '}
        <a href={hubUrl('platform/')} className={link}>
          Assay Platform
        </a>{' '}
        runs every Stack.
      </p>
    </Panel>
  )
}

/**
 * The first screen. With a `pitch` it opens on the reader's job, then the install line and the action (open the lab
 * evidence) before anything else, so a phone shows them without scrolling; the sticky box repeats the install line
 * on wide screens.
 */
function Hero({ stack: s }: { stack: Stack }) {
  const commerce = useCommerce()
  const { included } = commerce
  const track = TRACKS.find((t) => t.id === s.track)!
  const pitch = s.pitch
  return (
    <header className="grid max-w-6xl items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[15px] text-ink-3">
          <TrackMarker color={track.accent} size={9} />
          {pitch && <span className="text-[17px] font-medium whitespace-nowrap text-ink">{s.name} Stack</span>}
          <span>
            {pitch ? 'from the' : 'From the'}{' '}
            <a href={hubUrl(`tracks/${track.id}/`)} className={link}>
              {track.title.toLowerCase()} track
            </a>
          </span>
          <KeepButton refId={`stack:${s.id}`} words={`${s.name}. ${s.summary}`} what="Stack" from={`stack-${s.id}`} />
        </p>
        <h1 className="mt-2 font-display text-[2.1rem] leading-[1.08] font-medium text-ink sm:text-[3.2rem]">{pitch ? pitch.headline : `${s.name} Stack`}</h1>
        {/* On a phone the install line comes straight after the headline, on the first screen; wide screens have the box. */}
        {pitch && !included && stackOnSale(s) && <GetIt command={stackInstall(s.id)} className="mt-4 lg:hidden" />}
        <p className="mt-4 text-[18px] leading-relaxed text-ink-2 sm:text-[20px]">{pitch ? pitch.lede : s.summary}</p>
        {pitch && (
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
            {!included && s.offSale && (
              <div className="basis-full lg:hidden">
                <p className="text-[15px] text-ink-2">Held back for now. {s.offSale}</p>
                <div className="mt-3 max-w-md">
                  <NotifyForm item={s.id} label="Email me when it is back" idPrefix={`notify-hero-${s.id}`} />
                </div>
              </div>
            )}
            <ActionLink href={labLink(s, pitch.proof.experiment)} icon={ListChecks} onClick={() => trackEvent('proof_click', { from: `stack-page-${s.id}` })}>
              {pitch.proof.label}
            </ActionLink>
            {s.station && (
              <ActionLink href={hubUrl(`stacks/${s.id}/station/`)} icon={Play} onClick={() => trackEvent('select_content', { content_type: 'cta', item_id: `stack-page-station-${s.id}` })}>
                {s.station.label}
              </ActionLink>
            )}
            {!included && bookForStack(s.id) && (
              <ActionLink href="#story" icon={BookOpen} onClick={() => trackEvent('select_content', { content_type: 'cta', item_id: `stack-page-book-${s.id}` })}>
                Get the lab book, free
              </ActionLink>
            )}
          </div>
        )}
        <p className={`${pitch ? 'mt-6' : 'mt-4'} text-[17px] leading-relaxed text-ink`}>{s.keyResult}</p>
        <ActionLink href={labLink(s, s.armExperiment)} icon={ListChecks} className="mt-3" onClick={() => trackEvent('proof_click', { from: `stack-page-runs-${s.id}` })}>
          Read every run
        </ActionLink>
        {caseStudiesFor(s.id).length > 0 && (
          <p className="mt-3 text-[16px] text-ink-2">
            The pattern is in production at {provenAt(s.id)}.{' '}
            <a href="#cases" className={link}>
              See what they built and what it did
            </a>
            .
          </p>
        )}
        <div className={`mt-6 ${SHOT_CANVAS}`}>
          <StackShot stack={s} />
        </div>
      </div>
      {/* The box stays in view while the page scrolls on wide screens. */}
      <div className="lg:sticky lg:top-32">
        <BuyBox stack={s} />
      </div>
    </header>
  )
}

/** The lab's evidence: the defaults and what set each, and the Stack measured as an arm. */
function Evidence({ stack: s }: { stack: Stack }) {
  return (
    <div className="max-w-6xl">
      <h2 className={h2}>Measured in its own lab</h2>
      <p className="mt-2 max-w-3xl text-[16px] text-ink-2">
        {withCode(s.armNote)} Recorded {longDate(s.asOf)}.
      </p>
      <ActionLink href={labLink(s, s.armExperiment)} icon={ListChecks} className="mt-3">
        Read every run
      </ActionLink>
      <div className="mt-4 grid gap-x-12 gap-y-8 lg:grid-cols-2">
        <div className="overflow-x-auto rounded-md border border-line bg-surface" role="region" aria-label={`${s.name} Stack, measured`} tabIndex={0}>
          <table className="w-full min-w-[26rem] text-left text-[15px]">
            <thead>
              <tr className="border-b border-line text-[14px] text-ink-3">
                <th scope="col" className="px-4 py-2 font-medium">
                  Measure
                </th>
                <th scope="col" className="px-4 py-2 text-right font-medium">
                  Result
                </th>
              </tr>
            </thead>
            <tbody>
              {s.measured.map((m) => (
                <tr key={m.label} className="border-t border-line first:border-t-0">
                  <td className="px-4 py-2 text-ink-2">{m.label}</td>
                  <td className="px-4 py-2 text-right font-mono tabular-nums text-ink">{m.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <h3 className="text-[19px] font-semibold text-ink">Defaults set by results</h3>
          <dl className="mt-3 divide-y divide-line border-y border-line">
            {s.defaults.map((d) => (
              <div key={d.pick} className="py-3">
                <dt className="font-medium text-ink">{d.pick}</dt>
                <dd className="mt-0.5 text-[15px] leading-relaxed text-ink-2">
                  {d.why}{' '}
                  <a href={labLink(s, d.experiment)} className={`${link} whitespace-nowrap`}>
                    {experimentTitle(s, d.experiment).kicker.split(',')[0]}
                  </a>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  )
}

/** What the package holds, how one run goes, and what it needs from you. */
function Included({ stack: s }: { stack: Stack }) {
  return (
    <div className="grid max-w-6xl gap-x-12 gap-y-8 lg:grid-cols-2">
      <div>
        <h2 className={h2}>What you get</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-[16px] leading-relaxed text-ink-2">
          {s.includes.map((i) => (
            <li key={i}>{withCode(i)}</li>
          ))}
        </ul>
        <h3 className="mt-8 text-[19px] font-semibold text-ink">What you need</h3>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[16px] text-ink-2">
          {s.needs.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
        {s.start && (
          <>
            <h3 className="mt-8 text-[19px] font-semibold text-ink">Install and set up</h3>
            <pre className="mt-3 overflow-x-auto rounded-md border border-line bg-surface p-4 font-mono text-[14px] leading-relaxed text-ink">{[stackInstall(s.id), ...s.start].join('\n')}</pre>
          </>
        )}
      </div>
      <div>
        <h3 className="text-[19px] font-semibold text-ink">{s.flowTitle}</h3>
        <ol className="mt-3 space-y-3">
          {s.flow.map((step, i) => (
            <li key={step} className="grid grid-cols-[1.75rem_minmax(0,1fr)] text-[16px] leading-relaxed text-ink-2">
              <span className="font-mono text-ink-3">{i + 1}.</span>
              <span>{withCode(step)}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

/** The other Stacks and Platform: alternatives for another job, and the bundle. */
/** Assay Platform's hero under Other Stacks. */
export const STACK_PLATFORM_COPY = {
  title: 'Run the lab on your own work',
  lede: (platform: string, stack: string) => `${platform} runs every Stack, the ${stack.toLowerCase()} Stack included, and the lab on your own infrastructure. Its Home puts your AI stack on the lab’s map, with the Stacks it runs, the regressions they caught and the spend against your caps.`,
  see: 'See Assay Platform',
  free: `${OPEN_SOURCE.short}. Install with \`npm i -g ${OPEN_SOURCE.platformPackage}\`.`,
}

function Related({ stack: s }: { stack: Stack }) {
  const commerce = useCommerce()
  const { platform, included } = commerce
  const others = STACKS.filter((x) => x.id !== s.id)
  return (
    <div className="max-w-6xl">
      <h2 className={h2}>Other Stacks</h2>
      <ul className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {others.map((o) => (
          <li key={o.id} className="flex flex-col rounded-md border border-line bg-surface">
            <a href={stackPage(o.id)} className={`m-3 mb-0 ${SHOT_CANVAS}`} tabIndex={-1} aria-hidden="true">
              <StackShot stack={o} />
            </a>
            <div className="flex flex-1 flex-col p-4">
              <a href={stackPage(o.id)} className="font-display text-[22px] font-medium text-ink hover:text-accent">
                {o.name} Stack
              </a>
              <p className="mt-1 text-[15px] leading-relaxed text-ink-2">{o.summary}</p>
              <p className="mt-auto pt-3 text-[15px] text-ink-3">{included ?? (o.offSale ? 'Held back for now.' : OPEN_SOURCE.short)}</p>
            </div>
          </li>
        ))}
      </ul>
      {/* Assay Platform, the whole of which each Stack is a block, as a small hero under the Stacks (the founder, 2026-12-08). */}
      {!included && (
        <ProductHero
          id="platform-hero"
          title={STACK_PLATFORM_COPY.title}
          className="mt-12"
          aside={commerce.platformPicture}
          actions={
            <>
              <a href={hubUrl('platform/')} className="inline-flex justify-center rounded bg-ink px-4 py-2.5 text-[16px] font-medium text-bg hover:opacity-85">
                {STACK_PLATFORM_COPY.see}
              </a>
              <p className="basis-full text-[15.5px] text-ink-2">{withCode(STACK_PLATFORM_COPY.free)}</p>
            </>
          }
        >
          <p className={HERO_P}>{STACK_PLATFORM_COPY.lede(platform.name, s.name)}</p>
        </ProductHero>
      )}
    </div>
  )
}

/** One Stack's product page body; `commerce` carries what the app adds of its own (commerce.tsx). */
export function StackBody({ stack, commerce }: { stack: Stack; commerce: StackCommerce }) {
  return (
    <CommerceProvider commerce={commerce}>
      <StackSections stack={stack} />
    </CommerceProvider>
  )
}

function StackSections({ stack: s }: { stack: Stack }) {
  const commerce = useCommerce()
  const { included } = commerce
  const track = TRACKS.find((t) => t.id === s.track)!
  const scene = EXPLAINERS[s.track]?.scene
  const book = bookForStack(s.id)
  return (
    <>
      <Hero stack={s} />

      {scene && (
        <section id="how" className="scroll-mt-32">
          <h2 className={h2}>How it works, step by step</h2>
          <p className="mt-2 mb-4 max-w-3xl text-[16px] text-ink-2">The {track.title.toLowerCase()} track’s explainer shows the system the Stack runs, one step at a time, in five views.</p>
          <div className="max-w-6xl">
            <ScenePanel scene={scene} frameTitle={`How the ${s.name.toLowerCase()} Stack works`} />
          </div>
        </section>
      )}

      <section id="why" className="scroll-mt-32">
        <Explainer stack={s} category={track.title} />
      </section>

      {caseStudiesFor(s.id).length > 0 && (
        <section id="cases" className="scroll-mt-32">
          <CaseStudies stack={s} />
        </section>
      )}

      <section id="evidence" className="scroll-mt-32">
        <Evidence stack={s} />
      </section>

      {book && (
        <section id="story" className="scroll-mt-32">
          <StoryAndBook book={book} on="stack" headingClass={h2} />
        </section>
      )}

      <section id="included" className="scroll-mt-32">
        <Included stack={s} />
      </section>

      {releasesFor(s.id)?.releases.length ? (
        <section className="scroll-mt-32">
          <Releases stack={s} />
        </section>
      ) : null}

      <StackTerms />

      {!included && (
        <section id="questions" className="scroll-mt-32">
          <h2 className={`${h2} mb-4`}>Questions</h2>
          <StackQuestions />
        </section>
      )}

      <section className="scroll-mt-32">
        <Related stack={s} />
      </section>

      {stackOnSale(s) && !included && (
        <section aria-labelledby="get-again" className="max-w-6xl rounded-md bg-surface-2 px-6 py-6">
          <h2 id="get-again" className={h2}>
            Run the {s.name.toLowerCase()} Stack on your own work
          </h2>
          <p className="mt-2 max-w-3xl text-[16px] text-ink-2">{OPEN_SOURCE.line} Install it from the public npm registry.</p>
          <InstallLine command={stackInstall(s.id)} className="mt-4 max-w-xl bg-surface" />
          <SourceLink className="mt-3" />
        </section>
      )}
    </>
  )
}
