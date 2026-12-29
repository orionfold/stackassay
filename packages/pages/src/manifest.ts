import bundle from './content-manifest.gen.json'

/**
 * The content bundle (ADR 0039; Updates Waiting, phase 4a): the public content manifest (stackassay.com/data/manifest.json)
 * as of this build, written here by the hub's gen:pages so each Assay Platform release carries it. Every track,
 * experiment, finding, claim, Stack, release, story, trend and idea brief with a date and a content hash; an app diffs it against
 * what it has seen to tell what is new or changed. A later public content feed reads the live file, same shape.
 */
export type ContentKind = 'track' | 'experiment' | 'finding' | 'claim' | 'stack' | 'release' | 'story' | 'trend' | 'signal' | 'idea'

export interface ContentItem {
  /** Stable within its kind: `<track>`, `<track>/<experiment>`, `<track>/finding-<n>`, a claim id, `<stack>@<version>`, a story slug, a trend's citation id, a Signal read's id, an idea brief's slug. */
  id: string
  kind: ContentKind
  title: string
  /** A public stackassay.com URL, or the source's own for a trend. */
  url: string
  /** YYYY-MM-DD (a trend: as precise as its source). */
  date: string
  /** Changes when the item's content does. */
  hash: string
}

export interface ContentManifest {
  updated: string
  /** A hash over every item: changes when anything does. */
  version: string
  items: ContentItem[]
}

export const CONTENT_BUNDLE = bundle as ContentManifest

/** An item's key across kinds. */
export const contentKey = (i: Pick<ContentItem, 'kind' | 'id'>): string => `${i.kind}:${i.id}`
