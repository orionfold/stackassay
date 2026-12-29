import { SectionHeader, TrackMarker } from '@stackassay/lab-kit'
import { EXPLAINERS, TRACKS } from '@stackassay/tracks'
import { useState } from 'react'
import { href } from './links'
import { ScenePanel } from './ScenePanel'

const ITEMS = TRACKS.filter((t) => EXPLAINERS[t.id]).map((t) => ({ track: t, n: TRACKS.indexOf(t) + 1, explainer: EXPLAINERS[t.id] }))

/**
 * One stepped explainer per track (Inform pick "explainers"; ADR 0013 grammar, ADR 0015). Each is a Scene
 * drawn by @stackassay/scenes in five views; the four HTML views are the same documents the explorables lab probes.
 */
export function Explainers({ trackId }: { trackId?: string } = {}) {
  const [id, setId] = useState(trackId ?? ITEMS[0]?.track.id)
  const item = ITEMS.find((x) => x.track.id === id) ?? ITEMS[0]
  const scene = item?.explainer.scene
  if (!item || !scene) return null

  return (
    <section id="explainers" className="scroll-mt-32">
      <SectionHeader title={trackId ? 'The finding, step by step' : 'Each track’s finding, step by step'}>
        {trackId
          ? 'Step through the main result. Every number comes from the lab, and you can switch how the same story is drawn.'
          : 'Pick a track and step through its main result. Every number comes from that track’s lab, and you can switch how the same story is drawn.'}
      </SectionHeader>

      <div className="space-y-4">
        {!trackId && <nav aria-label="Explainer track" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {ITEMS.map(({ track, n, explainer }) => {
            const on = track.id === item.track.id
            return (
              <button
                key={track.id}
                type="button"
                aria-pressed={on}
                onClick={() => setId(track.id)}
                className={`rounded border p-3 text-left transition ${on ? 'border-accent bg-highlight' : 'border-line bg-surface hover:border-ink-3'}`}
              >
                <span className="flex items-center gap-1.5 text-[14px] text-ink-3">
                  <TrackMarker color={track.accent} size={8} />
                  Track {n}, {track.title}
                </span>
                <span className="mt-1 block text-sm font-medium leading-snug text-ink">{explainer.scene.title}</span>
              </button>
            )
          })}
        </nav>}

        {/* The diagram runs edge to edge across the card; the step text and controls sit under it. */}
        <ScenePanel
          scene={scene}
          frameTitle={`Explainer: ${scene.title}`}
          footer={
          <div className="flex flex-wrap items-start justify-between gap-3 p-4 text-sm">
            <details className="min-w-0 flex-1">
              <summary className="cursor-pointer text-ink-2 hover:text-ink">Where these numbers come from ({item.explainer.sources.length})</summary>
              <ul className="mt-2 space-y-1.5 text-xs text-ink-2">
                {item.explainer.sources.map((s) => (
                  <li key={s.claim} className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
                    <span className="sm:flex-1">{s.claim}</span>
                    <code className="shrink-0 text-ink-3">{s.from}</code>
                  </li>
                ))}
              </ul>
            </details>
            <a href={href(item.track.appUrl)} className="shrink-0 rounded bg-ink px-3 py-1.5 font-medium text-bg hover:opacity-85">
              Run the {item.track.title.toLowerCase()} lab
            </a>
          </div>
          }
        />
      </div>
    </section>
  )
}
