import { emptyRead, markSeen, setAnswer, setTeam, toggleField, toggleHave, toggleShortlist } from '@stackassay/lab-kit'
import { bringsFromReadFile } from '@stackassay/pages'
import { IDEAS, servedChange } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'
import { ACCOUNT_IDEAS_COPY as C, bringParts, bringSentence, changedLines, ideasCardAction, readExport, savedIdeas } from './AccountIdeas'
import { accountView, READ_DELETED, SESSION_ENDED } from './AccountPage'

describe('Your ideas on the account (ADR 0042)', () => {
  const b = IDEAS[0]
  const read = { ...toggleHave(setTeam(toggleField(toggleShortlist(setAnswer(emptyRead(), b.slug, 'D1', 4, Date.parse('2026-12-04T10:00:00Z')), b.slug, Date.parse('2026-12-04T10:05:00Z')), b.fields[0]), 'solo'), 'done', [b.fields[0]]), nudged: true }

  it('says what the reader brings in their own facts', () => {
    expect(bringParts(read.me)).toEqual([expect.any(String), C.solo, expect.stringMatching(new RegExp(`^${C.done} in `))])
    expect(bringParts(emptyRead().me)).toEqual([])
    expect(bringSentence({ fields: [], done: ['tax'] })).toBe(`${C.done[0].toUpperCase()}${C.done.slice(1)} in tax.`)
    expect(bringSentence(emptyRead().me)).toBeNull()
  })

  it('exports the saved read as a file a person can read, with each brief named and nothing else of the browser’s', () => {
    const file = JSON.parse(readExport('reader@acme.test', read, new Date('2026-12-04T12:00:00Z'))) as Record<string, unknown>
    expect(file).toMatchObject({
      account: 'reader@acme.test',
      exported: '2026-12-04T12:00:00.000Z',
      whatYouBring: { fields: [b.fields[0]], team: 'solo', done: [b.fields[0]] },
      ideas: [{ idea: b.slug, name: b.name, shortlist: true, answers: { D1: 4 }, lastChanged: '2026-12-04T10:05:00.000Z' }],
    })
    expect(JSON.stringify(file)).not.toContain('nudged')
  })

  it('downloads a file Assay Platform can start from: what the reader brings and each brief, and not their address', () => {
    const got = bringsFromReadFile(JSON.parse(readExport('reader@acme.test', read, new Date('2026-12-04T12:00:00Z'))))
    expect(got).toEqual({ brings: { fields: [b.fields[0]], team: 'solo', done: [b.fields[0]], ideas: { [b.slug]: { answers: { D1: 4 }, shortlist: true } } } })
    expect(JSON.stringify(got)).not.toContain('acme')
    expect(bringsFromReadFile({ business: {} })).toEqual({ problem: expect.stringContaining('not a read downloaded') })
    expect(bringsFromReadFile(JSON.parse(readExport('reader@acme.test', emptyRead(), new Date(0))))).toEqual({ problem: expect.stringContaining('empty') })
    // A hand edit is dropped, never guessed at.
    expect(bringsFromReadFile({ whatYouBring: { fields: ['tax', 'Not A Field!', 7], team: 'army' }, ideas: [{ idea: 'ok-slug', answers: { D1: 2, V1: 5, nope: 5 }, depth: 'maybe' }, { idea: '../etc' }] })).toEqual({ brings: { fields: ['tax'], ideas: { 'ok-slug': { answers: { V1: 5 } } } } })
  })

  it('never promises an outcome, and says plainly what deleting does', () => {
    expect(C.removeSure).toContain('cannot be brought back')
    expect(READ_DELETED).toContain('signed out')
    expect(SESSION_ENDED).toContain('7 days')
    for (const line of Object.values(C)) if (typeof line === 'string') expect(line).not.toMatch(/will (work|succeed)|guarantee/i)
  })

  it('lists the saved briefs newest first on the overview card, and names the one step in', () => {
    const two = setAnswer(read, IDEAS[1].slug, 'D1', 5, Date.parse('2026-12-04T11:00:00Z'))
    expect(savedIdeas(two).map(({ b }) => b.slug)).toEqual([IDEAS[1].slug, b.slug])
    expect(savedIdeas({ ...read, ideas: { 'no-such-brief': read.ideas[b.slug] } })).toEqual([])
    expect(ideasCardAction(two)).toBe(C.cardAll(2))
    expect(ideasCardAction(emptyRead())).toBe(C.cardOpen)
    expect(C.cardCount(1, 0)).toBe('One idea with your own read.')
    expect(C.cardCount(3, 2)).toBe('3 ideas with your own read, 2 on your shortlist.')
  })

  it('says what changed on a saved brief since its reader looked, until they open it', () => {
    const record = [servedChange({ date: '2026-12-05', idea: b.slug, kind: 'price', from: '$100 a month', to: '$150 a month' })!]
    const mine = read.ideas[b.slug]
    expect(changedLines(null, b.slug, mine)).toEqual([])
    expect(changedLines(record, b.slug, mine)).toEqual(['The price now reads $150 a month. It was $100 a month.'])
    expect(changedLines(record, b.slug, markSeen(read, b.slug, 1).ideas[b.slug])).toEqual([])
    expect(changedLines(record, IDEAS[1].slug, mine)).toEqual([])
    expect(C.changedCount(1)).toBe('One change since you looked')
    expect(C.changedCount(3)).toBe('3 changes since you looked')
  })
})

describe('The account’s views', () => {
  it('opens on the overview, or on a named view from the address', () => {
    expect(accountView('')).toBe('overview')
    expect(accountView('#ideas')).toBe('ideas')
    expect(accountView('', 'ideas')).toBe('ideas')
    expect(accountView('#overview', 'ideas')).toBe('overview')
  })

  it('falls back to the overview for a view that is not there, the old Stacks and Billing views included', () => {
    expect(accountView('#stacks')).toBe('overview')
    expect(accountView('#billing')).toBe('overview')
    expect(accountView('#nothing')).toBe('overview')
  })
})
