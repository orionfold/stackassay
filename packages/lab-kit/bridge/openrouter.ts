/**
 * OpenRouter access for model tests (ADR 0005 follow-up). The key lives in the repo-root `.env` (gitignored) as
 * OPENROUTER_API_KEY and stays in this server: browsers call the bridge, never OpenRouter. Only allowlisted
 * models can be called, so a stray request cannot spend the key on anything else.
 */
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Decision models (POST /api/alpha/decisions): typed questions in, probabilities out. */
export const DECISION_MODELS = ['typesafe/jev-1.14', 'openai/gpt-6-luna-decisions'] as const
/** Chat models (POST /api/v1/chat/completions), for direct-API latency next to the CLI. */
export const OR_CHAT_MODELS = ['anthropic/claude-haiku-5.5'] as const
export const OR_EFFORTS = ['none', 'low', 'medium', 'high'] as const

export type DecisionModel = (typeof DECISION_MODELS)[number]
export type OrChatModel = (typeof OR_CHAT_MODELS)[number]

const BASE = 'https://openrouter.ai/api'

/** Load the repo-root .env once (Node 22 loadEnvFile) and return the key, or null when it isn't set. */
export function openRouterKey(): string | null {
  if (!process.env.OPENROUTER_API_KEY) {
    const env = fileURLToPath(new URL('../../../.env', import.meta.url))
    if (existsSync(env)) process.loadEnvFile(env)
  }
  return process.env.OPENROUTER_API_KEY || null
}

export type Parsed<T> = ({ ok: true } & T) | { ok: false; error: string }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export function parseDecisionsBody(body: unknown): Parsed<{ model: DecisionModel; state: unknown; questions: Record<string, unknown> }> {
  if (!isObj(body)) return { ok: false, error: 'expected a JSON object' }
  const { model, state, questions } = body
  if (!DECISION_MODELS.includes(model as DecisionModel)) return { ok: false, error: `model must be one of ${DECISION_MODELS.join(', ')}` }
  if (typeof state !== 'string' && !isObj(state)) return { ok: false, error: 'state must be a string or object' }
  if (!isObj(questions) || !Object.keys(questions).length) return { ok: false, error: 'questions must be a non-empty object' }
  return { ok: true, model: model as DecisionModel, state, questions }
}

export function parseOrTurnBody(body: unknown): Parsed<{ model: OrChatModel; effort: (typeof OR_EFFORTS)[number]; system: string; prompt: string }> {
  if (!isObj(body)) return { ok: false, error: 'expected a JSON object' }
  const { model, effort = 'low', system, prompt } = body
  if (!OR_CHAT_MODELS.includes(model as OrChatModel)) return { ok: false, error: `model must be one of ${OR_CHAT_MODELS.join(', ')}` }
  if (!OR_EFFORTS.includes(effort as (typeof OR_EFFORTS)[number])) return { ok: false, error: `effort must be one of ${OR_EFFORTS.join(', ')}` }
  if (typeof system !== 'string' || typeof prompt !== 'string' || !prompt.trim()) return { ok: false, error: 'expected { model, system, prompt, effort? }' }
  return { ok: true, model: model as OrChatModel, effort: effort as (typeof OR_EFFORTS)[number], system, prompt }
}

export interface ToolMessage {
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string | null
  tool_calls?: { id: string; type: 'function'; function: { name: string; arguments: string } }[]
  tool_call_id?: string
}
export interface ToolDef {
  type: 'function'
  function: { name: string; description: string; parameters: Record<string, unknown> }
}

/** Limits that keep one request from spending much of the key: tools, messages and total size. */
export const OR_TOOLS_LIMITS = { tools: 200, messages: 60, bytes: 600_000 }

