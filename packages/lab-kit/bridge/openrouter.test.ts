import { describe, expect, it } from 'vitest'
import { OR_TOOLS_LIMITS, orMeta, parseDecisionsBody, parseOrToolsBody, parseOrTurnBody } from './openrouter'

describe('parseDecisionsBody', () => {
  const questions = { q: { type: 'noul', instructions: 'Is it?' } }
  it('accepts an allowlisted model', () => {
    const r = parseDecisionsBody({ model: 'typesafe/jev-1.14', state: 'x', questions })
    expect(r.ok).toBe(true)
  })
  it('rejects models outside the allowlist', () => {
    expect(parseDecisionsBody({ model: 'openai/gpt-6-pro', state: 'x', questions }).ok).toBe(false)
  })
  it('requires state and at least one question', () => {
    expect(parseDecisionsBody({ model: 'typesafe/jev-1.14', state: 1, questions }).ok).toBe(false)
    expect(parseDecisionsBody({ model: 'typesafe/jev-1.14', state: 'x', questions: {} }).ok).toBe(false)
  })
})

describe('parseOrTurnBody', () => {
  it('defaults effort to low', () => {
    const r = parseOrTurnBody({ model: 'anthropic/claude-haiku-5.5', system: 's', prompt: 'p' })
    expect(r).toMatchObject({ ok: true, effort: 'low' })
  })
  it('rejects unknown models and efforts', () => {
    expect(parseOrTurnBody({ model: 'anthropic/claude-opus-5.5', system: 's', prompt: 'p' }).ok).toBe(false)
    expect(parseOrTurnBody({ model: 'anthropic/claude-haiku-5.5', effort: 'max', system: 's', prompt: 'p' }).ok).toBe(false)
  })
})

describe('orMeta', () => {
  it('reads decisions and chat usage shapes', () => {
    expect(orMeta({ input_tokens: 10, output_tokens: 2, cost: 0.001 }, 120)).toEqual({ totalMs: 120, apiMs: 120, inputTokens: 10, outputTokens: 2, costUsd: 0.001 })
    expect(orMeta({ prompt_tokens: 5, completion_tokens: 3 }, 50)).toMatchObject({ inputTokens: 5, outputTokens: 3, costUsd: null })
    expect(orMeta(undefined, 9).inputTokens).toBeNull()
  })
})

describe('parseOrToolsBody', () => {
  const tool = { type: 'function', function: { name: 'get_weather', description: 'Weather', parameters: { type: 'object', properties: {} } } }
  const base = { model: 'anthropic/claude-haiku-5.5', messages: [{ role: 'user', content: 'hi' }], tools: [tool] }
  it('accepts an allowlisted model with tools', () => {
    const r = parseOrToolsBody(base)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.toolChoice).toBe('auto')
  })
  it('rejects other models, bad roles and malformed tools', () => {
    expect(parseOrToolsBody({ ...base, model: 'openai/gpt-6' }).ok).toBe(false)
    expect(parseOrToolsBody({ ...base, messages: [{ role: 'root', content: 'x' }] }).ok).toBe(false)
    expect(parseOrToolsBody({ ...base, tools: [{ name: 'x' }] }).ok).toBe(false)
  })
  it('caps tool count and request size', () => {
    expect(parseOrToolsBody({ ...base, tools: Array(OR_TOOLS_LIMITS.tools + 1).fill(tool) }).ok).toBe(false)
    expect(parseOrToolsBody({ ...base, messages: [{ role: 'user', content: 'x'.repeat(OR_TOOLS_LIMITS.bytes) }] }).ok).toBe(false)
  })
})
