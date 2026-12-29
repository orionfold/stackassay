import { siteUrl, type Track } from '@stackassay/lab-kit'

/**
 * Where a link goes (ADR 0039). Pages write canonical dev URLs (`http://localhost:5170/tracks/<id>/`, a lab's
 * `appUrl`) and resolve them here. The default is the public site's `siteUrl`; another app (Assay Platform) sets its
 * own resolver once at start, mapping the pages it has to its own routes and the rest to the public site.
 */
export type HrefResolver = (url: string) => string

let resolver: HrefResolver = (url) => siteUrl(url)

export function setHrefResolver(fn: HrefResolver): void {
  resolver = fn
}

/** A canonical dev URL, as this app links it. */
export const href = (url: string): string => resolver(url)
/** A hub path (`findings/`, `tracks/<id>/`), as this app links it. */
export const hubUrl = (path: string): string => href(`http://localhost:5170/${path}`)
/** The assay page for a track (DESIGN.md, Information architecture). */
export const trackUrl = (t: Track): string => hubUrl(`tracks/${t.id}/`)

/** "5 experiments" for a track, counting only the ones that have been built: a planned experiment has no traces yet. */
export function experimentsRun(t: { experiments: { status: string }[] }): string {
  const n = t.experiments.filter((e) => e.status === 'built').length
  return `${n} experiment${n === 1 ? '' : 's'}`
}
