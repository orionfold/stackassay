import { describe, expect, it } from 'vitest'
import { chatCompletion, limiter, parseChatBody, renderChat } from './openai-compat'

describe('parseChatBody', () => {
  const ok = { model: 'claude-haiku-5-5', messages: [{ role: 'user', content: 'hi' }] }

  it('accepts an allowlisted model with or without a provider prefix', () => {
    expect(parseChatBody(ok)).toMatchObject({ ok: true, model: 'claude-haiku-5-5' })
    expect(parseChatBody({ ...ok, model: 'openai/claude-haiku-5-5' })).toMatchObject({ ok: true })
  })

  it('refuses other models, tools, streaming and oversize bodies', () => {
    expect(parseChatBody({ ...ok, model: 'gpt-4.1' })).toMatchObject({ ok: false, status: 400 })
    expect(parseChatBody({ ...ok, tools: [{ type: 'function', function: { name: 'x' } }] })).toMatchObject({ ok: false, error: expect.stringContaining('tools') })
    expect(parseChatBody({ ...ok, stream: true })).toMatchObject({ ok: false })
    expect(parseChatBody({ ...ok, messages: [{ role: 'user', content: 'x'.repeat(400_001) }] })).toMatchObject({ ok: false, status: 413 })
    expect(parseChatBody({ ...ok, messages: [{ role: 'root', content: 'x' }] })).toMatchObject({ ok: false })
  })
})

describe('renderChat', () => {
  it('passes a single user message through unchanged', () => {
    expect(renderChat([{ role: 'system', content: 'Be a customer.' }, { role: 'user', content: 'Hi! How can I help?' }])).toEqual({ system: 'Be a customer.', prompt: 'Hi! How can I help?' })
  })

  it('renders later turns as a transcript with the model as “You”', () => {
    const r = renderChat([
      { role: 'system', content: 'Be a customer.' },
      { role: 'user', content: 'Hi! How can I help?' },
      { role: 'assistant', content: 'I want to return a lamp.' },
      { role: 'user', content: [{ type: 'text', text: 'Your email, please?' }] },
    ])
    expect(r.system).toBe('Be a customer.')
    expect(r.prompt).toContain('Other party: Hi! How can I help?\n\nYou: I want to return a lamp.\n\nOther party: Your email, please?')
    expect(r.prompt).toMatch(/Reply with the message text only\.$/)
  })
})

describe('chatCompletion and limiter', () => {
  it('shapes an OpenAI response with usage from the CLI', () => {
    const r = chatCompletion('Sure.', 'claude-haiku-5-5', { totalMs: 10, apiMs: 8, inputTokens: 120, outputTokens: 4, costUsd: 0.0001 })
    expect(r.choices[0].message).toEqual({ role: 'assistant', content: 'Sure.' })
    expect(r.usage).toEqual({ prompt_tokens: 120, completion_tokens: 4, total_tokens: 124 })
  })

  it('runs at most n at once', async () => {
    const run = limiter(2)
    let active = 0
    let peak = 0
    const job = () => run(async () => {
      active++
      peak = Math.max(peak, active)
      await new Promise((r) => setTimeout(r, 5))
      active--
    })
    await Promise.all([job(), job(), job(), job(), job()])
    expect(peak).toBe(2)
  })
})
