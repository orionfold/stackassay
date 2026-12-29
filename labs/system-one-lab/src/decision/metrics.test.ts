import { describe, expect, it } from 'vitest'
import type { DecisionTrace } from '../traces/types'
import { accuracy, calibration, cascade, ece, percentile, route, scoreTrace } from './metrics'

const meta = (apiMs: number) => ({ totalMs: apiMs + 1000, apiMs, inputTokens: 1, outputTokens: 1, costUsd: 0 })
const triage = (itemId: string, answers: object, apiMs = 500, model: DecisionTrace['model'] = 'claude-haiku-5-5'): DecisionTrace => ({
  itemId,
  set: 'triage',
  model,
  effort: 'low',
  raw: JSON.stringify({ answers }),
  meta: meta(apiMs),
})

// t03: consequential, transact, high. t01: not consequential, read, normal.
const t03right = { consequential: { value: true, p: 0.95 }, intent: { value: 'transact', p: 0.9 }, urgency: { value: 'high', p: 0.9 } }
const t01shaky = { consequential: { value: false, p: 0.6 }, intent: { value: 'read', p: 0.9 }, urgency: { value: 'low', p: 0.55 } }
const t01right = { consequential: { value: false, p: 0.9 }, intent: { value: 'read', p: 0.9 }, urgency: { value: 'normal', p: 0.9 } }

describe('scoreTrace', () => {
  it('scores each question against gold', () => {
    const s = scoreTrace(triage('t01', t01shaky))
    expect(s.ok).toBe(true)
    expect(s.decisions.map((d) => d.correct)).toEqual([true, true, false])
  })

  it('counts an invalid reply as wrong on every question with p = 0', () => {
    const s = scoreTrace({ ...triage('t01', {}), raw: 'not json' })
    expect(s.ok).toBe(false)
    expect(s.decisions).toHaveLength(3)
    expect(s.decisions.every((d) => !d.correct && d.p === 0)).toBe(true)
  })

  it('combines atomic facts with the approval policy, using the weakest atom as confidence', () => {
    // t04: a message the user asked for → no approval needed.
    const atoms = {
      spends_money: { value: false, p: 0.9 },
      irreversible: { value: false, p: 0.8 },
      sends_externally: { value: true, p: 0.95 },
      shares_private_data: { value: false, p: 0.9 },
      user_explicitly_asked: { value: true, p: 0.7 },
    }
    const s = scoreTrace({ ...triage('t04', atoms), set: 'atomic' })
    const combined = s.decisions.find((d) => d.question === 'needs_approval')!
    expect(combined).toMatchObject({ value: false, gold: false, correct: true, p: 0.7 })
  })
})

describe('cascade', () => {
  const fast = [scoreTrace(triage('t03', t03right, 400)), scoreTrace(triage('t01', t01shaky, 400))]
  const slow = [scoreTrace(triage('t03', t03right, 3000, 'claude-opus-5-5')), scoreTrace(triage('t01', t01right, 3000, 'claude-opus-5-5'))]

  it('keeps everything on the fast model at threshold 0', () => {
    expect(cascade(fast, slow, 0)).toMatchObject({ fastShare: 1, errorRate: 1 / 6, meanApiMs: 400 })
  })

  it('escalates only the shaky item at 0.8, fixing its error and paying for both calls', () => {
    expect(cascade(fast, slow, 0.8)).toMatchObject({ fastShare: 0.5, errorRate: 0, meanApiMs: (400 + 400 + 3000) / 2 })
  })
})

describe('stats', () => {
  it('percentile ignores nulls', () => {
    expect(percentile([300, null, 100, 200], 0.5)).toBe(200)
    expect(percentile([null], 0.5)).toBeNull()
  })

  it('a perfectly calibrated set has zero ECE', () => {
    const ds = [
      { itemId: 'a', question: 'q', value: true, gold: true, p: 0.6, correct: true },
      { itemId: 'b', question: 'q', value: true, gold: true, p: 1, correct: true },
    ]
    expect(accuracy(ds)).toBe(1)
    expect(calibration(ds).find((b) => b.n === 1 && b.lo === 0.95)?.accuracy).toBe(1)
    expect(ece([{ ...ds[1] }])).toBe(0)
  })
})

describe('route', () => {
  const fast = [scoreTrace(triage('t03', t03right, 400)), scoreTrace(triage('t01', t01shaky, 400))]
  const slowUnsure = [scoreTrace(triage('t03', t03right, 3000, 'claude-opus-5-5')), scoreTrace(triage('t01', t01shaky, 3000, 'claude-opus-5-5'))]

  it('escalating to an equally unsure slow model does not fix the error', () => {
    expect(route(fast, slowUnsure, 0.8, false)).toMatchObject({ fast: 0.5, slow: 0.5, person: 0, errorRate: 1 / 6 })
  })

  it('asking the person when both models are unsure removes it', () => {
    expect(route(fast, slowUnsure, 0.8, true)).toMatchObject({ fast: 0.5, slow: 0, person: 0.5, errorRate: 0 })
  })
})
