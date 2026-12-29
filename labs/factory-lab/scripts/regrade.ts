/**
 * Re-run the hidden check (and the agent's own tests) on every recorded run's saved workspace, after a check is
 * corrected. No model calls. Workspaces live in the harness lab's .runs/ (gitignored); runs whose workspace is gone
 * keep their grade.
 *
 *   pnpm --filter factory-lab exec tsx scripts/regrade.ts [--tasks f-refunds]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gradeInSandbox } from '../../harness-lab/sandbox/experiment'
import { RUNS_DIR, type RunResult } from '../../harness-lab/sandbox/sandbox'
import type { Task } from '../../harness-lab/sandbox/tasks'
import { runOwnTests } from '../factory/pipeline'
import { loadTasks } from '../factory/tasks'
import type { PipelineRun } from '../src/traces/types'

const argv = process.argv.slice(2).filter((a) => a !== '--')
const only = argv.includes('--tasks') ? argv[argv.indexOf('--tasks') + 1].split(',') : null
const OUT = new URL('../src/traces/pipelines.json', import.meta.url)
const data: { runs: PipelineRun[] } = JSON.parse(readFileSync(OUT, 'utf8'))
const tasks = new Map(loadTasks().map((t) => [t.id, t]))
let changed = 0
let missing = 0
for (const r of data.runs) {
  if (only && !only.includes(r.task)) continue
  // Every stage of a run shares the first stage's workspace.
  const workspace = join(RUNS_DIR, r.stages[0].runId, 'workspace')
  if (!existsSync(workspace)) {
    missing++
    continue
  }
  const last = r.stages[r.stages.length - 1]
  const g = gradeInSandbox({ check: tasks.get(r.task)!.check } as Task, { runId: last.runId, workspace } as RunResult)
  const own = runOwnTests(workspace)
  if (g.pass !== r.pass) changed++
  r.pass = g.pass
  r.checkOutput = g.output
  r.ownTests = { ...r.ownTests, ok: own.ok, ran: own.ran }
}
writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n')
console.log(`regraded; ${changed} verdicts changed, ${missing} workspaces missing`)
