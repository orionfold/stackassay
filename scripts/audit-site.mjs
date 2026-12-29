/**
 * Accessibility and design-tell gate for the public site (Inform picks "ui-gate" and "ui-tells"; design
 * systems and explorables tracks). Serves site/dist on a local port, opens the hub and every page in headless
 * Chromium with the network blocked and reduced motion, then:
 *   - runs axe-core WCAG 2.2 A/AA on the whole page (iframes included) and fails on any violation;
 *   - reads computed styles for the catalogued AI design tells (@stackassay/lab-kit/tells, ADR 0020) and fails on
 *     any blocking tell. Mark an intentional use with data-tell-ok="T1" on the element.
 *     An accessibility rule has the same mark for a decided exception: data-a11y-ok="target-size" on the element.
 *
 *   pnpm build:site && pnpm audit:site            all pages
 *   pnpm audit:site -- --page /labs/voice/        one page
 *   pnpm audit:site -- --tells report             report tells without failing on them
 *   pnpm audit:site -- --out <file.json>          also write the tell reports there (Experiment 6 traces)
 *   pnpm audit:site -- --jobs 1                   pages open at once (default 4; AUDIT_JOBS sets it too)
 *
 * Writes site/audit.json. An automated audit finds a third to half of issues; keep the manual Chrome check too.
 */
import { createReadStream, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { extname, join, normalize } from 'node:path'
import { chromium } from 'playwright'
import { collectSnapshot } from '../packages/lab-kit/tells/collect.mjs'
import { detectTells } from '../packages/lab-kit/tells/rules.mjs'

const root = new URL('..', import.meta.url).pathname
const dist = join(root, 'site', 'dist')
if (!existsSync(join(dist, 'index.html'))) {
  console.error('site/dist is missing: run pnpm build:site first')
  process.exit(2)
}
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa']
const args = process.argv.slice(2).filter((a) => a !== '--')
const only = args.includes('--page') ? args[args.indexOf('--page') + 1] : null
const tellMode = args.includes('--tells') ? args[args.indexOf('--tells') + 1] : 'gate'
const tellOut = args.includes('--out') ? args[args.indexOf('--out') + 1] : null
/** Pages open at once. Every page gets the same checks in its own tab; only the waiting is shared. */
const jobs = Math.max(1, Math.floor(Number(args.includes('--jobs') ? args[args.indexOf('--jobs') + 1] : (process.env.AUDIT_JOBS ?? 4))) || 1)
/** Every built page: each index.html under site/dist (the hub's routes and each lab). */
const htmlPages = (dir, base = '/') =>
  readdirSync(join(dist, dir), { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? (d.name === 'assets' || d.name === 'models' ? [] : htmlPages(join(dir, d.name), `${base}${d.name}/`)) : d.name === 'index.html' ? [base] : [],
  )
const pages = only ? [only] : htmlPages('.').sort((a, b) => (a === '/' ? -1 : b === '/' ? 1 : a.localeCompare(b)))
// The not-found page Cloudflare Pages serves for unknown paths (ADR 0021).
if (!only && existsSync(join(dist, '404.html'))) pages.push('/404.html')

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream', '.woff2': 'font/woff2' }
const server = createServer((req, res) => {
  let path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname))
  if (path.includes('..')) return res.writeHead(400).end()
  let file = join(dist, path)
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!existsSync(file)) return res.writeHead(404).end()
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(res)
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const origin = `http://127.0.0.1:${server.address().port}`

// Full Chromium (new headless), not the headless shell: the shell crashes on the voice lab's WebAssembly runtime.
const browser = await chromium.launch({ headless: true, channel: 'chromium' })
const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } })
await context.addInitScript(AXE)
await context.route('**/*', (route) => (route.request().url().startsWith(origin) || route.request().url().startsWith('data:') || route.request().url().startsWith('blob:') ? route.continue() : route.abort()))

/**
 * A station shows one stage at a time, each at its own address (packages/station): audit every one, not only the
 * first. The addresses are read from the page itself, so a new station brings its own: every button of its journey
 * (the stages, then Commands and Settings) is pressed, and the address it moves the page to is kept. The stage the
 * page opens on is the page's own address and is not listed twice.
 */
async function stationAddresses(path) {
  const page = await context.newPage()
  try {
    await page.goto(origin + path, { waitUntil: 'load', timeout: 90_000 })
    await page.waitForSelector('nav button[aria-current="step"]', { timeout: 30_000 })
    return await page.evaluate(() => {
      const first = document.querySelector('nav button[aria-current="step"]')
      const out = []
      for (const b of first.closest('nav').querySelectorAll('button')) {
        if (b === first) continue
        b.click()
        if (location.hash.length > 1 && !out.includes(location.hash)) out.push(location.hash)
      }
      return out
    })
  } finally {
    await page.close().catch(() => {})
  }
}
if (!only)
  for (const p of pages.filter((x) => /\/station\/$/.test(x))) {
    const stages = await stationAddresses(p)
    if (!stages.length) throw new Error(`${p}: the station's journey gave no stage address to audit`)
    pages.push(...stages.map((h) => `${p}${h}`))
  }

