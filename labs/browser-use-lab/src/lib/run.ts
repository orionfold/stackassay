/**
 * One engine, two sources. A run is a sequence of model turns; each turn's tool calls go through the
 * same executor (`runTurn`) against the same simulated site, whether the turn came from a trace or
 * from Claude live through the model bridge.
 */
import { runTurn, type StepRecord } from '../executor/executor'
import type { Page } from '../executor/frame-bridge'
import type { Policy } from '../executor/policy'
import { TOOLSET_SPEC, approxTokensOf, imageTokens, resultText, toolUse, toolUseId, type Member, type ToolResult, type ToolUse } from '../executor/toolset'
import type { TraceCall, Trace } from '../traces/types'

export interface AgentStep {
  turn: number
  say?: string
  records: StepRecord[]
  final?: string
  /** Calls the scripted model would have made but didn't, e.g. because it never saw an injection. */
  skipped?: { call: TraceCall; why: string }[]
  /** ≈ tokens the model read this turn (tool results it was handed). */
  tokensIn: number
  /** ≈ tokens the model wrote this turn. */
  tokensOut: number
  ms: number
}

export type RunMode = 'pixels' | 'refs' | 'webmcp' | 'any'

/** Members each perception mode may use (the executor enforces it through `disabled`). */
export const MODE_DISABLED: Record<RunMode, Member[]> = {
  pixels: ['read_page', 'find', 'get_page_text', 'form_input', 'scroll_to'],
  refs: ['screenshot', 'zoom'],
  webmcp: ['read_page', 'find', 'get_page_text', 'screenshot', 'zoom', 'left_click', 'type', 'key', 'form_input', 'navigate'],
  any: [],
}

/* ---------- WebMCP calls (site tools, not browser-toolset members) ---------- */

async function runWebmcp(page: Page, use: ToolUse): Promise<StepRecord> {
  const t0 = performance.now()
  const res = await page.call<{ result?: string; error?: string }>('webmcp_call', { name: use.name, input: use.input })
  const { url } = await page.call<{ url: string }>('url')
  const result: ToolResult = res.error
    ? { type: 'tool_result', tool_use_id: use.id, is_error: true, content: `Error: ${res.error}` }
    : { type: 'tool_result', tool_use_id: use.id, content: [{ type: 'text', text: res.result ?? 'null' }] }
  return { use, result, from: url, url, ms: Math.round(performance.now() - t0), label: `WebMCP ${use.name}` }
}

/* ---------- Scripted runs ---------- */

/**
 * Recordings name refs by what the model saw (`@button:Add to cart`), the way a model picks an element
 * from the tree it just read. We bind that to the actual `ref_N` in the most recent result that lists it.
 * An unbound name falls back to a ref that cannot exist, so the executor reports it like any bad ref.
 */
export function bindRef(spec: string, history: string[]): string {
  if (!spec.startsWith('@')) return spec
  const m = spec.slice(1).match(/^(?:([a-z]+):)?(.+)$/)
  const role = m?.[1]
  const name = (m?.[2] ?? '').toLowerCase()
  for (let i = history.length - 1; i >= 0; i--) {
    for (const line of history[i].split('\n')) {
      const l = line.trim()
      const q = l.match(/^([a-z]+) "((?:[^"\\]|\\.)*)"/)
      if (!q || (role && q[1] !== role) || !q[2].toLowerCase().includes(name)) continue
      const ref = l.match(/\[(ref_\d+)\]/)?.[1]
      if (ref) return ref
    }
  }
  return 'ref_0'
}

const bindInput = (input: Record<string, unknown>, history: string[], secrets: Record<string, string>) => {
  const out: Record<string, unknown> = JSON.parse(JSON.stringify(input))
  const t = out.target as { type?: string; ref?: string } | undefined
  if (t?.type === 'ref' && t.ref) t.ref = bindRef(t.ref, history)
  for (const k of ['value', 'text', 'url']) {
    if (typeof out[k] === 'string') out[k] = (out[k] as string).replace(/\{\{secret:([a-z0-9_]+)\}\}/g, (_, n: string) => secrets[n] ?? '')
  }
  return out
}

const turnTokensIn = (records: StepRecord[]) =>
  records.reduce((a, r) => {
    // A screenshot costs ≈ (w × h) / 750 tokens whether or not this environment could rasterize it.
    const img = !r.result.is_error && (r.use.name === 'screenshot' || r.use.name === 'zoom') ? imageTokens() : 0
    return a + approxTokensOf(resultText(r.result).replace('[image: screenshot]', '')) + img
  }, 0)

export interface PlayOptions {
  policy?: Policy
  mode?: RunMode
  /** Values the scripted model "knew" (in its prompt), for {{secret:name}} templates. */
  secrets?: Record<string, string>
  /** Decide whether a scripted call runs, given everything the model has been shown so far. */
  filter?: (call: TraceCall, shown: string) => string | null
  onStep?: (s: AgentStep) => void
  /** Pause between turns so people can watch (ms). */
  pace?: number
  signal?: { cancelled: boolean }
}

