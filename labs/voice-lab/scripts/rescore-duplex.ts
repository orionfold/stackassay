/** Re-score recorded Experiment 3 runs from their stored events (after a scoring change; no model calls). */
import { readFileSync, writeFileSync } from 'node:fs'
import { SCENARIOS } from '../src/duplex/scenarios'
import { score, type DuplexRun } from '../src/duplex/sim'

const FILE = new URL('../src/traces/duplex.json', import.meta.url)
const doc = JSON.parse(readFileSync(FILE, 'utf8')) as { model: string; runs: DuplexRun[] }
let changed = 0
doc.runs = doc.runs.map((r) => {
  const scn = SCENARIOS.find((s) => s.id === r.scenario)!
  const n = score(scn, r.arch, r.run, r.events, r.changeAt, r.totalMs, r.thinkerCalls, r.costUsd, r.error)
  if (n.correct !== r.correct || n.orphans !== r.orphans) changed++
  return n
})
writeFileSync(FILE, JSON.stringify(doc, null, 1) + '\n')
console.log(`re-scored ${doc.runs.length} runs; ${changed} changed`)
