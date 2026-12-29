import { INFORM_AREAS, type ToBePick } from '@stackassay/inform'
import { checkScene, renderScene, VIEWS } from '@stackassay/scenes'
import { describe, expect, it } from 'vitest'
import { stackScene } from './diagram'
import type { Recorded } from './recorded'
import RECORDED from './recorded.json'

const DATA = RECORDED as Recorded

describe('TO-BE stack diagram', () => {
  for (const r of DATA.runs) {
    describe(r.id, () => {
      const scene = stackScene(r.result, r.scan)

      it('validates against the scene grammar with no structural problems', () => {
        const c = checkScene(JSON.stringify(scene))
        expect(c.schema).toEqual([])
        expect(c.structure).toEqual([])
      })

      it('renders in every view', () => {
        for (const v of VIEWS) expect(renderScene(scene, v)).toContain('<svg id="dg"')
      })

      it('draws one tile per area with picks, opens with now and ends with the recap', () => {
        const areas = new Set(r.result.picks.map((p) => p.area))
        expect(scene.entities.filter((e) => e.id !== 'user').map((e) => e.id).sort()).toEqual([...areas].sort())
        expect(scene.steps[0].title).toBe('What you have now')
        expect(scene.steps.at(-1)!.chapter).toBe('recap')
      })
    })
  }

  it('fits a result that touches every area into twelve tiles, without the customer', () => {
    const base = DATA.runs[0].result
    const picks: ToBePick[] = INFORM_AREAS.map((a, i) => ({ ...base.picks[0], id: `p${i}`, area: a.key, toBe: 'x'.repeat(80), recommended: '' }))
    const scene = stackScene({ ...base, picks }, DATA.runs[0].scan)
    const c = checkScene(JSON.stringify(scene))
    expect(c.schema).toEqual([])
    expect(c.structure).toEqual([])
    expect(scene.entities).toHaveLength(12)
    expect(scene.entities.some((e) => e.id === 'user')).toBe(false)
    expect(scene.steps.at(-1)!.body).toContain('1 more sit')
  })

  it('carries model text only as escaped text', () => {
    const base = DATA.runs[0].result
    const picks = base.picks.map((p) => ({ ...p, recommended: '<img src=x onerror=alert(1)>' }))
    const html = renderScene(stackScene({ ...base, picks }, DATA.runs[0].scan), 'iso')
    expect(html).not.toContain('<img src=x')
  })
})
