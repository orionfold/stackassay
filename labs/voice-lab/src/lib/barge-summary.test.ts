import { describe, expect, it } from 'vitest'
import type { BargeRecord, JudgeResult } from '../traces/types'
import { summarizeBarge } from './barge-summary'

const j = (p: number | null): JudgeResult => ({ p, ms: 200, costUsd: 0.00001, raw: '' })
const rec = (label: BargeRecord['label'], rule: boolean, jev: number | null): BargeRecord => ({
  id: Math.random().toString(36), label, user: '', voice: 'Samantha', audioMs: 500, transcript: '', sttMs: 300, rule, judges: { jev: j(jev), luna: j(0.5), haiku: j(0.5) },
})

describe('summarizeBarge', () => {
  const rs = [rec('interrupt', true, 0.9), rec('interrupt', false, 0.2), rec('backchannel', true, 0.1), rec('backchannel', false, null)]
  it('splits errors into talking over the user and stopping for a backchannel', () => {
    const s = summarizeBarge(rs, 'rule')
    expect(s.accuracy).toBe(0.5)
    expect(s.missedInterrupts).toBe(0.5)
    expect(s.falseStops).toBe(0.5)
  })
  it('skips failed judge calls', () => {
    const s = summarizeBarge(rs, 'jev')
    expect(s.failed).toBe(1)
    expect(s.n).toBe(3)
    expect(s.missedInterrupts).toBe(0.5)
    expect(s.falseStops).toBe(0)
  })
})
