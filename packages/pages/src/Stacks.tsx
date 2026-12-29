import { SectionHeader, signupEnabled, TrackMarker } from '@stackassay/lab-kit'
import { OPEN_SOURCE, stackInstall, caseStudiesFor, IDEAS_PUBLISHED, ideasNeeding, PLATFORM_RELEASES, releasesFor, STACK_INDEPENDENCE, STACK_PROMISES, STACK_QUESTIONS, stackOnSale, STACKS, trackPlace, TRACKS, upgradeCommand, type CaseStudy, type Stack, type StackRelease, type StackReleases } from '@stackassay/tracks'
import type { ReactNode } from 'react'
import { CaseSnapshot } from '@stackassay/scenes/snapshot'
import { TrackMapThumb } from '@stackassay/scenes/track-map'
import { CommerceProvider, useCommerce, type StackCommerce } from './commerce'
import { InstallLine } from './GetIt'
import { href, hubUrl } from './links'
import { THEMES } from './shared'

/**
 * The Stacks page: what a Stack is, each Stack and the evidence behind it, and the rules that keep building one from
 * bending the measurements. Every Stack is free and open source; each row shows its install line (GetIt.tsx).
 */

export const link = 'text-accent underline decoration-accent/30 underline-offset-2 hover:decoration-accent'

/** Inline `code` (and, in release notes, *emphasis*) in the data strings, rendered. */
export function withCode(text: string): ReactNode {
  return text.split(/(`[^`]+`|\*[^*\s][^*]*\*)/).map((part, i) =>
    part.startsWith('`') ? (
      <code key={i} className="rounded bg-surface-2 px-1 font-mono text-[0.9em] text-ink">
        {part.slice(1, -1)}
      </code>
    ) : part.startsWith('*') && part.length > 2 ? (
      <em key={i}>{part.slice(1, -1)}</em>
    ) : (
      part
    ),
  )
}

export const longDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export function ReleaseNotes({ release }: { release: StackRelease }) {
  return (
    <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[16px] leading-relaxed text-ink-2">
      {release.notes.map((n) => (
        <li key={n}>{withCode(n)}</li>
      ))}
    </ul>
  )
}

/** A Stack's release notes: the newest in full, earlier ones folded, and how to upgrade. */
export function Releases({ stack: s }: { stack: Stack }) {
  const r = releasesFor(s.id)
  return r ? <PackageReleases releases={r} upgrade={upgradeCommand(r.package)} /> : null
}

/** Release notes for any package (a Stack, or Assay Platform with its own upgrade command). */
export function PackageReleases({ releases: r, upgrade }: { releases: StackReleases; upgrade: string }) {
  if (!r.releases.length) return null
  const [latest, ...earlier] = r.releases
  return (
    <div id="releases" className="max-w-3xl scroll-mt-32">
      <h2 className="font-display text-[28px] leading-tight font-medium text-ink">Release notes</h2>
      <p className="mt-1 text-[16px] text-ink-2">
        {latest.version}, {longDate(latest.date)}. Upgrade with <code className="rounded bg-surface-2 px-1 font-mono text-[0.9em] text-ink">{upgrade}</code>.
      </p>
      <ReleaseNotes release={latest} />
      {earlier.length > 0 && (
        <details className="mt-4 rounded-md border border-line bg-surface px-4 py-3">
          <summary className="cursor-pointer text-[16px] font-medium text-ink">Earlier releases ({earlier.length})</summary>
          {earlier.map((rel) => (
            <div key={rel.version} className="mt-4">
              <p className="text-[15px] font-medium text-ink">
                {rel.version}, {longDate(rel.date)}
              </p>
              <ReleaseNotes release={rel} />
            </div>
          ))}
        </details>
      )}
    </div>
  )
}

export const labLink = (s: Stack, experiment: string) => {
  const track = TRACKS.find((t) => t.id === s.track)!
  return `${href(track.appUrl)}#${experiment}`
}
export const experimentTitle = (s: Stack, id: string) => TRACKS.find((t) => t.id === s.track)!.experiments.find((e) => e.id === id)!

export function StacksIntroActions(_: { commerce?: StackCommerce }) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3 text-[16px]">
      <a href="#catalog" className="rounded bg-ink px-4 py-2.5 font-medium text-bg hover:opacity-85">
        Browse the Stacks
      </a>
      <a href="#compare" className="rounded border border-line bg-surface px-4 py-2.5 font-medium text-ink hover:border-ink-3">
        Compare them
      </a>
      <span className="text-ink-3">
        {OPEN_SOURCE.line} Source at{' '}
        <a href={OPEN_SOURCE.repo} className={link}>
          {OPEN_SOURCE.repoLabel}
        </a>
        .
      </span>
    </div>
  )
}

