/**
 * Fail before deploying if founder-only material reached site/dist (ADR 0024). Every private module renders
 * PRIVATE_MARK, and private pages have their own folders; neither may appear in the public build.
 * Extra marker strings can be listed one per line in the file named by STACKASSAY_PRIVATE_MARKERS (kept out of
 * this repo, since the markers themselves are private).
 *
 *   pnpm check:site
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { extname, join, relative } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const out = process.argv[2] ?? join(root, 'site', 'dist')
const PRIVATE_DIRS = ['founder-stack', 'strategy']
const TEXT = new Set(['.html', '.js', '.mjs', '.css', '.json', '.txt', '.map', '.svg'])

// The founder-only routes' source links: if one is in a bundle, the private nav tabs were not folded out (ADR 0024).
const markers = ['stackassay:private', '5170/founder-stack/', '5170/strategy/']
const extra = process.env.STACKASSAY_PRIVATE_MARKERS
if (extra && existsSync(extra)) markers.push(...readFileSync(extra, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean))

// Lab books (EPUB, PDF) are given behind the form and to Platform installs, never served from the site.
const GATED = new Set(['.epub', '.pdf'])

const problems = PRIVATE_DIRS.filter((d) => existsSync(join(out, d))).map((d) => `private page folder in the build: ${d}/`)
for (const d of readdirSync(out, { recursive: true, withFileTypes: true })) {
  if (d.isFile() && GATED.has(extname(d.name))) problems.push(`${relative(out, join(d.parentPath, d.name))} is a gated book file (lab books are emailed, never in the build)`)
  if (!d.isFile() || !TEXT.has(extname(d.name))) continue
  const file = join(d.parentPath, d.name)
  const text = readFileSync(file, 'utf8')
  for (const m of markers) if (text.includes(m)) problems.push(`${relative(out, file)} contains a private marker (${markers.indexOf(m) < 3 ? m : `marker #${markers.indexOf(m)}`})`)
}

for (const p of problems) console.error(p)
if (problems.length) process.exit(1)
console.log(`site/dist has no founder-only material or book files (${markers.length} marker${markers.length === 1 ? '' : 's'} checked)`)
