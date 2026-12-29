/**
 * Record Experiments 1–2: every harness × task × run, one at a time (the gateway log is attributed by time).
 *
 *   pnpm --filter harness-lab record -- [--set starter|hard] [--harness a,b] [--task x,y] [--runs 3] [--model anthropic/claude-haiku-5.5]
 *
 * Needs Docker and the built images (pnpm --filter harness-lab build:images). Results merge into
 * src/traces/runs.json by (harness, model, task, run).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { runTask, type TaskRun } from '../sandbox/experiment'
import { HARNESSES } from '../sandbox/harnesses'
import { openRouterKey } from '../sandbox/sandbox'
import { HARD_TASKS } from '../sandbox/hard-tasks'
import { TASKS } from '../sandbox/tasks'

const FILE = new URL('../src/traces/runs.json', import.meta.url)
const args = process.argv.slice(2).filter((a) => a !== '--')
const opt = (name: string, dflt: string) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 ? args[i + 1] : dflt
}
const harnesses = opt('harness', Object.keys(HARNESSES).join(',')).split(',')
const set = opt('set', 'starter')
const POOL = set === 'hard' ? HARD_TASKS : TASKS
const tasks = opt('task', POOL.map((t) => t.id).join(',')).split(',')
const runs = Number(opt('runs', '3'))
const firstRun = Number(opt('from-run', '1'))
const model = opt('model', 'anthropic/claude-haiku-5.5')
const key = openRouterKey()

const load = (): TaskRun[] => (existsSync(FILE) ? (JSON.parse(readFileSync(FILE, 'utf8')) as { runs: TaskRun[] }).runs : [])
const save = (all: TaskRun[]) => writeFileSync(FILE, JSON.stringify({ model, runs: all }, null, 1) + '\n')

let n = 0
const total = harnesses.length * tasks.length * runs
for (let run = firstRun; run < firstRun + runs; run++) {
  for (const t of tasks) {
    for (const h of harnesses) {
      const spec = HARNESSES[h]
      const task = [...TASKS, ...HARD_TASKS].find((x) => x.id === t)
      if (!spec || !task) throw new Error(`unknown harness or task: ${h} ${t}`)
      const r = await runTask(spec, task, model, run, key, task.id.startsWith('h-') ? 420_000 : 300_000)
      const cost = r.generations.reduce((a, g) => a + g.costUsd, 0)
      n++
      console.log(
        `[${n}/${total}] run ${run} ${t.padEnd(11)} ${h.padEnd(15)} ${r.pass ? 'PASS' : 'fail'} ${(r.wallMs / 1000).toFixed(1)}s calls=${r.calls.length} gens=${r.generations.length} $${cost.toFixed(4)}${r.timedOut ? ' TIMEOUT' : ''}`,
      )
      const all = load().filter((x) => !(x.harness === r.harness && x.model === r.model && x.task === r.task && x.run === r.run))
      save([...all, r])
    }
  }
}
