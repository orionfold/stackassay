import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { badgeStrays, checkScene, renderScene, sceneCollisions, VIEWS } from '@stackassay/scenes'
import { describe, expect, it } from 'vitest'
import { TRACKS } from '../index'
import { EXPLAINERS, signalExplainer } from './index'

const root = join(import.meta.dirname, '..', '..', '..', '..')

describe('track explainers', () => {
  it('every track has one', () => {
    expect(TRACKS.map((t) => t.id).filter((id) => !EXPLAINERS[id])).toEqual([])
  })

  for (const [id, e] of [...Object.entries(EXPLAINERS), ['signal', signalExplainer] as const]) {
    describe(id, () => {
      it('validates against the grammar with no structural problems', () => {
        const c = checkScene(JSON.stringify(e.scene))
        expect(c.schema).toEqual([])
        expect(c.structure).toEqual([])
      })

      it('cites a repo file for its claims', () => {
        expect(e.sources.length).toBeGreaterThanOrEqual(3)
        for (const s of e.sources) expect(existsSync(join(root, s.from.split('#')[0])), s.from).toBe(true)
      })

      it('renders in every view', () => {
        for (const v of VIEWS) expect(renderScene(e.scene, v)).toContain('<svg id="dg"')
      })

      it('places every label, badge and flow label where it covers no other text or glyph', () => {
        for (const v of ['iso', 'flat'] as const) expect(sceneCollisions(e.scene, v)).toEqual([])
      })

      it('shows every chart value whole (wrapped, never cut)', () => {
        const html = renderScene(e.scene, 'chart')
        expect([...html.matchAll(/class="(?:val|cat|cell)[^"]*"[^>]*>(?:<tspan[^>]*>)?([^<]*…)/g)].map((m) => m[1])).toEqual([])
      })

      it('puts every badge nearer its own part than any other', () => {
        for (const v of ['iso', 'flat'] as const) expect(badgeStrays(e.scene, v)).toEqual([])
      })
    })
  }
})
