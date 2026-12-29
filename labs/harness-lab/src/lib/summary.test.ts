import { describe, expect, it } from 'vitest'
import type { TaskRun } from '../traces/types'
import { median, passGrid, summarizeHarness } from './summary'

const run = (harness: string, task: string, pass: boolean, cost: number, wallMs: number, calls = 2): TaskRun => ({
  runId: `${harness}-${task}`,
  harness,
  model: 'm',
  task,
  run: 1,
  pass,
  checkOutput: '',
  exitCode: 0,
  timedOut: false,
  wallMs,
  calls: [
    ...Array.from({ length: calls }, (_, i) => ({ t: i, method: 'POST', path: '/api/v1/chat/completions', status: 200, ms: 10, gen: `g${i}` })),
    { t: 9, method: 'GET', path: '/api/v1/models', status: 200, ms: 5, gen: null },
  ],
  generations: [{ id: 'g0', model: 'm', promptTokens: 1000, completionTokens: 50, cachedTokens: 600, reasoningTokens: 0, costUsd: cost, latencyMs: 100 }],
  stdoutTail: '',
  stderrTail: '',
  recordedAt: '',
})

describe('median', () => {
  it('handles odd, even and empty lists', () => {
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 3, 2])).toBe(2.5)
    expect(median([])).toBeNull()
  })
})

describe('summarizeHarness', () => {
  const runs = [run('a', 't1', true, 0.01, 1000), run('a', 't2', false, 0.03, 3000, 4), run('b', 't1', true, 0.5, 9000)]
  it('computes pass rate, spend per solved task and overhead calls', () => {
    const s = summarizeHarness('a', runs)
    expect(s).toMatchObject({ runs: 2, passes: 1, passRate: 0.5, medianWallMs: 2000, medianModelCalls: 3, overheadCalls: 2 })
    expect(s.totalCost).toBeCloseTo(0.04)
    expect(s.costPerSolved).toBeCloseTo(0.04)
    expect(s.cachedShare).toBeCloseTo(0.6)
  })
  it('has no cost per solved task when nothing passed', () => {
    expect(summarizeHarness('c', [run('c', 't1', false, 0.02, 10)]).costPerSolved).toBeNull()
  })
})

describe('passGrid', () => {
  it('counts passes per task and harness', () => {
    const g = passGrid([run('a', 't1', true, 0, 0), run('a', 't1', false, 0, 0), run('b', 't1', true, 0, 0)])
    expect(g.t1.a).toEqual({ passes: 1, runs: 2 })
    expect(g.t1.b).toEqual({ passes: 1, runs: 1 })
  })
})

describe('the Stack arm', () => {
  it('adds our Stack after the four harnesses only where it has runs, labelled as ours', async () => {
    const { armOrder, ARM } = await import('./format')
    expect(armOrder([{ harness: 'ori' }])).toEqual(['hermes', 'ori', 'claude-code', 'mini-swe-agent'])
    expect(armOrder([{ harness: 'stack' }]).at(-1)).toBe('stack')
    expect(ARM.stack.maker).toMatch(/our product/)
  })
})
