import { INFORM_AREAS, type BusinessProfile, type InformArea, type RepoScan, type ToBePick } from '@stackassay/inform'
import { badgeStrays, checkScene, renderScene, sceneCollisions, VIEWS } from '@stackassay/scenes'
import { describe, expect, it } from 'vitest'
import { stackScene } from './diagram'
import type { Recorded } from './recorded'
import RECORDED from './recorded.json'

/**
 * Any stack, not just the recorded ones: random results (areas, picks per area, stages, name lengths, markup, an
 * empty scan or a full one) must give a valid scene whose text (labels, badges) covers nothing and which loses no pick.
 */
const DATA = RECORDED as Recorded
const AREAS = INFORM_AREAS.map((a) => a.key)
const WORDS = ['Claude', 'Haiku', '5.5', 'Postgres', 'gateway', 'per', 'run', 'with', 'egress', 'Self-hosted', 'container', 'React', '19', 'Vite', 'SPA', 'LiveKit', 'Agents', 'normalised', 'record', 'pointer', 'rules', 'doc', 'Cloudflare', 'Pages', 'hidden', 'checks', 'plus', 'Paddle', '<b>', '&', '"quoted"', 'Supercalifragilisticexpialidocious']

function rng(seed: number) {
  let t = seed
  return () => {
    t = (t + 0x6d2b79f5) | 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function randomCase(seed: number) {
  const r = rng(seed)
  const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))
  const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]
  const words = (a: number, b: number) => Array.from({ length: int(a, b) }, () => pick(WORDS)).join(' ')
  const base = DATA.runs[seed % DATA.runs.length]
  const nStages = int(1, 12)
  // Some cases use few areas, some all of them, some only the rare ones.
  const pool = pick([AREAS, AREAS.slice(0, int(1, 4)), ['growth', 'commerce', 'quality', 'design', 'user'].filter((a) => a !== 'user') as InformArea[], AREAS.filter((a) => a !== 'runtime')])
  const stages: BusinessProfile['stages'] = Array.from({ length: nStages }, (_, i) => ({
    id: `s${i}`,
    label: `Stage ${i}, ${words(1, 6)}`,
    when: `Months ${i * 3} to ${i * 3 + 3}`,
    offer: '',
    price: '',
    needs: Array.from({ length: int(0, 3) }, (_, k) => ({ id: `n${i}-${k}`, area: pick(AREAS), text: words(2, 5), detect: [] })),
  }))
  const needIds = stages.flatMap((s) => s.needs.map((n) => n.id))
  const picks: ToBePick[] = Array.from({ length: int(1, 30) }, (_, i) => {
    const name = r() < 0.2 ? `${words(1, 3)} (${words(2, 6)})` : words(1, 9)
    return {
      ...base.result.picks[0],
      id: `p${i}`,
      area: pick(pool),
      stage: r() < 0.1 ? 'not-a-stage' : `s${int(0, nStages - 1)}`,
      change: pick(['keep', 'add', 'change'] as const),
      toBe: name,
      recommended: r() < 0.5 ? name : '',
      covers: needIds.length ? [pick(needIds)] : [],
    }
  })
  const sig = base.scan.signals[0]
  const scan: RepoScan = { ...base.scan, signals: r() < 0.3 ? [] : Array.from({ length: int(1, 25) }, (_, i) => ({ ...sig, id: `sig${i}`, area: pick(AREAS), label: words(1, 3) })) }
  const result = { ...base.result, profile: { ...base.result.profile, stages, stageNow: 's0' }, picks }
  return { result, scan }
}

describe('TO-BE stack diagram for any stack', () => {
  for (let seed = 1; seed <= 300; seed++) {
    it(`random stack ${seed}`, () => {
      const { result, scan } = randomCase(seed)
      const scene = stackScene(result, scan)
      const c = checkScene(JSON.stringify(scene))
      expect(c.schema).toEqual([])
      expect(c.structure).toEqual([])
      for (const v of ['iso', 'flat'] as const) expect(sceneCollisions(scene, v)).toEqual([])
      for (const v of ['iso', 'flat'] as const) expect(badgeStrays(scene, v)).toEqual([])
      if (seed % 25 === 0) for (const v of VIEWS) expect(renderScene(scene, v)).toContain('<svg id="dg"')

      // No pick is lost: every drawn pick's tile carries a badge in some stage step, and the counts add up.
      const drawn = new Set(scene.entities.map((e) => e.id))
      const stageSteps = scene.steps.filter((s) => s.chapter === 'technique' && s.state)
      for (const p of result.picks.filter((p) => drawn.has(p.area))) expect(stageSteps.some((s) => s.state?.[p.area]?.badge)).toBe(true)
      const moving = result.picks.filter((p) => drawn.has(p.area) && p.change !== 'keep').length
      expect(scene.steps.at(-1)!.metrics?.changes).toBe(moving)
    })
  }
})
