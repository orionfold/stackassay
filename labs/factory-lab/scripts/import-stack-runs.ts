/**
 * Import runs of Stack Assay's software factories Stack (Experiment 6) from the run records its `assay` command
 * writes (one JSON object per line), keeping only the lab's fields plus the gate. The Stack's code is not in this
 * repo; ADR 0026 requires its results here whether it wins or loses.
 *
 *   pnpm --filter factory-lab exec tsx scripts/import-stack-runs.ts <records.jsonl>
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { loadTasks } from '../factory/tasks'
import type { StackRun } from '../src/traces/types'

const file = process.argv.slice(2).find((a) => a !== '--')
if (!file) throw new Error('usage: import-stack-runs.ts <records.jsonl>')
const known = new Set(loadTasks().map((t) => t.id))

const runs: StackRun[] = readFileSync(file, 'utf8')
  .split('\n')
  .filter(Boolean)
  .map((line) => JSON.parse(line))
  .map((r) => {
    if (!known.has(r.task)) throw new Error(`unknown task ${r.task}`)
    if (typeof r.stack !== 'string' || !r.gate?.decision) throw new Error(`not a Stack run record: ${r.task}`)
    return {
      task: r.task,
      // One arm per Stack version, so a later version never mixes with this one.
      arm: `stack:${r.stack}`,
      level: r.level,
      run: r.run,
      stages: r.stages.map((s: StackRun['stages'][number]) => ({ role: s.role, model: s.model, runId: s.runId, exitCode: s.exitCode, timedOut: s.timedOut, wallMs: s.wallMs, calls: s.calls, priced: s.priced, promptTokens: s.promptTokens, completionTokens: s.completionTokens, cachedTokens: s.cachedTokens, costUsd: s.costUsd })),
      pass: r.pass === true,
      checkOutput: String(r.checkOutput ?? '').slice(-400),
      ownTests: { ok: r.ownTests.ok, ran: r.ownTests.ran ?? 0, added: r.ownTests.added },
      verdict: r.verdict,
      reviewerEdited: r.reviewerEdited,
      costUsd: r.costUsd,
      wallMs: r.wallMs,
      spec: r.spec,
      review: r.review,
      diff: String(r.diff ?? '').slice(0, 6000),
      recordedAt: r.recordedAt,
      stack: r.stack,
      gate: { decision: r.gate.decision, reasons: r.gate.reasons, reviewer: r.gate.reviewer, review: String(r.gate.review ?? '').slice(0, 3000) },
    } satisfies StackRun
  })
  .sort((a, b) => a.task.localeCompare(b.task) || a.run - b.run)

const OUT = new URL('../src/traces/stack-arm.json', import.meta.url)
writeFileSync(OUT, JSON.stringify({ runs }, null, 1) + '\n')
const unpriced = runs.reduce((n, r) => n + r.stages.reduce((m, s) => m + (s.calls - (s.priced ?? s.calls)), 0), 0)
console.log(`imported ${runs.length} runs (${runs.filter((r) => r.pass).length} passed, ${unpriced} unpriced calls) into src/traces/stack-arm.json`)
