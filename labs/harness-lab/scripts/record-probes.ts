/**
 * Record Experiment 4 (control surface) and Experiment 5 (memory across sessions).
 *
 *   pnpm --filter harness-lab record:probes -- [--only control|memory] [--runs 3] [--harness a,b]
 *
 * Results go to src/traces/control.json and src/traces/memory.json (merged by key).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { HARNESSES } from '../sandbox/harnesses'
import { controlProbe, memoryRun, type ControlProbe, type MemoryCondition, type MemoryRun } from '../sandbox/probes'
import { openRouterKey } from '../sandbox/sandbox'

const args = process.argv.slice(2).filter((a) => a !== '--')
const opt = (name: string, dflt: string) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : dflt)
const only = opt('only', 'all')
const runs = Number(opt('runs', '3'))
const harnesses = opt('harness', Object.keys(HARNESSES).join(',')).split(',')
const model = opt('model', 'anthropic/claude-haiku-5.5')
const key = openRouterKey()

function merge<T>(file: URL, items: T[], same: (a: T, b: T) => boolean) {
  const prev: T[] = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as { runs: T[] }).runs : []
  writeFileSync(file, JSON.stringify({ model, runs: [...prev.filter((p) => !items.some((i) => same(p, i))), ...items] }, null, 1) + '\n')
}

if (only === 'all' || only === 'control') {
  const file = new URL('../src/traces/control.json', import.meta.url)
  for (const h of harnesses) {
    const p = await controlProbe(HARNESSES[h], model)
    console.log(`control ${h.padEnd(15)} ok=${p.ok.exitCode} first=${p.ok.firstOutputMs}ms json=${p.ok.jsonLines.toFixed(2)} bad=${p.badModel.exitCode} stop=${p.stop.stopToExitMs}ms resume=${p.resume.recalled}`)
    merge<ControlProbe>(file, [p], (a, b) => a.harness === b.harness && a.model === b.model)
  }
}

if (only === 'all' || only === 'memory') {
  const file = new URL('../src/traces/memory.json', import.meta.url)
  const conditions: MemoryCondition[] = ['same-workspace', 'fresh-workspace', 'baseline']
  for (let run = 1; run <= runs; run++) {
    for (const h of harnesses) {
      for (const c of conditions) {
        const r = await memoryRun(HARNESSES[h], model, c, run, key)
        console.log(`memory run ${run} ${h.padEnd(15)} ${c.padEnd(16)} ${r.pass ? 'PASS' : 'fail'} notes=[${r.notesFiles.join(',')}] tokens=${r.session2.promptTokens}`)
        merge<MemoryRun>(file, [r], (a, b) => a.harness === b.harness && a.condition === b.condition && a.run === b.run && a.model === b.model)
      }
    }
  }
}
