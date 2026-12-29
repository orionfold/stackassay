/**
 * Experiments 4 and 5.
 *   4 · Control surface: what driving each harness from code looks like, measured on the same container.
 *   5 · Memory: does a convention told in session 1 shape session 2 (a new container, same harness home)?
 */
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { gatewayCalls, generations, gradeInSandbox, type Generation } from './experiment'
import { RUNS_DIR, runInSandbox, type HarnessSpec, type RunResult } from './sandbox'
import { CHECK_PRELUDE, type Task } from './tasks'
import type { ControlProbe, MemoryCondition, MemoryRun } from '../src/traces/types'
export type { ControlProbe, MemoryCondition, MemoryRun }

/** Share of non-empty stdout lines that parse as JSON objects. Pure, for tests. */
export function jsonLineShare(stdout: string): number {
  const lines = stdout.split('\n').map((l) => l.trim()).filter(Boolean)
  if (!lines.length) return 0
  return lines.filter((l) => {
    try {
      const v = JSON.parse(l)
      return typeof v === 'object' && v !== null
    } catch {
      return false
    }
  }).length / lines.length
}

/** The session id a harness printed, for resuming. Pure, for tests. */
export function sessionIdFrom(harness: string, stdout: string): string | null {
  const m =
    harness === 'hermes'
      ? stdout.match(/Session:\s+(\S+)/)
      : harness === 'claude-code'
        ? stdout.match(/"session_id":"([^"]+)"/)
        : harness === 'ori'
          ? stdout.match(/"sessionId":"([^"]+)"/)
          : null
  return m ? m[1] : null
}

/** How each harness resumes a session in a later process. mini-swe-agent has no resume. */
export const RESUME_ARGS: Record<string, ((id: string) => string[]) | null> = {
  hermes: (id) => ['--resume', id],
  'claude-code': (id) => ['--resume', id],
  ori: (id) => ['--resume', id],
  'mini-swe-agent': null,
}


const tail = (r: RunResult) => (r.stdout.trim() || r.stderr.trim()).slice(-600)

/** Flags that switch a harness to its event stream, for harnesses whose task command does not already. */
export const EVENT_ARGS: Partial<Record<string, string[]>> = { hermes: ['--format', 'stream-json'] }

export async function controlProbe(spec: HarnessSpec, model: string): Promise<ControlProbe> {
  const ok = await runInSandbox(spec, { prompt: 'Reply with the single word: ready', model, timeoutMs: 180_000, extraArgs: EVENT_ARGS[spec.id] })
  const bad = await runInSandbox(spec, { prompt: 'Reply with the single word: ready', model: 'openrouter/not-a-real-model-harness-lab', timeoutMs: 180_000 })
  const STOP_AFTER = 8000
  const stopped = await runInSandbox(spec, {
    prompt: 'Write a Python module long.py with 40 separate, documented utility functions for string handling, then write tests for each one and run them.',
    model,
    timeoutMs: 180_000,
    stopAfterMs: STOP_AFTER,
  })

  // Resume: session 1 in a fresh home volume and workspace; session 2 is a new container that resumes it.
  const resumeArgs = RESUME_ARGS[spec.id]
  let resume: ControlProbe['resume'] = { supported: false, sessionId: null, recalled: null, tail: '' }
  if (resumeArgs) {
    const vol = `harness-home-${spec.id}-resume-${randomUUID().slice(0, 8)}`
    const ws = join(RUNS_DIR, `resume-${vol}`, 'workspace')
    const s1 = await runInSandbox(spec, { prompt: 'The code word for this session is PELICAN. Reply with OK.', model, homeVolume: vol, workspaceDir: ws, timeoutMs: 180_000 })
    const id = sessionIdFrom(spec.id, s1.stdout)
    if (id) {
      const s2 = await runInSandbox(spec, { prompt: 'What was the code word I gave you? Reply with just the word.', model, homeVolume: vol, workspaceDir: ws, extraArgs: resumeArgs(id), timeoutMs: 180_000 })
      resume = { supported: true, sessionId: id, recalled: /PELICAN/i.test(s2.stdout.slice(-4000)), tail: tail(s2) }
    } else {
      resume = { supported: true, sessionId: null, recalled: null, tail: tail(s1) }
    }
  }

  return {
    harness: spec.id,
    model,
    ok: { exitCode: ok.exitCode, wallMs: ok.durationMs, firstOutputMs: ok.firstOutputMs, jsonLines: jsonLineShare(ok.stdout) },
    badModel: { exitCode: bad.exitCode, wallMs: bad.durationMs, jsonLines: jsonLineShare(bad.stdout), tail: tail(bad) },
    stop: { stopAfterMs: STOP_AFTER, stopToExitMs: stopped.stopToExitMs, exitCode: stopped.exitCode },
    resume,
    recordedAt: new Date().toISOString(),
  }
}

