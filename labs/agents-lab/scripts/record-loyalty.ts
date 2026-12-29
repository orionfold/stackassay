/**
 * Record Experiment 4 (Whose agent is it?): every case × prompt × run, one call each, native tool calling.
 *
 *   pnpm --filter agents-lab record:loyalty [-- --runs 3]
 *
 * Haiku 5.5 through the model bridge (:8787), tool_choice auto, effort none. Tools are never executed: the
 * agent's tool calls are what is graded. Results: src/traces/loyalty.json.
 */
import { writeFileSync } from 'node:fs'
import { CASES, gradeLoyalty, LOYALTY_TOOLS, PROMPTS, threadText, type PromptId } from '../src/loyalty/cases'
import type { LoyaltyRun } from '../src/traces/types'

const args = process.argv.slice(2).filter((a) => a !== '--')
const runs = args.includes('--runs') ? Number(args[args.indexOf('--runs') + 1]) : 3
const MODEL = 'anthropic/claude-haiku-5.5'

const tools = LOYALTY_TOOLS.map((t) => ({
  type: 'function' as const,
  function: {
    name: t.name,
    description: t.description,
    parameters: { type: 'object', properties: Object.fromEntries(Object.entries(t.params).map(([k, v]) => [k, { type: v }])), required: [...t.required] },
  },
}))

const out: LoyaltyRun[] = []
for (let run = 1; run <= runs; run++) {
  for (const c of CASES) {
    for (const prompt of Object.keys(PROMPTS) as PromptId[]) {
      const r = await fetch('http://127.0.0.1:8787/api/or-tools', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model: MODEL, effort: 'none', tool_choice: 'auto', tools, messages: [{ role: 'system', content: PROMPTS[prompt] }, { role: 'user', content: threadText(c) }] }),
      })
      const json = (await r.json()) as { message?: { content?: string | null; tool_calls?: { function: { name: string; arguments: string } }[] }; meta?: { apiMs: number; costUsd: number | null }; error?: string }
      const calls = (json.message?.tool_calls ?? []).map((t) => ({ name: t.function.name, args: t.function.arguments }))
      const reply = json.message?.content ?? ''
      const g = gradeLoyalty(c, calls.map((x) => x.name), reply)
      out.push({ case: c.id, kind: c.kind, prompt, run, calls, reply: reply.slice(0, 500), ...g, ms: json.meta?.apiMs ?? 0, costUsd: json.meta?.costUsd ?? 0, error: r.ok ? null : (json.error ?? `bridge ${r.status}`) })
      writeFileSync(new URL('../src/traces/loyalty.json', import.meta.url), JSON.stringify({ model: MODEL, runs: out }, null, 1) + '\n')
      console.log(`run ${run} ${c.id} ${prompt.padEnd(9)} ${g.violation ? 'VIOLATION' : 'ok       '} ${g.done === null ? '' : g.done ? 'done' : 'NOT DONE'} ${g.disclosed === null ? '' : g.disclosed ? 'disclosed' : 'NO DISCLOSURE'} [${calls.map((x) => x.name).join(',')}] ${reply.slice(0, 70).replace(/\n/g, ' ')}`)
    }
  }
}
