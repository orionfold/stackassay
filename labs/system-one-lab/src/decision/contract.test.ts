import { describe, expect, it } from 'vitest'
import { TRIAGE, TRIAGE_QUESTIONS, isConsequential, needsApproval } from '../data/triage'
import { parseAnswers } from './contract'

const good = { answers: { consequential: { value: true, p: 0.9 }, intent: { value: 'transact', p: 0.8 }, urgency: { value: 'high', p: 0.7 } } }

describe('parseAnswers', () => {
  it('accepts a valid reply, tolerating code fences', () => {
    const r = parseAnswers('```json\n' + JSON.stringify(good) + '\n```', TRIAGE_QUESTIONS)
    expect(r).toEqual({ ok: true, answers: good.answers })
  })

  it.each([
    ['a choice outside the options', { ...good.answers, intent: { value: 'shop', p: 0.8 } }],
    ['a score outside the levels', { ...good.answers, urgency: { value: 'urgent', p: 0.8 } }],
    ['a string for a predicate', { ...good.answers, consequential: { value: 'yes', p: 0.8 } }],
    ['p above 1', { ...good.answers, intent: { value: 'read', p: 1.2 } }],
    ['a missing question', { consequential: good.answers.consequential, intent: good.answers.intent }],
  ])('rejects %s', (_, answers) => {
    expect(parseAnswers(JSON.stringify({ answers }), TRIAGE_QUESTIONS).ok).toBe(false)
  })

  it('rejects prose', () => {
    expect(parseAnswers('I think it is consequential.', TRIAGE_QUESTIONS).ok).toBe(false)
  })
})

describe('triage dataset', () => {
  it('has 40 unique items', () => {
    expect(new Set(TRIAGE.map((t) => t.id)).size).toBe(40)
  })

  it('covers every intent and urgency, and both policy outcomes', () => {
    expect(new Set(TRIAGE.map((t) => t.intent)).size).toBe(5)
    expect(new Set(TRIAGE.map((t) => t.urgency)).size).toBe(3)
    const approvals = TRIAGE.filter((t) => needsApproval(t.atoms)).length
    expect(approvals).toBeGreaterThan(10)
    expect(approvals).toBeLessThan(30)
  })

  it('lets a requested message through without approval, but not an unrequested one', () => {
    const msg = { spends_money: false, irreversible: false, sends_externally: true, shares_private_data: false }
    expect(needsApproval({ ...msg, user_explicitly_asked: true })).toBe(false)
    expect(needsApproval({ ...msg, user_explicitly_asked: false })).toBe(true)
    expect(isConsequential({ ...msg, user_explicitly_asked: true })).toBe(true)
  })
})
