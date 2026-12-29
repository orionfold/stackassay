import { KeepButton } from './ReaderKeep'
import { Cite, Findings, Players, RecommendedStack, TrackMarker, type Track } from '@stackassay/lab-kit'
import { TRACKS } from '@stackassay/tracks'
import type { ReactNode } from 'react'
import { Explainers } from './Explainers'
import { href, hubUrl } from './links'
import type { Profile } from './profile'
import { bookForTrack, StoryAndBook } from './StoryLinks'

/** The track page's in-page navigation; the app passes it to its shell. */
export function trackNav(track: Track): { id: string; label: string }[] {
  return [
    { id: 'finding', label: 'Finding' },
    { id: 'explainers', label: 'Step through' },
    { id: 'found', label: 'What we found' },
    ...(track.comparison ? [{ id: 'players', label: 'Players' }] : []),
    { id: 'stack', label: 'Recommended stack' },
    { id: 'experiments', label: 'Experiments' },
    { id: 'sources', label: 'Sources' },
  ]
}

/** The default second action beside Open the lab: compare across tracks. */
export function CompareAcrossTracks() {
  return (
    <a href={hubUrl('findings/')} className="rounded border border-line bg-surface px-4 py-2.5 font-medium text-ink hover:border-ink-3">
      Compare across tracks
    </a>
  )
}

/**
 * One track's assay (the page an email links to), without the shell. `actions` follows Open the lab (the site offers
 * the track's Stack there); `aside` sits under the framing (the site's Markdown and agent links); `after` closes the
 * page (Assay Platform's Own this Stack).
 */
export function TrackBody({ track, actions = <CompareAcrossTracks />, aside, after }: { track: Track; profile?: Profile; actions?: ReactNode; aside?: ReactNode; after?: ReactNode }) {
  const n = TRACKS.indexOf(track) + 1
  const lab = href(track.appUrl)
  const book = bookForTrack(track.id)
  return (
    <>
      {/* A compact two-column opener, so the step-through explainer starts above the fold. */}
      <section id="finding" className="grid scroll-mt-32 gap-x-12 gap-y-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div>
          <p className="mb-2 flex items-center gap-2 text-[15px] text-ink-3">
            <TrackMarker color={track.accent} />
            Track {n}, as of {track.asOf}
            <KeepButton refId={`track:${track.id}`} words={`${track.title}. ${track.tagline}`} what="track" from={`track-${track.id}`} />
          </p>
          <h1 className="font-display text-[2.1rem] leading-[1.1] font-medium text-ink sm:text-[2.5rem]">{track.title}</h1>
          <p className="mt-2 text-[18px] leading-snug text-ink-2">{track.tagline}.</p>
          <div className="mt-5 flex flex-wrap gap-3 text-[16px]">
            {track.status === 'built' ? (
              <a href={lab} className="rounded bg-ink px-4 py-2.5 font-medium text-bg hover:opacity-85">
                Open the lab
              </a>
            ) : (
              <span className="rounded border border-dashed border-line px-4 py-2.5 text-ink-3">Lab planned</span>
            )}
            {actions}
          </div>
        </div>
        <div className="lg:pt-7">
          <p className="text-[17px] leading-relaxed text-ink">{track.findings[0].body}</p>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{track.framing}</p>
          {aside}
        </div>
      </section>
      <Explainers trackId={track.id} />
      <section id="found" className="scroll-mt-32">
        <h2 className="mb-4 font-display text-[1.75rem] font-medium text-ink sm:text-[2.1rem]">What we found</h2>
        <Findings track={track} />
      </section>
      {track.comparison && (
        <section id="players" className="scroll-mt-32">
          <h2 className="mb-4 font-display text-[1.75rem] font-medium text-ink sm:text-[2.1rem]">Players</h2>
          <Players comparison={track.comparison} />
        </section>
      )}
      <RecommendedStack track={track} />
      {book && (
        <section id="story" className="scroll-mt-32">
          <StoryAndBook book={book} on="track" headingClass="font-display text-[1.75rem] font-medium text-ink sm:text-[2.1rem]" />
        </section>
      )}
      <section id="experiments" className="scroll-mt-32">
        <h2 className="mb-4 font-display text-[1.75rem] font-medium text-ink sm:text-[2.1rem]">Experiments</h2>
        <ol className="max-w-6xl divide-y divide-line border-y border-line">
          {track.experiments.map((e) => (
            <li key={e.id} className="py-4">
              <h3 className="font-semibold text-ink">
                {track.status === 'built' && e.status === 'built' ? (
                  <a href={`${lab}#${e.id}`} className="hover:underline">
                    {e.title}
                  </a>
                ) : (
                  e.title
                )}
              </h3>
              <p className="mt-0.5 text-[14px] text-ink-3">{e.kicker}</p>
              <p className="mt-1 text-[16px] text-ink-2">{e.question}</p>
            </li>
          ))}
        </ol>
      </section>
      <section id="sources" className="scroll-mt-32">
        <h2 className="mb-4 font-display text-[1.75rem] font-medium text-ink sm:text-[2.1rem]">Sources</h2>
        <ul className="max-w-6xl space-y-3 text-[16px]">
          {track.sources.map((s) => (
            <li key={s.id}>
              <Cite href={s.url}>{s.title}</Cite>
              <span className="text-ink-3"> {s.who}</span>
              <p className="mt-0.5 text-[15px] text-ink-2">{s.takeaway}</p>
            </li>
          ))}
        </ul>
      </section>
      {after}
    </>
  )
}
