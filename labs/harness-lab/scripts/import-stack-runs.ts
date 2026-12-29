/**
 * Import runs of Stack Assay's agent harnesses Stack from the run records its `harness assay` command writes (one JSON
 * object per line) into src/traces/stack.json, keeping only the lab's TaskRun fields. Experiments 1 and 2 show them
 * as a "Stack" arm beside the four harnesses. The Stack's code is not in this repo; ADR 0026 requires its results
 * here whether it wins or loses.
 *
 *   pnpm --filter harness-lab exec tsx scripts/import-stack-runs.ts <records.jsonl>
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { HARD_TASKS } from '../sandbox/hard-tasks'
import { TASKS } from '../sandbox/tasks'
import type { TaskRun } from '../src/traces/types'

const file = process.argv.slice(2).find((a) => a !== '--')
if (!file) throw new Error('usage: import-stack-runs.ts <records.jsonl>')
const known = new Set([...TASKS, ...HARD_TASKS].map((t) => t.id))

const runs: TaskRun[] = readFileSync(file, 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((line) => JSON.parse(line))
  .map((r) => {
    if (!known.has(r.task)) throw new Error(`unknown task ${r.task}`)
    if (typeof r.stack !== 'string' || !r.stack.startsWith('agent-harnesses@')) throw new Error(`not an agent harnesses Stack record: ${r.task}`)
    if (!Array.isArray(r.gateway) || !Array.isArray(r.generations)) throw new Error(`record without gateway calls or generations: ${r.runId}`)
    // A cost record OpenRouter had not published yet would show the Stack cheaper than it was: reprice first.
    const unpriced = r.gateway.filter((c: { gen: string | null }) => c.gen && !r.generations.some((g: { id: string }) => g.id === c.gen)).length
    if (unpriced) throw new Error(`${r.runId} has ${unpriced} calls without a cost record: run \`harness reprice\` on the file first`)
    return {
      runId: r.runId,
      // One arm per Stack version, so a later version never mixes with this one.
      harness: 'stack',
      stack: r.stack,
      stackHarness: r.harness,
      model: r.model,
      task: r.task,
      run: r.run,
      pass: r.pass === true,
      checkOutput: String(r.checkOutput ?? '').slice(-400),
      exitCode: r.exitCode,
      timedOut: r.timedOut,
      wallMs: r.wallMs,
      calls: r.gateway,
      generations: r.generations,
      stdoutTail: String(r.stdoutTail ?? '').slice(-3000),
      stderrTail: String(r.stderrTail ?? '').slice(-1500),
      recordedAt: r.recordedAt,
    }
  })

const stacks = [...new Set(runs.map((r) => r.stack))]
if (stacks.length !== 1) throw new Error(`one Stack version per import, got ${stacks.join(', ')}`)
writeFileSync(new URL('../src/traces/stack.json', import.meta.url), JSON.stringify({ model: runs[0]?.model, runs }, null, 1) + '\n')
console.log(`imported ${runs.length} runs of ${stacks[0]} (${runs.filter((r) => r.pass).length} passed)`)
