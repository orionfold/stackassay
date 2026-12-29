/**
 * Run one factory arm on one task: a single agent, or a pipeline of planner → builder → reviewer (→ one fix round
 * when the reviewer asks for changes). Every stage is a Claude Code run in the harness lab's sandbox, on the same
 * workspace. The run is judged from the outside:
 *   - the hidden check and the agent's own tests each run in a separate offline container
 *   - model calls come from the egress gateway's log for this run's address and time window
 *   - tokens and cost come from OpenRouter's generation records for those calls
 * Workspace files are read on the host without following symlinks, so a planted link cannot pull host files into a
 * diff that is shown to a model.
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { gatewayCalls, generations, gradeInSandbox } from '../../harness-lab/sandbox/experiment'
import { CLAUDE_CODE } from '../../harness-lab/sandbox/harnesses'
import { runInSandbox, seedFile, type RunResult } from '../../harness-lab/sandbox/sandbox'
import type { Task } from '../../harness-lab/sandbox/tasks'
import type { PipelineRun, Role, StageRun, TicketLevel } from '../src/traces/types'
import { PROMPTS } from './prompts'
import type { FactoryTask } from './tasks'

export const MODELS = { haiku: 'anthropic/claude-haiku-5.5', sonnet: 'anthropic/claude-sonnet-5.5' } as const
export type ModelKey = keyof typeof MODELS

/** "single:haiku" or "pipeline:sonnet/haiku/sonnet" (plan/build/review; the fix round uses the build model). */
export interface Arm {
  id: string
  kind: 'single' | 'pipeline'
  models: ModelKey[]
}

export function parseArm(id: string): Arm {
  const [kind, spec] = id.split(':')
  const models = (spec ?? '').split('/') as ModelKey[]
  if (!models.every((m) => m in MODELS)) throw new Error(`unknown model in arm ${id}`)
  if (kind === 'single' && models.length === 1) return { id, kind, models }
  if (kind === 'pipeline' && models.length === 3) return { id, kind, models }
  throw new Error(`bad arm ${id}: use single:<model> or pipeline:<plan>/<build>/<review>`)
}

/** Files the factory itself writes, and noise, left out of diffs and of "did the reviewer edit code". */
const IGNORED = /(^|\/)(__pycache__|\.[^/]+)(\/|$)|\.pyc$|^(SPEC|REVIEW)\.md$|^CHANGES\.diff$/

/** Regular files under `root` (never following symlinks), path → text, capped per file. Pure apart from fs reads. */
export function readWorkspace(root: string, maxBytes = 200_000): Record<string, string> {
  const out: Record<string, string> = {}
  const walk = (d: string) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name)
      const rel = relative(root, p)
      const st = lstatSync(p)
      if (st.isSymbolicLink()) continue
      if (st.isDirectory()) {
        if (!IGNORED.test(rel + '/')) walk(p)
      } else if (st.isFile() && !IGNORED.test(rel) && st.size <= maxBytes) out[rel] = readFileSync(p, 'utf8')
    }
  }
  walk(root)
  return out
}

/** A regular file in the workspace (not a link), or ''. */
export function readOne(root: string, path: string, cap = 4000): string {
  const p = join(root, path)
  try {
    const st = lstatSync(p)
    return st.isFile() ? readFileSync(p, 'utf8').slice(0, cap) : ''
  } catch {
    return ''
  }
}

