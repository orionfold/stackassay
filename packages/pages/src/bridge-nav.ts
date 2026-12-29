/**
 * The brief navigator beside the map on What AI can do: which briefs the side panel lists for what was typed and
 * which filters are on. Pure, so a test holds it.
 */
export interface NavBrief {
  slug: string
  name: string
  buyer: string
  fields: string[]
  /** Two readers matched the brief by its own task. */
  matched: boolean
  /** The capability rows the brief lights on the map. */
  rows: string[]
}

export type NavMatch = 'all' | 'task' | 'parts'
export interface NavFilters { query: string; match: NavMatch; field: string; row: string }
export const NAV_OPEN: NavFilters = { query: '', match: 'all', field: '', row: '' }

const words = (q: string): string[] => q.toLowerCase().split(/\s+/).filter(Boolean)

/**
 * The briefs that pass the filters and hold every typed word in their name or buyer. Briefs matched by their own
 * task come first, then a name that starts with what was typed, then the order given.
 */
export function navBriefs(briefs: NavBrief[], f: NavFilters): NavBrief[] {
  const q = words(f.query)
  const first = f.query.trim().toLowerCase()
  const kept = briefs.filter((b) => {
    if (f.match === 'task' && !b.matched) return false
    if (f.match === 'parts' && b.matched) return false
    if (f.field && !b.fields.includes(f.field)) return false
    if (f.row && !b.rows.includes(f.row)) return false
    const text = `${b.name} ${b.buyer}`.toLowerCase()
    return q.every((w) => text.includes(w))
  })
  const score = (b: NavBrief) => (b.matched ? 0 : 2) + (first && b.name.toLowerCase().startsWith(first) ? 0 : 1)
  return kept.map((b, i) => ({ b, i })).sort((x, y) => score(x.b) - score(y.b) || x.i - y.i).map((x) => x.b)
}

/** A name cut at the typed words, so the list can mark them: pieces in order, `hit` on the ones that were typed. */
export function markTyped(name: string, query: string): { text: string; hit: boolean }[] {
  const q = words(query).sort((a, b) => b.length - a.length)
  if (!q.length) return [{ text: name, hit: false }]
  const lower = name.toLowerCase()
  const out: { text: string; hit: boolean }[] = []
  let at = 0
  let plain = 0
  while (at < name.length) {
    const w = q.find((x) => lower.startsWith(x, at))
    if (!w) { at++; continue }
    if (at > plain) out.push({ text: name.slice(plain, at), hit: false })
    out.push({ text: name.slice(at, at + w.length), hit: true })
    at += w.length
    plain = at
  }
  if (plain < name.length) out.push({ text: name.slice(plain), hit: false })
  return out
}
