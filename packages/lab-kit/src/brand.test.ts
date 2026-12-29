import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import tokens from '../tokens/lab-kit.tokens.json'
import { BRAND_PLATES, markSvg } from './brand'

const repo = new URL('../../../', import.meta.url).pathname

describe('brand mark (ADR 0036)', () => {
  it('uses the brand plate tokens, top to bottom', () => {
    const color = tokens.color as Record<string, { $value?: { hex: string } }>
    expect([...BRAND_PLATES]).toEqual([1, 2, 3, 4].map((i) => color[`brand-plate-${i}`].$value!.hex))
  })
  it('is plain paths: no ids, fonts, scripts or images, so many copies can share a page', () => {
    for (const svg of [markSvg(), markSvg({ mode: 'grey', tile: '#16181b' }), markSvg({ background: '#16181b', ground: 'dark' })]) {
      expect(svg).not.toMatch(/\sid=|<text|<script|<image|font-family|url\(/)
      expect(svg.startsWith('<svg')).toBe(true)
    }
  })
  it('is decorative unless given a name', () => {
    expect(markSvg()).toContain('aria-hidden="true"')
    expect(markSvg({ title: 'Stack Assay' })).toContain('role="img" aria-label="Stack Assay"')
  })
  it('greyscale has no colour', () => {
    const hexes = markSvg({ mode: 'grey' }).match(/#[0-9a-f]{6}/g)!
    for (const h of hexes) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
      expect(Math.max(r, g, b) - Math.min(r, g, b), h).toBeLessThanOrEqual(16)
    }
  })
  it('crops to the drawing only when asked and unframed (favicons)', () => {
    expect(markSvg({ tight: true })).toContain('viewBox="2.75 2.75 26.5 26.5"')
    expect(markSvg()).toContain('viewBox="0 0 32 32"')
    expect(markSvg({ tight: true, background: '#000' })).toContain('viewBox="0 0 32 32"')
  })
  it('the favicons on disk are current (pnpm --filter @stackassay/lab-kit build:brand)', () => {
    const want = markSvg({ title: 'Stack Assay', tight: true }) + '\n'
    expect(readFileSync(repo + 'apps/hub/public/favicon.svg', 'utf8')).toBe(want)
    for (const lab of readdirSync(repo + 'labs')) expect(readFileSync(`${repo}labs/${lab}/public/favicon.svg`, 'utf8'), lab).toBe(want)
  })
})
