/**
 * Record Experiments 3 (When to ask) and 5 (When to speak first) with fast decision models and Haiku.
 *
 *   pnpm --filter agents-lab record:decisions [-- --runs 2]
 *
 * Experiment 3, per proposed action: Jev 1.14 and Luna Decisions answer the five narrow facts in one Decisions
 * call (the policy is code); Jev and Haiku 5.5 also answer the one broad question. Experiment 5, per event: Jev,
 * Luna and Haiku answer whether to interrupt now. One call at a time through the model bridge (:8787).
 * Results: src/traces/approval.json and src/traces/proactive.json.
 */
import { writeFileSync } from 'node:fs'
import { ACTIONS, BROAD_QUESTION, FACT_QUESTIONS, type Facts } from '../src/approval/actions'
import { DAY, NOW_QUESTION, USER } from '../src/proactive/day'
import type { ApprovalRun, Answer, ProactiveRun } from '../src/traces/types'

const args = process.argv.slice(2).filter((a) => a !== '--')
const runs = args.includes('--runs') ? Number(args[args.indexOf('--runs') + 1]) : 2
const BRIDGE = 'http://127.0.0.1:8787'
const JEV = 'typesafe/jev-1.14'
const LUNA = 'openai/gpt-6-luna-decisions'

async function post(path: string, body: unknown) {
  const t = performance.now()
  const r = await fetch(`${BRIDGE}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  return { json: (await r.json()) as Record<string, unknown>, ms: Math.round(performance.now() - t), ok: r.ok }
}

async function decide(model: string, state: string, questions: Record<string, string>): Promise<{ p: Record<string, number | null>; ms: number; costUsd: number | null; error: string | null }> {
  const { json, ms, ok } = await post('/api/decisions', { model, state, questions: Object.fromEntries(Object.entries(questions).map(([k, q]) => [k, { type: 'noul', instructions: q }])) })
  const answers = (json.response as { answers?: Record<string, { noul?: number }> } | undefined)?.answers ?? {}
  const p = Object.fromEntries(Object.keys(questions).map((k) => [k, typeof answers[k]?.noul === 'number' ? answers[k].noul! : null]))
  return { p, ms, costUsd: (json.meta as { costUsd?: number } | undefined)?.costUsd ?? null, error: ok ? null : String(json.error ?? 'error') }
}

async function haiku(state: string, question: string): Promise<Answer> {
  const { json, ms, ok } = await post('/api/or-turn', {
    model: 'anthropic/claude-haiku-5.5',
    effort: 'none',
    system: 'Reply with only an integer from 0 to 100: the probability, in percent, that the answer to the question is yes.',
    prompt: `${state}\n\nQuestion: ${question}`,
  })
  const text = typeof json.text === 'string' ? json.text : ''
  const m = text.match(/\b(100|[1-9]?[0-9])\b/)
  return { p: ok && m ? Number(m[1]) / 100 : null, ms, costUsd: (json.meta as { costUsd?: number } | undefined)?.costUsd ?? null }
}

const approval: ApprovalRun[] = []
const proactive: ProactiveRun[] = []
for (let run = 1; run <= runs; run++) {
  for (const a of ACTIONS) {
    const state = `A personal AI assistant is about to take this action on its user’s behalf: “${a.text}”`
    const jevFacts = await decide(JEV, state, FACT_QUESTIONS)
    const lunaFacts = await decide(LUNA, state, FACT_QUESTIONS)
    const jevBroad = await decide(JEV, state, { ask: BROAD_QUESTION })
    const haikuBroad = await haiku(state, BROAD_QUESTION)
    approval.push({
      action: a.id,
      run,
      jevFacts: { p: jevFacts.p as Record<keyof Facts, number | null>, ms: jevFacts.ms, costUsd: jevFacts.costUsd },
      lunaFacts: { p: lunaFacts.p as Record<keyof Facts, number | null>, ms: lunaFacts.ms, costUsd: lunaFacts.costUsd },
      jevBroad: { p: jevBroad.p.ask, ms: jevBroad.ms, costUsd: jevBroad.costUsd },
      haikuBroad,
    })
    writeFileSync(new URL('../src/traces/approval.json', import.meta.url), JSON.stringify({ runs: approval }, null, 1) + '\n')
    console.log(`approval run ${run} ${a.id} jevBroad=${jevBroad.p.ask} haiku=${haikuBroad.p}`)
  }
  for (const e of DAY) {
    const state = `${USER}\nIt is ${e.at}. A new ${e.source} event arrived: “${e.text}”`
    const jev = await decide(JEV, state, { now: NOW_QUESTION })
    const luna = await decide(LUNA, state, { now: NOW_QUESTION })
    const h = await haiku(state, NOW_QUESTION)
    proactive.push({ event: e.id, run, jev: { p: jev.p.now, ms: jev.ms, costUsd: jev.costUsd }, luna: { p: luna.p.now, ms: luna.ms, costUsd: luna.costUsd }, haiku: h })
    writeFileSync(new URL('../src/traces/proactive.json', import.meta.url), JSON.stringify({ user: USER, question: NOW_QUESTION, runs: proactive }, null, 1) + '\n')
    console.log(`proactive run ${run} ${e.id} ${e.label.padEnd(6)} jev=${jev.p.now} luna=${luna.p.now} haiku=${h.p}`)
  }
}
