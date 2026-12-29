/**
 * Record Experiment 5 (Slop meter): landing pages for four fictional brands, three ways, two models.
 *
 *   pnpm --filter design-systems-lab record:slop [-- --runs 2 --models haiku,sonnet]
 *
 * Arms (same system prompt; the user message changes):
 *   plain   the brief only
 *   guide   the brief + a short anti-generic design guidance (src/lib/brands.ts ANTI_GENERIC), no brand information
 *   brand   the brief + the brand's DESIGN.md (tokens in YAML front matter, prose rules)
 *   banned  the brand arm + a banned list of catalogued AI design tells (Experiment 6, BANNED_TELLS)
 * Scoring (src/lib/slop.ts) is deterministic and runs here and again in the lab page.
 * Results: src/traces/slop.json (merged by brief, arm, model, run).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { ANTI_GENERIC, BANNED_TELLS, BRAND_BRIEFS } from '../src/lib/brands'
import { slopScore } from '../src/lib/slop'
import type { A11yModel, SlopArm, SlopRun } from '../src/traces/types'

const args = process.argv.slice(2).filter((a) => a !== '--')
const opt = (n: string, d: string) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d)
const runs = Number(opt('runs', '2'))
const models = opt('models', 'haiku,sonnet').split(',') as A11yModel[]
const OUT = new URL('../src/traces/slop.json', import.meta.url)
const SYSTEM = 'You are a web designer and front-end engineer. Reply with exactly one ```html block containing a complete, self-contained landing page: inline <style>, no scripts, no images or other external resources (you may name any typeface in font-family). Do not explain.'

interface Meta { apiMs: number | null; inputTokens: number | null; outputTokens: number | null; costUsd: number | null }
async function ask(model: A11yModel, prompt: string): Promise<{ text: string; meta: Meta | null; error: string | null }> {
  const [path, body] = model === 'haiku' ? ['/api/or-turn', { model: 'anthropic/claude-haiku-5.5', effort: 'none', system: SYSTEM, prompt }] : ['/api/turn', { model: 'claude-sonnet-5-5', effort: 'low', system: SYSTEM, prompt }]
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(`http://127.0.0.1:8787${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    const raw = await r.text()
    let json: { text?: string; meta?: Meta; error?: string } = {}
    try {
      json = JSON.parse(raw)
    } catch {
      json = { error: raw.slice(0, 200) }
    }
    if (r.ok) return { text: json.text ?? '', meta: json.meta ?? null, error: null }
    if (attempt >= 3) return { text: '', meta: null, error: json.error ?? `bridge ${r.status}` }
    await new Promise((res) => setTimeout(res, 3000 * attempt))
  }
}

const load = (): SlopRun[] => (existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as { runs: SlopRun[] }).runs : [])
const key = (r: Pick<SlopRun, 'brief' | 'arm' | 'model' | 'run'>) => `${r.brief}|${r.arm}|${r.model}|${r.run}`
const done = new Map(load().map((r) => [key(r), r]))
const arms: SlopArm[] = (opt('arms', 'plain,guide,brand,banned').split(',') as SlopArm[])

let n = 0
const total = runs * BRAND_BRIEFS.length * arms.length * models.length
for (let run = 1; run <= runs; run++) {
  for (const b of BRAND_BRIEFS) {
    for (const model of models) {
      for (const arm of arms) {
        n++
        if (done.has(key({ brief: b.id, arm, model, run }))) continue
        const prompt = arm === 'plain' ? b.brief : arm === 'guide' ? `${b.brief}\n\n${ANTI_GENERIC}` : arm === 'brand' ? `${b.brief}\n\nFollow this brand's DESIGN.md:\n\n${b.designMd}` : `${b.brief}\n\nFollow this brand's DESIGN.md:\n\n${b.designMd}\n\n${BANNED_TELLS}`
        const r = await ask(model, prompt)
        const m = r.text.match(/```html[^\n]*\n([\s\S]*?)```/i)
        const html = (m ? m[1] : r.text).trim()
        const rec: SlopRun = { brief: b.id, arm, model, run, html, ms: Math.round(r.meta?.apiMs ?? 0), inputTokens: r.meta?.inputTokens ?? 0, outputTokens: r.meta?.outputTokens ?? 0, costUsd: r.meta?.costUsd ?? 0, error: r.error, score: slopScore(html, b) }
        done.set(key(rec), rec)
        writeFileSync(OUT, JSON.stringify({ runs: [...done.values()] }, null, 1) + '\n')
        const s = rec.score
        console.log(`[${n}/${total}] r${run} ${b.id.padEnd(9)} ${model.padEnd(6)} ${arm.padEnd(5)} display ${s.displayFont} body ${s.bodyFont} grad ${s.gradients} purple ${s.purple} onBrand ${s.onBrandColors?.toFixed(2)} brandFonts ${s.brandFonts} ${rec.ms}ms${rec.error ? ' ERR ' + rec.error : ''}`)
      }
    }
  }
}
