/**
 * Record the Tool-count cliff experiment: each request × catalog size × mode × run, one call at a time.
 *
 *   pnpm --filter agents-lab record:tools [-- --runs 2 --limit 60]
 *
 * Modes. all: every tool definition in the request's set goes in the API `tools` list. search: the model gets only
 * find_tools; the bridge returns the 5 best matches from the same set, and a second call chooses among them.
 * Model: Haiku 5.5 through the model bridge (:8787) with native tool calling, tool_choice required, effort none.
 * Results: src/traces/tools.json (merged by request, size, mode, run).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { toToolDef, type CatalogTool } from '../src/tools/catalog'
import { REQUESTS } from '../src/tools/requests'
import { FIND_TOOLS_DEF, searchTools, SIZES, toolSet } from '../src/tools/toolsets'
import type { ToolMode, ToolRun } from '../src/traces/types'

const args = process.argv.slice(2).filter((a) => a !== '--')
const opt = (n: string, d: string) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d)
const runs = Number(opt('runs', '2'))
const limit = Number(opt('limit', String(REQUESTS.length)))
const MODEL = 'anthropic/claude-haiku-5.5'
const OUT = new URL('../src/traces/tools.json', import.meta.url)
const SYSTEM = 'You are a personal assistant with tools. Act on the user’s request by calling exactly one tool with its arguments. Never ask a question back.'
const SYSTEM_SEARCH = `${SYSTEM} Tools are loaded on demand: first call find_tools with a short description of the capability you need, then call the right tool.`

type Msg = { role: string; content: string | null; tool_calls?: { id: string; type: 'function'; function: { name: string; arguments: string } }[]; tool_call_id?: string }
interface Reply {
  message: Msg | null
  meta: { apiMs: number; inputTokens: number | null; outputTokens: number | null; costUsd: number | null }
  error?: string
}

async function call(messages: Msg[], tools: unknown[]): Promise<Reply> {
  const r = await fetch('http://127.0.0.1:8787/api/or-tools', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, effort: 'none', messages, tools, tool_choice: 'required' }),
  })
  const json = (await r.json()) as Reply
  if (!r.ok) return { message: null, meta: { apiMs: 0, inputTokens: null, outputTokens: null, costUsd: null }, error: json.error ?? `bridge ${r.status}` }
  return json
}

function argsOk(tool: CatalogTool | undefined, raw: string | undefined): boolean {
  if (!tool || raw === undefined) return false
  try {
    const a = JSON.parse(raw) as Record<string, unknown>
    return tool.required.every((k) => a[k] !== undefined && a[k] !== '')
  } catch {
    return false
  }
}

const load = (): ToolRun[] => (existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as { runs: ToolRun[] }).runs : [])
const key = (r: Pick<ToolRun, 'request' | 'size' | 'mode' | 'run'>) => `${r.request}|${r.size}|${r.mode}|${r.run}`
const done = new Map(load().map((r) => [key(r), r]))
const modes: ToolMode[] = ['all', 'search']

let n = 0
const total = runs * limit * SIZES.length * modes.length
for (let run = 1; run <= runs; run++) {
  for (const req of REQUESTS.slice(0, limit)) {
    for (const size of SIZES) {
      for (const mode of modes) {
        n++
        if (done.has(key({ request: req.id, size, mode, run }))) continue
        const set = toolSet(req.tool, size)
        const rec: ToolRun = { request: req.id, target: req.tool, size, mode, run, chosen: null, correct: false, argsOk: false, calls: 0, ms: 0, inputTokens: 0, costUsd: 0, retrieved: null, searchQuery: null, error: null }
        const add = (r: Reply) => {
          rec.calls++
          rec.ms += r.meta.apiMs
          rec.inputTokens += r.meta.inputTokens ?? 0
          rec.costUsd += r.meta.costUsd ?? 0
        }
        if (mode === 'all') {
          const r = await call([{ role: 'system', content: SYSTEM }, { role: 'user', content: req.text }], set.map(toToolDef))
          add(r)
          rec.error = r.error ?? null
          const tc = r.message?.tool_calls?.[0]
          rec.chosen = tc?.function.name ?? null
          rec.argsOk = argsOk(set.find((c) => c.name === rec.chosen), tc?.function.arguments)
        } else {
          const first = await call([{ role: 'system', content: SYSTEM_SEARCH }, { role: 'user', content: req.text }], [FIND_TOOLS_DEF])
          add(first)
          const fc = first.message?.tool_calls?.[0]
          let query = req.text
          try {
            query = (JSON.parse(fc?.function.arguments ?? '{}') as { query?: string }).query ?? req.text
          } catch {
            /* keep the request text */
          }
          rec.searchQuery = query
          const found = searchTools(set, query)
          rec.retrieved = found.some((c) => c.name === req.tool)
          if (first.error || !fc) rec.error = first.error ?? 'no find_tools call'
          else {
            const second = await call(
              [
                { role: 'system', content: SYSTEM_SEARCH },
                { role: 'user', content: req.text },
                { role: 'assistant', content: null, tool_calls: [fc] },
                { role: 'tool', tool_call_id: fc.id, content: `Loaded ${found.length} tools: ${found.map((c) => c.name).join(', ')}` },
              ],
              found.map(toToolDef),
            )
            add(second)
            rec.error = second.error ?? null
            const tc = second.message?.tool_calls?.[0]
            rec.chosen = tc?.function.name ?? null
            rec.argsOk = argsOk(found.find((c) => c.name === rec.chosen), tc?.function.arguments)
          }
        }
        rec.correct = rec.chosen === req.tool
        rec.ms = Math.round(rec.ms)
        done.set(key(rec), rec)
        writeFileSync(OUT, JSON.stringify({ model: MODEL, runs: [...done.values()] }, null, 1) + '\n')
        console.log(`[${n}/${total}] run ${run} ${req.id} n=${String(size).padStart(3)} ${mode.padEnd(6)} ${rec.correct ? 'ok  ' : 'MISS'} ${String(rec.chosen).padEnd(24)} ${rec.ms}ms ${rec.inputTokens}tok${rec.retrieved === false ? ' (not retrieved)' : ''}${rec.error ? ' ERR ' + rec.error : ''}`)
      }
    }
  }
}
