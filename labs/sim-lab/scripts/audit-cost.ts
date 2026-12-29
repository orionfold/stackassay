/** Exact OpenRouter cost for the last N minutes (optionally ending M minutes ago), from the egress gateway log and
 *  OpenRouter's generation records:  pnpm --filter sim-lab audit:cost -- <N> [M] */
import { gatewayCalls, generations } from '../../harness-lab/sandbox/experiment'
import { openRouterKey } from '../../harness-lab/sandbox/sandbox'

const minutes = Number(process.argv[2] ?? '30')
const to = Date.now() - Number(process.argv[3] ?? '0') * 60_000
const calls = gatewayCalls(to - minutes * 60_000, to)
const ids = calls.map((c) => c.gen).filter((g): g is string => Boolean(g))
const gens = await generations(ids, openRouterKey())
const by = new Map<string, { n: number; usd: number; prompt: number; completion: number; cached: number; reasoning: number }>()
for (const g of gens) {
  const k = g.model ?? '?'
  const v = by.get(k) ?? { n: 0, usd: 0, prompt: 0, completion: 0, cached: 0, reasoning: 0 }
  by.set(k, { n: v.n + 1, usd: v.usd + g.costUsd, prompt: v.prompt + g.promptTokens, completion: v.completion + g.completionTokens, cached: v.cached + g.cachedTokens, reasoning: v.reasoning + g.reasoningTokens })
}
console.log(`${calls.length} calls, ${ids.length} with a generation id, ${gens.length} records`)
console.table([...by].map(([model, v]) => ({ model, ...v, usd: +v.usd.toFixed(4) })))