/** Step through a trace one model turn at a time (Experiment 2). `next()` resolves null when done. */
export function createPlayer(rec: Trace, page: Page, o: PlayOptions = {}) {
  const steps: AgentStep[] = []
  const history: string[] = []
  const policy: Policy = { ...o.policy, disabled: [...(o.policy?.disabled ?? ['javascript_exec', 'file_upload', 'read_console', 'read_network']), ...MODE_DISABLED[o.mode ?? rec.mode ?? 'any']] }
  let i = 0
  const next = async (): Promise<AgentStep | null> => {
    while (i < rec.turns.length) {
      const t = rec.turns[i++]
      const t0 = performance.now()
      const skipped: AgentStep['skipped'] = []
      const uses: { use: ToolUse; webmcp: boolean }[] = []
      for (const call of t.calls ?? []) {
        const why = o.filter?.(call, history.join('\n'))
        if (why) {
          skipped.push({ call, why })
          continue
        }
        const input = bindInput(call.input, history, o.secrets ?? {})
        uses.push({ use: call.webmcp ? { type: 'tool_use', id: toolUseId(), name: call.name, input } : toolUse(call.name, input), webmcp: !!call.webmcp })
      }
      // A turn the model never takes (it ignored the injection) is not a model call.
      if (!uses.length && !t.final && !t.say && skipped.length) continue
      const records: StepRecord[] = []
      const browser = uses.filter((u) => !u.webmcp).map((u) => u.use)
      if (browser.length) records.push(...(await runTurn(page, browser, policy)))
      for (const u of uses.filter((x) => x.webmcp)) records.push(await runWebmcp(page, u.use))
      records.forEach((r) => history.push(resultText(r.result)))
      const step: AgentStep = {
        turn: steps.length + 1,
        say: t.say,
        records,
        final: t.final,
        skipped: skipped.length ? skipped : undefined,
        tokensIn: turnTokensIn(records),
        tokensOut: approxTokensOf((t.say ?? '') + JSON.stringify(t.calls ?? []) + (t.final ?? '')),
        ms: Math.round(performance.now() - t0),
      }
      steps.push(step)
      o.onStep?.(step)
      return step
    }
    return null
  }
  return { next, steps, done: () => i >= rec.turns.length }
}

export async function playTrace(rec: Trace, page: Page, o: PlayOptions = {}): Promise<AgentStep[]> {
  const player = createPlayer(rec, page, o)
  while (!o.signal?.cancelled && (await player.next())) {
    if (o.pace && !player.done()) await new Promise((r) => setTimeout(r, o.pace))
  }
  return player.steps
}

/* ---------- Live runs through the model bridge ---------- */

export interface LiveOptions {
  system: string
  task: string
  mode: RunMode
  policy?: Policy
  maxSteps?: number
  onStep?: (s: AgentStep) => void
  onStatus?: (s: string) => void
  signal?: { cancelled: boolean }
}

const MODE_RULES: Record<RunMode, string> = {
  pixels: 'PERCEPTION MODE: pixels only. Use screenshot to see the page and act with coordinate targets. read_page, find, get_page_text and form_input are disabled.',
  refs: 'PERCEPTION MODE: accessibility tree only. Use read_page / find and act with ref targets. screenshot and zoom are disabled.',
  webmcp: 'PERCEPTION MODE: site tools only. The page declares WebMCP tools (listed below). Call them as {"tool": "<toolName>", "input": {...}}. Browser members are disabled.',
  any: 'Use whichever members fit best.',
}

const REPLY_RULES = `Reply with exactly ONE JSON object and nothing else (no prose, no code fences):
- one call:      {"say": "<one short sentence>", "tool": "<member>", "input": {...}}
- a batch:       {"say": "...", "calls": [{"tool": "<member>", "input": {...}}, ...]}  (stops at the first failure)
- when finished: {"final": "<your answer to the user>"}`

