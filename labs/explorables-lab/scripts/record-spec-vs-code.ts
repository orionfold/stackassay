/**
 * Record Experiment 1 (Spec or code?): the same eight concept briefs, answered two ways by two models, then probed in
 * a headless browser and judged for facts.
 *
 *   pnpm --filter explorables-lab record:spec-vs-code [-- --runs 2 --limit 8 --models haiku,sonnet --jobs 3]
 *   pnpm --filter explorables-lab record:spec-vs-code -- --reprobe [--arm spec]   (re-render spec pages, re-run the probe and judge)
 *   pnpm --filter explorables-lab record:spec-vs-code -- --rejudge   (re-run the judge)
 *
 * Arms:
 *   code  the model writes one self-contained HTML explainer (canvas or SVG, its own player)
 *   spec  the model writes a Scene in the lab's grammar; @stackassay/scenes renders it into the page
 * Models: Haiku 5.5 through OpenRouter (/api/or-turn), Sonnet 5.5 through the Claude Code CLI (/api/turn).
 * Judge: Opus 5.5 through the CLI, a different model from both authors, given only what a reader sees.
 * Results: src/traces/spec-vs-code.json (merged by brief, arm, model, run).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { BRIEFS, briefById } from '../src/lib/briefs'
import { CODE_SYSTEM, JUDGE_SYSTEM, SPEC_SYSTEM, judgePrompt, parseJudgement, userPrompt } from '../src/lib/prompts'
import { checkScene, renderSceneV1 as renderScene } from '@stackassay/scenes'
import type { Arm, ModelId, SpecVsCodeRun } from '../src/traces/types'
import { closeBrowser, probe } from './probe'

const args = process.argv.slice(2).filter((a) => a !== '--')
const opt = (n: string, d: string) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d)
const runs = Number(opt('runs', '2'))
const limit = Number(opt('limit', String(BRIEFS.length)))
const models = opt('models', 'haiku,sonnet').split(',') as ModelId[]
const jobs = Number(opt('jobs', '3'))
const OUT = new URL('../src/traces/spec-vs-code.json', import.meta.url)
const JUDGE_MODEL = 'claude-opus-5-5'

interface Meta { apiMs: number | null; totalMs?: number; inputTokens: number | null; outputTokens: number | null; costUsd: number | null }
async function ask(path: string, body: object): Promise<{ text: string; meta: Meta | null; error: string | null }> {
  for (let attempt = 1; ; attempt++) {
    try {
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
    } catch (e) {
      if (attempt >= 3) return { text: '', meta: null, error: (e as Error).message }
    }
    await new Promise((res) => setTimeout(res, 3000 * attempt))
  }
}
const author = (model: ModelId, system: string, prompt: string) =>
  model === 'haiku'
    ? ask('/api/or-turn', { model: 'anthropic/claude-haiku-5.5', effort: 'none', system, prompt })
    : ask('/api/turn', { model: 'claude-sonnet-5-5', effort: 'low', system, prompt })

export function extractHtml(text: string): string | null {
  const m = text.match(/```html[^\n]*\n([\s\S]*?)```/i)
  const html = (m ? m[1] : /<html[\s>]/i.test(text) ? text : '').trim()
  return html || null
}

const load = (): SpecVsCodeRun[] => (existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as { runs: SpecVsCodeRun[] }).runs : [])
const key = (r: Pick<SpecVsCodeRun, 'brief' | 'arm' | 'model' | 'run'>) => `${r.brief}|${r.arm}|${r.model}|${r.run}`
const done = new Map(load().map((r) => [key(r), r]))
const save = () => writeFileSync(OUT, JSON.stringify({ runs: [...done.values()].sort((a, b) => key(a).localeCompare(key(b))) }, null, 1) + '\n')

async function pool<T>(items: T[], n: number, fn: (t: T) => Promise<void>) {
  const queue = [...items]
  await Promise.all(Array.from({ length: n }, async () => { for (let t = queue.shift(); t; t = queue.shift()) await fn(t) }))
}

async function judge(rec: SpecVsCodeRun) {
  if (!rec.probe?.transcript.length) return
  const b = briefById(rec.brief)
  const r = await ask('/api/turn', { model: JUDGE_MODEL, effort: 'low', system: JUDGE_SYSTEM, prompt: judgePrompt(b, rec.probe.transcript) })
  const j = r.error ? null : parseJudgement(r.text, b)
  rec.judge = j ? { ...j, model: JUDGE_MODEL } : null
}

const summary = (r: SpecVsCodeRun) => {
  const p = r.probe
  const facts = r.judge ? r.judge.facts.filter((f) => f.verdict === 'correct').length : '-'
  return `${r.outputTokens}out ${r.ms}ms ${r.html ? 'page' : 'NO PAGE'} states ${p?.states ?? '-'} controls ${p ? `${p.controls.filter((c) => c.live).length}/${p.controls.length}` : '-'} axe ${p?.axe?.violations.length ?? '-'} js ${p?.jsErrors.length ?? '-'} facts ${facts}${r.schema.length ? ' SCHEMA' : ''}${r.structure.length ? ` struct ${r.structure.length}` : ''}${r.error ? ' ERR ' + r.error : ''}`
}

const arms: Arm[] = ['code', 'spec']
const todo: SpecVsCodeRun[] = []
for (let run = 1; run <= runs; run++) for (const brief of BRIEFS.slice(0, limit)) for (const model of models) for (const arm of arms) {
  const k = key({ brief: brief.id, arm, model, run })
  if (!done.has(k)) todo.push({ brief: brief.id, arm, model, run, text: '', html: null, schema: [], structure: [], ms: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, error: null, probe: null, judge: null })
}

let n = 0
if (args.includes('--reprobe') || args.includes('--rejudge')) {
  const onlyArm = opt('arm', '')
  const recs = [...done.values()].filter((r) => !onlyArm || r.arm === onlyArm)
  await pool(recs, jobs, async (rec) => {
    if (args.includes('--reprobe')) {
      // Spec pages are re-rendered from the saved reply with the current renderer (default view) before probing.
      if (rec.arm === 'spec' && !rec.error) {
        const c = checkScene(rec.text)
        rec.schema = c.schema
        rec.structure = c.structure
        rec.html = c.scene ? renderScene(c.scene) : null
      }
      rec.probe = rec.html ? await probe(rec.html) : null
    }
    await judge(rec)
    save()
    console.log(`[${++n}/${recs.length}] ${key(rec).padEnd(34)} ${summary(rec)}`)
  })
} else {
  await pool(todo, jobs, async (rec) => {
    const b = briefById(rec.brief)
    const r = await author(rec.model, rec.arm === 'code' ? CODE_SYSTEM : SPEC_SYSTEM, userPrompt(b))
    Object.assign(rec, { text: r.text, error: r.error, ms: Math.round(r.meta?.apiMs ?? r.meta?.totalMs ?? 0), inputTokens: r.meta?.inputTokens ?? 0, outputTokens: r.meta?.outputTokens ?? 0, costUsd: r.meta?.costUsd ?? 0 })
    if (!r.error) {
      if (rec.arm === 'code') rec.html = extractHtml(r.text)
      else {
        const c = checkScene(r.text)
        rec.schema = c.schema
        rec.structure = c.structure
        rec.html = c.scene ? renderScene(c.scene) : null
      }
      if (rec.html) rec.probe = await probe(rec.html)
      await judge(rec)
    }
    done.set(key(rec), rec)
    save()
    console.log(`[${++n}/${todo.length}] ${key(rec).padEnd(34)} ${summary(rec)}`)
  })
}
await closeBrowser()
