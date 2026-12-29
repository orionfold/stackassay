import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { callFor, compareTrials } from './SignalExtras'
import NOISE from './trial-noise.gen.json'

const traces = join(import.meta.dirname, '..', '..', '..', 'labs', 'sim-lab', 'src', 'traces', 'trials')

describe('Signal explorables', () => {
  it('sorts a claim into a call from three answers', () => {
    expect(callFor(null, null, null)).toBeNull()
    expect(callFor('no', null, null)).toBe('ignore')
    expect(callFor('yes', null, null)).toBeNull()
    expect(callFor('yes', 'yes', null)).toBe('decide')
    expect(callFor('yes', 'no', null)).toBeNull()
    expect(callFor('yes', 'no', 'yes')).toBe('test')
    expect(callFor('yes', 'no', 'no')).toBe('watch')
  })

  it('compares two trials: passes, the gap in points, and tasks that flipped', () => {
    expect(compareTrials('1100', '1010')).toEqual({ a: 2, b: 2, gap: 0, flipped: 2 })
    expect(compareTrials('1111', '1100')).toEqual({ a: 4, b: 2, gap: 50, flipped: 2 })
  })

  it('carries the lab’s recorded repeat trials, task for task (regenerate trial-noise.gen.json when they change)', () => {
    expect(NOISE.agents.map((a) => a.id)).toEqual(['haiku', 'deepseek', 'glm'])
    for (const a of NOISE.agents) {
      const d = JSON.parse(readFileSync(join(traces, `retail.${a.id}.u-cc.default.json`), 'utf8')) as { recordedAt: string; runs: { task: string; trial: number; pass: boolean }[] }
      const tasks = [...new Set(d.runs.map((r) => r.task))].sort((x, y) => Number(x) - Number(y))
      const trials = [...new Set(d.runs.map((r) => r.trial))].sort((x, y) => x - y)
      expect(tasks.length, a.id).toBe(NOISE.tasks)
      expect(a.trials, a.id).toEqual(trials.map((t) => tasks.map((task) => (d.runs.find((r) => r.task === task && r.trial === t)!.pass ? '1' : '0')).join('')))
      expect(d.recordedAt).toBe(NOISE.recordedAt)
    }
  })

  it('agrees with the claims ledger: 11 to 16 of 40 tasks flip between trials of one agent', () => {
    const flipped = NOISE.agents.map((a) => [...a.trials[0]].filter((_, i) => new Set(a.trials.map((t) => t[i])).size > 1).length)
    expect(Math.min(...flipped)).toBe(11)
    expect(Math.max(...flipped)).toBe(16)
  })
})
