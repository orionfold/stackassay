/**
 * Check one explainer file while writing it: grammar, structure, sources and render.
 *   pnpm --filter @stackassay/tracks exec tsx scripts/check-explainer.ts src/explainers/<track>.ts
 */
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { checkScene, renderScene, VIEWS } from '@stackassay/scenes'
import type { Explainer } from '../src/explainers/types'

const file = resolve(process.argv[2])
const mod = (await import(pathToFileURL(file).href)) as Record<string, Explainer>
const root = join(import.meta.dirname, '..', '..', '..')
let bad = 0
for (const [name, e] of Object.entries(mod)) {
  const c = checkScene(JSON.stringify(e.scene))
  const missing = e.sources.filter((s) => !existsSync(join(root, s.from.split('#')[0]))).map((s) => s.from)
  const problems = [...c.schema, ...c.structure, ...missing.map((m) => `source file missing: ${m}`), ...(e.sources.length < 3 ? ['fewer than 3 sources'] : [])]
  if (!problems.length) for (const v of VIEWS) renderScene(e.scene, v)
  console.log(`${problems.length ? '✗' : '✓'} ${name} (${e.trackId}): ${e.scene.steps.length} steps, ${e.scene.entities.length} entities, ${e.sources.length} sources`)
  for (const p of problems) console.log('   ' + p)
  bad += problems.length
}
process.exit(bad ? 1 : 0)
