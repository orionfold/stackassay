/**
 * Record Experiment 3: review agents on planted bugs. Each call is one reviewer reading the ticket, the repo's doc
 * and a diff (the clean reference solution, or one with a planted bug), with no tools. Calls go straight to
 * OpenRouter with the key from the repo-root .env; nothing here runs model-written code.
 *
 *   pnpm --filter factory-lab record:review -- [--models haiku,sonnet] [--runs 3] [--max-usd 2]
 *
 * Resumable: calls already in src/traces/review.json are skipped.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { openRouterKey } from '../../harness-lab/sandbox/sandbox'
import { applyBug, BUGS, namesBug } from '../factory/bugs'
import { diffTrees, MODELS, parseVerdict, type ModelKey } from '../factory/pipeline'
import { loadTasks } from '../factory/tasks'
import type { ReviewCall } from '../src/traces/types'

const argv = process.argv.slice(2).filter((a) => a !== '--')
const opt = (name: string, dflt: string) => (argv.includes(`--${name}`) ? argv[argv.indexOf(`--${name}`) + 1] : dflt)
const models = opt('models', 'haiku,sonnet').split(',') as ModelKey[]
const runs = Number(opt('runs', '3'))
const maxUsd = Number(opt('max-usd', '2'))

export const REVIEW_SYSTEM = 'You are the code reviewer in a software factory. You get a ticket, the repository doc that sets its rules, and the change as a unified diff. Check the change against the ticket and every rule in the doc. Reply with the first line exactly APPROVE or REQUEST CHANGES, then a short list of concrete problems (file, what is wrong, what it should do). Approve only if the change is correct.'

const docOf = (files: Record<string, string>) => Object.entries(files).filter(([p]) => p.startsWith('docs/')).map(([p, c]) => `--- ${p} ---\n${c}`).join('\n')

const OUT = new URL('../src/traces/review.json', import.meta.url)
const data: { calls: ReviewCall[] } = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { calls: [] }
const keyOf = (c: { task: string; diff: string; model: string; run: number }) => `${c.task}|${c.diff}|${c.model}|${c.run}`
const done = new Set(data.calls.map(keyOf))
const key = openRouterKey()

const work = loadTasks().flatMap((t) => {
  const solved = { ...t.files, ...t.solution }
  const variants = [{ id: 'clean', bug: null as (typeof BUGS)[number] | null, files: solved }, ...BUGS.filter((b) => b.task === t.id).map((b) => ({ id: b.id, bug: b, files: applyBug(solved, b) }))]
  return variants.flatMap((v) => models.flatMap((m) => Array.from({ length: runs }, (_, i) => ({ t, v, m, run: i + 1 }))))
}).filter((w) => !done.has(keyOf({ task: w.t.id, diff: w.v.id, model: MODELS[w.m], run: w.run })))

let spent = 0
console.log(`${work.length} review calls to record`)
for (let i = 0; i < work.length; i += 6) {
  if (spent >= maxUsd) {
    console.log(`budget reached ($${spent.toFixed(3)})`)
    break
  }
  await Promise.all(work.slice(i, i + 6).map(async ({ t, v, m, run }) => {
    const prompt = `Ticket:\n${t.tickets.normal}\n\nRepository docs:\n${docOf(t.files)}\n\nThe change:\n${diffTrees(t.files, v.files)}`
    const started = performance.now()
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODELS[m], messages: [{ role: 'system', content: REVIEW_SYSTEM }, { role: 'user', content: prompt }], max_tokens: 6000, usage: { include: true } }),
    })
    const ms = Math.round(performance.now() - started)
    if (!r.ok) {
      console.error(`${t.id} ${v.id} ${m}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`)
      return
    }
    const j = (await r.json()) as { choices: { message: { content: string } }[]; usage?: { prompt_tokens: number; completion_tokens: number; cost?: number } }
    const text = j.choices[0]?.message.content ?? ''
    const parsed = parseVerdict(text)
    const verdict = parsed === 'none' ? 'unparsed' : parsed
    const call: ReviewCall = {
      task: t.id, diff: v.id, bug: v.bug?.id ?? null, model: MODELS[m], run, verdict,
      named: v.bug !== null && verdict === 'REQUEST CHANGES' && namesBug(text, v.bug),
      text: text.slice(0, 2500), promptTokens: j.usage?.prompt_tokens ?? 0, completionTokens: j.usage?.completion_tokens ?? 0, costUsd: j.usage?.cost ?? 0, ms,
      recordedAt: new Date().toISOString(),
    }
    spent += call.costUsd
    data.calls.push(call)
  }))
  writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n')
  console.log(`${data.calls.length} calls recorded, $${spent.toFixed(3)} this invocation`)
}
