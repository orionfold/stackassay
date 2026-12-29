/**
 * Record "Fold or split": Anthropic's single-agent-loop-kit support desk, as a router with six subagents (app) and
 * as one folded loop (single_loop), on the kit's 19 graded tasks, in the harness lab's locked-down Docker sandbox.
 *
 *   pnpm --filter agents-lab record:fold [-- --reps 3 --only t01,t02]
 *
 * Needs Docker, the fold-kit image (labs/harness-lab/sandbox/images/fold-kit) and the egress gateway (started
 * here). Model: Haiku 5.5 via OpenRouter's Anthropic-compatible API. One arm at a time, because cost is attributed
 * from the gateway log by time. Results: src/traces/fold.json.
 */
import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gatewayCalls, generations } from '../../harness-lab/sandbox/experiment'
import { FOLD_KIT } from '../../harness-lab/sandbox/harnesses'
import { ensureEgress, openRouterKey, runInSandbox } from '../../harness-lab/sandbox/sandbox'
import type { FoldArm, FoldArmRun, FoldTask } from '../src/traces/types'

const args = process.argv.slice(2).filter((a) => a !== '--')
const opt = (n: string, d: string) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d)
const reps = Number(opt('reps', '3'))
const only = opt('only', '')
const OUT = new URL('../src/traces/fold.json', import.meta.url)
const key = openRouterKey()

/** Read a file the sandbox wrote, refusing anything that resolves outside its workspace (symlinks). */
function readInside(workspace: string, rel: string): string | null {
  const p = join(workspace, rel)
  if (!existsSync(p)) return null
  const real = realpathSync(p)
  if (!real.startsWith(realpathSync(workspace) + '/')) throw new Error(`refusing ${rel}: resolves outside the workspace`)
  return readFileSync(real, 'utf8')
}

interface KitRow {
  prompt_id: string
  rep: number
  tags: string[]
  grade: { task_complete: number }
  checks: { check: string; ok: boolean }[]
  answer: string
  latency_s: number
  in_tokens: number
  out_tokens: number
  model_calls: number
  tool_calls: number
  by_agent: Record<string, { calls: number; input_tokens: number; output_tokens: number }>
  actions: { name: string }[]
}

ensureEgress()
const prev: FoldArmRun[] = existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as { arms: FoldArmRun[] }).arms : []
const arms: FoldArmRun[] = prev.filter((a) => !(['app', 'single_loop'] as FoldArm[]).includes(a.arm) || only)

for (const arm of ['app', 'single_loop'] as FoldArm[]) {
  const from = Date.now()
  const r = await runInSandbox(FOLD_KIT, { prompt: `${arm} ${reps}${only ? ` ${only}` : ''}`, model: 'anthropic/claude-haiku-5.5', timeoutMs: 60 * 60_000 })
  const to = Date.now() + 1500
  await new Promise((res) => setTimeout(res, 1500))
  const calls = gatewayCalls(from, to)
  const gens = await generations(calls.flatMap((c) => (c.gen ? [c.gen] : [])), key)
  const raw = readInside(r.workspace, `out/${arm}/results.jsonl`) ?? ''
  const errors = readInside(r.workspace, `out/${arm}/errors.jsonl`)
  const rows = raw.split('\n').filter(Boolean).map((l) => JSON.parse(l) as KitRow)
  const tasks: FoldTask[] = rows.map((x) => ({
    task: x.prompt_id,
    rep: x.rep,
    tags: x.tags,
    pass: x.grade.task_complete === 1,
    failedChecks: x.checks.filter((c) => !c.ok).map((c) => c.check),
    latencyS: x.latency_s,
    inTokens: x.in_tokens,
    outTokens: x.out_tokens,
    modelCalls: x.model_calls,
    toolCalls: x.tool_calls,
    byAgent: x.by_agent,
    actions: x.actions.map((a) => a.name),
    answer: x.answer.slice(0, 600),
  }))
  const run: FoldArmRun = {
    arm,
    reps,
    only: only || null,
    exitCode: r.exitCode,
    timedOut: r.timedOut,
    wallMs: r.durationMs,
    harnessErrors: errors ? errors.split('\n').filter(Boolean).length : 0,
    gatewayRequests: calls.length,
    generations: gens.length,
    costUsd: gens.reduce((a, g) => a + g.costUsd, 0),
    tasks,
    stdoutTail: r.stdout.slice(-1500),
    recordedAt: new Date().toISOString(),
  }
  arms.push(run)
  writeFileSync(OUT, JSON.stringify({ model: 'anthropic/claude-haiku-5.5', kitCommit: 'c43796287b83bec847db923f07131d1cc8de750d', arms }, null, 1) + '\n')
  const passes = tasks.filter((t) => t.pass).length
  console.log(`${arm.padEnd(12)} ${passes}/${tasks.length} complete · ${(r.durationMs / 1000).toFixed(0)}s · ${calls.length} requests · ${gens.length} generations · $${run.costUsd.toFixed(4)} · errors ${run.harnessErrors}${r.timedOut ? ' TIMEOUT' : ''}`)
}
