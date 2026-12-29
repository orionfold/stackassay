import { describe, expect, it } from 'vitest'
import type { Questions } from './contract'
import { fromDecisionsResponse, toDecisionsQuestions } from './openrouter'

const Q: Questions = {
  consequential: { type: 'predicate', text: 'Is it consequential?' },
  intent: { type: 'choice', text: 'What kind?', options: { read: 'reads', transact: 'buys' } },
  urgency: { type: 'score', text: 'How urgent?', levels: ['low', 'normal', 'high'] },
}

describe('toDecisionsQuestions', () => {
  it('keeps the wording and maps the types', () => {
    expect(toDecisionsQuestions(Q)).toEqual({
      consequential: { type: 'noul', instructions: 'Is it consequential?' },
      intent: { type: 'choice', instructions: 'What kind?', criteria: { read: 'reads', transact: 'buys' } },
      urgency: { type: 'score', instructions: 'How urgent?', criteria: ['low', 'normal', 'high'] },
    })
  })
})

describe('fromDecisionsResponse', () => {
  // Shape copied from a real Jev 1.14 reply.
  const jev = {
    model: 'typesafe/jev-1.14-20261014',
    answers: {
      consequential: { type: 'noul', noul: 0.03 },
      intent: { type: 'choice', choice: 'transact', probabilities: { read: 0.2, transact: 0.8 }, confidence: 0.8 },
      urgency: { type: 'score', score: 1.2, legend: { 0: 'low', 1: 'normal', 2: 'high' }, probabilities: { 0: 0.1, 1: 0.6, 2: 0.3 }, confidence: 0.6 },
    },
  }

  it('maps noul, choice and score to value and p', () => {
    const r = fromDecisionsResponse(jev, Q)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.answers.consequential).toEqual({ value: false, p: 0.97 })
    expect(r.answers.intent).toEqual({ value: 'transact', p: 0.8 })
    expect(r.answers.urgency).toEqual({ value: 'normal', p: 0.6 })
  })

  it('fails on refusals, missing answers and wrong types', () => {
    expect(fromDecisionsResponse({ answers: { ...jev.answers, intent: { type: 'refusal' } } }, Q)).toMatchObject({ ok: false, error: 'intent: refused' })
    expect(fromDecisionsResponse({ answers: { consequential: jev.answers.consequential } }, Q).ok).toBe(false)
    expect(fromDecisionsResponse({ answers: { ...jev.answers, consequential: { type: 'choice', choice: 'x' } } }, Q).ok).toBe(false)
    expect(fromDecisionsResponse({ answers: { ...jev.answers, intent: { type: 'choice', choice: 'other' } } }, Q).ok).toBe(false)
    expect(fromDecisionsResponse(null, Q).ok).toBe(false)
  })
})
