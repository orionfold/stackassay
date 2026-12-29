/**
 * Re-score recorded Context arena answers after a scorer change, without calling the model again.
 *   pnpm --filter design-systems-lab exec tsx scripts/rescore.ts
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { extractCode, scoreComponents, scoreTokens, type Manifest } from '../src/lib/score'
import manifestJson from '../src/primer/manifest.json'
import type { ContextRun } from '../src/traces/types'

const OUT = new URL('../src/traces/context.json', import.meta.url)
const data = JSON.parse(readFileSync(OUT, 'utf8')) as { runs: ContextRun[] }
const m = manifestJson as Manifest
for (const r of data.runs) {
  const code = extractCode(r.text)
  r.components = scoreComponents(code.tsx, m)
  r.tokens = scoreTokens(code, m)
}
writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n')
console.log(`re-scored ${data.runs.length} runs`)
