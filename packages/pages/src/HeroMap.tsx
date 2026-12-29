import { ActionLink, TrackMarker } from '@stackassay/lab-kit'
import { TrackMap } from '@stackassay/scenes/track-map'
import { TRACKS, trackPlace } from '@stackassay/tracks'
import { BookOpen, FlaskConical, Layers } from 'lucide-react'
import { href, experimentsRun } from './links'
import { THEMES } from './shared'

/**
 * The hero's map of the tracks (ADR 0023): each track as an iso glyph that says what it studies, placed so related
 * tracks sit together; faint links for every cross-track theme; and the themes cycling one at a time, lighting their
 * tracks with a caption. The map itself is `@stackassay/scenes/track-map`, which Assay Platform's Home also draws;
 * this file says what the public site puts on it.
 */

/** Themes that link at least two tracks. */
const themes = THEMES.map((th) => ({ title: th.title, body: th.body, nodes: th.tracks.filter((t) => TRACKS.some((x) => x.id === t)) })).filter((th) => th.nodes.length > 1)

/** `mapClass` and `captionClass` place the map and its caption as separate cells of the hero grid. */
export function HeroMap({ mapClass = '', captionClass = '' }: { mapClass?: string; captionClass?: string } = {}) {
  const assay = (id: string) => href(`http://localhost:5170/tracks/${id}/`)
  const nodes = TRACKS.map((t, i) => ({
    id: t.id,
    title: t.title,
    sub: experimentsRun(t),
    ...trackPlace(t.id, i),
    href: assay(t.id),
    ariaLabel: `Track ${i + 1}, ${t.title}: ${t.findings[0].title}. Read the assay`,
  }))
  return (
    <TrackMap
      nodes={nodes}
      groups={themes}
      ariaLabel="The tracks and the themes that connect them. Each track links to its assay."
      words={{ counter: (k, n) => `Across tracks, ${k} of ${n}`, one: 'Theme', many: 'themes' }}
      mapClass={mapClass}
      captionClass={captionClass}
      renderNode={(id, partners) => {
        const t = TRACKS.find((x) => x.id === id)!
        return (
          <>
            <p className="flex h-7 items-center gap-2 text-[14px] text-ink-3">
              <TrackMarker color={t.accent} size={8} />
              Track {TRACKS.indexOf(t) + 1}, {t.title}
            </p>
            <p className="mt-0.5 line-clamp-1 text-[17px] leading-6 font-semibold text-ink">{t.findings[0].title}</p>
            <p className="mt-1 line-clamp-2 min-h-[42px] text-[15px] leading-[21px] text-ink-2">
              {t.tagline}. Shares findings with {partners} other tracks, lit on the map.
            </p>
            <p className="mt-2 flex flex-wrap gap-2">
              <ActionLink href={assay(t.id)} icon={BookOpen}>Read the assay</ActionLink>
              {t.status === 'built' && <ActionLink href={href(t.appUrl)} icon={FlaskConical}>Open the lab</ActionLink>}
            </p>
          </>
        )
      }}
      renderGroupFooter={() => (
        <ActionLink href={href('http://localhost:5170/findings/')} icon={Layers}>Read what holds across tracks</ActionLink>
      )}
    />
  )
}