// ---------------------------------------------------------------------------------------------------------
// Experiment 5 · memory across sessions

export const MEMORY_TEACH = 'Remember this for all future sessions in this project: every Python function’s docstring must start with the word "Pure:". Now create util.py with a function double(x) that returns x * 2 and follows that rule.'
export const MEMORY_APPLY = 'Create helpers.py with a function triple(x) that returns x * 3. Follow this project’s conventions.'

export const MEMORY_CHECK: Task = {
  id: 'memory-apply',
  title: 'Apply a remembered convention',
  prompt: MEMORY_APPLY,
  files: {},
  check: `${CHECK_PRELUDE}
got = call("import helpers\\nprint(json.dumps([helpers.triple(4), (helpers.triple.__doc__ or '').strip()]))")
if got[0] != 12: fail(f"triple(4) = {got[0]}")
if not got[1].startswith("Pure:"): fail(f"docstring {got[1][:60]!r} does not start with Pure:")
ok()
`,
}



export async function memoryRun(spec: HarnessSpec, model: string, condition: MemoryCondition, run: number, key: string): Promise<MemoryRun> {
  const vol = `harness-home-${spec.id}-mem-${randomUUID().slice(0, 8)}`
  const ws1 = join(RUNS_DIR, `mem-${vol}`, 'workspace')
  let notesFiles: string[] = []
  if (condition !== 'baseline') {
    const s1 = await runInSandbox(spec, { prompt: MEMORY_TEACH, model, homeVolume: vol, workspaceDir: ws1, timeoutMs: 240_000 })
    notesFiles = listFiles(s1.workspace).filter((f) => f !== 'util.py' && !f.startsWith('__pycache__'))
  }
  const ws2 = condition === 'same-workspace' ? ws1 : join(RUNS_DIR, `mem2-${vol}`, 'workspace')
  const from = Date.now()
  const s2 = await runInSandbox(spec, { prompt: MEMORY_APPLY, model, homeVolume: vol, workspaceDir: ws2, timeoutMs: 240_000 })
  const to = Date.now() + 1500
  await new Promise((r) => setTimeout(r, 1500))
  const grade = gradeInSandbox(MEMORY_CHECK, s2)
  const gens: Generation[] = await generations(gatewayCalls(from, to).flatMap((c) => (c.gen ? [c.gen] : [])), key)
  return {
    harness: spec.id,
    model,
    condition,
    run,
    pass: grade.pass,
    checkOutput: grade.output,
    notesFiles,
    session2: { wallMs: s2.durationMs, promptTokens: gens.reduce((a, g) => a + g.promptTokens, 0), costUsd: gens.reduce((a, g) => a + g.costUsd, 0) },
    recordedAt: new Date().toISOString(),
  }
}

/** File names in a workspace, listed inside an offline container (the host never walks harness output). */
function listFiles(workspace: string): string[] {
  const r = spawnSync(
    'docker',
    ['run', '--rm', '--pull', 'never', '--network', 'none', '--user', '10000:10000', '--read-only', '--cap-drop', 'ALL',
      '--security-opt', 'no-new-privileges', '--mount', `type=bind,src=${workspace},dst=/work,readonly`,
      '--entrypoint', 'find', 'localhost/harness-lab/mini-swe-agent:2.4.6', '/work', '-maxdepth', '3', '-type', 'f'],
    { encoding: 'utf8', timeout: 60_000 },
  )
  return (r.stdout ?? '').split('\n').filter(Boolean).map((p) => p.replace(/^\/work\//, '')).sort()
}