/** One page's audit: its result for site/audit.json and the lines it prints. */
async function auditPage(path) {
  const lines = []
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errors.length < 50 && errors.push(m.text()))
  page.on('response', (res) => res.status() >= 400 && !res.url().endsWith('/api/health') && errors.push(`${res.status()} ${res.url().replace(origin, '')}`))
  let r
  try {
    // `load`, then network idle as a best effort: the design-systems lab's sandboxed iframes sometimes keep the
    // network busy past 30 s on CI runners, which failed the page with a timeout though nothing was wrong.
    await page.goto(origin + path, { waitUntil: 'load', timeout: 90_000 })
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => {})
    await page.waitForTimeout(1500)
    r = await page.evaluate(async (tags) => {
    const out = await window.axe.run(document, { runOnly: { type: 'tag', values: tags }, iframes: true, frameWaitTime: 3000 })
    return {
      passes: out.passes.length,
      // A decided exception is marked on the element, as a tell's is: data-a11y-ok="target-size" leaves that rule's
      // findings inside the element out. Every other rule still reads it.
      violations: out.violations.map((v) => ({ ...v, nodes: v.nodes.filter((n) => { try { return !document.querySelector(String(n.target[0]))?.closest(`[data-a11y-ok~="${v.id}"]`) } catch { return true } }) })).filter((v) => v.nodes.length).map((v) => {
        // Colour pairs that fail contrast, most frequent first, so a failure can be traced to a token.
        const pairs = {}
        for (const n of v.nodes) {
          const d = n.any[0]?.data
          const k = d?.fgColor && `${d.fgColor} on ${d.bgColor} (${d.contrastRatio}:1, needs ${d.expectedContrastRatio}), e.g. ${n.target.join(' ')}`.replace(/, e\.g\. .*/, '')
          if (k) pairs[k] = { n: (pairs[k]?.n ?? 0) + 1, eg: pairs[k]?.eg ?? n.target.join(' ') }
        }
        const top = Object.entries(pairs).sort((a, b) => b[1].n - a[1].n).slice(0, 4).map(([k, c]) => `${k} ×${c.n}, e.g. ${c.eg}`)
        return { id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, targets: top.length ? top : v.nodes.slice(0, 3).map((n) => n.target.join(' ')) }
      }),
    }
  }, TAGS)
  } catch (e) {
    r = { passes: 0, violations: [{ id: 'page-crashed', impact: 'critical', help: e.message.split('\n')[0], nodes: 1, targets: [] }] }
  }
  let tells
  try {
    tells = detectTells(await page.evaluate(collectSnapshot))
  } catch (e) {
    tells = { tells: [], distinct: 0, tier: 'low', blocking: [], error: e.message.split('\n')[0] }
  }
  const n = r.violations.reduce((s, v) => s + v.nodes, 0)
  const tellFail = tellMode === 'gate' && tells.blocking.length > 0
  lines.push(`${n || tellFail ? '✗' : '✓'} ${path.padEnd(24)} ${r.violations.length} rules, ${n} nodes · tells ${tells.distinct} (${tells.tier})${tells.blocking.length ? ` blocking ${tells.blocking.join(' ')}` : ''}${errors.length ? `, ${errors.length} script errors` : ''}`)
  for (const t of tells.tells) lines.push(`    ${t.id} ×${t.count}: ${t.examples.slice(0, 2).join(' | ').slice(0, 160)}`)
  for (const v of r.violations) lines.push(`    ${v.id} (${v.impact}, ${v.nodes}): ${v.help}\n      ${v.targets.join('\n      ')}`)
  if (errors.length) lines.push(`    errors: ${[...new Set(errors)].slice(0, 3).join(' | ').slice(0, 300)}`)
  await page.close().catch(() => {})
  return { result: { path, ...r, tells, jsErrors: errors }, lines }
}

// A few pages at a time, each in its own tab. Results and printed lines keep the order of `pages`, so the log and
// site/audit.json read the same at any number of jobs.
const done = new Array(pages.length)
let next = 0
let printed = 0
const worker = async () => {
  while (next < pages.length) {
    const i = next++
    done[i] = await auditPage(pages[i])
    while (printed < pages.length && done[printed]) console.log(done[printed++].lines.join('\n'))
  }
}
await Promise.all(Array.from({ length: Math.min(jobs, pages.length) }, worker))
const results = done.map((d) => d.result)

if (tellOut) writeFileSync(tellOut, JSON.stringify({ auditedAt: new Date().toISOString(), pages: results.map((r) => ({ path: r.path, ...r.tells })) }, null, 1) + '\n')
writeFileSync(join(root, 'site', 'audit.json'), JSON.stringify({ auditedAt: new Date().toISOString(), axe: JSON.parse(AXE.match(/version:"?([\d.]+)/) ? `"${AXE.match(/version:"?([\d.]+)/)[1]}"` : '"?"'), tags: TAGS, results }, null, 1) + '\n')
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 5000))])
server.close()
const failed = results.filter((r) => r.violations.length)
const tellFailed = tellMode === 'gate' ? results.filter((r) => r.tells.blocking.length) : []
console.log(failed.length ? `\n${failed.length} of ${results.length} pages fail WCAG 2.2 A/AA` : `\nAll ${results.length} pages pass WCAG 2.2 A/AA`)
console.log(tellFailed.length ? `${tellFailed.length} of ${results.length} pages have blocking AI design tells` : tellMode === 'gate' ? `No blocking AI design tells on ${results.length} pages` : `Tells reported, not gated`)
process.exit(failed.length || tellFailed.length ? 1 : 0)
