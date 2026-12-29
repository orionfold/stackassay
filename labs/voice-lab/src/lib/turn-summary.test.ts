import { describe, expect, it } from 'vitest'
import type { JudgeResult, TurnRecord } from '../traces/types'
import { summarize } from './turn-summary'

const j = (p: number | null, ms = 300): JudgeResult => ({ p, ms, costUsd: 0.0001, raw: '' })
const rec = (complete: boolean, st: number, jev: number | null): TurnRecord => ({
  id: Math.random().toString(36),
  complete,
  smartTurn: { p: st, featureMs: 50, modelMs: 30 },
  transcript: '',
  sttMs: 400,
  judges: { jev: j(jev), luna: j(0.5), haiku: j(0.5) },
})

describe('summarize', () => {
  const rs = [rec(true, 0.9, 0.9), rec(true, 0.6, 0.9), rec(false, 0.1, 0.1), rec(false, 0.7, 0.2), rec(false, 0.3, null)]

  it('counts cut-offs over unfinished turns and waits over finished ones', () => {
    const s = summarize(rs, 'smart-turn')
    expect(s.cutOff).toBeCloseTo(1 / 3) // unfinished: 0.1, 0.7, 0.3 → only 0.7 answers too early
    expect(s.waits).toBe(0) // finished: 0.9, 0.6 → both answered
  })

  it('treats silence as answering every pause', () => {
    const s = summarize(rs, 'silence')
    expect(s.cutOff).toBe(1)
    expect(s.waits).toBe(0)
    expect(s.accuracy).toBeCloseTo(2 / 5)
  })

  it('escalates only the uncertain band and adds the judge’s time', () => {
    const s = summarize(rs, 'combined')
    expect(s.escalated).toBeCloseTo(3 / 5) // 0.6, 0.7, 0.3
    expect(s.failed).toBe(1) // jev failed on the 0.3 record
    expect(s.accuracy).toBe(1) // 0.9→yes, 0.6→jev .9 yes, 0.1→no, 0.7→jev .2 no
  })

  it('skips failed judge calls instead of counting them wrong', () => {
    const s = summarize(rs, 'jev')
    expect(s.n).toBe(4)
    expect(s.failed).toBe(1)
  })
})
