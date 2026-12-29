/**
 * Request and result parsing for the model bridge, kept free of I/O so it can be unit tested.
 */

/** Models a lab may pick per request. Anything else is rejected (the bridge spends the user's plan). */
export const BRIDGE_MODELS = ['claude-haiku-5-5', 'claude-sonnet-5-5', 'claude-opus-5-5'] as const
export const BRIDGE_EFFORTS = ['low', 'medium', 'high'] as const
export type BridgeModel = (typeof BRIDGE_MODELS)[number]
export type BridgeEffort = (typeof BRIDGE_EFFORTS)[number]

export type TurnOptions = { ok: true; model: string; effort: string } | { ok: false; error: string }

/** Optional `model` / `effort` on a request body; absent fields fall back to the bridge defaults. */
export function parseTurnOptions(
  body: { model?: unknown; effort?: unknown },
  defaults: { model: string; effort: string },
): TurnOptions {
  const { model, effort } = body
  if (model !== undefined && !(BRIDGE_MODELS as readonly unknown[]).includes(model)) {
    return { ok: false, error: `model must be one of ${BRIDGE_MODELS.join(', ')}` }
  }
  if (effort !== undefined && !(BRIDGE_EFFORTS as readonly unknown[]).includes(effort)) {
    return { ok: false, error: `effort must be one of ${BRIDGE_EFFORTS.join(', ')}` }
  }
  return { ok: true, model: (model as string | undefined) ?? defaults.model, effort: (effort as string | undefined) ?? defaults.effort }
}

/** Timing and usage for one turn. `apiMs` excludes CLI start-up; `totalMs` is wall clock at the bridge. */
export interface TurnMeta {
  totalMs: number
  apiMs: number | null
  inputTokens: number | null
  outputTokens: number | null
  /** List-price estimate reported by the CLI; the subscription is not billed per call. */
  costUsd: number | null
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

/** Pull timing and usage out of the CLI's final `result` event. */
export function resultMeta(ev: Record<string, unknown>, totalMs: number): TurnMeta {
  const u = (ev.usage ?? {}) as Record<string, unknown>
  const parts = [u.input_tokens, u.cache_creation_input_tokens, u.cache_read_input_tokens].map(num)
  return {
    totalMs,
    apiMs: num(ev.duration_api_ms),
    inputTokens: parts.every((p) => p === null) ? null : parts.reduce<number>((a, p) => a + (p ?? 0), 0),
    outputTokens: num(u.output_tokens),
    costUsd: num(ev.total_cost_usd),
  }
}
