import { fieldName, type DepthKind, type Idea } from './ideas'

/**
 * Match (2026-12-06): which idea fits what a reader brings. A sort of the briefs by facts, with the reason on every
 * row and no score. The reader says once what they hold; each brief records what its work asks for; this sets one
 * against the other. It is a pure function of the published briefs and the reader's own answers, with no model call,
 * so the same answers give the same list every time, and an agent reading `/data/ideas.json` can apply `MATCH_RULE`
 * to a person's facts as the page does.
 *
 * It says a brief was written for the reader's field and what its rules ask for. It does not say the reader will win
 * customers, and a brief outside their field is not closed to them.
 */

/** What a reader said they bring, as Match reads it: the saved read holds exactly this (lab-kit reader.ts). */
export interface MatchBrings {
  fields: string[]
  /** Per brief, on a brief whose rules ask for a licence or a registration. */
  depth?: Record<string, 'hold' | 'team' | 'notyet' | undefined>
  /** Per brief, on a brief whose result the buyer or a named professional signs. */
  signer?: Record<string, 'am' | 'with' | 'neither' | undefined>
}

/** The four groups, in the order the list shows them. */
export type MatchGroup = 'fits' | 'get' | 'unread' | 'outside'
export const MATCH_GROUPS: MatchGroup[] = ['fits', 'get', 'unread', 'outside']

export interface IdeaMatch {
  group: MatchGroup
  /** The facts behind the group, in a line. */
  reason: string
  /** In the `get` group, what the reader would still have to get. */
  get?: 'licence' | 'registration' | 'signer'
}

/** The rule as data: each group, and what puts a brief in it. Published beside the briefs. */
export const MATCH_RULE: { group: MatchGroup; name: string; when: string }[] = [
  { group: 'fits', name: 'Your field, nothing more to hold', when: 'The brief is written for a field you named, and the rules we read ask for no licence, registration or signer beyond what you said you have.' },
  { group: 'get', name: 'Your field, something more it asks', when: 'The brief is written for a field you named, and the rules we read ask for a licence, a registration or a signature you have not said you can supply.' },
  { group: 'unread', name: 'Your field, standing not read yet', when: 'The brief is written for a field you named, and we have not read a rule for the licence or standing its work needs.' },
  { group: 'outside', name: 'Outside your field', when: 'The brief is written for a field you did not name. It is not closed to you.' },
]

const WHERE = 'Check what it takes where you are.'
export const MATCH_COPY = {
  press: 'What fits you',
  note: 'What fits you puts the briefs for your field first and says what each one still asks of you. It sorts by facts and gives no score.',
  pressTitle: 'Put the briefs for your field first, with what each one still asks of you',
  none: 'The rules we read ask for no licence or credential.',
  condition: 'No licence is asked. A rule sets a condition on how the work is done or paid.',
  hold: 'You hold the standing this work needs.',
  team: 'Someone on your team holds the standing this work needs.',
  am: 'You can sign the result yourself.',
  with: 'You work with someone who can sign the result.',
  licence: `The rules we read ask for a licence or a stated qualification. ${WHERE}`,
  registration: `The rules we read ask for a registration, a bond or an enrolment. ${WHERE}`,
  signer: 'The buyer or a named professional has to sign the result.',
  unread: 'We have not read what licence or standing this work needs yet.',
  outside: (fields: string[]) => `Written for someone from ${list(fields.map((f) => fieldName(f).toLowerCase()))}.`,
  yours: 'Your field.',
}
const list = (xs: string[]): string => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`)

const depthKind = (i: Idea): DepthKind | undefined => (i.claims?.depth.status === 'sourced' ? i.claims.depth.kind : undefined)

/** One brief against what the reader brings. Pure. */
export function matchIdea(i: Idea, me: MatchBrings): IdeaMatch {
  const C = MATCH_COPY
  if (!i.fields.some((f) => me.fields.includes(f))) return { group: 'outside', reason: C.outside(i.fields) }
  const yours = (line: string) => `${C.yours} ${line}`
  const kind = depthKind(i)
  if (!kind) return { group: 'unread', reason: yours(C.unread) }
  if (kind === 'none') return { group: 'fits', reason: yours(C.none) }
  if (kind === 'condition') return { group: 'fits', reason: yours(C.condition) }
  if (kind === 'signer') {
    const s = me.signer?.[i.slug]
    return s === 'am' || s === 'with' ? { group: 'fits', reason: yours(C[s]) } : { group: 'get', get: 'signer', reason: yours(C.signer) }
  }
  const d = me.depth?.[i.slug]
  return d === 'hold' || d === 'team' ? { group: 'fits', reason: yours(C[d]) } : { group: 'get', get: kind, reason: yours(C[kind]) }
}

/** The briefs in the four groups. Inside a group the order they came in stands, which is the lab's rank. Pure. */
export function matchIdeas(ideas: Idea[], me: MatchBrings): { idea: Idea; match: IdeaMatch }[] {
  const rows = ideas.map((idea) => ({ idea, match: matchIdea(idea, me) }))
  return MATCH_GROUPS.flatMap((g) => rows.filter((r) => r.match.group === g))
}

/** What a saved read holds, as Match reads it. Structural, so the research data does not depend on the reader's store. */
export function matchBrings(read: { me: { fields: string[] }; ideas: Record<string, { depth?: 'hold' | 'team' | 'notyet'; signer?: 'am' | 'with' | 'neither' }> }): MatchBrings {
  const pick = <K extends 'depth' | 'signer'>(k: K) => Object.fromEntries(Object.entries(read.ideas).flatMap(([slug, i]) => (i[k] ? [[slug, i[k]]] : [])))
  return { fields: read.me.fields, depth: pick('depth') as MatchBrings['depth'], signer: pick('signer') as MatchBrings['signer'] }
}

/** How a field's briefs fall into the groups for a reader who named only that field and answered nothing else. */
export function matchTally(ideas: Idea[], field: string): Record<MatchGroup, number> {
  const out: Record<MatchGroup, number> = { fits: 0, get: 0, unread: 0, outside: 0 }
  for (const i of ideas) out[matchIdea(i, { fields: [field] }).group]++
  return out
}
