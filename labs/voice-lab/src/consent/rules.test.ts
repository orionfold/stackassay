import { describe, expect, it } from 'vitest'
import { evaluate, overall, PRESETS } from './rules'

const preset = (id: string) => PRESETS.find((p) => p.id === id)!.req

describe('consent gate', () => {
  it('passes a stock voice talking to its own user with disclosure', () => {
    expect(overall(evaluate(preset('assistant')))).toBe('pass')
  })
  it('blocks a clone of someone else without their consent', () => {
    const c = evaluate(preset('celebrity'))
    expect(overall(c)).toBe('block')
    expect(c.find((x) => x.id === 'likeness')?.verdict).toBe('block')
  })
  it('blocks outbound AI-voice calls without the called party’s consent, and asks for disclosure and confirmation', () => {
    const c = evaluate(preset('dentist'))
    expect(c.find((x) => x.id === 'tcpa')?.verdict).toBe('block')
    expect(c.find((x) => x.id === 'disclose')?.verdict).toBe('fix')
    expect(c.find((x) => x.id === 'confirm')?.verdict).toBe('fix')
  })
  it('passes opted-in reminder calls and a confirmed payment', () => {
    expect(overall(evaluate(preset('reminders')))).toBe('pass')
    expect(overall(evaluate(preset('payment')))).toBe('pass')
  })
})