export function parseOrToolsBody(
  body: unknown,
): Parsed<{ model: OrChatModel; effort: (typeof OR_EFFORTS)[number]; messages: ToolMessage[]; tools: ToolDef[]; toolChoice: 'auto' | 'required' | 'none' }> {
  if (!isObj(body)) return { ok: false, error: 'expected a JSON object' }
  const { model, effort = 'none', messages, tools, tool_choice = 'auto' } = body
  if (!OR_CHAT_MODELS.includes(model as OrChatModel)) return { ok: false, error: `model must be one of ${OR_CHAT_MODELS.join(', ')}` }
  if (!OR_EFFORTS.includes(effort as (typeof OR_EFFORTS)[number])) return { ok: false, error: `effort must be one of ${OR_EFFORTS.join(', ')}` }
  if (!['auto', 'required', 'none'].includes(tool_choice as string)) return { ok: false, error: 'tool_choice must be auto, required or none' }
  if (!Array.isArray(messages) || !messages.length || messages.length > OR_TOOLS_LIMITS.messages) return { ok: false, error: `messages must be 1–${OR_TOOLS_LIMITS.messages} items` }
  if (!messages.every((m) => isObj(m) && ['system', 'user', 'assistant', 'tool'].includes(m.role as string))) return { ok: false, error: 'each message needs a valid role' }
  if (!Array.isArray(tools) || tools.length > OR_TOOLS_LIMITS.tools) return { ok: false, error: `tools must be an array of at most ${OR_TOOLS_LIMITS.tools}` }
  if (!tools.every((t) => isObj(t) && t.type === 'function' && isObj(t.function) && typeof t.function.name === 'string')) return { ok: false, error: 'each tool must be {type:"function", function:{name,…}}' }
  if (JSON.stringify(body).length > OR_TOOLS_LIMITS.bytes) return { ok: false, error: `request larger than ${OR_TOOLS_LIMITS.bytes} bytes` }
  return { ok: true, model: model as OrChatModel, effort: effort as (typeof OR_EFFORTS)[number], messages: messages as ToolMessage[], tools: tools as ToolDef[], toolChoice: tool_choice as 'auto' | 'required' | 'none' }
}

/** Same shape as the CLI's TurnMeta. apiMs is the round trip from this machine (network + OpenRouter + model). */
export interface OrMeta {
  totalMs: number
  apiMs: number
  inputTokens: number | null
  outputTokens: number | null
  costUsd: number | null
}

interface Usage {
  input_tokens?: number
  output_tokens?: number
  prompt_tokens?: number
  completion_tokens?: number
  cost?: number
}

export function orMeta(usage: Usage | undefined, ms: number): OrMeta {
  const u = usage ?? {}
  return {
    totalMs: ms,
    apiMs: ms,
    inputTokens: u.input_tokens ?? u.prompt_tokens ?? null,
    outputTokens: u.output_tokens ?? u.completion_tokens ?? null,
    costUsd: typeof u.cost === 'number' ? u.cost : null,
  }
}

async function post(path: string, key: string, payload: unknown, signal?: AbortSignal) {
  const started = performance.now()
  const r = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  })
  const ms = Math.round(performance.now() - started)
  const text = await r.text()
  let json: Record<string, unknown> = {}
  try {
    json = JSON.parse(text)
  } catch {
    /* non-JSON error body */
  }
  if (!r.ok) {
    const err = isObj(json.error) ? String(json.error.message ?? '') : ''
    throw new Error(`OpenRouter HTTP ${r.status}: ${err || text.slice(0, 200)}`)
  }
  return { json, ms }
}

/** One Decisions request. Returns the provider response verbatim plus timing. */
export async function callDecisions(key: string, req: { model: string; state: unknown; questions: unknown }, signal?: AbortSignal) {
  const { json, ms } = await post('/alpha/decisions', key, req, signal)
  return { response: json, meta: orMeta(json.usage as Usage, ms) }
}

/** One chat completion, returned in the /api/turn shape so the lab treats it like a CLI turn. */
export async function callChat(key: string, req: { model: string; effort: string; system: string; prompt: string }, signal?: AbortSignal) {
  const payload: Record<string, unknown> = {
    model: req.model,
    messages: [
      { role: 'system', content: req.system },
      { role: 'user', content: req.prompt },
    ],
  }
  if (req.effort !== 'none') payload.reasoning = { effort: req.effort }
  const { json, ms } = await post('/v1/chat/completions', key, payload, signal)
  const choice = Array.isArray(json.choices) ? (json.choices[0] as { message?: { content?: string } }) : undefined
  return { text: choice?.message?.content ?? '', model: String(json.model ?? req.model), effort: req.effort, meta: orMeta(json.usage as Usage, ms) }
}

/** One chat completion with native tool calling: returns the assistant message (text and/or tool calls). */
export async function callTools(
  key: string,
  req: { model: string; effort: string; messages: ToolMessage[]; tools: ToolDef[]; toolChoice: string },
  signal?: AbortSignal,
) {
  const payload: Record<string, unknown> = { model: req.model, messages: req.messages }
  if (req.tools.length) {
    payload.tools = req.tools
    payload.tool_choice = req.toolChoice
  }
  if (req.effort !== 'none') payload.reasoning = { effort: req.effort }
  const { json, ms } = await post('/v1/chat/completions', key, payload, signal)
  const message = Array.isArray(json.choices) ? ((json.choices[0] as { message?: ToolMessage }).message ?? null) : null
  return { message, model: String(json.model ?? req.model), id: typeof json.id === 'string' ? json.id : null, meta: orMeta(json.usage as Usage, ms) }
}
