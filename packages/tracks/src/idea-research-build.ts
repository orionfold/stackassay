import type { IdeaChange } from './idea-changes'
import type { IdeaPages } from './ideas'

/**
 * How much reading stands behind the briefs, counted from the two files a page's script never carries: the pages
 * listed per brief (idea-sources.gen.json) and the record of what changed (idea-changes.gen.json). A page is counted
 * once however many claims it stands behind, and a page read for a gate (who can stop it) counts like any other. Only pages a reader can open are counted, so the figures are a floor:
 * a claim lists up to four of the pages read for it.
 */
export interface IdeaResearch {
  /** Different pages listed across every brief. */
  pages: number
  /** Briefs on which the record holds a change, and those where an answer on a scored question moved. */
  changed: { briefs: number; answers: number }
  /** Per brief: the different pages it lists, and the day of its newest change on record. */
  briefs: Record<string, { pages: number; changed?: string }>
}

/** Pure. `slugs` are the published briefs, in the order the summary keeps them. */
export function ideaResearch(slugs: string[], sources: Record<string, IdeaPages>, changes: IdeaChange[]): IdeaResearch {
  const urls = (slug: string) => new Set(Object.values(sources[slug] ?? {}).flatMap((c) => (Array.isArray(c) ? c : [c]).flatMap((x) => x.sources.map((s) => s.url))))
  const live = new Set(slugs)
  const on = changes.filter((c) => live.has(c.idea))
  const newest = (slug: string) => on.filter((c) => c.idea === slug).map((c) => c.date).sort().at(-1)
  return {
    pages: new Set(slugs.flatMap((s) => [...urls(s)])).size,
    changed: { briefs: new Set(on.map((c) => c.idea)).size, answers: new Set(on.filter((c) => c.kind === 'answer').map((c) => c.idea)).size },
    briefs: Object.fromEntries(slugs.map((s) => [s, { pages: urls(s).size, ...(newest(s) ? { changed: newest(s) } : {}) }])),
  }
}
