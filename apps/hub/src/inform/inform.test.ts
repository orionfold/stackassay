import { check } from '@stackassay/inform'
import { describe, expect, it } from 'vitest'
import { PRESETS } from './presets'
import type { Recorded } from './recorded'
import RECORDED from './recorded.json'

const DATA = RECORDED as Recorded

/** The public demo claims every pick cites a measured result (ADR 0029); this holds it to that as the tracks change. */
describe('Inform demo (recorded runs)', () => {
  it('has one run per preset, with the preset inputs', () => {
    expect(DATA.runs.map((r) => r.id)).toEqual(PRESETS.map((p) => p.id))
    for (const r of DATA.runs) expect(r.business, r.id).toEqual(PRESETS.find((p) => p.id === r.id)!.business)
  })
  it('still passes every check against the current track data', () => {
    for (const r of DATA.runs) {
      const { profile, picks, insights } = r.result
      const again = check({ stageNow: profile.stageNow, stages: profile.stages, picks, insights }, r.business, r.scan)
      expect(again.problems, `${r.id}: re-record with pnpm --filter @stackassay/platform record:inform -- ${r.id} in ../stackassay-stacks`).toEqual([])
    }
  })
  it('plans from scratch only for the presets with nothing built', () => {
    for (const r of DATA.runs) {
      const idea = !PRESETS.find((p) => p.id === r.id)!.files
      expect(r.scan.source.kind === 'idea', r.id).toBe(idea)
      if (idea) expect(r.result.picks.every((p) => p.change === 'add'), r.id).toBe(true)
    }
  })
})

describe('Inform examples', () => {
  it('name real tracks and Stacks, carry a summary and what to expect, and cover most tracks', async () => {
    const { PRESETS } = await import('./presets')
    const { STACKS, TRACKS } = await import('@stackassay/tracks')
    expect(PRESETS.length).toBeLessThanOrEqual(10)
    for (const p of PRESETS) {
      expect(p.tracks.length, p.id).toBeGreaterThan(0)
      for (const t of p.tracks) expect(TRACKS.some((x) => x.id === t), `${p.id}: ${t}`).toBe(true)
      for (const s of p.stacks) expect(STACKS.some((x) => x.id === s), `${p.id}: ${s}`).toBe(true)
      expect(p.summary.length, p.id).toBeGreaterThan(40)
      expect(p.expect.length, p.id).toBeGreaterThan(40)
    }
    const covered = new Set(PRESETS.flatMap((p) => p.tracks))
    expect(covered.size).toBeGreaterThanOrEqual(TRACKS.length - 1)
  })
})
