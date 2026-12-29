/**
 * Record Live decision traces through the model bridge, for Scripted mode.
 *
 *   pnpm --filter system-one-lab record -- <set> <model> <effort> [concurrency]
 *   e.g. record -- triage claude-haiku-5-5 low
 *        record -- triage typesafe/jev-1.14 none            (OpenRouter Decisions API)
 *        record -- triage anthropic/claude-haiku-5.5 low    (OpenRouter, direct API)
 *
 * Needs the bridge on :8787 (pnpm dev); OpenRouter models also need OPENROUTER_API_KEY in the repo-root .env. Uses the same decide() as Live mode. Traces for the same
 * set/model/effort are replaced; everything else in recorded.json is kept.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { TRIAGE } from '../src/data/triage.ts'
import { decide, pool, type Callers } from '../src/decision/run.ts'
import { engineOf, type Effort, type Model, type SetName, type TraceFile } from '../src/traces/types.ts'

const FILE = new URL('../src/traces/recorded.json', import.meta.url)
const [set, model, effort, conc = '4'] = process.argv.slice(2).filter((a) => a !== '--') as [SetName, Model, Effort, string?]
if (!set || !model || !effort) {
  console.error('usage: record <triage|holistic|atomic> <model> <none|low|medium|high> [concurrency]')
  process.exit(1)
}

async function post<T>(path: string, req: unknown): Promise<T> {
  const r = await fetch(`http://127.0.0.1:8787${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(req),
  })
  const raw = await r.text()
  if (!r.ok) throw new Error(raw.slice(0, 300))
  return JSON.parse(raw) as T
}
const callers: Callers = {
  cli: (req) => post('/api/turn', req),
  orChat: (req) => post('/api/or-turn', req),
  decisions: (req) => post('/api/decisions', req),
}

let done = 0
const traces = await pool(TRIAGE, Number(conc), (item) => decide(callers, item, set, model, effort), (t) => {
  done++
  process.stdout.write(`\r${set} ${model} ${effort}: ${done}/${TRIAGE.length}${t.error ? ` (error on ${t.itemId})` : ''}   `)
})
process.stdout.write('\n')

let file: TraceFile = { recordedAt: '', via: '', traces: [] }
try {
  file = JSON.parse(readFileSync(FILE, 'utf8'))
} catch {
  /* first run */
}
file.traces = [...file.traces.filter((t) => !(t.set === set && t.model === model && t.effort === effort)), ...traces]
file.recordedAt = new Date().toISOString().slice(0, 10)
file.via = 'model bridge, one call per item: claude CLI (Claude Code subscription) for claude-* models; OpenRouter (Decisions API or direct chat API) for the rest'
if (engineOf(model) !== 'cli') console.log(`OpenRouter cost for this run: $${traces.reduce((a, t) => a + (t.meta.costUsd ?? 0), 0).toFixed(5)}`)
writeFileSync(FILE, JSON.stringify(file, null, 1) + '\n')
const errors = traces.filter((t) => t.error).length
console.log(`wrote ${traces.length} traces (${errors} errors) to src/traces/recorded.json`)
