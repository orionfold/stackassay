import data from './idea-changes.gen.json'

/**
 * What changed on an idea brief, and when (2026-12-04): the record a reader's "since you looked" is read from, and
 * the lineage of the briefs themselves. The publish step compares the brief data it is about to replace with what
 * it writes and appends an entry per change; nothing is ever back-filled, and nothing here is about a reader.
 * Five kinds count. `standing`: where a claim stands moved. `price`: the stated price changed. `answer`: the lab's
 * answer on one of the scored questions changed. `part`: a part the brief needs became ready. `needs`: a part was
 * added to what the brief needs, or taken off it (`to: 'not listed'`), after its list was read against the brief's own
 * words (2026-12-05). A brief's rank, its
 * three reads as numbers, its wording and a page added behind a claim whose standing did not move do not count.
 * Kept out of the package's index, like the sources: the site serves the record as a file (IDEA_CHANGES_PATH).
 */
export type IdeaChangeKind = 'standing' | 'price' | 'answer' | 'part' | 'needs'

export interface IdeaChange {
  /** The day the publish that made the change ran, YYYY-MM-DD. */
  date: string
  /** The brief's slug. */
  idea: string
  kind: IdeaChangeKind
  /** The claim (standing), the rubric line (answer) or the part (part, needs). Absent for a price. */
  ref?: string
  from: string | number
  to: string | number
}

/** As much of the brief data as the compare reads. */
export interface IdeaChangeInput {
  parts: Record<string, { status: string }>
  ideas: { slug: string; price: string; claims?: Record<string, { status: string }>; parts: string[]; scores: Record<string, number> }[]
}

export { IDEA_CHANGES_PATH } from './idea-change-lines'

/** The status of a part that is ready to use today. */
const READY = 'live'

/**
 * The changes between the brief data on file and the data about to replace it, in the order of the new file's
 * briefs. A brief new to the file has no changes: there was nothing to change from. A claim or a score line present
 * on one side only is not a change either. Pure.
 */
export function ideaChanges(before: IdeaChangeInput, after: IdeaChangeInput, date: string): IdeaChange[] {
  const was = new Map(before.ideas.map((i) => [i.slug, i]))
  const out: IdeaChange[] = []
  for (const now of after.ideas) {
    const old = was.get(now.slug)
    if (!old) continue
    for (const [id, c] of Object.entries(now.claims ?? {})) {
      const o = old.claims?.[id]
      if (o && o.status !== c.status) out.push({ date, idea: now.slug, kind: 'standing', ref: id, from: o.status, to: c.status })
    }
    if (old.price !== now.price) out.push({ date, idea: now.slug, kind: 'price', from: old.price, to: now.price })
    for (const [id, v] of Object.entries(now.scores)) {
      const o = old.scores[id]
      if (typeof o === 'number' && o !== v) out.push({ date, idea: now.slug, kind: 'answer', ref: id, from: o, to: v })
    }
    for (const id of now.parts) if (!old.parts.includes(id) && after.parts[id]) out.push({ date, idea: now.slug, kind: 'needs', ref: id, from: 'not listed', to: after.parts[id].status })
    for (const id of old.parts) if (!now.parts.includes(id) && before.parts[id]) out.push({ date, idea: now.slug, kind: 'needs', ref: id, from: before.parts[id].status, to: 'not listed' })
    for (const id of now.parts) {
      const o = before.parts[id]?.status
      const n = after.parts[id]?.status
      if (o && n === READY && o !== READY) out.push({ date, idea: now.slug, kind: 'part', ref: id, from: o, to: n })
    }
  }
  return out
}

export const IDEA_CHANGES = (data as { changes: IdeaChange[] }).changes
export const changesFor = (slug: string): IdeaChange[] => IDEA_CHANGES.filter((c) => c.idea === slug)
