import { STACKS, TRACKS } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'
import { citation, clipDate, HOME_FINDINGS, TREND_TRACKS, TRENDS } from './home-data'

describe('home flywheel data', () => {
  it('quotes only sources the stories cite, and every figure on a clipping is the source’s own', () => {
    for (const t of TRENDS) {
      const c = citation(t.cite)
      expect(t.source, `${t.cite}: the copy in @stackassay/tracks matches citations.json`).toEqual(c)
      expect(c.url).toMatch(/^https:\/\//)
      if (t.pull) {
        expect(t.uses?.length, `${t.cite} pull names the values it uses`).toBeTruthy()
        for (const key of t.uses!) expect(t.pull, `${t.cite}.${key}`).toContain(c.values![key])
        // No number on the line that is not one of the source's values
        const allowed = t.uses!.map((k) => c.values![k])
        for (const n of t.pull.match(/\d[\d,.]*%?/g) ?? []) expect(allowed.some((v) => v.includes(n.replace(/\.$/, ''))), `${t.cite}: ${n}`).toBe(true)
      }
    }
  })

  it('lists trends newest first, each feeding a real track', () => {
    const dates = TRENDS.map((t) => citation(t.cite).date)
    const known = dates.filter((d) => d.length >= 7)
    expect(known).toEqual([...known].sort().reverse())
    for (const t of TRENDS) expect(TRACKS.some((x) => x.id === t.track)).toBe(true)
    expect(TREND_TRACKS).toHaveLength(3)
  })

  it('picks five real findings from the trend tracks', () => {
    expect(HOME_FINDINGS).toHaveLength(5)
    for (const f of HOME_FINDINGS) {
      expect(TREND_TRACKS).toContain(f.track)
      expect(TRACKS.find((t) => t.id === f.track)!.findings[f.index]).toBeTruthy()
    }
    expect(STACKS.length).toBeGreaterThanOrEqual(3)
  })

  it('dates clippings as precisely as the source does', () => {
    expect(clipDate('2026-11-05')).toBe('5 Nov 2026')
    expect(clipDate('2026-02')).toBe('Feb 2026')
    expect(clipDate('2026')).toBe('2026')
  })
})

describe('hero proof', () => {
  it('quotes the same harness cost spread as the harness story', async () => {
    const { harnessCostSpread } = await import('./home-data')
    const story = (await import('../public/stories/harness-bench-to-stack.md?raw')).default
    expect(story).toContain(`by ${harnessCostSpread()} per solved task`)
  })
})
