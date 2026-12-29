/** Recorded traces stay consistent with the current grammar, checker and renderer. */
import { describe, expect, it } from 'vitest'
import { checkScene, renderSceneV1 as renderScene, VIEWS } from '@stackassay/scenes'
import { summarize } from '../lib/summary'
import { SPEC_VS_CODE, VIEWS_TRACE } from './index'

describe('Experiment 1 traces', () => {
  const runs = SPEC_VS_CODE.runs
  it('has recorded runs for both arms', () => {
    expect(runs.some((r) => r.arm === 'spec')).toBe(true)
    expect(runs.some((r) => r.arm === 'code')).toBe(true)
  })
  it('re-checks every spec reply to the saved verdict and re-renders the same page', () => {
    for (const r of runs.filter((x) => x.arm === 'spec' && !x.error)) {
      const c = checkScene(r.text)
      expect(c.schema, `${r.brief}/${r.model}/${r.run}`).toEqual(r.schema)
      expect(c.structure, `${r.brief}/${r.model}/${r.run}`).toEqual(r.structure)
      expect(c.scene ? renderScene(c.scene) : null, `${r.brief}/${r.model}/${r.run}`).toBe(r.html)
    }
  })
  it('summarizes without double counting', () => {
    const c = summarize(runs, 'haiku', 'spec')
    expect(c.pages).toBeLessThanOrEqual(c.runs)
    expect(c.factsCorrect + c.factsWrong).toBeLessThanOrEqual(c.facts)
  })
})

describe('Experiment 2 traces', () => {
  const valid = SPEC_VS_CODE.runs.filter((r) => r.arm === 'spec' && !r.error && checkScene(r.text).scene)
  it('measured every valid scene in every HTML view, with sizes that match the current renderer', () => {
    for (const v of VIEWS) {
      const rs = VIEWS_TRACE.runs.filter((x) => x.view === v)
      expect(rs.length, v).toBe(valid.length)
      for (const x of rs) {
        const r = valid.find((y) => y.brief === x.brief && y.model === x.model && y.run === x.run)!
        expect(new TextEncoder().encode(renderScene(checkScene(r.text).scene!, v)).length, `${v} ${x.brief}/${x.model}/${x.run}`).toBe(x.bytes)
      }
    }
  })
})
