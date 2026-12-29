/**
 * Import a run of Stack Assay's agent simulation Stack from the folder its `sim assay` command writes (one JSON file
 * per cell plus report.json) into src/traces/stack-arm.json. Experiment 6 shows it beside the lab's own cells for the
 * same agent and simulated user. The Stack's code is not in this repo; ADR 0026 requires its results here whether it
 * wins or loses.
 *
 *   pnpm --filter sim-lab exec tsx scripts/import-stack-runs.ts <.stack-runs/sim/<run>>
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { RETAIL_TEST } from './record-grid'
import type { StackArm } from '../src/traces/types'

const dir = process.argv.slice(2).find((a) => a !== '--')
if (!dir) throw new Error('usage: import-stack-runs.ts <sim assay records folder>')
const known = new Set(RETAIL_TEST)

const cells: StackArm['cells'] = readdirSync(dir)
  .filter((f) => f.endsWith('.json') && f !== 'report.json')
  .sort()
  .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')))
  .map((c) => {
    if (typeof c.stack !== 'string' || !c.stack.startsWith('agent-simulation@')) throw new Error(`not an agent simulation Stack cell: ${c.id}`)
    // A cost record OpenRouter had not published yet would show the Stack cheaper than it was: reprice first.
    if (c.unpriced) throw new Error(`${c.id} has ${c.unpriced} calls without a cost record: run \`sim reprice\` first`)
    for (const r of c.runs) if (!known.has(r.task)) throw new Error(`${c.id}: task ${r.task} is not in the retail test split`)
    return { id: c.id, agent: c.agent, simulator: c.simulator, kind: c.kind, runs: c.runs, exactUsd: c.exactUsd, calls: c.calls, recordedAt: c.recordedAt }
  })

const versions = [...new Set(readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'report.json').map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')).stack))]
if (versions.length !== 1) throw new Error(`one Stack version per import, got ${versions.join(', ')}`)
const report = JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8'))
const arm: StackArm = { stack: versions[0], domain: 'retail', cells, verdict: report.verdict, noisePts: report.noisePts, trusted: report.trusted }
writeFileSync(new URL('../src/traces/stack-arm.json', import.meta.url), JSON.stringify(arm, null, 1) + '\n')
console.log(`imported ${cells.length} cells of ${versions[0]}: ${cells.map((c) => `${c.id} ${c.runs.filter((r: { pass: boolean }) => r.pass).length}/${c.runs.length}`).join(', ')}`)
