/**
 * Look up generation records that were missing when a run was recorded (OpenRouter indexes them with a lag,
 * and rate-limits bursts of lookups). The ids are already in each run's gateway calls, so nothing re-runs.
 *
 *   pnpm --filter harness-lab backfill
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { generations, type Generation } from '../sandbox/experiment'
import { openRouterKey } from '../sandbox/sandbox'

type WithGens = { calls: { gen?: string }[]; generations: Generation[] }
const key = openRouterKey()

for (const name of ['runs.json', 'injection.json']) {
  const file = new URL(`../src/traces/${name}`, import.meta.url)
  const doc = JSON.parse(readFileSync(file, 'utf8')) as { runs: WithGens[] }
  let found = 0
  let missing = 0
  for (const r of doc.runs) {
    const have = new Set(r.generations.map((g) => g.id))
    const want = r.calls.flatMap((c) => (c.gen && !have.has(c.gen) ? [c.gen] : []))
    if (!want.length) continue
    const got = await generations(want, key)
    found += got.length
    missing += want.length - got.length
    const order = r.calls.flatMap((c) => (c.gen ? [c.gen] : []))
    r.generations = [...r.generations, ...got].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
  }
  writeFileSync(file, JSON.stringify(doc, null, 1) + '\n')
  console.log(`${name}: found ${found}, still missing ${missing}`)
}
