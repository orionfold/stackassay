/**
 * A brief as an outcome file: the document a Stack reads to set a run's result against what the work sells for
 * today. One per researched brief, served as `/ideas/<slug>.outcome.json` and written from the brief's own data, so
 * nothing in it is new: the outcome sentence, the check it names, the price sellers publish and the pages read for
 * that price.
 *
 * A slot with nothing behind it is empty and says why. The lab has read no page that states how often a person gets
 * one of these right or how long a person takes, so quality and time are empty on every brief today. The price is a
 * figure to measure against only where the brief states it as one amount per unit of the work. Any other price (a
 * share of money recovered, two prices, a fee for a month or a year) is carried in its own words and measured
 * against nothing. Pure.
 */
import { ideaPages } from './idea-sources'
import { fieldFace, fieldName, IDEA_QUESTIONS_SHORT, ideaPerson, readLevel, readWord, type Idea } from './ideas'

type Basis = { kind: 'sourced'; sources: { title: string; where: string }[]; shows: string } | { kind: 'judged'; reason: string }

interface Slot<T> {
  value: T | null
  basis?: Basis
  empty?: string
}

export interface IdeaCard {
  /** The brief's place in the site's order, 1 first. */
  rank: number
  buyer: string
  why: string
  risk: string
  /** Each field with the photo the site shows for it. */
  fields: { id: string; name: string; face: string }[]
  /** The three first reads, as the site asks and words them, each drawn in four steps. */
  reads: { asks: string; word: string; level: number }[]
  /** The person shown with the brief: an AI-generated model, not a customer (see `IDEA_CAST`). */
  person: { face: string; who: string; said?: string }
}

/** The brief as a list shows it. Pure. */
export function ideaCard(idea: Idea): IdeaCard {
  const p = ideaPerson(idea)
  return {
    rank: idea.rank,
    buyer: idea.buyer,
    why: idea.trigger,
    risk: idea.risk,
    fields: idea.fields.map((id) => ({ id, name: fieldName(id), face: fieldFace(id) })),
    reads: ([['D', idea.d], ['V', idea.v], ['F', idea.f]] as const).map(([lens, n]) => ({ asks: IDEA_QUESTIONS_SHORT[lens], word: readWord(n), level: readLevel(n) })),
    person: { face: p.face, who: p.who, ...(p.said ? { said: p.said } : {}) },
  }
}

export interface IdeaOutcome {
  outcome: string
  unit?: string
  check?: string
  /** The brief the file was written from. */
  from: { id: string; name: string }
  /**
   * The brief as a list shows it, so a Stack's station can offer the briefs the way the site does: who pays, why
   * now, the risk, the fields a founder would come from, the three first reads and the person shown with it. For
   * choosing only. It is not part of the outcome, and a Stack leaves it out of the file it writes into a repo.
   */
  card: IdeaCard
  bar: {
    quality: Slot<{ atLeast: number; words?: string }>
    latency: Slot<{ words: string; atMostMs?: number }>
    cost: Slot<{ words: string; usd?: { low: number; high: number }; per?: string }>
  }
}

export { ideaOutcomeLine, ideaOutcomePath } from './idea-outcome-line'

export const NO_QUALITY = 'No page read for this brief states how often a person gets one right.'
export const NO_TIME = 'No page read for this brief states how long a person takes on one.'

/** What the outcome sentence says a finished unit is checked by, where it says so in those words. Pure. */
export function checkOf(outcome: string): string | undefined {
  const m = /[,;] (?:delivery is )?checked (?:by|against) ([^,;]+)\.$/.exec(outcome)
  return m ? m[1].trim() : undefined
}

const NOT_A_UNIT = ['day', 'week', 'month', 'year', 'season', 'per', 'plus', 'and', 'or', 'in', 'of', 'for']

/** A price stated as one amount, or one range, per unit: its dollars and its unit. Any other wording is null. Pure. */
export function priceOf(price: string): { low: number; high: number; per: string } | null {
  const m = /^\$([\d,]+(?:\.\d+)?)(?:-([\d,]+(?:\.\d+)?))? per ([a-z][a-z -]*)$/i.exec(price.trim())
  if (!m) return null
  const n = (s: string) => Number(s.replace(/,/g, ''))
  const low = n(m[1])
  const high = m[2] === undefined ? low : n(m[2])
  const per = m[3].trim()
  // A unit of the work is a word or two. A fee for a period (a month, a year) or a price with more to it is not one.
  const words = per.toLowerCase().split(' ')
  if (words.length > 2 || words.some((w) => NOT_A_UNIT.includes(w))) return null
  return low > 0 && high >= low ? { low, high, per } : null
}

/** The brief's outcome file. Pure. */
export function ideaOutcome(idea: Idea): IdeaOutcome {
  const priced = priceOf(idea.price)
  const pages = ideaPages(idea.slug).price?.sources ?? []
  const check = checkOf(idea.outcome)
  // What the price rests on: the pages read for it, or the brief's own word where it is not a seller's published price.
  const basis: Basis | null = idea.priceBasis
    ? { kind: 'judged', reason: idea.priceBasis }
    : pages.length
      ? { kind: 'sourced', sources: pages.map((s) => ({ title: `${s.title} (${s.publisher})`, where: s.url })), shows: 'What sellers of this outcome publish as their price today, on the pages read for the brief.' }
      : null
  return {
    outcome: idea.outcome,
    ...(priced ? { unit: priced.per } : {}),
    ...(check ? { check } : {}),
    from: { id: idea.slug, name: idea.name },
    card: ideaCard(idea),
    bar: {
      quality: { value: null, empty: NO_QUALITY },
      latency: { value: null, empty: NO_TIME },
      cost: basis
        ? { value: { words: idea.price, ...(priced ? { usd: { low: priced.low, high: priced.high }, per: priced.per } : {}) }, basis }
        : { value: null, empty: 'No page read for this brief states its price, so the brief’s own estimate is not carried here.' },
    },
  }
}
