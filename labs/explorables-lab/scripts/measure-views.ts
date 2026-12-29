/**
 * Measure Experiment 2 (One scene, many views): every recorded scene that validated in Experiment 1, drawn by each
 * HTML view of the renderer and probed in headless Chromium. No model calls.
 *
 *   pnpm --filter explorables-lab measure:views [-- --jobs 4]
 *
 * Results: src/traces/views.json. The 3D view (three.js, in the lab app) draws to a canvas and is not probed here.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { checkScene, VIEWS, renderSceneV1 as renderScene } from '@stackassay/scenes'
import type { SpecVsCodeRun, ViewRun } from '../src/traces/types'
import { closeBrowser, probe } from './probe'

const args = process.argv.slice(2).filter((a) => a !== '--')
const jobs = Number(args.includes('--jobs') ? args[args.indexOf('--jobs') + 1] : '4')
const SRC = new URL('../src/traces/spec-vs-code.json', import.meta.url)
const OUT = new URL('../src/traces/views.json', import.meta.url)

const runs = (JSON.parse(readFileSync(SRC, 'utf8')) as { runs: SpecVsCodeRun[] }).runs.filter((r) => r.arm === 'spec' && !r.error)
const work = runs.flatMap((r) => {
  const c = checkScene(r.text)
  return c.scene ? VIEWS.map((view) => ({ r, view, html: renderScene(c.scene!, view) })) : []
})
const out: ViewRun[] = []
let n = 0
const queue = [...work]
await Promise.all(Array.from({ length: jobs }, async () => {
  for (let w = queue.shift(); w; w = queue.shift()) {
    const p = await probe(w.html)
    out.push({ brief: w.r.brief, model: w.r.model, run: w.r.run, view: w.view, bytes: Buffer.byteLength(w.html), states: p.states, controls: p.controls.length, liveControls: p.controls.filter((c) => c.live).length, axe: p.axe?.violations.map((v) => v.id) ?? null, jsErrors: p.jsErrors.length })
    console.log(`[${++n}/${work.length}] ${w.r.brief}/${w.r.model}/${w.r.run} ${w.view.padEnd(9)} states ${p.states} controls ${p.controls.filter((c) => c.live).length}/${p.controls.length} axe ${p.axe?.violations.map((v) => v.id).join(',') || 'clean'}`)
  }
}))
const key = (v: ViewRun) => `${v.brief}|${v.model}|${v.run}|${VIEWS.indexOf(v.view)}`
writeFileSync(OUT, JSON.stringify({ measuredAt: new Date().toISOString().slice(0, 10), runs: out.sort((a, b) => key(a).localeCompare(key(b))) }, null, 1) + '\n')
await closeBrowser()
