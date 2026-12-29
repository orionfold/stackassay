import { describe, expect, it } from 'vitest'
import { IDEAS, IDEA_FIELDS, type DepthKind, type Idea } from './ideas'
import { MATCH_GROUPS, MATCH_RULE, matchBrings, matchIdea, matchIdeas, matchTally } from './idea-match'

const brief = (kind: DepthKind | undefined, fields = ['tax']): Idea =>
  ({ ...IDEAS[0], slug: `a-${kind ?? 'unread'}`, fields, claims: { ...IDEAS[0].claims!, depth: kind ? { status: 'sourced', read: 1, listed: 1, kind } : { status: 'judged', read: 0, listed: 0 } } }) as Idea

describe('Match: which idea fits what a reader brings', () => {
  it('puts a brief outside the reader’s fields last and names the fields it was written for', () => {
    const m = matchIdea(brief('none', ['tax', 'legal-paralegal']), { fields: ['design-ux'] })
    expect(m.group).toBe('outside')
    expect(m.reason).toBe('Written for someone from tax or legal.')
  })

  it('reads the standing the rules ask for against what the reader said they hold', () => {
    const me = { fields: ['tax'] }
    expect(matchIdea(brief('none'), me).group).toBe('fits')
    expect(matchIdea(brief('condition'), me).group).toBe('fits')
    expect(matchIdea(brief(undefined), me).group).toBe('unread')
    expect(matchIdea(brief('licence'), me)).toMatchObject({ group: 'get', get: 'licence' })
    expect(matchIdea(brief('registration'), me)).toMatchObject({ group: 'get', get: 'registration' })
    expect(matchIdea(brief('signer'), me)).toMatchObject({ group: 'get', get: 'signer' })
    expect(matchIdea(brief('licence'), { ...me, depth: { 'a-licence': 'hold' } }).group).toBe('fits')
    expect(matchIdea(brief('registration'), { ...me, depth: { 'a-registration': 'team' } }).group).toBe('fits')
    expect(matchIdea(brief('licence'), { ...me, depth: { 'a-licence': 'notyet' } }).group).toBe('get')
    expect(matchIdea(brief('signer'), { ...me, signer: { 'a-signer': 'with' } }).group).toBe('fits')
    expect(matchIdea(brief('signer'), { ...me, signer: { 'a-signer': 'neither' } }).group).toBe('get')
  })

  it('an answer on one brief says nothing about another', () => {
    const me = { fields: ['tax'], depth: { other: 'hold' as const }, signer: { other: 'am' as const } }
    expect(matchIdea(brief('licence'), me).group).toBe('get')
    expect(matchIdea(brief('signer'), me).group).toBe('get')
  })

  it('gives every brief a group and a reason, never a number', () => {
    for (const f of IDEA_FIELDS) {
      const rows = matchIdeas(IDEAS, { fields: [f] })
      expect(rows).toHaveLength(IDEAS.length)
      for (const r of rows) {
        expect(MATCH_GROUPS).toContain(r.match.group)
        expect(r.match.reason).not.toMatch(/\d/)
        expect(r.match.reason.length).toBeGreaterThan(10)
      }
    }
  })

  it('keeps the groups in order and the lab’s rank inside a group', () => {
    const rows = matchIdeas(IDEAS, { fields: ['legal-paralegal'] })
    const at = rows.map((r) => MATCH_GROUPS.indexOf(r.match.group))
    expect(at).toEqual([...at].sort((a, b) => a - b))
    for (const g of MATCH_GROUPS) {
      const ranks = rows.filter((r) => r.match.group === g).map((r) => IDEAS.indexOf(r.idea))
      expect(ranks).toEqual([...ranks].sort((a, b) => a - b))
    }
  })

  it('the same answers give the same list', () => {
    const me = { fields: ['compliance-risk', 'tax'] }
    expect(matchIdeas(IDEAS, me)).toEqual(matchIdeas(IDEAS, me))
  })

  it('names a rule for every group, as the data publishes it', () => {
    expect(MATCH_RULE.map((r) => r.group)).toEqual(MATCH_GROUPS)
  })

  it('reads what Match needs from a saved read', () => {
    const me = matchBrings({ me: { fields: ['tax'] }, ideas: { a: { depth: 'hold' }, b: { signer: 'am' }, c: {} } })
    expect(me).toEqual({ fields: ['tax'], depth: { a: 'hold' }, signer: { b: 'am' } })
  })

  it('splits a field with many briefs across more than one group', () => {
    const legal = matchTally(IDEAS, 'legal-paralegal')
    expect(legal.fits + legal.get + legal.unread).toBe(IDEAS.filter((i) => i.fields.includes('legal-paralegal')).length)
    expect(legal.fits).toBeGreaterThan(0)
    expect(legal.get).toBeGreaterThan(0)
  })
})
