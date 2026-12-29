import type { IdeaChange } from './idea-changes'
import { answerWord, CLAIM_NAMES, CLAIM_WORD, IDEA_PARTS, IDEA_RUBRIC, ideaBySlug, type ClaimStatus } from './ideas'

/**
 * What changed on a brief since its reader looked, and each change as the one line they read (2026-12-04). The
 * record is the served file (idea-changes.ts, IDEA_CHANGES_PATH); this module never imports it, so a page that shows
 * the lines fetches the record and carries none of it in its script. The served file holds each entry with its words
 * (`servedChange`), so whatever reads it (the account page, the email a reader asked for) writes the same line from
 * the entry alone. Pure.
 */

/** An entry as the site serves it: the record's entry, the brief's name, and the entry in the brief's own words. */
export interface ServedChange extends IdeaChange {
  name: string
  words: {
    /** The claim, the question or the part, by name. Absent for a price. */
    what?: string
    from: string
    to: string
  }
}

/** Where the record is served, as a hub path. */
export const IDEA_CHANGES_PATH = 'ideas/changes.json'

/** What a reader's saved read says about when they looked at a brief. */
export interface Looked {
  /** When they last did something on the brief, in milliseconds. */
  at: number
  /** How many of the brief's entries the record held when they last opened it. */
  seen?: number
}

const DAY_MS = 24 * 60 * 60 * 1000
const same = (a: IdeaChange, b: IdeaChange) => a.kind === b.kind && (a.ref ?? '') === (b.ref ?? '')

/**
 * The changes on a brief since its reader looked, oldest first, one per thing that changed.
 * An entry counts when it came after the ones the reader has opened the brief on (`seen`), and is not older than the
 * day before they last did something there: an entry holds a day, not a moment, so a reader who never opened the
 * brief again is shown a same-day change sooner than not. Something that moved and moved back nets to nothing; a
 * thing that moved twice reads from where it started to where it stands.
 */
export function unseenChanges(record: ServedChange[], slug: string, looked: Looked): ServedChange[] {
  const since = new Date(looked.at - DAY_MS).toISOString().slice(0, 10)
  const fresh = record
    .filter((c) => c.idea === slug)
    .slice(looked.seen ?? 0)
    .filter((c) => c.date >= since)
  const out: ServedChange[] = []
  for (const c of fresh) {
    const k = out.findIndex((o) => same(o, c))
    if (k < 0) out.push({ ...c })
    else out[k] = { ...c, from: out[k].from, words: { ...c.words, from: out[k].words.from } }
  }
  return out.filter((c) => c.from !== c.to)
}

/** How many entries the record holds for a brief: what a reader who opens it now has seen. */
export const changeCount = (record: IdeaChange[], slug: string): number => record.filter((c) => c.idea === slug).length

/**
 * An entry with its words, for the served file: the claim, question or part by name, and where it stood and stands
 * as the brief says it. Null for an entry this build has no words for (a brief, a claim, a line or a part it does
 * not know); the build refuses to serve a record with one.
 */
export function servedChange(c: IdeaChange): ServedChange | null {
  const name = ideaBySlug(c.idea)?.name
  if (!name) return null
  const as = (words: ServedChange['words']): ServedChange => ({ ...c, name, words })
  if (c.kind === 'price') return as({ from: String(c.from), to: String(c.to) })
  if (c.kind === 'standing') {
    const what = CLAIM_NAMES.find(([id]) => id === c.ref)?.[1]
    const [from, to] = [CLAIM_WORD[c.from as ClaimStatus], CLAIM_WORD[c.to as ClaimStatus]]
    return what && from && to ? as({ what, from, to }) : null
  }
  if (c.kind === 'answer') {
    const what = IDEA_RUBRIC.find((r) => r.id === c.ref)?.name
    return what && typeof c.from === 'number' && typeof c.to === 'number' ? as({ what, from: answerWord(c.from), to: answerWord(c.to) }) : null
  }
  const part = c.ref ? IDEA_PARTS[c.ref] : undefined
  if (c.kind === 'needs') return part ? as(c.to === 'not listed' ? { what: part.name, from: part.word, to: 'Not listed' } : { what: part.name, from: 'Not listed', to: part.word }) : null
  return part ? as({ what: part.name, from: String(c.from), to: part.word }) : null
}

/**
 * A change as the line a reader sees, written from the served entry alone. It says what moved and where it stands,
 * never that the idea got better or worse. The fulfilment Worker writes the same lines in the email a reader asked
 * for (its src/read-changed.ts): change one, change both.
 */
export function changeLine(c: ServedChange): string {
  const w = c.words
  if (c.kind === 'price') return `The price now reads ${w.to}. It was ${w.from}.`
  if (c.kind === 'standing') return `${w.what} now stands at “${w.to}”. It was “${w.from}”.`
  if (c.kind === 'answer') return `Our answer on “${w.what}” moved from ${w.from} to ${w.to}.`
  if (c.kind === 'needs') return w.to === 'Not listed' ? `We took “${w.what}” off the parts this idea needs. It stood at “${w.from}”.` : `We added “${w.what}” to the parts this idea needs. It stands at “${w.to}”.`
  return `A part this idea needs is ready today, “${w.what}”.`
}

/** The lines for what changed on a brief since its reader looked. */
export const unseenLines = (record: ServedChange[], slug: string, looked: Looked): string[] => unseenChanges(record, slug, looked).map(changeLine)
