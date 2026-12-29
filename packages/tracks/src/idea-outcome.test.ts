import { describe, expect, it } from 'vitest'
import { checkOf, ideaOutcome, NO_QUALITY, NO_TIME, priceOf } from './idea-outcome'
import { ideaOutcomePriced } from './idea-outcome-line'
import { ideaPages } from './idea-sources'
import { IDEAS } from './ideas'

const BRIEFS = IDEAS.filter((i) => i.claims)

describe('a brief as an outcome file', () => {
  it('reads a price as a figure only when it is one amount per unit of the work', () => {
    expect(priceOf('$40-150 per title')).toEqual({ low: 40, high: 150, per: 'title' })
    expect(priceOf('$2,000-6,000 per assessment')).toEqual({ low: 2000, high: 6000, per: 'assessment' })
    expect(priceOf('$199 per state licence')).toEqual({ low: 199, high: 199, per: 'state licence' })
    for (const other of ['20-25% of recovered amounts', '$500-2,500 per month', '$500-1,500 per licence, $150-300 per renewal', 'under $100-250 per permit, which is what a sign shop bills its own customer', '$559 a year for one pharmacy', '$10 per employee per year', '$75-150 per dispute plus 10-15% of the award above the first payment'])
      expect(priceOf(other), other).toBeNull()
  })

  it('takes the check from the outcome sentence only where the sentence names one', () => {
    expect(checkOf('The offer filed in the federal portal; checked by the award.')).toBe('the award')
    expect(checkOf('Each title remediated, checked by an automated checker report with zero errors.')).toBe('an automated checker report with zero errors')
    expect(checkOf('Closed books for each missed year, ready for a preparer to file.')).toBeUndefined()
  })

  it('writes every researched brief from its own data and nothing else', () => {
    expect(BRIEFS.length).toBeGreaterThan(0)
    for (const i of BRIEFS) {
      const o = ideaOutcome(i)
      expect(o.outcome, i.slug).toBe(i.outcome)
      expect(o.from, i.slug).toEqual({ id: i.slug, name: i.name })
      // The card is the brief's own listing: its buyer, its fields by name, three reads in four steps, and a person.
      expect([o.card.buyer, o.card.why, o.card.risk, o.card.rank], i.slug).toEqual([i.buyer, i.trigger, i.risk, i.rank])
      expect(o.card.fields.map((f) => f.id), i.slug).toEqual(i.fields)
      expect(o.card.reads.length, i.slug).toBe(3)
      for (const r of o.card.reads) expect(r.level >= 1 && r.level <= 4 && Boolean(r.word) && Boolean(r.asks), i.slug).toBe(true)
      expect(o.card.person.face && o.card.person.who, i.slug).toBeTruthy()
      if (o.check) expect(i.outcome, i.slug).toContain(o.check)
      // Quality and time have no page behind them, so they are empty and say why.
      expect(o.bar.quality, i.slug).toEqual({ value: null, empty: NO_QUALITY })
      expect(o.bar.latency, i.slug).toEqual({ value: null, empty: NO_TIME })
      const cost = o.bar.cost
      // The page's line says the file carries a price exactly when it does.
      expect(ideaOutcomePriced(i), i.slug).toBe(cost.value !== null)
      if (cost.value === null) {
        expect(cost.empty?.trim(), i.slug).toBeTruthy()
        continue
      }
      // The price is the brief's own words, and what it rests on is the pages read for it or the brief's own reason.
      expect(cost.value.words, i.slug).toBe(i.price)
      if (cost.basis!.kind === 'sourced') expect(cost.basis!.sources.map((s) => s.where), i.slug).toEqual(ideaPages(i.slug).price!.sources.map((s) => s.url))
      else expect(cost.basis!.reason, i.slug).toBe(i.priceBasis)
      if (cost.value.usd) {
        expect(o.unit, i.slug).toBe(cost.value.per)
        expect(i.price, i.slug).toContain(`per ${o.unit}`)
      } else expect(o.unit, i.slug).toBeUndefined()
    }
  })
})
