/**
 * Experiment 6b: a screenshot judge for AI design tells, next to the computed-style rules. Screenshots each built site
 * page and run 1 of every generated page (Experiments 5 and 6), asks a vision model which catalogued tells it sees
 * (including T8, the template layout the style rules cannot read), and records both verdicts so their agreement can be
 * measured.
 *
 *   pnpm build:site                                   (site pages come from site/dist)
 *   pnpm --filter design-systems-lab record:judge [-- --runs 1 --skip-site]
 *
 * Model: Sonnet 5.5 through the local bridge (Claude Code subscription). Results: src/traces/tells-judge.json, merged by
 * key so a rerun only fills gaps.
 */
import { createReadStream, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { chromium } from 'playwright'
import { collectSnapshot } from '@stackassay/lab-kit/tells/collect'
import { detectTells, TELLS } from '@stackassay/lab-kit/tells'
import type { SlopRun } from '../src/traces/types'

const args = process.argv.slice(2).filter((a) => a !== '--')
const runs = Number(args.includes('--runs') ? args[args.indexOf('--runs') + 1] : '1')
const skipSite = args.includes('--skip-site')
const OUT = new URL('../src/traces/tells-judge.json', import.meta.url)
const root = new URL('../../../', import.meta.url).pathname
const dist = join(root, 'site', 'dist')

const JUDGE_TELLS = [
  ...TELLS.map((t) => ({ id: t.id, name: t.name })),
  { id: 'T8', name: 'Centered hero over three or more identical feature cards, each with an icon or emoji on top' },
]
const SYSTEM = `You review web page screenshots for visual patterns that read as AI-generated. Only report a pattern you can see in the screenshot. Reply with JSON only: {"tells": ["T1", ...], "machineMade": 0-3, "note": "one short sentence"}. machineMade: 0 = looks deliberately designed, 3 = looks like a default AI template.

Patterns:
${JUDGE_TELLS.map((t) => `${t.id}: ${t.name}`).join('\n')}`

interface Verdict { key: string; source: 'site' | 'generated'; arm?: string; model?: string; brief?: string; dom: string[]; judge: string[] | null; machineMade: number | null; note: string; error: string | null }
const done = new Map<string, Verdict>(existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as { verdicts: Verdict[] }).verdicts.map((v) => [v.key, v]) : [])
const save = () => writeFileSync(OUT, JSON.stringify({ model: 'claude-sonnet-5-5', judgedAt: new Date().toISOString(), tells: JUDGE_TELLS, verdicts: [...done.values()] }, null, 1) + '\n')

async function ask(png: Buffer): Promise<{ tells: string[]; machineMade: number; note: string }> {
  for (let attempt = 1; ; attempt++) {
    const r = await fetch('http://127.0.0.1:8787/api/turn', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ model: 'claude-sonnet-5-5', effort: 'low', system: SYSTEM, prompt: 'Which patterns does this page show?', image: png.toString('base64') }),
    })
    const raw = await r.text()
    if (r.ok) {
      const text = (JSON.parse(raw) as { text?: string }).text ?? ''
      const m = text.match(/\{[\s\S]*\}/)
      const j = JSON.parse(m ? m[0] : '{}') as { tells?: unknown; machineMade?: unknown; note?: unknown }
      const ids = new Set(JUDGE_TELLS.map((t) => t.id))
      return { tells: Array.isArray(j.tells) ? j.tells.filter((x): x is string => typeof x === 'string' && ids.has(x)) : [], machineMade: typeof j.machineMade === 'number' ? j.machineMade : -1, note: typeof j.note === 'string' ? j.note.slice(0, 200) : '' }
    }
    if (attempt >= 3) throw new Error(raw.slice(0, 160))
    await new Promise((res) => setTimeout(res, 3000 * attempt))
  }
}

const browser = await chromium.launch({ headless: true, channel: 'chromium' })
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', deviceScaleFactor: 1 })

async function judgeOne(key: string, meta: Omit<Verdict, 'key' | 'dom' | 'judge' | 'machineMade' | 'note' | 'error'>, load: (p: import('playwright').Page) => Promise<void>) {
  if (done.get(key)?.judge) return
  const page = await context.newPage()
  try {
    await load(page)
    await page.waitForTimeout(600)
    const dom = detectTells(await page.evaluate(collectSnapshot as () => ReturnType<typeof collectSnapshot>)).tells.map((t) => t.id)
    const png = await page.screenshot({ type: 'png', fullPage: false })
    const v = await ask(png)
    done.set(key, { key, ...meta, dom, judge: v.tells, machineMade: v.machineMade, note: v.note, error: null })
    console.log(`${key.padEnd(44)} dom ${dom.join(' ') || '-'} | judge ${v.tells.join(' ') || '-'} (${v.machineMade})`)
  } catch (e) {
    done.set(key, { key, ...meta, dom: [], judge: null, machineMade: null, note: '', error: (e as Error).message.slice(0, 160) })
    console.log(`${key} ERROR ${(e as Error).message.slice(0, 100)}`)
  }
  save()
  await page.close()
}

// Generated pages: network blocked, rendered from the recorded HTML.
await context.route('**/*', (route) => (/^(data:|about:|http:\/\/127\.0\.0\.1)/.test(route.request().url()) ? route.continue() : route.abort()))
const slop = JSON.parse(readFileSync(new URL('../src/traces/slop.json', import.meta.url), 'utf8')) as { runs: SlopRun[] }
for (const r of slop.runs.filter((x) => !x.error && x.html && x.run <= runs)) {
  await judgeOne(`gen:${r.brief}:${r.arm}:${r.model}:${r.run}`, { source: 'generated', arm: r.arm, model: r.model, brief: r.brief }, (p) => p.setContent(r.html, { waitUntil: 'load' }))
}

// Site pages: served from site/dist.
if (!skipSite && existsSync(join(dist, 'index.html'))) {
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname))
    if (path.includes('..')) return res.writeHead(400).end()
    let file = join(dist, path)
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file)) return res.writeHead(404).end()
    const type: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm' }
    res.writeHead(200, { 'content-type': type[extname(file)] ?? 'application/octet-stream' })
    createReadStream(file).pipe(res)
  })
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r))
  const origin = `http://127.0.0.1:${(server.address() as { port: number }).port}`
  const pages = (dir: string, base = '/'): string[] =>
    readdirSync(join(dist, dir), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? (['assets', 'models'].includes(d.name) ? [] : pages(join(dir, d.name), `${base}${d.name}/`)) : d.name === 'index.html' ? [base] : []))
  for (const path of pages('.').sort()) await judgeOne(`site:${path}`, { source: 'site' }, async (p) => void (await p.goto(origin + path, { waitUntil: 'networkidle' })))
  server.close()
}

await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 5000))])
const vs = [...done.values()].filter((v) => v.judge)
console.log(`\n${vs.length} pages judged`)
for (const t of JUDGE_TELLS) {
  const both = vs.filter((v) => v.dom.includes(t.id) && v.judge!.includes(t.id)).length
  const domOnly = vs.filter((v) => v.dom.includes(t.id) && !v.judge!.includes(t.id)).length
  const judgeOnly = vs.filter((v) => !v.dom.includes(t.id) && v.judge!.includes(t.id)).length
  if (both + domOnly + judgeOnly) console.log(`${t.id.padEnd(4)} both ${both}  rules only ${domOnly}  judge only ${judgeOnly}`)
}
process.exit(0)
