import { describe, expect, it } from 'vitest'
import { parseTurnOptions, resultMeta } from './turn-options'

const defaults = { model: 'claude-opus-5-5', effort: 'low' }

describe('parseTurnOptions', () => {
  it('falls back to the bridge defaults', () => {
    expect(parseTurnOptions({}, defaults)).toEqual({ ok: true, ...defaults })
  })

  it('accepts an allowlisted model and effort', () => {
    expect(parseTurnOptions({ model: 'claude-haiku-5-5', effort: 'medium' }, defaults)).toEqual({
      ok: true,
      model: 'claude-haiku-5-5',
      effort: 'medium',
    })
  })

  it.each([
    { model: 'claude-opus-5-5 --dangerously-skip-permissions' },
    { model: '--tools' },
    { model: 42 },
    { effort: 'max' },
    { effort: ['low'] },
  ])('rejects %j', (body) => {
    expect(parseTurnOptions(body, defaults).ok).toBe(false)
  })
})

describe('resultMeta', () => {
  it('sums input tokens across cache buckets and keeps API time separate', () => {
    const ev = {
      duration_api_ms: 1345,
      total_cost_usd: 0.0006,
      usage: { input_tokens: 2, cache_creation_input_tokens: 3091, cache_read_input_tokens: 649, output_tokens: 4 },
    }
    expect(resultMeta(ev, 2100)).toEqual({ totalMs: 2100, apiMs: 1345, inputTokens: 3742, outputTokens: 4, costUsd: 0.0006 })
  })

  it('reports nulls when the CLI omits fields', () => {
    expect(resultMeta({}, 10)).toEqual({ totalMs: 10, apiMs: null, inputTokens: null, outputTokens: null, costUsd: null })
  })
})
