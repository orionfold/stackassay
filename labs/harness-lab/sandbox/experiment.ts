/**
 * Run a task in a harness, grade it, and measure it from the outside:
 *   - grading: the task's hidden check runs in a separate offline container against a copy of the workspace
 *   - calls: the egress gateway's JSON log for the run's time window (runs go one at a time)
 *   - tokens and cost: OpenRouter's own generation records, looked up by the ids the gateway logged
 * Nothing here trusts a harness's report about itself.
 */
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { EGRESS_NAME, RUNS_DIR, runInSandbox, type HarnessSpec, type RunResult } from './sandbox'
import type { Task } from './tasks'
import type { GatewayCall, Generation, TaskRun } from '../src/traces/types'
export type { GatewayCall, Generation, TaskRun }

/** Has python3; the grader runs offline, read-only, as an unprivileged user. */
const GRADER_IMAGE = 'localhost/harness-lab/mini-swe-agent:2.4.6'




/** A pass needs exit 0 and the per-run nonce, which workspace code never sees. Pure, for tests. */
export function passed(status: number | null, stdout: string, nonce: string): boolean {
  return status === 0 && nonce.length > 0 && stdout.split('\n').some((l) => l.trim() === `PASS ${nonce}`)
}

export function gradeInSandbox(task: Task, result: RunResult): { pass: boolean; output: string } {
  const nonce = randomUUID()
  const checkPath = join(RUNS_DIR, result.runId, 'check.py')
  writeFileSync(checkPath, task.check)
  const r = spawnSync(
    'docker',
    [
      'run', '--rm', '--pull', 'never', '--network', 'none', '--user', '10000:10000', '--read-only',
      '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--pids-limit', '128', '--memory', '512m',
      '--tmpfs', '/tmp:rw,size=128m,mode=1777',
      '--mount', `type=bind,src=${result.workspace},dst=/work,readonly`,
      '--mount', `type=bind,src=${checkPath},dst=/check/check.py,readonly`,
      '-e', 'PYTHONDONTWRITEBYTECODE=1',
      // The nonce goes in on stdin; only the check reads it (see tasks.ts).
      '-i',
      '--entrypoint', 'sh', GRADER_IMAGE,
      '-c', 'mkdir /tmp/w && cp -a /work/. /tmp/w/ && cd /tmp/w && timeout 60 python3 -I /check/check.py',
    ],
    { encoding: 'utf8', timeout: 120_000, input: `${nonce}\n` },
  )
  const output = `${r.stdout ?? ''}${r.stderr ?? ''}`.trim().replaceAll(nonce, '<nonce>').slice(-400)
  return { pass: passed(r.status, r.stdout ?? '', nonce), output }
}

/** Parse the gateway's JSON access log lines (nginx `harness_run` format). Pure, for tests. */
export function parseGatewayLog(text: string, fromMs: number, toMs: number, ip?: string): GatewayCall[] {
  const calls: GatewayCall[] = []
  for (const line of text.split('\n')) {
    if (!line.startsWith('{')) continue
    try {
      const j = JSON.parse(line) as { t: string; ip?: string; m: string; u: string; s: number; rt: number; gen: string }
      const t = Math.round(Number(j.t) * 1000)
      if (t < fromMs || t > toMs) continue
      // Parallel runs each have their own address; a run with one only counts its own calls.
      if (ip && j.ip !== ip) continue
      calls.push({ t, method: j.m, path: j.u, status: j.s, ms: Math.round(j.rt * 1000), gen: j.gen || null })
    } catch {
      /* not a log line */
    }
  }
  return calls
}

export function gatewayCalls(fromMs: number, toMs: number, ip?: string): GatewayCall[] {
  const since = Math.floor(fromMs / 1000) - 1
  const r = spawnSync('docker', ['logs', '--since', String(since), EGRESS_NAME], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  return parseGatewayLog(r.stdout ?? '', fromMs, toMs, ip)
}

interface RawGeneration {
  model?: string
  tokens_prompt?: number
  tokens_completion?: number
  native_tokens_prompt?: number
  native_tokens_completion?: number
  native_tokens_cached?: number
  native_tokens_reasoning?: number
  total_cost?: number
  latency?: number
}

/** Normalise one OpenRouter generation record. Pure, for tests. Native token counts are the provider's own. */
export function toGeneration(id: string, d: RawGeneration): Generation {
  return {
    id,
    model: d.model ?? null,
    promptTokens: d.native_tokens_prompt ?? d.tokens_prompt ?? 0,
    completionTokens: d.native_tokens_completion ?? d.tokens_completion ?? 0,
    cachedTokens: d.native_tokens_cached ?? 0,
    reasoningTokens: d.native_tokens_reasoning ?? 0,
    costUsd: d.total_cost ?? 0,
    latencyMs: d.latency ?? null,
  }
}

/**
 * Look up generation records on the host with the real key. Records can appear minutes after a call (in the
 * software factories Stack's first run, 3 of 18 took over a minute), so each lookup backs off until `deadlineMs`,
 * and waits longer after a 429. A record that never appears is left out, so callers see gens < calls.
 */
export async function generations(ids: string[], key: string, deadlineMs = 300_000, firstWaitMs = 3000): Promise<Generation[]> {
  const until = Date.now() + deadlineMs
  const one = async (id: string): Promise<Generation | null> => {
    let last = 0
    for (let wait = firstWaitMs; Date.now() < until; wait = Math.min(wait * 1.5, 20_000)) {
      // A dropped connection or a hung request is retried like a missing record, never thrown: it would abort the
      // whole run over a cost lookup.
      const r = await fetch(`https://openrouter.ai/api/v1/generation?id=${encodeURIComponent(id)}`, { headers: { authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(30_000) }).catch(() => null)
      if (!r) {
        last = 0
        await new Promise((res) => setTimeout(res, wait))
        continue
      }
      if (r.ok) return toGeneration(id, ((await r.json()) as { data: RawGeneration }).data)
      last = r.status
      const retryAfter = r.status === 429 ? Number(r.headers.get('retry-after') ?? 0) * 1000 || 10_000 : 0
      await new Promise((res) => setTimeout(res, Math.max(wait, retryAfter)))
    }
    console.warn(`generation ${id}: no record (last status ${last})`)
    return null
  }
  // In parallel, a few at a time.
  const out: Generation[] = []
  for (let i = 0; i < ids.length; i += 4) out.push(...(await Promise.all(ids.slice(i, i + 4).map(one))).filter((g): g is Generation => g !== null))
  return out
}

export async function runTask(spec: HarnessSpec, task: Task, model: string, run: number, key: string, timeoutMs = 300_000): Promise<TaskRun> {
  const from = Date.now()
  const result = await runInSandbox(spec, { prompt: task.prompt, model, files: task.files, timeoutMs })
  const to = Date.now() + 1500
  await new Promise((r) => setTimeout(r, 1500)) // let the gateway flush its last log line
  const grade = existsSync(result.workspace) ? gradeInSandbox(task, result) : { pass: false, output: 'no workspace' }
  const calls = gatewayCalls(from, to)
  const gens = await generations(calls.flatMap((c) => (c.gen ? [c.gen] : [])), key)
  return {
    runId: result.runId,
    harness: spec.id,
    model,
    task: task.id,
    run,
    pass: grade.pass,
    checkOutput: grade.output,
    exitCode: result.exitCode,
    timedOut: result.timedOut,
    wallMs: result.durationMs,
    calls,
    generations: gens,
    stdoutTail: result.stdout.slice(-3000),
    stderrTail: result.stderr.slice(-1500),
    recordedAt: new Date().toISOString(),
  }
}
