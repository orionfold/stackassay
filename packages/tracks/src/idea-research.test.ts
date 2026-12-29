import { describe, expect, it } from 'vitest'
import { IDEA_CHANGES } from './idea-changes'
import { ideaResearch } from './idea-research-build'
import gen from './idea-research.gen.json'
import { IDEA_SOURCES } from './idea-sources'
import { CLAIM_NAMES, CLAIM_TALLY, claimsSourced, IDEA_RESEARCH, IDEAS, ideaResearchFor } from './ideas'

describe('how much reading stands behind the briefs', () => {
  it('is current with the sources and the changes on file (pnpm --filter @stackassay/tracks sync:idea-research)', () => {
    expect(gen).toEqual(ideaResearch(IDEAS.map((i) => i.slug), IDEA_SOURCES, IDEA_CHANGES))
  })

  it('counts a page once, and only pages a brief lists', () => {
    const page = (url: string) => ({ publisher: 'p', title: 't', url })
    const r = ideaResearch(['a', 'b'], { a: { price: { sources: [page('1'), page('2')] }, rivals: { sources: [page('2')] } }, b: { price: { sources: [page('2'), page('3')] } }, gone: { price: { sources: [page('9')] } } }, [
      { date: '2026-12-04', idea: 'a', kind: 'answer', ref: 'D1', from: 4, to: 5 },
      { date: '2026-12-05', idea: 'a', kind: 'price', from: 'x', to: 'y' },
      { date: '2026-12-05', idea: 'gone', kind: 'price', from: 'x', to: 'y' },
    ])
    expect(r).toEqual({ pages: 3, changed: { briefs: 1, answers: 1 }, briefs: { a: { pages: 2, changed: '2026-12-05' }, b: { pages: 2 } } })
  })

  it('adds up: every claim is sourced, judged or open on every brief, and the sum is the briefs’ own counts', () => {
    for (const t of CLAIM_TALLY) expect(t.sourced + t.judged + t.open).toBe(IDEA_RESEARCH.briefs)
    expect(CLAIM_TALLY.reduce((n, t) => n + t.sourced, 0)).toBe(IDEA_RESEARCH.sourced)
    expect(IDEA_RESEARCH.claims).toBe(IDEA_RESEARCH.briefs * CLAIM_NAMES.length)
    expect(IDEAS.reduce((n, i) => n + claimsSourced(i), 0)).toBe(IDEA_RESEARCH.sourced)
  })

  it('never says a brief lists more pages than its claims and its gates do', () => {
    for (const i of IDEAS) {
      const listed = Object.values(i.claims ?? {}).reduce((n, c) => n + c.listed, 0)
      const gated = (IDEA_SOURCES[i.slug]?.gates ?? []).reduce((n, g) => n + g.sources.length, 0)
      expect(ideaResearchFor(i.slug).pages).toBeLessThanOrEqual(listed + gated)
      if (claimsSourced(i)) expect(listed).toBeGreaterThan(0)
    }
  })
})
