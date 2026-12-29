/**
 * Measure what each system page ships: build the lab (vite, manifest on), then sum the JS and CSS each
 * systems/<id>.html entry loads (its own chunk, static imports and CSS), raw and gzip -9.
 *
 *   pnpm --filter design-systems-lab measure:bundles   →  src/traces/bundles.json
 */
import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const root = new URL('../', import.meta.url)
execSync('npx vite build --logLevel warn', { cwd: root, stdio: 'inherit' })
type Entry = { file: string; css?: string[]; imports?: string[] }
const manifest = JSON.parse(readFileSync(new URL('dist/.vite/manifest.json', root), 'utf8')) as Record<string, Entry>

const systems = ['primer', 'fluent', 'carbon', 'baseline'].map((system) => {
  const files = new Set<string>()
  const visit = (key: string) => {
    const e = manifest[key]
    if (!e || files.has(e.file)) return
    files.add(e.file)
    e.css?.forEach((c) => files.add(c))
    e.imports?.forEach(visit)
  }
  visit(`systems/${system}.html`)
  let js = 0, css = 0, jsGzip = 0, cssGzip = 0
  for (const f of files) {
    const buf = readFileSync(new URL(`dist/${f}`, root))
    const gz = gzipSync(buf, { level: 9 }).length
    if (f.endsWith('.css')) { css += buf.length; cssGzip += gz } else { js += buf.length; jsGzip += gz }
  }
  return { system, files: files.size, js, css, jsGzip, cssGzip }
})
const out = { builtAt: new Date().toISOString().slice(0, 10), systems }
writeFileSync(new URL('src/traces/bundles.json', root), JSON.stringify(out, null, 1) + '\n')
console.table(systems.map((s) => ({ ...s, totalGzipKB: Math.round((s.jsGzip + s.cssGzip) / 1024) })))
