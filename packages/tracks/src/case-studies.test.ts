import { KIND } from '@stackassay/scenes'
import { describe, expect, it } from 'vitest'
import { CASE_STUDIES } from './case-studies'
import { STACKS } from './stacks'

describe('case studies', () => {
  it('gives every Stack on sale at least three', () => {
    for (const s of STACKS.filter((x) => x.status === 'available')) expect(CASE_STUDIES.filter((c) => c.stack === s.id).length, s.id).toBeGreaterThanOrEqual(3)
  })
  it('belong to a real Stack, with unique ids and one company per Stack page', () => {
    const ids = CASE_STUDIES.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const c of CASE_STUDIES) expect(STACKS.some((s) => s.id === c.stack), c.id).toBe(true)
    const companies = CASE_STUDIES.map((c) => c.company)
    expect(new Set(companies).size, 'each company appears once across the Stacks page').toBe(companies.length)
  })
  it('link a dated https source and keep quotes under 15 words', () => {
    for (const c of CASE_STUDIES) {
      expect(c.source.url, c.id).toMatch(/^https:\/\//)
      expect(c.source.date, c.id).toMatch(/^\d{4}(-\d{2}(-\d{2})?)?$/)
      if (c.quote) expect(c.quote.split(/\s+/).length, c.id).toBeLessThan(15)
    }
  })
  it('draw their snapshot from the lab’s glyph kinds, three or four parts with short labels', () => {
    for (const c of CASE_STUDIES) {
      expect(c.parts.length, c.id).toBeGreaterThanOrEqual(3)
      expect(c.parts.length, c.id).toBeLessThanOrEqual(4)
      for (const p of c.parts) {
        expect(Object.keys(KIND), `${c.id}: ${p.kind}`).toContain(p.kind)
        expect(p.label.length, `${c.id}: ${p.label}`).toBeLessThanOrEqual(16)
      }
    }
  })
  it('never mention Stack Assay customers or our own spend', () => {
    for (const c of CASE_STUDIES) expect(`${c.headline} ${c.did} ${c.result} ${c.inStack}`, c.id).not.toMatch(/our customer|Stack Assay customer|we spent|budget/i)
  })
})
