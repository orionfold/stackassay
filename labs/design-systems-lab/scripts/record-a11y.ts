/**
 * Record Experiment 3 (Accessible by default?): the same UI briefs, answered two ways by two models.
 *
 *   pnpm --filter design-systems-lab record:a11y [-- --runs 2 --limit 8 --models haiku,sonnet]
 *
 * Arms:
 *   raw      the model writes one complete HTML document with inline CSS (open-ended generative UI)
 *   catalog  the model emits a json-render spec over the lab's 15-component catalog (declarative generative UI);
 *            the lab renders it with the Primer adapter
 * Neither arm mentions accessibility: the question is what each gives you by default.
 *
 * Models: Haiku 5.5 through OpenRouter (/api/or-turn), Sonnet 5.5 through the Claude Code CLI (/api/turn).
 * The axe-core audit runs in the browser on the lab page (it needs real layout for contrast), not here.
 * Results: src/traces/a11y.json (merged by brief, arm, model, run).
 */
import { createSpecStreamCompiler, type Spec } from '@json-render/core'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { catalog } from '../src/catalog/catalog'
import { BRIEFS } from '../src/lib/briefs'
import type { A11yArm, A11yModel, A11yRun } from '../src/traces/types'

const args = process.argv.slice(2).filter((a) => a !== '--')
const opt = (n: string, d: string) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d)
const runs = Number(opt('runs', '2'))
const limit = Number(opt('limit', String(BRIEFS.length)))
const models = opt('models', 'haiku,sonnet').split(',') as A11yModel[]
const OUT = new URL('../src/traces/a11y.json', import.meta.url)

const RAW_SYSTEM = 'You are a UI engineer. Reply with exactly one ```html block containing a complete, self-contained HTML document (inline <style>, no external resources, no scripts) that implements the requested UI for a GitHub-like product. Do not explain.'
const CATALOG_SYSTEM = catalog.prompt({
  system: 'You are a generative UI engine for a GitHub-like product. Respond ONLY with JSONL patch lines — no prose, no code fences.',
  customRules: ['Use a single Page as the root element', 'Every element must include "children": []'],
})

interface Meta { apiMs: number | null; inputTokens: number | null; outputTokens: number | null; costUsd: number | null }
async function ask(model: A11yModel, system: string, prompt: string): Promise<{ text: string; meta: Meta | null; error: string | null }> {
  const [path, body] =
    model === 'haiku'
      ? ['/api/or-turn', { model: 'anthropic/claude-haiku-5.5', effort: 'none', system, prompt }]
      : ['/api/turn', { model: 'claude-sonnet-5-5', effort: 'low', system, prompt }]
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

/** The HTML document from a raw-arm reply. */
export function extractHtml(text: string): string {
  const m = text.match(/```html[^\n]*\n([\s\S]*?)```/i)
  return (m ? m[1] : text).trim()
}

/** Compile a JSONL patch reply into a spec and validate it against the catalog. */
function compileSpec(text: string): { spec: Spec | null; issues: string[] } {
  try {
    const c = createSpecStreamCompiler<Spec>()
    c.push(text.replace(/```\w*\n?/g, '') + '\n')
    const spec = c.getResult() as Spec | null
    if (!spec?.root) return { spec: null, issues: ['no root'] }
    const v = catalog.validate(spec)
    return { spec, issues: v.success ? [] : [String(v.error?.message ?? 'invalid').slice(0, 300)] }
  } catch (e) {
    return { spec: null, issues: [(e as Error).message.slice(0, 200)] }
  }
}

const load = (): A11yRun[] => (existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as { runs: A11yRun[] }).runs : [])
const key = (r: Pick<A11yRun, 'brief' | 'arm' | 'model' | 'run'>) => `${r.brief}|${r.arm}|${r.model}|${r.run}`
const done = new Map(load().map((r) => [key(r), r]))
const arms: A11yArm[] = ['raw', 'catalog']

let n = 0
const total = runs * limit * arms.length * models.length
for (let run = 1; run <= runs; run++) {
  for (const brief of BRIEFS.slice(0, limit)) {
    for (const model of models) {
      for (const arm of arms) {
        n++
        if (done.has(key({ brief: brief.id, arm, model, run }))) continue
        const r = await ask(model, arm === 'raw' ? RAW_SYSTEM : CATALOG_SYSTEM, brief.text)
        const rec: A11yRun = {
          brief: brief.id,
          arm,
          model,
          run,
          text: r.text,
          html: arm === 'raw' ? extractHtml(r.text) : null,
          spec: null,
          specIssues: [],
          ms: Math.round(r.meta?.apiMs ?? 0),
          inputTokens: r.meta?.inputTokens ?? 0,
          outputTokens: r.meta?.outputTokens ?? 0,
          costUsd: r.meta?.costUsd ?? 0,
          error: r.error,
        }
        if (arm === 'catalog' && !r.error) {
          const c = compileSpec(r.text)
          rec.spec = c.spec
          rec.specIssues = c.issues
        }
        done.set(key(rec), rec)
        writeFileSync(OUT, JSON.stringify({ runs: [...done.values()] }, null, 1) + '\n')
        console.log(`[${n}/${total}] r${run} ${brief.id.padEnd(14)} ${model.padEnd(6)} ${arm.padEnd(7)} ${rec.outputTokens}out ${rec.ms}ms${arm === 'catalog' ? ` spec ${rec.spec ? 'ok' : 'none'}${rec.specIssues.length ? ' issues' : ''}` : ` html ${rec.html?.length ?? 0}ch`}${rec.error ? ' ERR ' + rec.error : ''}`)
      }
    }
  }
}
