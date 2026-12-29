/**
 * Build the public site: the hub at the root of site/dist and each lab under the path its vite.config sets as the
 * build `base` (/labs/<slug>/). Labs run in Scripted mode there: no model bridge, recorded traces only.
 *
 *   pnpm build:site            build everything, then assemble site/dist
 *   pnpm build:site --no-build assemble from existing dist folders
 */
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { stampSitemap } from './seo-sitemap.mjs'

const root = new URL('..', import.meta.url).pathname
const out = join(root, 'site', 'dist')
const apps = [['apps/hub', '/'], ...readdirSync(join(root, 'labs')).map((d) => [`labs/${d}`, null])]

if (!process.argv.includes('--no-build')) {
  execFileSync('pnpm', ['-r', '--filter', './apps/*', '--filter', './labs/*', 'build'], { cwd: root, stdio: 'inherit' })
}

rmSync(out, { recursive: true, force: true })
for (const [dir, fixed] of apps) {
  const cfg = readFileSync(join(root, dir, 'vite.config.ts'), 'utf8')
  const base = fixed ?? cfg.match(/command === 'build' \? '([^']+)'/)?.[1]
  if (!base) throw new Error(`${dir}: vite.config.ts has no build base`)
  const dist = join(root, dir, 'dist')
  if (!existsSync(dist)) throw new Error(`${dir}: no dist folder; run without --no-build`)
  cpSync(dist, join(out, base), { recursive: true })
  console.log(`${base.padEnd(24)} ← ${dir}/dist`)
}
stampSitemap(out)
console.log(`site/dist ready`)
