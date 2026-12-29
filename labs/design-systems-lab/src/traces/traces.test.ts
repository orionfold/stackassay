/** Recorded traces stay consistent with the real libraries that score them. */
import { describe, expect, it } from 'vitest'
import { catalog } from '../catalog/catalog'
import { SCREENS } from '../catalog/specs'
import { BRAND_BRIEFS } from '../lib/brands'
import { extractCode, scoreComponents, scoreTokens, type Manifest } from '../lib/score'
import { slopScore } from '../lib/slop'
import manifest from '../primer/manifest.json'
import { A11Y, CONTEXT, SLOP, TOKENS } from './index'

describe('Experiment 1 traces', () => {
  it('re-score to the saved scores with the current scorer', () => {
    expect(CONTEXT.runs.length).toBeGreaterThan(0)
    for (const r of CONTEXT.runs) {
      const code = extractCode(r.text)
      expect(scoreComponents(code.tsx, manifest as Manifest), `${r.brief}/${r.arm}/${r.run}`).toEqual(r.components)
      expect(scoreTokens(code, manifest as Manifest).values, `${r.brief}/${r.arm}/${r.run}`).toEqual(r.tokens.values)
    }
  })
})

describe('catalog specs', () => {
  it('reference screens validate against the catalog', () => {
    for (const s of SCREENS) expect(catalog.validate(s.spec).success, s.id).toBe(true)
  })
  it('every recorded model spec validates with json-render’s own validator', () => {
    const specs = A11Y.runs.filter((r) => r.arm === 'catalog' && r.spec)
    expect(specs.length).toBeGreaterThan(0)
    for (const r of specs) expect(catalog.validate(r.spec).success, `${r.brief}/${r.model}/${r.run}`).toBe(true)
  })
})

describe('Experiment 4 trace', () => {
  it('has both tools reading every fixture token', () => {
    expect(TOKENS).not.toBeNull()
    for (const c of TOKENS!.conformance) {
      expect(c.terrazzo, c.id).not.toBeNull()
      expect(c.styleDictionary, c.id).not.toBeNull()
    }
  })
})

describe('Experiment 5 traces', () => {
  it('re-score to the saved scores', () => {
    for (const r of SLOP.runs) expect(slopScore(r.html, BRAND_BRIEFS.find((b) => b.id === r.brief)!), `${r.brief}/${r.arm}/${r.model}/${r.run}`).toEqual(r.score)
  })
})

describe('Experiment 6 (tell audit)', () => {
  it('scores every recorded Experiment 5 page, banned arm included', async () => {
    const { TELLS_GENERATED } = await import('./index')
    const key = (r: { brief: string; arm: string; model: string; run: number }) => `${r.brief}|${r.arm}|${r.model}|${r.run}`
    const scored = new Set(TELLS_GENERATED.runs.map(key))
    for (const r of SLOP.runs.filter((x) => !x.error && x.html)) expect(scored.has(key(r)), key(r)).toBe(true)
    expect(TELLS_GENERATED.runs.some((r) => r.arm === 'banned')).toBe(true)
  })
  it('has the site audit from before the restyle', async () => {
    const { TELLS_BEFORE } = await import('./index')
    expect(TELLS_BEFORE.pages.length).toBeGreaterThanOrEqual(9)
    for (const p of TELLS_BEFORE.pages) expect(p.tier, p.path).toBe('high')
  })
})
