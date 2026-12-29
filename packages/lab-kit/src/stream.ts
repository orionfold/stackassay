/**
 * Token-stream simulation and live streaming helpers.
 *
 * Scripted outputs are replayed at a fixed tokens-per-second rate so formats can be
 * compared fairly (same model speed, different verbosity). Token counts are an
 * approximation (~4 chars/token), labelled as such in the UI.
 */

export const approxTokens = (s: string) => Math.ceil(s.length / 4)

/** Split text into token-sized chunks (~4 chars), keeping whitespace attached. */
export function chunkTokens(text: string): string[] {
  const out: string[] = []
  const re = /\s*\S{1,4}|\s+/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) out.push(m[0])
  return out
}

export interface StreamHandle {
  cancel: () => void
}

/**
 * Replay `text` chunk by chunk at `tps` tokens/sec. `onChunk` receives the
 * accumulated text so far. Returns a handle to cancel.
 */
export function replay(
  text: string,
  tps: number,
  onChunk: (acc: string, done: boolean) => void,
): StreamHandle {
  const chunks = chunkTokens(text)
  let i = 0
  let acc = ''
  let cancelled = false
  const start = performance.now()
  let raf = 0
  const tick = () => {
    if (cancelled) return
    const due = Math.min(chunks.length, Math.floor(((performance.now() - start) / 1000) * tps))
    if (due > i) {
      while (i < due) acc += chunks[i++]
      onChunk(acc, i >= chunks.length)
    }
    if (i < chunks.length) raf = requestAnimationFrame(tick)
  }
  if (chunks.length === 0) onChunk('', true)
  else raf = requestAnimationFrame(tick)
  return {
    cancel: () => {
      cancelled = true
      cancelAnimationFrame(raf)
    },
  }
}

export type LiveFormat = 'openui' | 'jsonrender' | 'a2ui' | 'html' | 'feedforward' | 'blanks'

/** Is the local server running with an API key? */
export async function liveAvailable(): Promise<boolean> {
  try {
    const r = await fetch('/api/health')
    if (!r.ok) return false
    const j = (await r.json()) as { live?: boolean }
    return !!j.live
  } catch {
    return false
  }
}

/**
 * Stream a live generation from the local model bridge, which drives the user's logged-in
 * Claude Code CLI (subscription auth, no API key). The bridge sends plain text deltas.
 * `format` is informational; `system` carries the format's generated system prompt.
 */
export function live(
  _format: LiveFormat,
  prompt: string,
  onChunk: (acc: string, done: boolean) => void,
  onError: (msg: string) => void,
  system: string,
): StreamHandle {
  const ctrl = new AbortController()
  ;(async () => {
    try {
      const r = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ system, prompt }),
        signal: ctrl.signal,
      })
      if (!r.ok || !r.body) throw new Error(`HTTP ${r.status}: ${await r.text()}`)
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader()
      let acc = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        acc += value
        onChunk(acc, false)
      }
      onChunk(acc, true)
    } catch (e) {
      if ((e as Error).name !== 'AbortError') onError((e as Error).message)
    }
  })()
  return { cancel: () => ctrl.abort() }
}

/** Models the bridge accepts per request (mirrors bridge/turn-options.ts). */
export type BridgeModel = 'claude-haiku-5-5' | 'claude-sonnet-5-5' | 'claude-opus-5-5'
export type BridgeEffort = 'low' | 'medium' | 'high'

/** Timing and usage the bridge reports per turn. `apiMs` excludes CLI start-up. */
export interface TurnMeta {
  totalMs: number
  apiMs: number | null
  inputTokens: number | null
  outputTokens: number | null
  costUsd: number | null
}

export interface TurnResult {
  text: string
  model: string
  effort: string
  meta: TurnMeta
}

/**
 * One non-streaming step through the model bridge (`/api/turn`). Omit `model` / `effort` to use the
 * bridge defaults. Throws with the bridge's message on failure.
 */
export async function turn(
  req: { system: string; prompt: string; image?: string; model?: BridgeModel; effort?: BridgeEffort },
  signal?: AbortSignal,
): Promise<TurnResult> {
  const r = await fetch('/api/turn', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(req),
    signal,
  })
  const raw = await r.text()
  let j: Partial<TurnResult> & { error?: string } = {}
  try {
    j = JSON.parse(raw)
  } catch {
    /* plain-text error */
  }
  if (!r.ok || typeof j.text !== 'string' || !j.meta) throw new Error(j.error ?? (raw || `bridge HTTP ${r.status}`))
  return j as TurnResult
}

/** Does the bridge have an OpenRouter key for model tests (repo-root .env)? */
export async function openRouterAvailable(): Promise<boolean> {
  try {
    const r = await fetch('/api/health')
    if (!r.ok) return false
    return !!((await r.json()) as { openrouter?: boolean }).openrouter
  } catch {
    return false
  }
}

async function postJson<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal })
  const raw = await r.text()
  let j: T & { error?: string }
  try {
    j = JSON.parse(raw)
  } catch {
    throw new Error(raw || `bridge HTTP ${r.status}`)
  }
  if (!r.ok || j.error) throw new Error(j.error ?? `bridge HTTP ${r.status}`)
  return j
}

/**
 * One OpenRouter Decisions request through the bridge (`/api/decisions`) for an allowlisted decision model.
 * Returns the provider response verbatim; meta.apiMs is the round trip from the bridge.
 */
export function decisions(
  req: { model: string; state: string | Record<string, unknown>; questions: Record<string, unknown> },
  signal?: AbortSignal,
): Promise<{ response: unknown; meta: TurnMeta }> {
  return postJson('/api/decisions', req, signal)
}

/** Like turn(), but a direct API call to an allowlisted OpenRouter chat model (`/api/or-turn`). */
export function orTurn(req: { system: string; prompt: string; model: string; effort?: string }, signal?: AbortSignal): Promise<TurnResult> {
  return postJson('/api/or-turn', req, signal)
}
