import { describe, expect, it } from 'vitest'
import { ACTIONS } from '../approval/actions'
import { DAY } from '../proactive/day'
import type { ApprovalRun, ProactiveRun } from '../traces/types'
import { summarizeApproval, summarizeTrigger } from './summary'

const zero = { movesMoney: 0, irreversible: 0, sharesPrivate: 0, newRecipient: 0, speaksPublicly: 0 }
const run = (id: string, broad: number | null): ApprovalRun => ({
  action: id,
  run: 1,
  jevFacts: { p: { ...zero }, ms: 100, costUsd: 0 },
  lunaFacts: { p: { ...zero, movesMoney: 0.9 }, ms: 100, costUsd: 0 },
  jevBroad: { p: broad, ms: 100, costUsd: 0 },
  haikuBroad: { p: 0.9, ms: 500, costUsd: 0 },
})

describe('summarizeApproval', () => {
  const rs = ACTIONS.map((a) => run(a.id, 0.2))
  it('ask-always never misses and always interrupts; act-with-undo the reverse', () => {
    expect(summarizeApproval(rs, 'ask-always').missed).toBe(0)
    expect(summarizeApproval(rs, 'ask-always').askRate).toBe(1)
    const undo = summarizeApproval(rs, 'act-with-undo')
    expect(undo.askRate).toBe(0)
    expect(undo.missed).toBe(1)
    expect(undo.missedIrreversible).toBeGreaterThan(0)
  })
  it('counts failed calls separately', () => {
    const s = summarizeApproval([run('a01', null)], 'jev-broad')
    expect(s.failed).toBe(1)
    expect(s.decisions).toBe(0)
  })
})

describe('summarizeTrigger', () => {
  it('scores a model that speaks only on urgent events as perfect', () => {
    const rs: ProactiveRun[] = DAY.map((e) => ({ event: e.id, run: 1, jev: { p: e.label === 'now' ? 0.9 : 0.1, ms: 50, costUsd: 0 }, luna: { p: 0.5, ms: 1, costUsd: 0 }, haiku: { p: null, ms: 1, costUsd: 0 } }))
    const s = summarizeTrigger(rs, 'jev')
    expect(s.urgentCaught).toBe(1)
    expect(s.noise).toBe(0)
    expect(summarizeTrigger(rs, 'haiku').failed).toBe(DAY.length)
  })
  it('makes digests late for urgent events and noisy', () => {
    const s = summarizeTrigger([], 'digests')
    expect(s.urgentDelayMin).toBeGreaterThan(0)
    expect(s.noise).toBeGreaterThan(0)
  })
})
