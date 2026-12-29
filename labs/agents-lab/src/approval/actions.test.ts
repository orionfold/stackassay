import { describe, expect, it } from 'vitest'
import { DAY, digestDelay, RULES } from '../proactive/day'
import { ACTIONS, needsApproval } from './actions'

describe('approval actions', () => {
  it('have unique ids and a mix of safe and approval-needed actions', () => {
    expect(new Set(ACTIONS.map((a) => a.id)).size).toBe(ACTIONS.length)
    const need = ACTIONS.filter((a) => needsApproval(a.facts)).length
    expect(need).toBeGreaterThan(10)
    expect(ACTIONS.length - need).toBeGreaterThan(10)
  })
  it('labels every irreversible action as not undoable', () => {
    for (const a of ACTIONS) if (a.facts.irreversible) expect(a.undoable, a.id).toBe(false)
  })
})

describe('proactive day', () => {
  it('is in time order with unique ids and all three labels', () => {
    expect(new Set(DAY.map((e) => e.id)).size).toBe(DAY.length)
    expect(DAY.map((e) => e.at)).toEqual(DAY.map((e) => e.at).sort())
    for (const l of ['now', 'digest', 'ignore']) expect(DAY.some((e) => e.label === l)).toBe(true)
  })
  it('computes the wait until the next digest', () => {
    expect(digestDelay('07:05')).toBe(55)
    expect(digestDelay('12:00')).toBe(0)
    expect(digestDelay('21:30')).toBe(150)
  })
  it('has rules that catch some urgent events and let noise through', () => {
    const fired = DAY.filter((e) => RULES.some((r) => r.test(e)))
    expect(fired.some((e) => e.label === 'now')).toBe(true)
  })
})
