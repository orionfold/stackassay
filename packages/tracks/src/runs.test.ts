import { describe, expect, it } from 'vitest'
import { TRACKS } from './index'
import { EXPERIMENT_RUNS } from './runs'

describe('how each experiment can run (ADR 0039)', () => {
  const keys = TRACKS.flatMap((t) => t.experiments.map((e) => `${t.id}/${e.id}`))
  it('declares every experiment, and nothing else', () => {
    expect(keys.filter((k) => !EXPERIMENT_RUNS[k])).toEqual([])
    expect(Object.keys(EXPERIMENT_RUNS).filter((k) => !keys.includes(k))).toEqual([])
  })
  it('a planned experiment can only be replayed', () => {
    for (const t of TRACKS) for (const e of t.experiments) if (e.status === 'planned') expect(EXPERIMENT_RUNS[`${t.id}/${e.id}`].level, `${t.id}/${e.id}`).toBe('replay')
  })
  it('rerun-own says what the reader brings; replay needs nothing', () => {
    for (const [k, r] of Object.entries(EXPERIMENT_RUNS)) {
      if (r.level === 'rerun-own') expect(r.own, k).toBeTruthy()
      if (r.level === 'replay') expect(r.needs, k).toEqual([])
    }
  })
  it('carries no cost figures (public data never holds our spend)', () => {
    expect(JSON.stringify(Object.values(EXPERIMENT_RUNS))).not.toMatch(/\$|usd|cost/i)
  })
})
