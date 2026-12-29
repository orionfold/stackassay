/**
 * An OpenAI-compatible chat endpoint backed by the Claude Code subscription (headless `claude -p`, no tools), so a
 * harness that speaks the OpenAI API (τ²-bench through LiteLLM) can run text-only roles, such as a simulated user
 * or a judge, at no per-call cost. Pure request parsing and prompt rendering live here so they can be unit tested.
 *
 * Differences from a native API call, which experiments must disclose:
 * - `claude -p` takes one prompt, so earlier turns are rendered as a transcript inside it;
 * - the CLI has no temperature setting, so sampling is the CLI's default;
 * - tool calls are refused: this endpoint serves text-only roles.
 */
import { BRIDGE_MODELS, type BridgeModel, type TurnMeta } from './turn-options'

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool' | 'developer'
  content: string | { type: string; text?: string }[] | null
}

export const CHAT_LIMITS = { messages: 200, bytes: 400_000 }

export type ParsedChat = { ok: true; model: BridgeModel; messages: ChatMessage[] } | { ok: false; status: number; error: string }

const text = (c: ChatMessage['content']): string =>
  typeof c === 'string' ? c : Array.isArray(c) ? c.map((p) => (p.type === 'text' ? (p.text ?? '') : '')).join('') : ''

export function parseChatBody(body: unknown): ParsedChat {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return { ok: false, status: 400, error: 'expected a JSON object' }
  const b = body as Record<string, unknown>
  // LiteLLM sends the model without its provider prefix; accept either form.
  const model = String(b.model ?? '').replace(/^(openai|claude-code)\//, '')
  if (!(BRIDGE_MODELS as readonly string[]).includes(model)) return { ok: false, status: 400, error: `model must be one of ${BRIDGE_MODELS.join(', ')}` }
  if (Array.isArray(b.tools) && b.tools.length) return { ok: false, status: 400, error: 'tools are not supported: this endpoint serves text-only roles' }
  if (b.stream === true) return { ok: false, status: 400, error: 'streaming is not supported' }
  const messages = b.messages
  if (!Array.isArray(messages) || !messages.length || messages.length > CHAT_LIMITS.messages) return { ok: false, status: 400, error: `messages must be 1–${CHAT_LIMITS.messages} items` }
  if (!messages.every((m) => typeof m === 'object' && m && ['system', 'developer', 'user', 'assistant', 'tool'].includes((m as ChatMessage).role))) return { ok: false, status: 400, error: 'each message needs a valid role' }
  if (JSON.stringify(body).length > CHAT_LIMITS.bytes) return { ok: false, status: 413, error: `request larger than ${CHAT_LIMITS.bytes} bytes` }
  return { ok: true, model: model as BridgeModel, messages: messages as ChatMessage[] }
}

/**
 * System messages become the system prompt. The rest become a transcript in one prompt: the caller's `user`
 * messages are the other party, its `assistant` messages are the model's own earlier turns.
 */
export function renderChat(messages: ChatMessage[]): { system: string; prompt: string } {
  const system = messages.filter((m) => m.role === 'system' || m.role === 'developer').map((m) => text(m.content)).join('\n\n')
  const turns = messages.filter((m) => m.role === 'user' || m.role === 'assistant')
  if (turns.length === 1 && turns[0].role === 'user') return { system, prompt: text(turns[0].content) }
  const lines = turns.map((m) => `${m.role === 'user' ? 'Other party' : 'You'}: ${text(m.content)}`)
  return {
    system,
    prompt: `The conversation so far:\n\n${lines.join('\n\n')}\n\nWrite your next message in this conversation, as yourself. Reply with the message text only.`,
  }
}

export function chatCompletion(content: string, model: string, meta: TurnMeta) {
  return {
    id: `cc-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    object: 'chat.completion',
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }],
    usage: { prompt_tokens: meta.inputTokens ?? 0, completion_tokens: meta.outputTokens ?? 0, total_tokens: (meta.inputTokens ?? 0) + (meta.outputTokens ?? 0) },
    // List-price estimate the CLI reports; the subscription is not billed per call.
    subscription: { listPriceUsd: meta.costUsd, apiMs: meta.apiMs },
  }
}

/** A counting semaphore: at most `n` CLI processes at once from this endpoint, so a sandboxed run cannot
 *  monopolise the subscription. */
export function limiter(n: number) {
  let active = 0
  const queue: (() => void)[] = []
  return async <T>(fn: () => Promise<T>): Promise<T> => {
    if (active >= n) await new Promise<void>((r) => queue.push(r))
    active++
    try {
      return await fn()
    } finally {
      active--
      queue.shift()?.()
    }
  }
}
