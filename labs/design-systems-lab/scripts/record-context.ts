/**
 * Record Experiment 1 (Context arena): the same UI briefs, with Primer handed to the model four ways.
 *
 *   pnpm --filter design-systems-lab record:context [-- --runs 2 --limit 8]
 *
 * Arms (every arm gets the same task and the same rule: use Primer components and Primer CSS variables only):
 *   none      nothing beyond the rule: the model relies on what it already knows about Primer
 *   guide     Primer's own AI-facing docs shipped in @primer/primitives: DESIGN_TOKENS_GUIDE.md + DESIGN_TOKENS_SPEC.md
 *             (a single-file spec, the DESIGN.md pattern)
 *   manifest  a compact manifest built from Primer's generated/components.json (components + prop names) and the
 *             full list of token names
 *   tools     MCP-style lookup on demand: list_components, get_component, find_tokens, answered from the same manifest
 *
 * Model: Haiku 5.5 through the model bridge (:8787) to OpenRouter, effort none. Scoring: src/lib/score.ts against
 * src/primer/manifest.json. Results: src/traces/context.json (merged by brief, arm, run).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { BRIEFS } from '../src/lib/briefs'
import { extractCode, scoreComponents, scoreTokens, type Manifest } from '../src/lib/score'
import manifestJson from '../src/primer/manifest.json'
import type { ContextArm, ContextRun } from '../src/traces/types'

const m = manifestJson as Manifest
const args = process.argv.slice(2).filter((a) => a !== '--')
const opt = (n: string, d: string) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d)
const runs = Number(opt('runs', '2'))
const limit = Number(opt('limit', String(BRIEFS.length)))
const only = opt('arms', 'none,guide,manifest,tools').split(',') as ContextArm[]
const MODEL = 'anthropic/claude-haiku-5.5'
const OUT = new URL('../src/traces/context.json', import.meta.url)
const MAX_TOOL_ROUNDS = 10

const RULE = `You build UI with GitHub's Primer design system: React components from @primer/react (v38) and Primer Primitives CSS variables (v11).
Reply with exactly one \`\`\`tsx block: a default-exported React component that imports only from 'react' and '@primer/react'. If you need custom styles, add one \`\`\`css block of plain CSS and reference its classes with className.
Use Primer components wherever one fits. Every color, spacing, radius, border, shadow and font value must be a Primer CSS variable (var(--…)); never write raw values like hex colors or px sizes. Do not explain.`

const primDocs = (f: string) => readFileSync(new URL(`../node_modules/@primer/primitives/${f}`, import.meta.url), 'utf8')
const stable = m.components.filter((c) => c.importPath === '@primer/react' && c.status !== 'deprecated')
const compactComponents = stable
  .map((c) => `${c.name}(${c.props.map((p) => p.name).join(', ')})${c.subcomponents.length ? `\n  ${c.subcomponents.map((s) => `${s.name}(${s.props.map((p) => p.name).join(', ')})`).join('\n  ')}` : ''}`)
  .join('\n')
const tokenNames = Object.keys(m.tokens).join(' ')

function system(arm: ContextArm): string {
  if (arm === 'guide') return `${RULE}\n\n# Primer design token guide (from @primer/primitives)\n\n${primDocs('DESIGN_TOKENS_GUIDE.md')}\n\n${primDocs('DESIGN_TOKENS_SPEC.md')}`
  if (arm === 'manifest') return `${RULE}\n\n# @primer/react components and their props (from Primer's generated/components.json)\n\n${compactComponents}\n\n# Every Primer CSS variable (light theme)\n\n${tokenNames}`
  if (arm === 'tools') return `${RULE}\n\nLook things up before you write code: list_components for what exists, get_component for a component's props, find_tokens for CSS variable names. Then reply with the code.`
  return RULE
}

const TOOLS = [
  { type: 'function', function: { name: 'list_components', description: 'List every @primer/react component with its status.', parameters: { type: 'object', properties: {} } } },
  { type: 'function', function: { name: 'get_component', description: 'Props (with types) and subcomponents of one @primer/react component.', parameters: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] } } },
  { type: 'function', function: { name: 'find_tokens', description: 'Find Primer CSS variables whose name contains every word of the query, e.g. "bgColor danger" or "space". Returns names with light-theme values.', parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } } },
]

function runTool(name: string, rawArgs: string): string {
  let a: { name?: string; query?: string } = {}
  try {
    a = JSON.parse(rawArgs || '{}')
  } catch {
    return 'error: arguments must be JSON'
  }
  if (name === 'list_components') return stable.map((c) => `${c.name} (${c.status})`).join('\n')
  if (name === 'get_component') {
    const c = m.components.find((x) => x.name.toLowerCase() === String(a.name ?? '').toLowerCase())
    if (!c) return `No component named ${a.name}. Call list_components.`
    const props = (ps: typeof c.props) => ps.map((p) => `  ${p.name}${p.required ? ' (required)' : ''}: ${p.type}`).join('\n')
    return `${c.name} — import from '${c.importPath}' (${c.status})\n${props(c.props)}${c.subcomponents.map((s) => `\n${s.name}\n${props(s.props)}`).join('')}`
  }
  if (name === 'find_tokens') {
    const words = String(a.query ?? '').toLowerCase().split(/[\s,.-]+/).filter(Boolean)
    const hits = Object.entries(m.tokens).filter(([k]) => words.every((w) => k.toLowerCase().includes(w)))
    return hits.length ? hits.slice(0, 30).map(([k, v]) => `${k}: ${v}`).join('\n') + (hits.length > 30 ? `\n… ${hits.length - 30} more; narrow the query` : '') : 'No tokens match. Try fewer or broader words.'
  }
  return `unknown tool ${name}`
}

type Msg = { role: string; content: string | null; tool_calls?: { id: string; type: 'function'; function: { name: string; arguments: string } }[]; tool_call_id?: string }
interface Meta { apiMs: number; inputTokens: number | null; outputTokens: number | null; costUsd: number | null }

async function post<T>(path: string, body: unknown): Promise<T & { error?: string }> {
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(`http://127.0.0.1:8787${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    const json = (await r.json()) as T & { error?: string }
    if (r.ok || attempt >= 3) return r.ok ? json : { ...json, error: json.error ?? `bridge ${r.status}` }
    await new Promise((res) => setTimeout(res, 2000 * attempt))
  }
}

const load = (): ContextRun[] => (existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as { runs: ContextRun[] }).runs : [])
const key = (r: Pick<ContextRun, 'brief' | 'arm' | 'run'>) => `${r.brief}|${r.arm}|${r.run}`
const done = new Map(load().map((r) => [key(r), r]))

let n = 0
const total = runs * limit * only.length
for (let run = 1; run <= runs; run++) {
  for (const brief of BRIEFS.slice(0, limit)) {
    for (const arm of only) {
      n++
      if (done.has(key({ brief: brief.id, arm, run }))) continue
      const rec = { brief: brief.id, arm, run, model: MODEL, text: '', toolCalls: [] as string[], calls: 0, ms: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, error: null as string | null }
      const add = (meta: Meta | undefined) => {
        rec.calls++
        rec.ms += meta?.apiMs ?? 0
        rec.inputTokens += meta?.inputTokens ?? 0
        rec.outputTokens += meta?.outputTokens ?? 0
        rec.costUsd += meta?.costUsd ?? 0
      }
      if (arm !== 'tools') {
        const r = await post<{ text: string; meta: Meta }>('/api/or-turn', { model: MODEL, effort: 'none', system: system(arm), prompt: brief.text })
        add(r.meta)
        rec.text = r.text ?? ''
        rec.error = r.error ?? null
      } else {
        const messages: Msg[] = [{ role: 'system', content: system(arm) }, { role: 'user', content: brief.text }]
        for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
          const last = round === MAX_TOOL_ROUNDS
          const r = await post<{ message: Msg | null; meta: Meta }>('/api/or-tools', { model: MODEL, effort: 'none', messages, tools: last ? [] : TOOLS, tool_choice: 'auto' })
          add(r.meta)
          if (r.error || !r.message) {
            rec.error = r.error ?? 'no message'
            break
          }
          const calls = r.message.tool_calls ?? []
          if (!calls.length) {
            rec.text = r.message.content ?? ''
            break
          }
          messages.push({ role: 'assistant', content: r.message.content ?? null, tool_calls: calls })
          for (const tc of calls) {
            rec.toolCalls.push(`${tc.function.name}(${tc.function.arguments})`)
            messages.push({ role: 'tool', tool_call_id: tc.id, content: runTool(tc.function.name, tc.function.arguments) })
          }
        }
      }
      const code = extractCode(rec.text)
      const full: ContextRun = { ...rec, ms: Math.round(rec.ms), components: scoreComponents(code.tsx, m), tokens: scoreTokens(code, m) }
      done.set(key(full), full)
      writeFileSync(OUT, JSON.stringify({ model: MODEL, primer: m.source, runs: [...done.values()] }, null, 1) + '\n')
      const c = full.components
      const t = full.tokens
      console.log(`[${n}/${total}] r${run} ${brief.id.padEnd(14)} ${arm.padEnd(8)} imports ${c.imports.length} badImp ${c.unknownImports.length} badProps ${c.unknownProps.length} badEl ${c.unknownElements.length} | tok ${t.token} inv ${t.invented} raw ${t.raw} | ${full.inputTokens}in ${full.calls}calls ${full.ms}ms${full.error ? ' ERR ' + full.error : ''}`)
    }
  }
}
