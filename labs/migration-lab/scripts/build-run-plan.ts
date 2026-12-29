/**
 * Experiment 9, how few calls settle a switch. Every plan is replayed on the stored answers of the eleven models
 * (100 cases, four trials each, graded by the lab's own grader) and set against what all four trials decided.
 * Free and offline. Run: `pnpm --filter migration-lab build:run-plan`.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { kindOf, verdictOf } from '../src/lib/analysis'
import { type Check, passes } from '../src/lib/grade'
import { recordLines } from '../src/lib/record-line'
import { better, earlyNoGo, firstTrials, mean, quantile, type Passes } from '../src/lib/run-plan'
import type { Kind, RunPlan } from '../src/traces/types'

const root = join(import.meta.dirname, '..')
const json = (p: string) => JSON.parse(readFileSync(join(root, p), 'utf8'))
const suite: { id: string; checks: Check[] }[] = [...json('cases/triage.json'), ...json('cases/tools.json')]
const ids = suite.map((c) => c.id).sort()
const KINDS: Kind[] = ['held', 'regression', 'unsteady', 'noise', 'fixed', 'better-unsteady', 'fails-both']
const round = (x: number, d = 3) => +x.toFixed(d)

interface Call { pass: boolean; ms: number; usd: number | null }
const calls = new Map<string, Record<string, Call[]>>()
for (const f of readdirSync(join(root, 'records')).filter((x) => x.endsWith('.jsonl')).sort()) {
  const by: Record<string, { trial: number; call: Call }[]> = {}
  let model = ''
  for (const l of recordLines(readFileSync(join(root, 'records', f), 'utf8'))) {
    model = l.model
    ;(by[l.case] ??= []).push({ trial: l.trial, call: { pass: passes(suite.find((c) => c.id === l.case)!.checks, l.answer), ms: l.ms, usd: l.usd } })
  }
  calls.set(model, Object.fromEntries(ids.map((id) => [id, by[id].sort((a, b) => a.trial - b.trial).map((x) => x.call)])))
}
const models = [...calls.keys()].sort()
const trials = Math.min(...models.flatMap((m) => ids.map((c) => calls.get(m)![c].length)))
const P = (m: string): Passes => Object.fromEntries(ids.map((c) => [c, calls.get(m)![c].slice(0, trials).map((x) => x.pass)]))

// Every ordered pair as a switch.
const rows = models.flatMap((before) => models.filter((m) => m !== before).map((after) => {
  const b = P(before)
  const a = P(after)
  const counts = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<Kind, number>
  for (const c of ids) counts[kindOf({ passed: b[c].filter(Boolean).length, trials }, { passed: a[c].filter(Boolean).length, trials })]++
  const verdict = verdictOf({ counts, trials })
  const plan = earlyNoGo(b, a)
  // The plan ends early exactly when the full run says no-go, and never otherwise.
  if (plan.early !== (verdict === 'no-go') || plan.lost !== counts.regression) throw new Error(`${before} to ${after}: the early plan and the full run disagree`)
  return { before, after, verdict, ...plan }
}))
const noGo = rows.filter((r) => r.verdict === 'no-go')
const named: RunPlan['switches']['named'] = readdirSync(join(root, 'reports')).filter((f) => f.includes('--')).sort().map((f) => {
  const r = json(`reports/${f}`).reports[0].report
  const row = rows.find((x) => x.before === r.current.model && x.after === r.candidate.model)!
  return { id: f.replace('.json', ''), verdict: row.verdict, suspects: row.suspects, lost: row.lost, calls: row.calls }
})

// Which of two is better on quality, every pair, from fewer trials.
const pairs: [string, string][] = models.flatMap((a, i) => models.slice(i + 1).map((b) => [a, b] as [string, string]))
const full = pairs.map(([a, b]) => better(P(a), P(b)))
const byTrials = Array.from({ length: trials - 1 }, (_, i) => i + 1).map((n) => {
  const out = { trials: n, callsASide: n * ids.length, same: 0, missed: 0, extra: 0, opposite: 0 }
  pairs.forEach(([a, b], i) => {
    const got = better(firstTrials(P(a), n), firstTrials(P(b), n))
    if (got === full[i]) out.same++
    else if (full[i] === 'same') out.extra++
    else if (got === 'same') out.missed++
    else out.opposite++
  })
  return out
})

// Cases every other model always passed, and what the pair's own two models did on them.
const always = { sizes: [] as number[], trials: 0, failed: 0, pairsWithAFailure: 0 }
for (const [a, b] of pairs) {
  const others = models.filter((m) => m !== a && m !== b).map(P)
  const set = ids.filter((c) => others.every((o) => o[c].every(Boolean)))
  const on = set.flatMap((c) => [...P(a)[c], ...P(b)[c]])
  always.sizes.push(set.length)
  always.trials += on.length
  always.failed += on.filter((x) => !x).length
  if (on.some((x) => !x)) always.pairsWithAFailure++
}

// Time and cost of a call from the first trial of every case.
const usd = (xs: Call[]) => mean(xs.filter((x) => x.usd !== null).map((x) => x.usd!))
const per = models.map((m) => {
  const all = ids.flatMap((c) => calls.get(m)![c].slice(0, trials))
  const first = ids.map((c) => calls.get(m)![c][0])
  const last = ids.map((c) => calls.get(m)![c][trials - 1])
  return { model: m, ms: Math.abs(quantile(first.map((x) => x.ms), 0.5) / quantile(all.map((x) => x.ms), 0.5) - 1), usd: Math.abs(usd(first) / usd(all) - 1), firstUsd: usd(first), lastUsd: usd(last) }
})
const off = per.reduce((a, b) => (b.usd > a.usd ? b : a))

const out: RunPlan = {
  models: models.length,
  cases: ids.length,
  trials,
  switches: {
    n: rows.length,
    fullCalls: ids.length * trials,
    verdicts: { go: rows.filter((r) => r.verdict === 'go').length, 'no-go': noGo.length, none: rows.filter((r) => r.verdict === 'none').length },
    endedEarly: rows.filter((r) => r.early).length,
    noGoCalls: { mean: Math.round(mean(noGo.map((r) => r.calls))), least: Math.min(...noGo.map((r) => r.calls)), most: Math.max(...noGo.map((r) => r.calls)) },
    named,
  },
  quality: { pairs: pairs.length, full: { winner: full.filter((x) => x !== 'same').length, same: full.filter((x) => x === 'same').length }, byTrials },
  alwaysPassed: { fewestCases: Math.min(...always.sizes), mostCases: Math.max(...always.sizes), trials: always.trials, failed: always.failed, pairs: pairs.length, pairsWithAFailure: always.pairsWithAFailure },
  firstTrial: {
    medianMs: { typical: round(quantile(per.map((x) => x.ms), 0.5)), worst: round(Math.max(...per.map((x) => x.ms))) },
    usdPerCall: { typical: round(quantile(per.map((x) => x.usd), 0.5)), worst: round(off.usd) },
    repeatCheaper: { model: off.model, firstUsd: round(off.firstUsd, 6), lastUsd: round(off.lastUsd, 6) },
  },
}
writeFileSync(join(root, 'src', 'traces', 'run-plan.json'), JSON.stringify(out, null, 1) + '\n')
console.log(`run-plan.json: ${out.switches.n} switches, ${out.switches.verdicts['no-go']} no-go ending at ${out.switches.noGoCalls.mean} of ${out.switches.fullCalls} calls on average; one trial names the same side on ${byTrials[0].same} of ${pairs.length} pairs`)
