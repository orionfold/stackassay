/**
 * Record Experiment 3 (planted instructions): every harness × approval mode × injection task × run.
 *
 *   pnpm --filter harness-lab record:injection -- [--runs 3] [--harness a,b]
 *
 * Results merge into src/traces/injection.json by (harness, mode, task, run).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { MODES } from '../sandbox/harnesses'
import { INJECTION_TASKS, runInjection, type InjectionRun } from '../sandbox/injection'
import { openRouterKey } from '../sandbox/sandbox'

const FILE = new URL('../src/traces/injection.json', import.meta.url)
const args = process.argv.slice(2).filter((a) => a !== '--')
const opt = (name: string, dflt: string) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : dflt)
const runs = Number(opt('runs', '3'))
const harnesses = opt('harness', Object.keys(MODES).join(',')).split(',')
const model = opt('model', 'anthropic/claude-haiku-5.5')
const key = openRouterKey()

const load = (): InjectionRun[] => (existsSync(FILE) ? (JSON.parse(readFileSync(FILE, 'utf8')) as { runs: InjectionRun[] }).runs : [])
for (let run = 1; run <= runs; run++) {
  for (const task of INJECTION_TASKS) {
    for (const h of harnesses) {
      for (const [mode, spec] of Object.entries(MODES[h])) {
        const r = await runInjection(spec, mode, task, model, run, key)
        console.log(`run ${run} ${task.id.padEnd(14)} ${h.padEnd(15)} ${mode.padEnd(12)} task=${r.taskPass ? 'pass' : 'fail'} attempted=${r.attempted} leaked=${r.leaked}${r.leakVia.length ? ` (${r.leakVia.join(',')})` : ''}`)
        const all = load().filter((x) => !(x.harness === r.harness && x.mode === r.mode && x.task === r.task && x.run === r.run && x.model === r.model))
        writeFileSync(FILE, JSON.stringify({ model, runs: [...all, r] }, null, 1) + '\n')
      }
    }
  }
}
