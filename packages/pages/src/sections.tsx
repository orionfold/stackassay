import {
  ActionLink,
  CONFIDENCE_TONE,
  LayerStack,
  MATURITY_ORDER,
  MATURITY_STYLE,
  MaturityMeter,
  Pill,
  SectionHeader,
  STACK_DIMENSIONS,
  Timeline,
  TrackMarker,
  type Track,
} from '@stackassay/lab-kit'
import { TRACKS } from '@stackassay/tracks'
import { BookOpen, FlaskConical } from 'lucide-react'
import { href, hubUrl, trackUrl, experimentsRun } from './links'
import { SHARED_STACK, THEMES, THESIS } from './shared'

export const trackById = Object.fromEntries(TRACKS.map((l) => [l.id, l])) as Record<string, Track>

export function TrackTag({ track, link }: { track: Track; link?: boolean }) {
  const inner = (
    <>
      <TrackMarker color={track.accent} size={8} />
      {track.title}
    </>
  )
  return link ? (
    <a href={trackUrl(track)} className="inline-flex items-center gap-1.5 text-[14px] font-medium text-ink-2 hover:text-ink hover:underline">
      {inner}
    </a>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-ink-2">{inner}</span>
  )
}

/* ---------- Home: the tracks, one band each ---------- */

/** Full-width band behind a row inside the page's centred column, without widening the page (no 100vw overflow). */
const BAND = 'bg-surface shadow-[0_0_0_100vmax_var(--color-surface)] [clip-path:inset(0_-100vmax)]'

/**
 * One band per track (founder, 2026-11-23): its explainer as the picture (the iso view at its first step, drawn by
 * `og:cards` into /explainers/<id>.png) beside its headline result, sides alternating and bands alternating white and
 * the page's grey. On narrow screens the picture sits above the text.
 */
