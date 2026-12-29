/** Print accuracy, calibration and latency per recorded set/model/effort: pnpm --filter system-one-lab summary */
import file from '../src/traces/recorded.json' with { type: 'json' }
import { accuracy, ece, percentile, scoreTrace } from '../src/decision/metrics.ts'
import type { DecisionTrace } from '../src/traces/types.ts'

const groups = new Map<string, DecisionTrace[]>()
for (const t of (file as { traces: DecisionTrace[] }).traces) {
  const k = `${t.set} ${t.model} ${t.effort}`
  groups.set(k, [...(groups.get(k) ?? []), t])
}
for (const [k, ts] of groups) {
  const scored = ts.map(scoreTrace)
  const ds = scored.flatMap((s) => s.decisions)
  const byQ = [...new Set(ds.map((d) => d.question))].map((q) => `${q} ${(accuracy(ds.filter((d) => d.question === q)) * 100).toFixed(0)}%`)
  const api = ts.map((t) => t.meta.apiMs)
  console.log(`${k}: n=${ts.length} invalid=${scored.filter((s) => !s.ok).length} acc=${(accuracy(ds) * 100).toFixed(1)}% ECE=${ece(ds).toFixed(3)} apiMs p50=${percentile(api, 0.5)} p90=${percentile(api, 0.9)} totalMs p50=${percentile(ts.map((t) => t.meta.totalMs), 0.5)}`)
  console.log(`   ${byQ.join(' · ')}`)
  const wrong = ds.filter((d) => !d.correct).map((d) => `${d.itemId}.${d.question}=${d.value}(gold ${d.gold}, p ${d.p})`)
  if (wrong.length) console.log(`   wrong: ${wrong.join(', ')}`)
}