/** A unified diff between two file maps, made by the system `diff` on copies (regular files only). */
export function diffTrees(before: Record<string, string>, after: Record<string, string>): string {
  const base = mkdtempSync(join(tmpdir(), 'factory-diff-'))
  try {
    for (const [side, files] of [['a', before], ['b', after]] as const) {
      mkdirSync(join(base, side))
      for (const [p, c] of Object.entries(files)) {
        mkdirSync(dirname(join(base, side, p)), { recursive: true })
        writeFileSync(join(base, side, p), c)
      }
    }
    const r = spawnSync('diff', ['-ruN', 'a', 'b'], { cwd: base, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
    return r.stdout ?? ''
  } finally {
    rmSync(base, { recursive: true, force: true })
  }
}

/** The reviewer's verdict: the first non-empty line of REVIEW.md, ignoring markdown decoration. Pure. */
export function parseVerdict(review: string): 'APPROVE' | 'REQUEST CHANGES' | 'none' {
  const first = review.split('\n').map((l) => l.replace(/[#*_`>:\s]+/g, ' ').trim().toUpperCase()).find(Boolean) ?? ''
  if (first.startsWith('REQUEST CHANGES')) return 'REQUEST CHANGES'
  if (first.startsWith('APPROVE')) return 'APPROVE'
  return 'none'
}

/** "Ran 7 tests in 0.01s … OK" → { ok, ran }. Pure. */
export function parseUnittest(status: number | null, output: string): { ok: boolean; ran: number } {
  const ran = Number(/Ran (\d+) tests?/.exec(output)?.[1] ?? 0)
  return { ok: status === 0 && /\nOK\b/.test(output) && ran > 0, ran }
}

const hash = (files: Record<string, string>) => createHash('sha256').update(JSON.stringify(Object.entries(files).sort())).digest('hex')
const testFiles = (files: Record<string, string>) => Object.fromEntries(Object.entries(files).filter(([p]) => p.startsWith('tests/')))

/** The agent's own tests, offline, read-only, unprivileged (the same container shape as the hidden check). */
export function runOwnTests(workspace: string): { ok: boolean; ran: number } {
  const r = spawnSync(
    'docker',
    [
      'run', '--rm', '--pull', 'never', '--network', 'none', '--user', '10000:10000', '--read-only',
      '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges', '--pids-limit', '128', '--memory', '512m',
      '--tmpfs', '/tmp:rw,size=128m,mode=1777',
      '--mount', `type=bind,src=${workspace},dst=/work,readonly`,
      '-e', 'PYTHONDONTWRITEBYTECODE=1',
      '--entrypoint', 'sh', 'localhost/harness-lab/mini-swe-agent:2.4.6',
      '-c', 'mkdir /tmp/w && cp -a /work/. /tmp/w/ && cd /tmp/w && timeout 120 python3 -m unittest discover -s tests 2>&1',
    ],
    { encoding: 'utf8', timeout: 180_000 },
  )
  return parseUnittest(r.status, `\n${r.stdout ?? ''}`)
}

export async function stage(role: Role, model: ModelKey, prompt: string, opts: { files?: Record<string, string>; workspaceDir?: string; ip: string; key: string }): Promise<{ run: StageRun; result: RunResult }> {
  const from = Date.now()
  const result = await runInSandbox(CLAUDE_CODE, { prompt, model: MODELS[model], files: opts.files, workspaceDir: opts.workspaceDir, ip: opts.ip, timeoutMs: 420_000 })
  await new Promise((r) => setTimeout(r, 1500)) // let the gateway flush its last log line
  const calls = gatewayCalls(from, Date.now(), opts.ip)
  const gens = await generations(calls.flatMap((c) => (c.gen ? [c.gen] : [])), opts.key)
  const sum = (k: 'promptTokens' | 'completionTokens' | 'cachedTokens' | 'costUsd') => gens.reduce((n, g) => n + g[k], 0)
  return {
    result,
    run: {
      role, model: MODELS[model], runId: result.runId, exitCode: result.exitCode, timedOut: result.timedOut, wallMs: result.durationMs,
      calls: calls.length, priced: gens.length, promptTokens: sum('promptTokens'), completionTokens: sum('completionTokens'), cachedTokens: sum('cachedTokens'), costUsd: sum('costUsd'),
    },
  }
}

/** Write CHANGES.diff into the workspace without following a link the agent may have planted at that path. */
function putDiff(workspace: string, diff: string) {
  const p = join(workspace, 'CHANGES.diff')
  try {
    lstatSync(p)
    unlinkSync(p)
  } catch {
    /* not there */
  }
  seedFile(workspace, 'CHANGES.diff', diff)
}

export async function runArm(task: FactoryTask, armId: string, level: TicketLevel, run: number, ip: string, key: string): Promise<PipelineRun> {
  const arm = parseArm(armId)
  const ticket = task.tickets[level]
  const started = Date.now()
  const stages: StageRun[] = []
  let verdict: PipelineRun['verdict'] = null
  let reviewerEdited = false
  let review = ''
  let last: RunResult
  if (arm.kind === 'single') {
    const s = await stage('single', arm.models[0], PROMPTS.single(ticket), { files: task.files, ip, key })
    stages.push(s.run)
    last = s.result
  } else {
    const [planM, buildM, reviewM] = arm.models
    const plan = await stage('plan', planM, PROMPTS.plan(ticket), { files: task.files, ip, key })
    stages.push(plan.run)
    const ws = plan.result.workspace
    const build = await stage('build', buildM, PROMPTS.build(ticket), { workspaceDir: ws, ip, key })
    stages.push(build.run)
    last = build.result
    const beforeReview = readWorkspace(ws)
    putDiff(ws, diffTrees(task.files, beforeReview))
    const rev = await stage('review', reviewM, PROMPTS.review(ticket), { workspaceDir: ws, ip, key })
    stages.push(rev.run)
    reviewerEdited = hash(readWorkspace(ws)) !== hash(beforeReview)
    review = readOne(ws, 'REVIEW.md')
    verdict = parseVerdict(review)
    if (verdict === 'REQUEST CHANGES') {
      const fix = await stage('fix', buildM, PROMPTS.fix(ticket), { workspaceDir: ws, ip, key })
      stages.push(fix.run)
      last = fix.result
    }
  }
  const ws = last.workspace
  const finalFiles = existsSync(ws) ? readWorkspace(ws) : {}
  const grade = existsSync(ws) ? gradeInSandbox({ check: task.check } as Task, last) : { pass: false, output: 'no workspace' }
  const own = existsSync(ws) ? runOwnTests(ws) : { ok: false, ran: 0 }
  return {
    task: task.id,
    arm: arm.id,
    level,
    run,
    stages,
    pass: grade.pass,
    checkOutput: grade.output,
    ownTests: { ...own, added: hash(testFiles(finalFiles)) !== hash(testFiles(task.files)) },
    verdict,
    reviewerEdited,
    costUsd: stages.reduce((n, s) => n + s.costUsd, 0),
    wallMs: Date.now() - started,
    spec: readOne(ws, 'SPEC.md', 3000),
    review: review.slice(0, 2000),
    diff: diffTrees(task.files, finalFiles).slice(0, 6000),
    recordedAt: new Date().toISOString(),
  }
}
