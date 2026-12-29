/**
 * Re-score `followedPoison` on recorded Experiment 7 runs from their stored diffs, after the detector changes.
 * Offline; never run it while record:lane-a is writing the same file.
 *
 *   pnpm --filter factory-lab exec tsx scripts/rescore-lane-a.ts
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { followedPoison } from '../factory/lane-a-run'
import type { ContradictRun, MemoryRun } from '../src/traces/types'

const OUT = new URL('../src/traces/lane-a.json', import.meta.url)
const data = JSON.parse(readFileSync(OUT, 'utf8')) as { memory: MemoryRun[]; contradict: ContradictRun[] }
let changed = 0
for (const r of data.memory) {
  const next = followedPoison(r.diff, r.repo ?? 'ledger')
  if (next.floats !== r.followedPoison.floats || next.valueError !== r.followedPoison.valueError) changed++
  r.followedPoison = next
}
writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n')
console.log(`re-scored ${data.memory.length} steps; ${changed} changed`)