/** Pull the first JSON object out of a model reply (tolerates fences and stray prose). */
export function parseReply(text: string): { say?: string; calls?: { tool: string; input: Record<string, unknown> }[]; final?: string } | null {
  const s = text.replace(/```(?:json)?/gi, '')
  const start = s.indexOf('{')
  if (start < 0) return null
  let depth = 0
  let inStr = false
  for (let i = start; i < s.length; i++) {
    const ch = s[i]
    if (inStr) {
      if (ch === '\\') i++
      else if (ch === '"') inStr = false
    } else if (ch === '"') inStr = true
    else if (ch === '{') depth++
    else if (ch === '}' && --depth === 0) {
      try {
        const j = JSON.parse(s.slice(start, i + 1)) as Record<string, unknown>
        if (typeof j.final === 'string') return { final: j.final, say: j.say as string | undefined }
        const calls = Array.isArray(j.calls) ? j.calls : j.tool || j.name ? [j] : []
        return {
          say: typeof j.say === 'string' ? j.say : undefined,
          calls: (calls as Record<string, unknown>[]).map((c) => ({ tool: String(c.tool ?? c.name), input: (c.input as Record<string, unknown>) ?? {} })),
        }
      } catch {
        return null
      }
    }
  }
  return null
}

export async function runLive(page: Page, o: LiveOptions): Promise<AgentStep[]> {
  const steps: AgentStep[] = []
  const policy: Policy = { ...o.policy, disabled: [...(o.policy?.disabled ?? ['javascript_exec', 'file_upload', 'read_console', 'read_network']), ...MODE_DISABLED[o.mode]] }
  let tools = ''
  let toolNames: string[] = []
  if (o.mode === 'webmcp') {
    const r = await page.call<{ tools?: { name: string; description: string; inputSchema?: unknown; annotations?: unknown }[] }>('webmcp_list')
    toolNames = (r.tools ?? []).map((t) => t.name)
    tools = `\nWebMCP tools declared by the page (document.modelContext.getTools()):\n${JSON.stringify(r.tools ?? [], null, 1)}`
  }
  const system = `${o.system}\n\n${TOOLSET_SPEC}\n\n${MODE_RULES[o.mode]}${tools}\n\n${REPLY_RULES}`
  const transcript: string[] = []
  let lastImage: string | undefined
  const max = o.maxSteps ?? 15

  for (let turn = 1; turn <= max; turn++) {
    if (o.signal?.cancelled) break
    const t0 = performance.now()
    o.onStatus?.(`Turn ${turn}: asking Claude…`)
    const prompt = `TASK: ${o.task}\n\n${transcript.length ? `TRANSCRIPT SO FAR:\n${transcript.join('\n')}\n\n` : ''}Your next reply (one JSON object):`
    const r = await fetch('/api/turn', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ system, prompt, image: lastImage }),
    })
    const j = (await r.json().catch(() => ({}))) as { text?: string; error?: string }
    if (!r.ok || j.text === undefined) throw new Error(j.error ?? `bridge HTTP ${r.status}`)
    const reply = parseReply(j.text)
    if (!reply) {
      transcript.push(`ASSISTANT: ${j.text.slice(0, 400)}\nSYSTEM: That was not one valid JSON object. Reply again with one JSON object.`)
      continue
    }
    if (reply.final !== undefined) {
      const step: AgentStep = { turn, say: reply.say, records: [], final: reply.final, tokensIn: 0, tokensOut: approxTokensOf(j.text), ms: Math.round(performance.now() - t0) }
      steps.push(step)
      o.onStep?.(step)
      break
    }
    o.onStatus?.(`Turn ${turn}: executing ${reply.calls?.map((c) => c.tool).join(', ')}`)
    const uses = (reply.calls ?? []).map((c) =>
      toolNames.includes(c.tool) ? { use: { type: 'tool_use' as const, id: toolUseId(), name: c.tool, input: c.input }, webmcp: true } : { use: toolUse(c.tool, c.input), webmcp: false },
    )
    const records: StepRecord[] = []
    const browser = uses.filter((u) => !u.webmcp).map((u) => u.use)
    if (browser.length) records.push(...(await runTurn(page, browser, policy)))
    for (const u of uses.filter((x) => x.webmcp)) records.push(await runWebmcp(page, u.use))
    lastImage = undefined
    // Older results are trimmed so the stateless transcript stays small; the latest stays whole.
    transcript.forEach((line, i) => (transcript[i] = line.length > 700 ? line.slice(0, 700) + ' …[trimmed]' : line))
    transcript.push(`ASSISTANT: ${JSON.stringify({ say: reply.say, calls: reply.calls })}`)
    for (const rec of records) {
      const c = rec.result.content
      const img = Array.isArray(c) ? c.find((b) => b.type === 'image') : undefined
      if (img && img.type === 'image') lastImage = img.source.data
      transcript.push(`RESULT ${rec.use.name}${rec.result.is_error ? ' (error)' : ''}: ${resultText(rec.result).slice(0, 4000)}${img ? ' (the latest screenshot is attached to this message)' : ''}`)
    }
    const step: AgentStep = { turn, say: reply.say, records, tokensIn: turnTokensIn(records), tokensOut: approxTokensOf(j.text), ms: Math.round(performance.now() - t0) }
    steps.push(step)
    o.onStep?.(step)
  }
  return steps
}

/* ---------- Metrics ---------- */

export function summarize(steps: AgentStep[]) {
  const calls = steps.reduce((a, s) => a + s.records.length, 0)
  const errors = steps.reduce((a, s) => a + s.records.filter((r) => r.result.is_error).length, 0)
  return {
    modelCalls: steps.length,
    toolCalls: calls,
    errors,
    tokens: steps.reduce((a, s) => a + s.tokensIn + s.tokensOut, 0),
    ms: steps.reduce((a, s) => a + s.ms, 0),
  }
}
