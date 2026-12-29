/**
 * Fail before deploying if site/dist breaks Cloudflare Pages' limits (ADR 0017): 25 MiB per file and 20,000 files
 * per deployment on the free plan. The voice lab's ONNX runtime is the file closest to the limit.
 *
 * Also fails when a page's own scripts pass MAX_PAGE_JS compressed. Every hub page loads one shared script, so a
 * data file imported in the wrong place lands on all of them: the stories' full text did, and took each page from
 * 431 KB to 871 KB before anyone saw it (fixed 2026-12-25, 572 KB).
 *
 *   pnpm check:site
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { gzipSync } from 'node:zlib'

const MAX_FILE = 25 * 1024 * 1024
const MAX_FILES = 20_000
const MAX_PAGE_JS = 620_000
const root = new URL('..', import.meta.url).pathname
const out = join(root, 'site', 'dist')

const files = readdirSync(out, { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile())
  .map((d) => join(d.parentPath, d.name))
const sized = files.map((f) => ({ f: relative(out, f), size: statSync(f).size })).sort((a, b) => b.size - a.size)
const tooBig = sized.filter((x) => x.size > MAX_FILE)
const mb = (n) => `${(n / 1024 / 1024).toFixed(1)} MiB`

console.log(`${files.length} files; largest: ${sized.slice(0, 3).map((x) => `${x.f} (${mb(x.size)})`).join(', ')}`)
for (const x of tooBig) console.error(`over ${mb(MAX_FILE)}: ${x.f} (${mb(x.size)})`)
if (files.length > MAX_FILES) console.error(`${files.length} files, over the ${MAX_FILES} limit`)
if (tooBig.length || files.length > MAX_FILES) process.exit(1)
console.log('site/dist fits Cloudflare Pages limits')

/** The scripts a page asks for before it draws: its module script and the modules it preloads, compressed. */
const gz = new Map()
const gzipped = (f) => gz.get(f) ?? gz.set(f, gzipSync(readFileSync(f)).length).get(f)
const heavy = ['index.html', 'stacks/index.html', 'platform/index.html', 'pricing/index.html', 'ideas/index.html', 'stories/index.html'].map((page) => {
  const html = readFileSync(join(out, page), 'utf8')
  const scripts = new Set([...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map((m) => m[1]))
  if (!scripts.size) throw new Error(`${page}: no script found; the check no longer matches the build`)
  return { page, size: [...scripts].reduce((n, f) => n + gzipped(join(out, f)), 0) }
})
const kb = (n) => `${Math.round(n / 1000)} KB`
const over = heavy.filter((x) => x.size > MAX_PAGE_JS)
for (const x of over) console.error(`${x.page} loads ${kb(x.size)} of compressed script, over ${kb(MAX_PAGE_JS)}: look for a data file imported on every page`)
if (over.length) process.exit(1)
console.log(`page scripts: ${kb(Math.max(...heavy.map((x) => x.size)))} compressed at most, under ${kb(MAX_PAGE_JS)}`)
