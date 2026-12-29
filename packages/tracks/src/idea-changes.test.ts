import { describe, expect, it } from 'vitest'
import ideasData from './ideas.gen.json'
import { IDEA_CHANGES, ideaChanges, type IdeaChange, type IdeaChangeInput } from './idea-changes'

const base = (): IdeaChangeInput => ({
  parts: { evals: { status: 'live' }, schedule: { status: 'candidate' }, voice: { status: 'track' } },
  ideas: [
    { slug: 'a', price: '$100 a month', claims: { price: { status: 'judged' }, rivals: { status: 'sourced' } }, parts: ['evals', 'schedule'], scores: { D1: 4, V1: 3 } },
    { slug: 'b', price: '$5 a filing', parts: ['voice'], scores: { D1: 2 } },
  ],
})
const DAY = '2026-12-05'

describe('what changed on an idea brief', () => {
  it('finds nothing between a file and itself, so a publish run twice appends nothing', () => {
    expect(ideaChanges(base(), base(), DAY)).toEqual([])
    expect(ideaChanges(ideasData as IdeaChangeInput, ideasData as IdeaChangeInput, DAY)).toEqual([])
  })

  it('records the four kinds: a standing, the price, an answer, a part that became ready', () => {
    const after = base()
    after.ideas[0].claims!.price.status = 'sourced'
    after.ideas[0].price = '$150 a month'
    after.ideas[0].scores.D1 = 5
    after.parts.schedule.status = 'live'
    expect(ideaChanges(base(), after, DAY)).toEqual<IdeaChange[]>([
      { date: DAY, idea: 'a', kind: 'standing', ref: 'price', from: 'judged', to: 'sourced' },
      { date: DAY, idea: 'a', kind: 'price', from: '$100 a month', to: '$150 a month' },
      { date: DAY, idea: 'a', kind: 'answer', ref: 'D1', from: 4, to: 5 },
      { date: DAY, idea: 'a', kind: 'part', ref: 'schedule', from: 'candidate', to: 'live' },
    ])
  })

  it('records a part added to what a brief needs and a part taken off it, once each, with where the part stands', () => {
    const after = base()
    after.ideas[1].parts.push('schedule')
    const gone = after.ideas[0].parts.filter((p) => p !== 'evals')
    after.ideas[0].parts = ['evals']
    const got = ideaChanges(base(), after, DAY)
    expect(got.filter((c) => c.idea === 'b')).toEqual<IdeaChange[]>([{ date: DAY, idea: 'b', kind: 'needs', ref: 'schedule', from: 'not listed', to: 'candidate' }])
    expect(got.filter((c) => c.idea === 'a').map((c) => [c.kind, c.ref, c.to])).toEqual(gone.map((p) => ['needs', p, 'not listed']))
    expect(ideaChanges(after, after, DAY)).toEqual([])
  })

  it('does not count a new brief, a claim or line new to a brief, a part that moved short of ready, or one that stopped being ready', () => {
    const after = base()
    after.ideas.push({ slug: 'c', price: '$1', claims: { price: { status: 'sourced' } }, parts: ['evals'], scores: { D1: 5 } })
    after.ideas[1].claims = { price: { status: 'sourced' } }
    after.ideas[1].scores.V1 = 4
    after.parts.voice.status = 'built'
    after.parts.evals.status = 'built'
    expect(ideaChanges(base(), after, DAY)).toEqual([])
  })

  it('does not count a part that became ready on a brief that does not need it', () => {
    const after = base()
    after.parts.voice.status = 'live'
    expect(ideaChanges(base(), after, DAY).map((c) => c.idea)).toEqual(['b'])
  })
})

describe('the record on file', () => {
  const ideas = new Map((ideasData as unknown as IdeaChangeInput).ideas.map((i) => [i.slug, i]))
  const parts = (ideasData as unknown as IdeaChangeInput).parts

  it('names only live briefs, in date order, each entry a real move', () => {
    const dates = IDEA_CHANGES.map((c) => c.date)
    expect(dates).toEqual([...dates].sort())
    for (const c of IDEA_CHANGES) {
      expect(c.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(ideas.has(c.idea), c.idea).toBe(true)
      expect(c.from).not.toEqual(c.to)
      expect(c.kind === 'price' ? c.ref === undefined : typeof c.ref === 'string').toBe(true)
    }
  })

  it('ends where the briefs stand: the latest entry for a claim, a price, a line or a part is what the brief shows', () => {
    const latest = new Map<string, IdeaChange>()
    for (const c of IDEA_CHANGES) latest.set(`${c.idea}|${c.kind}|${c.ref ?? ''}`, c)
    for (const c of latest.values()) {
      const i = ideas.get(c.idea)!
      const now = c.kind === 'standing' ? i.claims?.[c.ref!]?.status : c.kind === 'price' ? i.price : c.kind === 'answer' ? i.scores[c.ref!] : parts[c.ref!]?.status
      // A part that became ready and later stopped being ready is not recorded, so a part entry is only checked while it holds.
      if (c.kind === 'part' && now !== 'live') continue
      // A part taken off a brief is on its list no longer; a part added is on it.
      if (c.kind === 'needs') expect(i.parts.includes(c.ref!), `${c.idea} needs ${c.ref}`).toBe(c.to !== 'not listed')
      if (c.kind === 'needs' && c.to === 'not listed') continue
      expect(now, `${c.idea} ${c.kind} ${c.ref ?? ''}`).toEqual(c.to)
    }
  })
})
