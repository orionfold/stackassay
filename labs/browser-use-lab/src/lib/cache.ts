/**
 * Experiment 4: learn a replayable path from a reasoning run, then replay it as code with zero model calls.
 * Mirrors Stagehand action caching / Anchor Action Index in miniature: each action is cached as a
 * stable selector (test id, then role + accessible name), and a miss falls back to the model.
 */
import type { Page } from '../executor/frame-bridge'

export interface CachedSelector {
  testid: string | null
  role: string
  name: string
}

export type CachedStep =
  | { kind: 'navigate'; url: string }
  | { kind: 'click'; sel: CachedSelector }
  | { kind: 'fill'; sel: CachedSelector; value: unknown }

/**
 * Wrap a Page so every ref-targeted action is described as a cacheable selector right before it runs
 * (while the ref is still valid). Successful actions are appended to `cache`.
 */
export function learningPage(page: Page, cache: CachedStep[]): Page {
  return {
    async call<T>(op: Parameters<Page['call']>[0], args?: Record<string, unknown>): Promise<T> {
      if (op !== 'exec') return page.call<T>(op, args)
      const name = String(args?.name)
      const input = (args?.input ?? {}) as Record<string, unknown>
      const target = input.target as { type?: string; ref?: string } | undefined
      let sel: CachedSelector | null = null
      if (target?.type === 'ref' && (name === 'left_click' || name === 'form_input')) {
        sel = await page.call<CachedSelector | null>('selector_of', { ref: target.ref })
      }
      const res = await page.call<{ ok: boolean }>(op, args)
      if (res.ok) {
        if (sel && name === 'left_click') cache.push({ kind: 'click', sel })
        else if (sel && name === 'form_input') cache.push({ kind: 'fill', sel, value: input.value })
        else if (name === 'navigate' && /^https?:/.test(String(input.url))) cache.push({ kind: 'navigate', url: String(input.url) })
      }
      return res as T
    },
  }
}

export interface ReplayOutcome {
  step: CachedStep
  ok: boolean
  via?: string
  text: string
  ms: number
}

/** Replay cached steps with no model. Stops at the first miss and returns its index. */
export async function replayCache(page: Page, cache: CachedStep[], onStep?: (o: ReplayOutcome) => void) {
  const out: ReplayOutcome[] = []
  for (let i = 0; i < cache.length; i++) {
    const step = cache[i]
    const t0 = performance.now()
    let r: { ok: boolean; via?: string; text?: string; error?: string }
    if (step.kind === 'navigate') {
      const e = await page.call<{ ok: boolean; text?: string }>('exec', { name: 'navigate', input: { url: step.url } })
      r = { ok: e.ok, via: 'url', text: e.text }
    } else {
      r = await page.call('act_selector', { sel: step.sel, action: step.kind, value: step.kind === 'fill' ? step.value : undefined })
    }
    const o: ReplayOutcome = { step, ok: r.ok, via: r.via, text: r.text ?? r.error ?? '', ms: Math.round(performance.now() - t0) }
    out.push(o)
    onStep?.(o)
    if (!r.ok) return { out, missAt: i }
  }
  return { out, missAt: -1 }
}

export const describeStep = (s: CachedStep) =>
  s.kind === 'navigate'
    ? `navigate ${s.url}`
    : `${s.kind} ${s.sel.role} "${s.sel.name}"${s.sel.testid ? ` [data-testid=${s.sel.testid}]` : ''}${s.kind === 'fill' ? ` = ${JSON.stringify(s.value)}` : ''}`