export const stackPage = (id: string) => hubUrl(`stacks/${id}/`)
const trackOf = (s: Stack) => TRACKS.find((t) => t.id === s.track)!

/** The Stack's product drawing: what it runs, left to right, in the explainers' glyphs. */
/** The canvas a Stack's or case study's picture sits on: white, hairline, rounded, like the stories' pictures. */
export const SHOT_CANVAS = 'block overflow-hidden rounded-md border border-line bg-white'

export function StackShot({ stack: s }: { stack: Stack }) {
  return <CaseSnapshot parts={s.shot} label={`${s.name} Stack: ${s.shot.map((p) => p.label).join(', then ')}`} />
}

/** "Stripe, Ramp, Airbnb and the .NET team": the companies behind a Stack's case studies. */
export function provenAt(id: string): string {
  const names = caseStudiesFor(id).map((c) => c.company)
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names.join('')
}

/** "Free and open source (Apache 2.0)" above a row's install line and button. */
const FREE_LINE = 'text-[15px] font-medium text-ink'

/** One row of the catalog: drawing, name, the job, the key result, the install line, and the way in. Same parts on every row. */
function CatalogRow({ stack: s }: { stack: Stack }) {
  const track = trackOf(s)
  const latest = releasesFor(s.id)?.releases[0]
  return (
    <li id={s.id} className="grid scroll-mt-32 gap-x-10 gap-y-5 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_14rem] lg:items-center">
      <a href={stackPage(s.id)} className={`${SHOT_CANVAS} flex items-center hover:opacity-90`} tabIndex={-1} aria-hidden="true">
        <div className="w-full">
          <StackShot stack={s} />
        </div>
      </a>
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-[14px] text-ink-3">
          <TrackMarker color={track.accent} size={8} />
          From the {track.title.toLowerCase()} track
        </p>
        <h3 className="mt-1 font-display text-[30px] leading-tight font-medium text-ink">
          <a href={stackPage(s.id)} className="hover:text-accent">
            {s.name} Stack
          </a>
        </h3>
        {s.pitch && <p className="mt-2 text-[19px] leading-snug font-medium text-ink">{s.pitch.headline}</p>}
        <p className="mt-2 text-[17px] leading-relaxed text-ink-2">{s.summary}</p>
        <p className="mt-3 text-[16px] leading-relaxed text-ink">{s.keyResult}</p>
        {caseStudiesFor(s.id).length > 0 && <p className="mt-3 text-[15px] text-ink-3">The pattern behind it is in production at {provenAt(s.id)}.</p>}
        {s.station && (
          <p className="mt-3 text-[15.5px]">
            <a href={hubUrl(`stacks/${s.id}/station/`)} className="font-medium text-accent underline underline-offset-[3px] hover:text-ink">
              {s.station.label}
            </a>
            <span className="text-ink-2">. {s.station.line}.</span>
          </p>
        )}
      </div>
      <div className="flex flex-col gap-3 lg:items-stretch">
        {stackOnSale(s) ? (
          <>
            <p className={FREE_LINE}>{OPEN_SOURCE.short}</p>
            <InstallLine command={stackInstall(s.id)} />
          </>
        ) : (
          <span className="text-[14px] text-ink-3">{s.offSale ? `Held back for now. ${s.offSale}` : 'Working prototype, not released yet.'}</span>
        )}
        <a href={stackPage(s.id)} className="rounded bg-ink px-4 py-2.5 text-center text-[16px] font-medium text-bg hover:opacity-85" aria-label={`See details: ${s.name} Stack`}>
          See details
        </a>
        {latest && (
          <span className="text-[14px] text-ink-3">
            Version {latest.version}, {longDate(latest.date)}
          </span>
        )}
      </div>
    </li>
  )
}

