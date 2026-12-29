/**
 * Record factory runs (Experiments 1, 2, 4 and 5) in the harness lab's Docker sandbox.
 *
 *   pnpm --filter factory-lab record:pipelines -- --arms single:haiku,pipeline:haiku/haiku/haiku \
 *     [--levels normal] [--tasks f-csv,f-slugs] [--runs 2] [--jobs 4] [--max-usd 3] [--out meter-audit.json]
 *
 * Resumable: runs already in src/traces/pipelines.json (same task, arm, level and run) are skipped, and the file is
 * saved after every run. Parallel jobs each get their own sandbox address so the gateway log tells them apart.
 * --max-usd stops starting new runs once recorded spend (this invocation) reaches it. --out writes to another file
 * in src/traces/ (default pipelines.json), for example a re-measurement that must not change published results.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { ensureEgress, openRouterKey } from '../../harness-lab/sandbox/sandbox'
import { parseArm, runArm } from '../factory/pipeline'
import { loadTasks, TICKET_LEVELS } from '../factory/tasks'
import type { PipelineRun, TicketLevel } from '../src/traces/types'

const argv = process.argv.slice(2).filter((a) => a !== '--')
const opt = (name: string, dflt: string) => (argv.includes(`--${name}`) ? argv[argv.indexOf(`--${name}`) + 1] : dflt)
const arms = opt('arms', 'single:haiku').split(',')
arms.forEach(parseArm)
const levels = opt('levels', 'normal').split(',') as TicketLevel[]
if (!levels.every((l) => TICKET_LEVELS.includes(l))) throw new Error(`levels must be from ${TICKET_LEVELS.join(', ')}`)
const runs = Number(opt('runs', '1'))
const jobs = Math.min(8, Number(opt('jobs', '4')))
const maxUsd = Number(opt('max-usd', '3'))
const only = opt('tasks', '')
const tasks = loadTasks().filter((t) => !only || only.split(',').includes(t.id))

const outName = opt('out', 'pipelines.json')
if (!/^[a-z0-9-]+\.json$/.test(outName)) throw new Error('--out must be a file name like meter-audit.json')
const OUT = new URL(`../src/traces/${outName}`, import.meta.url)
const data: { runs: PipelineRun[] } = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { runs: [] }
const keyOf = (r: { task: string; arm: string; level: string; run: number }) => `${r.task}|${r.arm}|${r.level}|${r.run}`
const done = new Set(data.runs.map(keyOf))
const queue = tasks.flatMap((t) => arms.flatMap((arm) => levels.flatMap((level) => Array.from({ length: runs }, (_, i) => ({ t, arm, level, run: i + 1 })))))
  .filter((w) => !done.has(keyOf({ task: w.t.id, arm: w.arm, level: w.level, run: w.run })))

const key = openRouterKey()
ensureEgress()
let spent = 0
console.log(`${queue.length} runs to record, ${jobs} at a time, stop at $${maxUsd}`)
await Promise.all(
  Array.from({ length: jobs }, async (_, j) => {
    const ip = `10.231.0.${101 + j}`
    for (let w = queue.shift(); w; w = queue.shift()) {
      if (spent >= maxUsd) {
        console.log(`budget reached ($${spent.toFixed(2)}); not starting ${w.t.id} ${w.arm}`)
        continue
      }
      try {
        const r = await runArm(w.t, w.arm, w.level, w.run, ip, key)
        spent += r.costUsd
        data.runs.push(r)
        writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n')
        console.log(`${r.pass ? 'PASS' : 'fail'} ${r.task} ${r.arm} ${r.level} #${r.run}  own tests ${r.ownTests.ok ? 'green' : 'red'}  ${r.verdict ?? ''}  $${r.costUsd.toFixed(4)}  ${(r.wallMs / 1000).toFixed(0)} s  (total $${spent.toFixed(2)})`)
      } catch (e) {
        console.error(`error ${w.t.id} ${w.arm} ${w.level} #${w.run}:`, e)
      }
    }
  }),
)
console.log(`done; spent $${spent.toFixed(2)} this invocation`)
