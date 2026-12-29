/**
 * One decision call per item through the model bridge, to whichever engine the model names: Claude via the CLI,
 * a decision model via OpenRouter's Decisions API, or Claude by direct API via OpenRouter. Shared by Live mode in the browser and the recorder
 * script, so Scripted traces come from exactly the code path Live uses.
 */
import { ATOMIC_QUESTIONS, HOLISTIC_QUESTIONS, TRIAGE_QUESTIONS, stateOf, type TriageItem } from '../data/triage'
import { engineOf, type DecisionModel, type DecisionTrace, type Effort, type Meta, type Model, type SetName } from '../traces/types'
import { DECISION_SYSTEM, decisionPrompt, type Questions } from './contract'
import { toDecisionsQuestions, type DecisionsQuestion } from './openrouter'

export const SETS: Record<SetName, Questions> = {
  triage: TRIAGE_QUESTIONS,
  holistic: HOLISTIC_QUESTIONS,
  atomic: ATOMIC_QUESTIONS,
}

export type TurnFn = (req: { system: string; prompt: string; model: Model; effort: Effort }, signal?: AbortSignal) => Promise<{ text: string; meta: Meta }>
export type DecisionsFn = (
  req: { model: DecisionModel; state: string; questions: Record<string, DecisionsQuestion> },
  signal?: AbortSignal,
) => Promise<{ response: unknown; meta: Meta }>

/** How to reach each engine; the browser and the recorder supply their own. */
export interface Callers {
  cli: TurnFn
  orChat: TurnFn
  decisions: DecisionsFn
}

export async function decide(
  callers: Callers,
  item: TriageItem,
  set: SetName,
  model: Model,
  effort: Effort,
  signal?: AbortSignal,
): Promise<DecisionTrace> {
  const started = performance.now()
  try {
    const engine = engineOf(model)
    if (engine === 'decisions') {
      const r = await callers.decisions({ model: model as DecisionModel, state: stateOf(item), questions: toDecisionsQuestions(SETS[set]) }, signal)
      return { itemId: item.id, set, model, effort, raw: JSON.stringify(r.response), meta: r.meta }
    }
    const call = engine === 'cli' ? callers.cli : callers.orChat
    const r = await call({ system: DECISION_SYSTEM, prompt: decisionPrompt(stateOf(item), SETS[set]), model, effort }, signal)
    return { itemId: item.id, set, model, effort, raw: r.text, meta: r.meta }
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    const totalMs = Math.round(performance.now() - started)
    return {
      itemId: item.id,
      set,
      model,
      effort,
      raw: '',
      meta: { totalMs, apiMs: null, inputTokens: null, outputTokens: null, costUsd: null },
      error: (e as Error).message,
    }
  }
}

/** Run `fn` over `items` with at most `limit` in flight; `onEach` fires as each finishes. */
export async function pool<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>, onEach?: (r: R, t: T) => void): Promise<R[]> {
  const out: R[] = Array.from({ length: items.length })
  let next = 0
  const worker = async () => {
    while (next < items.length) {
      const i = next++
      out[i] = await fn(items[i])
      onEach?.(out[i], items[i])
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return out
}