/** Assay Platform in the catalogue, laid out as a Stack's row: drawing, what it is, the install line, the way in, the version. */
function PlatformRow() {
  const plan = useCommerce().platform
  const latest = PLATFORM_RELEASES?.releases[0]
  const details = hubUrl('platform/')
  const names = STACKS.map((s) => s.name)
  return (
    <li className="grid gap-x-10 gap-y-5 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_14rem] lg:items-center">
      <a href={details} className={`${SHOT_CANVAS} flex items-center hover:opacity-90`} tabIndex={-1} aria-hidden="true">
        <div className="w-full">
          <TrackMapThumb
            nodes={TRACKS.map((t, i) => ({ id: t.id, ...trackPlace(t.id, i) }))}
            groups={THEMES.map((th) => ({ nodes: th.tracks }))}
            ariaLabel={`${plan.name}: every track of the lab on one map`}
          />
        </div>
      </a>
      <div className="min-w-0">
        <p className="text-[14px] text-ink-3">The whole lab, on your infrastructure</p>
        <h3 className="mt-1 font-display text-[30px] leading-tight font-medium text-ink">
          <a href={details} className="hover:text-accent">
            {plan.name}
          </a>
        </h3>
        <p className="mt-2 text-[17px] leading-relaxed text-ink-2">{plan.forWhom}</p>
        <p className="mt-3 text-[16px] leading-relaxed text-ink">{plan.status}</p>
        <p className="mt-3 text-[15px] text-ink-3">
          Includes every Stack: {names.slice(0, -1).join(', ')} and {names[names.length - 1]}, and every Stack we ship later.
        </p>
      </div>
      <div className="flex flex-col gap-3 lg:items-stretch">
        <p className={FREE_LINE}>{OPEN_SOURCE.short}</p>
        <InstallLine command={`npm i -g ${OPEN_SOURCE.platformPackage}`} />
        <a href={details} className="rounded bg-ink px-4 py-2.5 text-center text-[16px] font-medium text-bg hover:opacity-85" aria-label={`See details: ${plan.name}`}>
          See details
        </a>
        {latest && (
          <span className="text-[14px] text-ink-3">
            Version {latest.version}, {longDate(latest.date)}
          </span>
        )}
      </div>
    </li>
  )
}

