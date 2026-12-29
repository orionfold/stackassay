import { CaseSnapshot } from '@stackassay/scenes/snapshot'
import { TrackMapThumb } from '@stackassay/scenes/track-map'
import { ideaBySlug, ideaPerson, SIGNAL_ROUTES, signalById, STACKS, trackPlace, TRACKS, type MenuStory } from '@stackassay/tracks'
import { hubUrl } from './links'
import type { ReactNode } from 'react'
import type { SiteMenuArt } from '@stackassay/lab-kit'
import { BOOKS_GEN } from './books'
import { THEMES } from './shared'

/**
 * One real picture per card of the top menus (lab-kit site-menu.tsx; founder, 2026-11-29), shared by the public site
 * and Assay Platform. Every picture is drawn from the same data as the page its card opens: the map of the tracks
 * with the pointed-at track lit, a read's calls claim by claim, a Stack's own diagram, a book's cover, and for Platform the map with every Stack's track lit. `screen` is
 * the app's own picture for a card the data cannot draw (the public site's Platform card: a demo instance's screen).
 */
const FRAME = 'overflow-hidden rounded border border-line bg-surface'

/** A read's claims as squares, a row per call. */
const CALL_FILL: Record<string, string> = { decide: 'bg-ink', test: 'bg-ink-2', watch: 'bg-ink-3', ignore: 'border border-ink-3' }

/** The stories that have a book, newest first, as the menu lists them: the book's short title and the story's headline. */
export function bookStories(): MenuStory[] {
  return [...BOOKS_GEN].reverse().map((b) => ({ slug: b.story, name: b.title, headline: b.subtitle, book: b.slug }))
}

export function siteMenuArt(opts: { screen?: (menu: string, key: string) => string | null } = {}): SiteMenuArt {
  return (menu, key): ReactNode => {
    const src = opts.screen?.(menu, key)
    if (src) return <img src={src} alt="" loading="lazy" className={`${FRAME} w-full`} />
    // Tracks: the map, with the pointed-at track lit. Platform (and Your lab inside an instance): the same map with every track that has a Stack lit,
    // since Platform is all of them together (the Stacks are blocks, Platform is the whole).
    if (menu === 'tracks' || menu === 'platform' || menu === 'lab')
      return (
        <div className={FRAME}>
          <TrackMapThumb
            nodes={TRACKS.map((t, i) => ({ id: t.id, ...trackPlace(t.id, i) }))}
            groups={THEMES.map((th) => ({ nodes: th.tracks }))}
            lit={menu !== 'tracks' ? STACKS.filter((s) => s.status === 'available').map((s) => s.track) : key === 'map' ? null : key}
            ariaLabel="The tracks of the lab on one map"
          />
        </div>
      )
    // Ideas: the person who could build the brief (an AI-generated model; the pages say so).
    if (menu === 'ideas') {
      const i = ideaBySlug(key)
      return i ? <img src={hubUrl(`ideas/faces/${ideaPerson(i).face}.jpg`)} alt="" loading="lazy" className={`${FRAME} aspect-[4/3] w-full object-cover object-[50%_18%]`} /> : null
    }
    if (menu === 'signal') {
      const s = signalById(key)
      if (!s) return null
      return (
        <ul className={`${FRAME} space-y-1.5 p-3`} aria-hidden="true">
          {SIGNAL_ROUTES.map((r) => (
            <li key={r.id} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center text-[14px] text-ink-2">
              <span>{r.label}</span>
              <span className="flex gap-1">
                {s.claims
                  .filter((c) => c.route === r.id)
                  .map((c) => (
                    <span key={c.id} className={`size-3 rounded-[2px] ${CALL_FILL[r.id]}`} />
                  ))}
              </span>
            </li>
          ))}
        </ul>
      )
    }
    if (menu === 'stacks') {
      const s = STACKS.find((x) => x.id === key)
      return s ? (
        <div className={`${FRAME} p-2`} aria-hidden="true">
          <CaseSnapshot parts={s.shot} label={`${s.name} Stack`} />
        </div>
      ) : null
    }
    if (menu === 'stories') {
      const b = BOOKS_GEN.find((x) => x.slug === key)
      return b ? <img src={b.cover3d} alt="" loading="lazy" className="mx-auto h-40 w-auto" /> : null
    }
    return null
  }
}
