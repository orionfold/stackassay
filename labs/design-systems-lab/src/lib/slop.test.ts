import { describe, expect, it } from 'vitest'
import { BRAND_BRIEFS } from './brands'
import { cssOf, slopScore } from './slop'

const brand = BRAND_BRIEFS[0]

describe('slopScore', () => {
  it('flags the default AI look', () => {
    const html = `<style>:root{--brand:#7c3aed} body{font-family:Inter, sans-serif} .hero{background:linear-gradient(135deg,var(--brand),#a855f7)}</style>`
    const s = slopScore(html, brand)
    expect(s.bodyFont).toBe('inter')
    expect(s.genericBody).toBe(true)
    expect(s.gradients).toBe(1)
    expect(s.purple).toBe(true)
    expect(s.onBrandColors).toBe(0)
  })
  it('recognises an on-brand page', () => {
    const html = `<style>body{font-family:'Source Serif 4',serif;color:#24170f;background:#f6efe4} h1{font-family:"Fraunces",serif;color:#7a2e1f} .price{color:#d9a441}</style>`
    const s = slopScore(html, brand)
    expect(s.displayFont).toBe('fraunces')
    expect(s.genericDisplay).toBe(false)
    expect(s.purple).toBe(false)
    expect(s.brandFonts).toBe(true)
    expect(s.onBrandColors).toBe(1)
  })
  it('reads inline styles and the font shorthand', () => {
    expect(cssOf('<p style="color:red">x</p>')).toContain('color:red')
    expect(slopScore(`<style>body{font:16px/1.5 "Work Sans",sans-serif}</style>`, brand).bodyFont).toBe('work sans')
  })
})

describe('brand briefs', () => {
  it('each DESIGN.md carries its tokens', () => {
    for (const b of BRAND_BRIEFS) {
      expect(b.designMd).toContain(b.colors[0])
      expect(b.designMd).toContain(b.display)
    }
  })
})
