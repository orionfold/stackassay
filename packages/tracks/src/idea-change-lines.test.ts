import { describe, expect, it } from 'vitest'
import { changeCount, changeLine, servedChange, unseenChanges, unseenLines, type ServedChange } from './idea-change-lines'
import type { IdeaChange } from './idea-changes'
import { CLAIM_WORD, IDEA_PARTS, IDEA_RUBRIC, IDEAS } from './ideas'

const A = IDEAS[0].slug
const B = IDEAS[1].slug
const part = Object.keys(IDEA_PARTS)[0]
const line = IDEA_RUBRIC[0]
const at = (iso: string) => Date.parse(iso)

const RAW: IdeaChange[] = [
  { date: '2026-12-05', idea: A, kind: 'standing', ref: 'price', from: 'judged', to: 'sourced' },
  { date: '2026-12-05', idea: A, kind: 'price', from: '$100 a month', to: '$150 a month' },
  { date: '2026-12-05', idea: B, kind: 'answer', ref: line.id, from: 4, to: 5 },
  { date: '2026-12-09', idea: A, kind: 'part', ref: part, from: 'built', to: 'live' },
]

const RECORD = RAW.map((c) => servedChange(c)!)

describe('what changed on a brief since its reader looked', () => {
  it('shows a reader who never opened the brief again every change from the day before they last acted on it', () => {
    expect(unseenChanges(RECORD, A, { at: at('2026-12-04T10:00:00Z') })).toHaveLength(3)
    // An entry holds a day, so a change dated the day they acted, or the day before, is shown sooner than missed.
    expect(unseenChanges(RECORD, A, { at: at('2026-12-06T02:00:00Z') })).toHaveLength(3)
    expect(unseenChanges(RECORD, A, { at: at('2026-12-07T10:00:00Z') }).map((c) => c.kind)).toEqual(['part'])
    expect(unseenChanges(RECORD, A, { at: at('2026-12-11T10:00:00Z') })).toEqual([])
    expect(unseenChanges(RECORD, 'no-such-brief', { at: 0 })).toEqual([])
  })

  it('clears once the brief is opened, and shows only what came after', () => {
    expect(changeCount(RECORD, A)).toBe(3)
    expect(changeCount(RECORD, B)).toBe(1)
    const looked = at('2026-12-01T10:00:00Z')
    expect(unseenChanges(RECORD, A, { at: looked, seen: 2 }).map((c) => c.kind)).toEqual(['part'])
    expect(unseenChanges(RECORD, A, { at: looked, seen: 3 })).toEqual([])
    expect(unseenChanges(RECORD, B, { at: looked, seen: 1 })).toEqual([])
  })

  it('nets a thing that moved and moved back to nothing, and reads one that moved twice from its start to where it stands', () => {
    const back: ServedChange[] = [...RECORD, servedChange({ date: '2026-12-10', idea: A, kind: 'standing', ref: 'price', from: 'sourced', to: 'judged' })!]
    expect(unseenChanges(back, A, { at: 0 }).map((c) => c.kind)).toEqual(['price', 'part'])
    const twice: ServedChange[] = [...RECORD, servedChange({ date: '2026-12-10', idea: A, kind: 'price', from: '$150 a month', to: '$200 a month' })!]
    const moved = unseenChanges(twice, A, { at: 0 }).find((c) => c.kind === 'price')!
    expect(moved).toMatchObject({ from: '$100 a month', to: '$200 a month', date: '2026-12-10' })
    expect(changeLine(moved)).toBe('The price now reads $200 a month. It was $100 a month.')
    // The record itself is never rewritten.
    expect(twice[1]).toMatchObject({ from: '$100 a month', to: '$150 a month' })
  })

  it('words each kind in the brief’s own words, and never says an idea got better or worse', () => {
    expect(changeLine(RECORD[0])).toBe(`Price now stands at “${CLAIM_WORD.sourced}”. It was “${CLAIM_WORD.judged}”.`)
    expect(changeLine(RECORD[1])).toBe('The price now reads $150 a month. It was $100 a month.')
    expect(changeLine(RECORD[2])).toBe(`Our answer on “${line.name}” moved from Mostly to Yes.`)
    expect(changeLine(RECORD[3])).toBe(`A part this idea needs is ready today, “${IDEA_PARTS[part].name}”.`)
    const added = servedChange({ date: '2026-12-05', idea: A, kind: 'needs', ref: part, from: 'not listed', to: 'candidate' })!
    expect(changeLine(added)).toBe(`We added “${IDEA_PARTS[part].name}” to the parts this idea needs. It stands at “${IDEA_PARTS[part].word}”.`)
    expect(changeLine(added)).not.toMatch(/better|worse|stronger|weaker|improved/i)
    const off = servedChange({ date: '2026-12-05', idea: A, kind: 'needs', ref: part, from: 'candidate', to: 'not listed' })!
    expect(changeLine(off)).toBe(`We took “${IDEA_PARTS[part].name}” off the parts this idea needs. It stood at “${IDEA_PARTS[part].word}”.`)
    expect(servedChange({ date: '2026-12-05', idea: A, kind: 'needs', ref: 'no-such-part', from: 'not listed', to: 'live' })).toBeNull()
    for (const c of RECORD) expect(changeLine(c)).not.toMatch(/better|worse|stronger|weaker|improved/i)
  })

  it('serves each entry with the brief’s name and its words, and has none for an entry it does not know', () => {
    expect(RECORD[0]).toEqual({ ...RAW[0], name: IDEAS[0].name, words: { what: 'Price', from: CLAIM_WORD.judged, to: CLAIM_WORD.sourced } })
    expect(RECORD[1].words).toEqual({ from: '$100 a month', to: '$150 a month' })
    expect(RECORD[2].words).toEqual({ what: line.name, from: 'Mostly', to: 'Yes' })
    expect(RECORD[3].words).toEqual({ what: IDEA_PARTS[part].name, from: 'built', to: IDEA_PARTS[part].word })
    expect(servedChange({ date: '2026-12-05', idea: 'no-such-brief', kind: 'price', from: '$1', to: '$2' })).toBeNull()
    expect(servedChange({ date: '2026-12-05', idea: A, kind: 'standing', ref: 'no-such-claim', from: 'judged', to: 'sourced' })).toBeNull()
    expect(servedChange({ date: '2026-12-05', idea: A, kind: 'answer', ref: 'Z99', from: 1, to: 2 })).toBeNull()
    expect(servedChange({ date: '2026-12-05', idea: A, kind: 'part', ref: 'no-such-part', from: 'built', to: 'live' })).toBeNull()
    expect(unseenLines(RECORD, B, { at: 0 })).toEqual([changeLine(RECORD[2])])
  })
})
