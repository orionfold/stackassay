/**
 * Which tools a request sees at each catalog size. Every set holds the correct tool and all of its same-domain
 * siblings first (the confusable ones), then fills with other domains in a fixed shuffled order. So growing N only
 * adds cross-domain distractors: the measured change is the count, not harder neighbours.
 */
import MiniSearch from 'minisearch'
import { CATALOG, type CatalogTool } from './catalog'

export const SIZES = [10, 30, 60, 120] as const

/** Deterministic PRNG (mulberry32) so tool sets are identical across runs and machines. */
function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

export function toolSet(target: string, size: number): CatalogTool[] {
  const t = CATALOG.find((c) => c.name === target)
  if (!t) throw new Error(`unknown tool ${target}`)
  const siblings = CATALOG.filter((c) => c.domain === t.domain && c.name !== target)
  const others = CATALOG.filter((c) => c.domain !== t.domain)
  const r = rng(hash(target))
  const shuffled = others.map((c) => ({ c, k: r() })).sort((a, b) => a.k - b.k).map((x) => x.c)
  const set = [t, ...siblings, ...shuffled].slice(0, Math.min(size, CATALOG.length))
  // Present tools in a stable, name-sorted order so position does not give the answer away.
  return set.sort((a, b) => a.name.localeCompare(b.name))
}

/** Deferred loading: the model asks for a capability; this returns the best-matching tools from the request's set. */
export function searchTools(set: CatalogTool[], query: string, k = 5): CatalogTool[] {
  const ms = new MiniSearch<CatalogTool & { id: string }>({ fields: ['name', 'description', 'domain'], storeFields: ['name'], searchOptions: { prefix: true, fuzzy: 0.2, boost: { name: 2 } } })
  ms.addAll(set.map((c) => ({ ...c, id: c.name, name: c.name.replace(/_/g, ' ') })))
  const hits = ms.search(query).slice(0, k).map((h) => h.id as string)
  return hits.map((name) => set.find((c) => c.name === name)!).filter(Boolean)
}

export const FIND_TOOLS_DEF = {
  type: 'function' as const,
  function: {
    name: 'find_tools',
    description: 'Find the tools you need. Describe the capability in a few words (for example “send a text message” or “book a hotel”); the best-matching tool definitions are returned.',
    parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
  },
}
