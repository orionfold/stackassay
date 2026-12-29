import { COVERAGE_LEVELS, PLAYER_LEVELS } from '@stackassay/lab-kit'
import { describe, expect, it } from 'vitest'
import { TRACKS } from './index'

const LEVELS = new Set(PLAYER_LEVELS.map((l) => l.key))
const COVERAGE = new Set(COVERAGE_LEVELS.map((l) => l.key))

describe('players comparison', () => {
  it('every track compares its top five on 6 to 8 dimensions, with our coverage of each', () => {
    for (const t of TRACKS) {
      const c = t.comparison
      expect(c, t.id).toBeTruthy()
      if (!c) continue
      expect(c.top.length, t.id).toBe(5)
      expect(c.dimensions.length, t.id).toBeGreaterThanOrEqual(6)
      expect(c.dimensions.length, t.id).toBeLessThanOrEqual(8)
      expect(new Set(c.dimensions.map((d) => d.key)).size, t.id).toBe(c.dimensions.length)
      for (const d of c.dimensions) {
        expect(COVERAGE.has(d.coverage.level), `${t.id}/${d.key}`).toBe(true)
        expect(d.sota.length, `${t.id}/${d.key}`).toBeGreaterThan(20)
        // At most one player leads a dimension.
        expect(c.top.filter((p) => p.cells[d.key]?.level === 'leads').length, `${t.id}/${d.key}`).toBeLessThanOrEqual(1)
      }
      for (const p of c.top) {
        expect(p.url, `${t.id}/${p.name}`).toMatch(/^https:\/\//)
        for (const d of c.dimensions) {
          const cell = p.cells[d.key]
          expect(cell, `${t.id}/${p.name}/${d.key}`).toBeTruthy()
          expect(LEVELS.has(cell.level), `${t.id}/${p.name}/${d.key}`).toBe(true)
          expect(cell.note.length, `${t.id}/${p.name}/${d.key}`).toBeLessThanOrEqual(160)
        }
      }
      expect(c.sources.length, t.id).toBeGreaterThanOrEqual(3)
      expect(c.gaps.length, t.id).toBeGreaterThan(0)
    }
  })

  it('places or explains every player the founder named for software factories', () => {
    const c = TRACKS.find((t) => t.id === 'software-factories')!.comparison!
    const named = [...c.top.map((p) => p.name), ...c.others.map((o) => o.name)].join(' | ')
    for (const n of ['Warp', 'Ona', 'Factory', 'Port', '8090', 'StackAI']) expect(named, n).toContain(n)
    const dims = c.dimensions.map((d) => `${d.key} ${d.name}`.toLowerCase()).join(' | ')
    for (const n of ['eval', 'memory', 'self-improv']) expect(dims, n).toContain(n)
  })
})