/** Every Stack side by side, one column each, the same rows. */
function CompareStacks() {
  const rows: [string, (s: Stack) => ReactNode][] = [
    ['What it does', (s) => s.summary],
    ['Who it is for', (s) => s.explainer.find((r) => r.label === 'Who it is for')?.stack ?? ''],
    ['In its own lab', (s) => s.keyResult.replace(/^In its own lab, /, '').replace(/^./, (c) => c.toUpperCase())],
    ['You need', (s) => (
      <ul className="list-disc space-y-1 pl-4">
        {s.needs.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    )],
    ['Latest version', (s) => { const r = releasesFor(s.id)?.releases[0]; return r ? `${r.version}, ${longDate(r.date)}` : 'Not released' }],
    ['Cost', () => OPEN_SOURCE.short],
  ]
  return (
    <div className="mt-2 overflow-x-auto rounded-md border border-line bg-surface" role="region" aria-label="The Stacks compared" tabIndex={0}>
      <table className="w-full min-w-[52rem] text-left text-[15px] leading-relaxed">
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="w-[10rem] px-4 py-3 font-medium text-ink-3">
              <span className="sr-only">Row</span>
            </th>
            {STACKS.map((s) => (
              <th key={s.id} scope="col" className="px-4 py-3 align-bottom">
                <a href={stackPage(s.id)} className="font-display text-[20px] font-medium text-ink hover:text-accent">
                  {s.name}
                </a>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, cell]) => (
            <tr key={label} className="border-t border-line align-top first:border-t-0">
              <th scope="row" className="px-4 py-3 font-medium text-ink">
                {label}
              </th>
              {STACKS.map((s) => (
                <td key={s.id} className="px-4 py-3 text-ink-2">
                  {(() => { const v = cell(s); return typeof v === 'string' ? withCode(v) : v })()}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** The newest releases across every Stack, dated: proof the Stacks are kept up. */
function RecentReleases() {
  const all = STACKS.flatMap((s) => (releasesFor(s.id)?.releases ?? []).map((r) => ({ s, r }))).sort((a, b) => b.r.date.localeCompare(a.r.date)).slice(0, 5)
  if (!all.length) return null
  return (
    <ul className="max-w-4xl divide-y divide-line border-y border-line">
      {all.map(({ s, r }) => (
        <li key={`${s.id}-${r.version}`} className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
          <span className="text-[15px] text-ink-3">{longDate(r.date)}</span>
          <span className="text-[16px] text-ink-2">
            <a href={`${stackPage(s.id)}#releases`} className={link}>
              {s.name} {r.version}
            </a>
            . {r.notes[0] ? withCode(r.notes[0].replace(/\.$/, '')) : 'Release notes'}.
          </span>
        </li>
      ))}
    </ul>
  )
}

/** The Stacks catalogue: every Stack, compared, what a Stack includes, releases, the independence rules and questions. */
export function StacksBody({ commerce }: { commerce: StackCommerce }) {
  return (
    <CommerceProvider commerce={commerce}>
      <section id="catalog" className="scroll-mt-32">
        <SectionHeader title="The Stacks">
          Each one is the stack that won in a track’s lab, as software you run in your own CI with your own model key. It ran as an arm in that lab before it
          was released.
        </SectionHeader>
        <ul className="max-w-6xl divide-y divide-line border-y border-line">
          {STACKS.map((s) => (
            <CatalogRow key={s.id} stack={s} />
          ))}
        </ul>
      </section>

      <section id="platform" className="scroll-mt-32">
        <SectionHeader title="The Platform">
          Every Stack in one install, with the lab itself on your own hardware. Your tasks run on a schedule, and you see when a release changes a result.
        </SectionHeader>
        <ul className="max-w-6xl divide-y divide-line border-y border-line">
          <PlatformRow />
        </ul>
      </section>

      <section id="compare" className="scroll-mt-32">
        <SectionHeader title="Compare the Stacks">The same rows for every Stack, so you can pick without opening each page.</SectionHeader>
        <CompareStacks />
      </section>

      <section id="what" className="scroll-mt-32">
        <SectionHeader title="What every Stack includes">
          Each track ends in a recommended stack, which is what we would build on, layer by layer, with the result behind each pick. A Stack is that recommendation as software
          you run yourself.
        </SectionHeader>
        <dl className="max-w-6xl divide-y divide-line border-y border-line">
          {STACK_PROMISES.map((p) => (
            <div key={p.title} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[15rem_minmax(0,1fr)]">
              <dt className="font-semibold text-ink">{p.title}</dt>
              <dd className="text-[16px] leading-relaxed text-ink-2">{withCode(p.detail)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="releases" className="scroll-mt-32">
        <SectionHeader title="Recent releases">
          Every change, newest first, also in an{' '}
          <a href="/stacks/releases.xml" className={link}>
            Atom feed
          </a>
          .
        </SectionHeader>
        <RecentReleases />
      </section>

      <StackTerms />

      <section id="questions" className="scroll-mt-32">
        <SectionHeader title="Questions" />
        <StackQuestions />
      </section>
    </CommerceProvider>
  )
}

/** The independence rules: on the catalog and every product page. */
export function StackTerms() {
  return (
    <section id="independence" className="scroll-mt-32">
      <SectionHeader title="Building a Stack without bending the results">
        We build software in categories we measure, which gives us a reason to favour our own. These rules are how you can check that we don’t. They sit alongside the{' '}
        <a href={`${hubUrl('about/')}#independence`} className={link}>
          rules every track follows
        </a>
        . {OPEN_SOURCE.line}
      </SectionHeader>
      <ul className="max-w-3xl list-disc space-y-2 pl-5 text-[17px] leading-relaxed text-ink-2">
        {STACK_INDEPENDENCE.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </section>
  )
}

export function StackQuestions() {
  return (
    <>
      <dl className="max-w-6xl divide-y divide-line border-y border-line">
        {STACK_QUESTIONS.map(([q, a]) => (
          <div key={q} className="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[15rem_minmax(0,1fr)]">
            <dt className="font-semibold text-ink">{q}</dt>
            <dd className="text-[16px] leading-relaxed text-ink-2">{withCode(a)}</dd>
          </div>
        ))}
      </dl>
      {signupEnabled() && (
        <p className="mt-6 max-w-3xl text-[16px] text-ink-2">
          Release notes for every Stack go to the{' '}
          <a href="#signup" className={link}>
            list at the foot of this page
          </a>
          , the same one that gets each new lab story.
        </p>
      )}
    </>
  )
}

/** The category the track covers beside this Stack, row by row: what it is, why you need it, what you get, why now. */
export function Explainer({ stack: s, category }: { stack: Stack; category: string }) {
  // The published idea briefs that name this Stack as a part of their machine; the page lists them further down.
  const briefs = ideasNeeding(`stacks/${s.id}/`).length
  return (
    <div className="max-w-6xl">
      <h2 className="font-display text-[28px] leading-tight font-medium text-ink">Why you need it, what you get, and why now</h2>
      <div className="mt-3 overflow-x-auto rounded-md border border-line bg-surface" role="region" aria-label={`${s.name} Stack beside its category`} tabIndex={0}>
        <table className="w-full min-w-[44rem] text-left text-[15px] leading-relaxed">
          <thead>
            <tr className="border-b border-line text-[14px] text-ink-3">
              <th scope="col" className="w-[9rem] px-4 py-2 font-medium">
                <span className="sr-only">Question</span>
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                {category}: the category
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                The {s.name.toLowerCase()} Stack
              </th>
            </tr>
          </thead>
          <tbody>
            {s.explainer.map((r) => (
              <tr key={r.label} className="border-t border-line align-top first:border-t-0">
                <th scope="row" className="px-4 py-3 font-medium text-ink">
                  {r.label}
                </th>
                <td className="px-4 py-3 text-ink-2">{withCode(r.category)}</td>
                <td className="px-4 py-3 text-ink">{withCode(r.stack)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {briefs > 0 && (
        <p className="mt-3 text-[15px] text-ink-2">
          {briefs === 1 ? 'One' : briefs} of the {IDEAS_PUBLISHED} published idea briefs {briefs === 1 ? 'needs' : 'need'} this Stack as a part of the business.{' '}
          <a href={`${stackPage(s.id)}#ideas`} className="text-accent underline underline-offset-2">
            See the businesses
          </a>
        </p>
      )}
    </div>
  )
}

const monthYear = (d: string) =>
  d.length === 4 ? d : new Date(`${d.length === 7 ? `${d}-01` : d}T00:00:00Z`).toLocaleDateString('en-GB', { ...(d.length === 10 ? { day: 'numeric' } : {}), month: 'long', year: 'numeric', timeZone: 'UTC' })

/** One company's public account: a snapshot of what it built (linking to the source), the result, and the Stack's part. */
function CaseCard({ c, wide = false }: { c: CaseStudy; wide?: boolean }) {
  return (
    <article className={`flex min-w-0 flex-col overflow-hidden rounded-md border border-line bg-surface ${wide ? 'lg:col-span-2 lg:flex-row' : ''}`}>
      {/* A second way to the source for pointer users; the footer link is the one in the keyboard and screen reader order. */}
      <a href={c.source.url} className={`m-3 mb-0 ${SHOT_CANVAS} hover:opacity-90 ${wide ? 'lg:mb-3 lg:flex lg:w-1/2 lg:shrink-0 lg:items-center' : ''}`} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
        <div className="w-full"><CaseSnapshot parts={c.parts} label={`What ${c.company} built: ${c.parts.map((p) => p.label).join(', then ')}`} /></div>
      </a>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-display text-[24px] leading-tight font-medium text-ink">{c.company}</span>
          <span className="text-[14px] text-ink-3">{c.industry}</span>
        </p>
        <h4 className="mt-2 text-[18px] leading-snug font-semibold text-ink">{c.headline}</h4>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-2">{c.did}</p>
        <p className="mt-2 text-[15px] leading-relaxed text-ink">{c.result}</p>
        {c.quote && (
          <blockquote className="mt-3 border-t border-line pt-3 text-[15px] text-ink-2">
            “{c.quote}”
          </blockquote>
        )}
        <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
          <span className="font-medium text-ink">With the Stack: </span>
          {c.inStack}
        </p>
        <p className="mt-auto pt-4 text-[14px] text-ink-3">
          <a href={c.source.url} className={link} target="_blank" rel="noopener noreferrer" title={c.source.title}>
            {c.source.publisher}
          </a>
          , {monthYear(c.source.date)}.{c.vendorNote && ` ${c.vendorNote}`}
        </p>
      </div>
    </article>
  )
}

/** Named companies that built what this Stack packages, from their own or their vendors' public accounts. */
export function CaseStudies({ stack: s }: { stack: Stack }) {
  const cases = caseStudiesFor(s.id)
  if (!cases.length) return null
  return (
    <div className="max-w-6xl">
      <h2 className="font-display text-[28px] leading-tight font-medium text-ink">Teams already doing this</h2>
      <p className="mt-1 max-w-3xl text-[16px] text-ink-2">
        Companies that built this for themselves and published the result. Figures are as each source states them; these companies do not use Stack Assay, and
        the Stack is how a team gets the same pattern without building it.
      </p>
      <div className="mt-4 grid gap-5 lg:grid-cols-2">
        {/* An odd last card spans both columns, drawing beside text, so the grid never ends on an empty cell. */}
        {cases.map((c, i) => (
          <CaseCard key={c.id} c={c} wide={cases.length % 2 === 1 && i === cases.length - 1} />
        ))}
      </div>
    </div>
  )
}