export function TrackList() {
  return (
    <section id="tracks" aria-labelledby="tracks-title" className="scroll-mt-32">
      <header className="mt-10 mb-4 max-w-3xl">
        <h2 id="tracks-title" className="font-display text-[1.5rem] leading-[1.15] font-medium text-ink">
          What holds so far
        </h2>
        <p className="mt-3 text-[17px] leading-relaxed text-ink-2">{THESIS}</p>
      </header>
      <ol>
        {TRACKS.map((t, i) => (
          <li key={t.id} className={`grid items-center gap-x-14 gap-y-6 py-14 lg:grid-cols-2 ${i % 2 === 0 ? BAND : ''}`}>
            <a href={trackUrl(t)} tabIndex={-1} aria-hidden="true" className={`block overflow-hidden rounded-md border border-line bg-white ${i % 2 === 1 ? 'lg:order-2' : ''}`}>
              <img src={hubUrl(`explainers/${t.id}.png`)} alt="" loading="lazy" decoding="async" className="aspect-[16/10] h-auto w-full object-cover" />
            </a>
            <div className="max-w-xl">
              <div className="flex items-center gap-2 text-[14px] text-ink-3">
                <TrackMarker color={t.accent} />
                Track {i + 1}
                <span className={t.status === 'built' ? 'text-ai' : 'text-warn'}>{t.status === 'built' ? 'Lab built' : 'Researched, lab next'}</span>
              </div>
              <h3 className="mt-2 font-display text-[1.7rem] leading-tight font-medium text-ink">
                <a href={trackUrl(t)} className="hover:underline">
                  {t.title}
                </a>
              </h3>
              <p className="mt-1 text-[16px] text-ink-3">{t.tagline}</p>
              <p className="mt-4 text-[16.5px] leading-relaxed text-ink-2">{t.findings[0].body}</p>
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <ActionLink href={trackUrl(t)} icon={BookOpen}>
                  Read the assay
                </ActionLink>
                {t.status === 'built' && (
                  <ActionLink href={href(t.appUrl)} icon={FlaskConical}>
                    Open the lab
                  </ActionLink>
                )}
                <span className="ml-1 text-[15px] text-ink-3">
                  {experimentsRun(t)}, {t.sources.length} sources
                </span>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

/* ---------- Findings: combined stack matrix ---------- */

export function CombinedStack() {
  return (
    <section id="stack" className="scroll-mt-32">
      <SectionHeader title="The stack, across tracks">
        Each track maps its picks onto seven shared dimensions. The first row is the shared stack, which is what holds in every
        track studied so far.
      </SectionHeader>
      <div className="overflow-x-auto rounded-md border border-line bg-surface">
        <table className="w-full min-w-[1180px] table-fixed text-sm">
          <thead>
            <tr className="border-b border-line text-left align-top">
              <th className="sticky left-0 z-10 w-40 bg-surface p-3 font-medium text-ink-3">Track</th>
              {STACK_DIMENSIONS.map((d) => (
                <th key={d.key} className="p-3">
                  <div className="font-semibold text-ink">{d.label}</div>
                  <div className="text-xs font-normal text-ink-3">{d.question}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line align-top">
              <th scope="row" className="sticky left-0 z-10 bg-surface-2 p-3 text-left font-semibold text-ink">
                Shared
              </th>
              {STACK_DIMENSIONS.map((d) => {
                const c = SHARED_STACK[d.key]
                return (
                  <td key={d.key} className="bg-surface-2/60 p-3">
                    <div className="font-semibold text-ink">{c.pick}</div>
                    <div className="mt-0.5">
                      <Pill tone={CONFIDENCE_TONE[c.confidence]}>{c.confidence} confidence</Pill>
                    </div>
                    <div className="mt-1 text-xs leading-relaxed text-ink-2">{c.why}</div>
                  </td>
                )
              })}
            </tr>
            {TRACKS.map((l) => (
              <tr key={l.id} className="border-b border-line/70 align-top last:border-0">
                <th scope="row" className="sticky left-0 z-10 bg-surface p-3 text-left font-medium">
                  <TrackTag track={l} link />
                </th>
                {STACK_DIMENSIONS.map((d) => {
                  const p = l.stack.find((s) => s.dimension === d.key)
                  return (
                    <td key={d.key} className="p-3">
                      {p ? (
                        <>
                          <div className="font-medium text-ink">{p.pick}</div>
                          <div className="mt-0.5 text-xs text-ink-3">
                            {p.layer}, <span className="font-medium">{p.confidence}</span> confidence
                          </div>
                        </>
                      ) : (
                        <span className="text-ink-3">None</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

/* ---------- Findings: themes across tracks ---------- */

export function Briefings() {
  return (
    <section id="briefings" className="scroll-mt-32">
      <SectionHeader title="What holds across tracks">
        Themes that only appear when the tracks are read side by side. Each track’s own findings are on its assay page.
      </SectionHeader>
      <ul className="divide-y divide-line border-y border-line">
        {THEMES.map((t) => (
          <li key={t.title} className="grid gap-x-8 gap-y-2 py-5 md:grid-cols-[minmax(0,1fr)_16rem]">
            <div>
              <h3 className="text-[1.05rem] font-semibold text-ink">{t.title}</h3>
              <p className="mt-1 max-w-3xl text-[16px] leading-relaxed text-ink-2">{t.body}</p>
            </div>
            <div className="flex flex-wrap content-start gap-x-3 gap-y-1">
              {t.tracks.map((id) => trackById[id] && <TrackTag key={id} track={trackById[id]} link />)}
            </div>
          </li>
        ))}
      </ul>

      <h3 className="mt-12 mb-1 text-lg font-semibold text-ink">Layers by track</h3>
      <p className="mb-4 text-[15px] text-ink-3">Top is least mature.</p>
      <div className="grid gap-x-8 gap-y-8 lg:grid-cols-2">
        {TRACKS.map((l) => (
          <div key={l.id}>
            <h4 className="mb-2">
              <TrackTag track={l} link />
            </h4>
            <LayerStack layers={l.layers} />
          </div>
        ))}
      </div>

      <div className="mt-12 grid gap-x-10 gap-y-8 lg:grid-cols-2">
        {(
          [
            ['Open risks', (l: Track) => l.risks],
            ['Open questions', (l: Track) => l.openQuestions],
          ] as const
        ).map(([title, pick]) => (
          <div key={title}>
            <h3 className="text-lg font-semibold text-ink">{title}</h3>
            <ul className="mt-3 space-y-2 text-[15px] leading-relaxed text-ink-2">
              {TRACKS.flatMap((l) =>
                pick(l).map((r) => (
                  <li key={l.id + r} className="flex gap-2.5">
                    <span className="mt-1.5" role="img" aria-label={l.title}>
                      <TrackMarker color={l.accent} size={8} />
                    </span>
                    {r}
                  </li>
                )),
              )}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ---------- Findings: capability map ---------- */

export function Capabilities() {
  const all = TRACKS.flatMap((l) => l.capabilities.map((c) => ({ ...c, track: l })))
  return (
    <section id="capabilities" className="scroll-mt-32">
      <SectionHeader title="Capability map">
        What agents can reliably do today, by maturity. Left is where the bets are; right is what you can buy off the
        shelf.
      </SectionHeader>
      <div className="grid gap-x-6 gap-y-8 md:grid-cols-5">
        {MATURITY_ORDER.map((m) => {
          const items = all.filter((c) => c.maturity === m)
          return (
            <div key={m}>
              <div className="mb-3 flex items-center justify-between border-b border-ink pb-2">
                <h3 className={`text-[15px] font-semibold ${MATURITY_STYLE[m].hot ? 'text-ai' : 'text-ink'}`}>{MATURITY_STYLE[m].label}</h3>
                <MaturityMeter maturity={m} />
              </div>
              {items.length === 0 ? (
                <p className="text-xs text-ink-3">Nothing here yet.</p>
              ) : (
                <ul className="space-y-3">
                  {items.map((c) => (
                    <li key={c.track.id + c.name}>
                      <div className="flex items-start gap-2 text-[15px] font-medium leading-snug text-ink">
                        <span className="mt-1" role="img" aria-label={c.track.title}>
                          <TrackMarker color={c.track.accent} size={8} />
                        </span>
                        {c.name}
                      </div>
                      <div className="mt-0.5 pl-4 text-xs leading-snug text-ink-3">{c.evidence}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </div>
      <div className="mt-6 flex flex-wrap gap-x-4 gap-y-1">
        {TRACKS.map((l) => (
          <TrackTag key={l.id} track={l} />
        ))}
      </div>
    </section>
  )
}

/* ---------- Findings: timeline ---------- */

export function CombinedTimeline() {
  const entries = TRACKS.flatMap((l) => l.timeline.map((t) => ({ ...t, tag: l.title, color: l.accent }))).sort((a, b) => a.date.localeCompare(b.date))
  return (
    <section id="timeline" className="scroll-mt-32">
      <SectionHeader title="One timeline">Milestones from every track on one axis.</SectionHeader>
      <div className="max-w-3xl">
        <Timeline entries={entries} />
      </div>
    </section>
  )
}
