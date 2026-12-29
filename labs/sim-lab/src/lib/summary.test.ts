import { describe, expect, it } from 'vitest'
import raw from './fixtures/tau2-retail-haiku.json'
import { kendallTau, passHatK, passRate, ranking, summariseResults, volunteered, type RawResults } from './summary'

const price = { inPerM: 0.1, outPerM: 0.5 }

describe('summariseResults (real τ²-bench 2.0.0 output, retail tasks 0 and 1, Haiku 5.5 both sides)', () => {
  const { runs, samples } = summariseResults(raw as RawResults, price, price)

  it('reads reward, database match and termination from τ²-bench', () => {
    expect(runs.map((r) => [r.task, r.pass, r.dbMatch, r.end])).toEqual([
      ['0', true, true, 'user_stop'],
      ['1', false, false, 'user_stop'],
    ])
  })

  it('splits tokens and list-price cost between the agent and the simulated user', () => {
    for (const r of runs) {
      expect(r.agentIn).toBeGreaterThan(r.userIn)
      expect(r.agentUsd).toBeCloseTo((r.agentIn * 0.1 + r.agentOut * 0.5) / 1e6, 5)
      expect(r.toolCalls).toBeGreaterThan(0)
    }
  })

  it('flags an opening message that already gives the order id', () => {
    expect(runs.every((r) => r.volunteered)).toBe(true)
  })

  it('keeps the first pass and the first failure as samples, tool calls inline', () => {
    expect(samples.map((s) => s.pass)).toEqual([true, false])
    expect(samples[0].lines.some((l) => l.role === 'assistant' && l.text.includes('→ find_user_id_by_name_zip'))).toBe(true)
  })
})

describe('volunteered', () => {
  it('needs an identifier, not just a request', () => {
    expect(volunteered('Hi, I want to return something I bought.')).toBe(false)
    expect(volunteered('Hi, order #W1234567 arrived broken')).toBe(true)
    expect(volunteered('my email is a.b@example.com')).toBe(true)
    expect(volunteered('I live in 19122')).toBe(true)
  })
})

describe('statistics', () => {
  it('passRate gives a Wilson interval around the share', () => {
    const r = passRate([...Array(30)].map((_, i) => ({ pass: i < 15 })))
    expect(r.rate).toBe(0.5)
    expect(r.lo).toBeCloseTo(0.332, 2)
    expect(r.hi).toBeCloseTo(0.668, 2)
    expect(passRate([])).toMatchObject({ n: 0, rate: 0 })
  })

  it('passHatK matches the τ-bench estimator', () => {
    const runs = [
      { task: 'a', pass: true },
      { task: 'a', pass: true },
      { task: 'a', pass: false },
      { task: 'b', pass: true },
      { task: 'b', pass: true },
      { task: 'b', pass: true },
    ]
    expect(passHatK(runs, 1)).toBeCloseTo((2 / 3 + 1) / 2)
    expect(passHatK(runs, 2)).toBeCloseTo((1 / 3 + 1) / 2)
    expect(passHatK(runs, 3)).toBeCloseTo(0.5)
  })

  it('kendallTau is 1 for the same order, -1 reversed, and handles ties', () => {
    const a = { w: 4, x: 3, y: 2, z: 1 }
    expect(kendallTau(a, { w: 40, x: 30, y: 20, z: 10 })).toBe(1)
    expect(kendallTau(a, { w: 1, x: 2, y: 3, z: 4 })).toBe(-1)
    expect(kendallTau(a, { w: 4, x: 4, y: 2, z: 1 })).toBeCloseTo(5 / Math.sqrt(6 * 5), 6)
    expect(ranking(a)).toEqual(['w', 'x', 'y', 'z'])
  })
})
