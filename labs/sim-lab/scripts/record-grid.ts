/**
 * Record τ²-bench retail runs for the simulation lab's experiments, under the run-budget guardrails
 * (docs/patterns/run-budget.md):
 *
 *   1. estimate every cell first (--dry-run prints the plan and stops);
 *   2. refuse to start past the track's budget in the shared spend ledger, or past --max-usd;
 *   3. run a 4-task pilot cell (two tasks judged by assertions) and stop unless it is clean;
 *   4. a watchdog stops a cell whose infrastructure errors pass 10%; such cells are not saved;
 *   5. every cell's exact cost (gateway log + OpenRouter records) goes to the ledger, saved or not.
 *
 *   pnpm --filter sim-lab record:grid -- [--plan all|grid|persona|tester|access|trials] [--tasks 40] [--parallel 4]
 *                                        [--max-usd 9] [--dry-run] [--no-pilot]
 *   pnpm --filter sim-lab record:grid -- --adopt <runId>:<ip>,…   save finished runs the recorder did not save
 *   pnpm --filter sim-lab record:grid -- --plan trials --keep <run folder>:<usd>:<calls>,…   keep the complete trials
 *                                        of a stopped run already in the ledger (no new ledger line)
 *
 * Each cell is saved to src/traces/cells/<id>.json; recorded cells are skipped, so a stopped recording resumes.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gatewayCalls, generations } from '../../harness-lab/sandbox/experiment'
import { appendSpend, checkBudget, readLedger } from '../../harness-lab/sandbox/ledger'
import { openRouterKey, RUNS_DIR } from '../../harness-lab/sandbox/sandbox'
import { cellId, checkKey, estimateCell, keyInfo, keyUsage, MODELS, runCell, TAU2_IMAGE, type Cell, type ModelKey } from '../sim/tau2'
import { summariseResults, type RawResults } from '../src/lib/summary'
import type { CellTrace, Recording, SimRecord } from '../src/traces/types'

const LAB = join(dirname(fileURLToPath(import.meta.url)), '..')
const CELLS = join(LAB, 'src', 'traces', 'cells')
/** Repeat-trial cells (--plan trials) live apart from the grid: the recording and its analyses read one trial per cell. */
const TRIALS = join(LAB, 'src', 'traces', 'trials')
/** Where this run reads and writes cells. */
let out = CELLS
export const TRACK = 'agent-simulation'
/** Lifetime OpenRouter budget for this track's recordings: $6.19 spent before the guardrails, plus $9, plus $5 for
 *  repeat trials (ADR 0032, raised 2026-11-28). */
export const TRACK_BUDGET_USD = 20.2

/** τ²-bench retail test split (split_tasks.json "test"), 40 tasks. */
export const RETAIL_TEST = ['5', '9', '12', '17', '18', '26', '27', '32', '33', '36', '38', '39', '40', '42', '45', '49', '51', '53', '55', '56', '60', '61', '62', '64', '65', '68', '70', '71', '74', '77', '79', '86', '90', '94', '97', '100', '101', '102', '108', '111']
/** Test tasks partly graded by natural-language assertions (an LLM judge); the rest by database state only. */
export const RETAIL_TEST_NL = ['36', '38', '39', '40', '45', '60', '62', '68', '70', '108', '111']

/** A fixed, stratified sample of n test tasks: the same share of judge-graded tasks as the full split, spread
 *  evenly through each list. n = 40 returns the whole split. */
export function sampleTasks(n: number): string[] {
  if (n >= RETAIL_TEST.length) return [...RETAIL_TEST]
  const nl = RETAIL_TEST_NL
  const db = RETAIL_TEST.filter((t) => !nl.includes(t))
  const kNl = Math.round((n * nl.length) / RETAIL_TEST.length)
  const pick = (xs: string[], k: number) => [...Array(k)].map((_, i) => xs[Math.floor((i * xs.length) / k)])
  const chosen = new Set([...pick(nl, kNl), ...pick(db, n - kNl)])
  return RETAIL_TEST.filter((t) => chosen.has(t))
}

/** Agents need tools, so they run on OpenRouter; the Claude Code plan serves as a simulated user. */
export const AGENTS: ModelKey[] = ['haiku', 'deepseek', 'glm']
export const USERS: ModelKey[] = ['cc', 'luna', 'deepseek', 'qwen', 'glm']

const arg = (name: string, dflt: string) => {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : dflt
}
const flag = (name: string) => process.argv.includes(`--${name}`)

export function plan(which: string, taskIds: string[]): Cell[] {
  const base = { domain: 'retail' as const, taskIds }
  // One trial per cell: trial-to-trial noise comes from τ²-bench's published four-trial runs (import:public), free.
  const grid: Cell[] = AGENTS.flatMap((agent) => USERS.map((user) => ({ ...base, agent, user, agentKind: 'llm_agent' as const, persona: 'default' as const, trials: 1 })))
  // The terse persona on the subscription simulator, for the two cheap agents: the row costs agent tokens only.
  const persona: Cell[] = (['deepseek', 'glm'] as ModelKey[]).map((agent) => ({ ...base, agent, user: 'cc', agentKind: 'llm_agent', persona: 'minimal', trials: 1 }))
  // The known-better agent on the cheapest model, under every simulator.
  const tester: Cell[] = USERS.map((user) => ({ ...base, agent: 'glm', user, agentKind: 'llm_agent_gt', persona: 'default', trials: 1 }))
  // Access path: the same Haiku 5.5 as the simulated user through the API, against the Claude Code plan cell.
  const access: Cell[] = [{ ...base, agent: 'glm', user: 'haiku', agentKind: 'llm_agent', persona: 'default', trials: 1 }]
  // Repeat trials (run apart from `all`): four trials of each agent under the subscription simulator, to tell a real
  // loss after a model switch from trial-to-trial noise on current models.
  const trials: Cell[] = AGENTS.map((agent) => ({ ...base, agent, user: 'cc', agentKind: 'llm_agent', persona: 'default', trials: 4 }))
  const all = { grid, persona, tester, access, trials }
  // Priority order: if the cap stops the run, the least important cells are the ones left out.
  return which === 'all' ? [...grid, ...tester, ...persona, ...access] : all[which as keyof typeof all]
}

/** Parse a cell id back into its cell (to adopt a finished run). */
export function parseCellId(id: string, taskIds: string[]): Cell {
  const m = /^(retail|airline)\.(gt-)?(\w+)\.u-(\w+)\.(default|minimal)$/.exec(id)
  if (!m || !(m[3] in MODELS) || !(m[4] in MODELS)) throw new Error(`not a cell id: ${id}`)
  const c = plan('all', taskIds).find((x) => cellId(x) === id)
  if (c) return c
  return { domain: m[1] as Cell['domain'], agent: m[3] as ModelKey, user: m[4] as ModelKey, agentKind: m[2] ? 'llm_agent_gt' : 'llm_agent', persona: m[5] as Cell['persona'], taskIds, trials: 1 }
}

const spent = (t: CellTrace) => t.runs.reduce((s, r) => s + r.agentUsd + r.userUsd, 0)

function loadCells(): CellTrace[] {
  if (!existsSync(CELLS)) return []
  return readdirSync(CELLS)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(CELLS, f), 'utf8')) as CellTrace)
}

export function buildRecording(taskIds: string[]): Recording {
  return { tau2: '2.0.0', image: TAU2_IMAGE, domain: 'retail', taskIds, models: { ...MODELS }, cells: loadCells() }
}

const writeCell = (t: CellTrace) => writeFileSync(join(out, `${t.id}.json`), JSON.stringify(t, null, 1) + '\n')

/** List-price value of the subscription's simulated-user turns (Haiku 5.5 API prices); not charged per call. */
const subscriptionList = (c: Cell, t: CellTrace | null) =>
  MODELS[c.user].provider === 'subscription' && t ? t.runs.reduce((s, r) => s + (r.userIn * MODELS.haiku.inPerM + r.userOut * MODELS.haiku.outPerM) / 1e6, 0) : 0

/** Trials in which every task finished without an infrastructure error (exported for tests). */
export function completeTrials(runs: SimRecord[], taskIds: string[]): number[] {
  const trials = [...new Set(runs.map((r) => r.trial))].sort((a, b) => a - b)
  return trials.filter((t) => taskIds.every((id) => runs.some((r) => r.trial === t && r.task === id && r.end !== 'infrastructure_error')))
}

/** How many trials a saved cell holds. */
export const trialsIn = (t: CellTrace | null) => (t ? new Set(t.runs.map((r) => r.trial)).size : 0)

/** Add a top-up run's trials after the ones already kept, renumbered to follow them (exported for tests). */
export function mergeTrials(kept: CellTrace | null, more: CellTrace): CellTrace {
  if (!kept) return more
  const have = trialsIn(kept)
  const order = [...new Set(more.runs.map((r) => r.trial))].sort((a, b) => a - b)
  const renumber = <T extends { trial: number }>(r: T): T => ({ ...r, trial: have + order.indexOf(r.trial) })
  return { ...more, runs: [...kept.runs, ...more.runs.map(renumber)], samples: [...kept.samples, ...more.samples], exactUsd: kept.exactUsd, calls: kept.calls }
}

const readCell = (id: string): CellTrace | null => (existsSync(join(out, `${id}.json`)) ? (JSON.parse(readFileSync(join(out, `${id}.json`), 'utf8')) as CellTrace) : null)

/** Summarise a finished run; null when it has no results or too many infrastructure errors. A stopped multi-trial
 *  cell keeps its complete trials, so only the missing ones are redone. */
function summariseCell(c: Cell, raw: unknown | null, where: string): CellTrace | null {
  const id = cellId(c)
  if (!raw) {
    console.error(`${id}: no results; see ${where}`)
    return null
  }
  const { runs, samples } = summariseResults(raw as RawResults, MODELS[c.agent], MODELS[c.user])
  // Infrastructure errors are excluded from pass rates; a cell with many is not kept, so the next run redoes it.
  const infra = runs.filter((r) => r.end === 'infrastructure_error').length
  if (infra > runs.length * 0.05) {
    const whole = c.trials > 1 ? completeTrials(runs, c.taskIds) : []
    if (!whole.length) {
      console.error(`${id}: ${infra}/${runs.length} infrastructure errors; not saved (see ${where})`)
      return null
    }
    const kept = runs.filter((r) => whole.includes(r.trial))
    console.log(`${id}: ${infra}/${runs.length} infrastructure errors; kept ${whole.length} complete trial(s) of ${c.trials}, ${kept.filter((r) => r.pass).length}/${kept.length} passed (see ${where})`)
    return { id, domain: c.domain, agent: c.agent, user: c.user, agentKind: c.agentKind, persona: c.persona, recordedAt: new Date().toISOString().slice(0, 10), runs: kept, samples }
  }
  console.log(`${id}: ${runs.filter((r) => r.pass).length}/${runs.length} passed (${infra} infra errors), ≈ $${spent({ runs } as CellTrace).toFixed(3)} from tokens`)
  return { id, domain: c.domain, agent: c.agent, user: c.user, agentKind: c.agentKind, persona: c.persona, recordedAt: new Date().toISOString().slice(0, 10), runs, samples }
}

/** Exact cost of a run from the gateway log (the worker's address, the run's window) and OpenRouter's records;
 *  always written to the ledger, and to the cell when it was kept. */
async function settle(c: Cell, trace: CellTrace | null, ip: string, t0: number, t1: number, key: string, item = cellId(c)): Promise<number> {
  const calls = gatewayCalls(t0 - 1000, t1 + 1000, ip)
  const gens = await generations(calls.map((x) => x.gen).filter((g): g is string => Boolean(g)), key)
  const usd = +gens.reduce((s, g) => s + g.costUsd, 0).toFixed(4)
  const subscriptionListUsd = +subscriptionList(c, trace).toFixed(4)
  appendSpend({ track: TRACK, item, usd, source: 'openrouter-exact', subscriptionListUsd, note: trace ? undefined : 'not kept' })
  if (trace) {
    // A top-up run adds to what the kept trials cost.
    trace.exactUsd = +((trace.exactUsd ?? 0) + usd).toFixed(4)
    trace.calls = (trace.calls ?? 0) + calls.length
    writeCell(trace)
  }
  console.log(`${item}: exact $${usd} over ${calls.length} calls${subscriptionListUsd ? `; subscription turns worth $${subscriptionListUsd} at list price` : ''}`)
  return usd
}

/** Save runs that finished but were not saved (the recorder was stopped during its cost lookups). */
async function adopt(spec: string, taskIds: string[], key: string) {
  for (const item of spec.split(',')) {
    const [runId, ip] = item.split(':')
    const dir = join(RUNS_DIR, runId)
    const meta = JSON.parse(readFileSync(join(dir, 'result.json'), 'utf8')) as { prompt: string; durationMs: number; workspace: string }
    const t1 = statSync(join(dir, 'result.json')).mtimeMs
    const c = parseCellId(meta.prompt, taskIds)
    let raw: unknown | null = null
    try {
      raw = JSON.parse(readFileSync(join(meta.workspace, 'data', 'simulations', 'cell', 'results.json'), 'utf8'))
    } catch {
      raw = null
    }
    const trace = summariseCell(c, raw, meta.workspace)
    await settle(c, trace, ip, t1 - meta.durationMs, t1, key)
  }
}

/** Keep the complete trials of a stopped run whose cost is already in the ledger: `<run folder>:<usd>:<calls>`. */
function keep(spec: string, cells: Cell[]) {
  for (const item of spec.split(',')) {
    const [folder, usd, calls] = item.split(':')
    const c = cells.find((x) => folder.startsWith(`tau2-${cellId(x)}-`))
    if (!c) throw new Error(`no cell in this plan for ${folder}`)
    const workspace = join(RUNS_DIR, folder, 'workspace')
    let raw: unknown | null = null
    try {
      raw = JSON.parse(readFileSync(join(workspace, 'data', 'simulations', 'cell', 'results.json'), 'utf8'))
    } catch {
      raw = null
    }
    const trace = summariseCell(c, raw, workspace)
    if (!trace) continue
    const merged = mergeTrials(readCell(cellId(c)), trace)
    merged.exactUsd = +((merged.exactUsd ?? 0) + Number(usd)).toFixed(4)
    merged.calls = (merged.calls ?? 0) + Number(calls)
    writeCell(merged)
  }
}

/** The pilot: the cheapest agent with the subscription simulator on four tasks, two of them judged by assertions.
 *  Clean means every conversation finished, the judge was reached, and the simulator spoke. */
export const PILOT_TASKS = ['5', '9', '36', '38']
async function pilot(key: string): Promise<boolean> {
  const c: Cell = { domain: 'retail', agent: 'glm', user: 'cc', agentKind: 'llm_agent', persona: 'default', taskIds: PILOT_TASKS, trials: 1 }
  const ip = '10.231.0.149'
  const t0 = Date.now()
  const { raw } = await runCell(c, { ip, timeoutMs: 15 * 60_000 })
  const t1 = Date.now()
  const runs = raw ? summariseResults(raw as RawResults, MODELS.glm, MODELS.cc).runs : []
  await settle(c, null, ip, t0, t1, key, `pilot:${cellId(c)}`)
  const clean = runs.length === PILOT_TASKS.length && runs.every((r) => r.end !== 'infrastructure_error' && r.userTurns > 0)
  console.log(`pilot: ${runs.length}/${PILOT_TASKS.length} finished, ends ${runs.map((r) => r.end).join(', ') || 'none'} — ${clean ? 'clean' : 'NOT clean, stopping'}`)
  return clean
}

async function main() {
  const taskIds = sampleTasks(Number(arg('tasks', '40')))
  mkdirSync(CELLS, { recursive: true })
  const writeRecording = () => writeFileSync(join(LAB, 'src', 'traces', 'recording.json'), JSON.stringify(buildRecording(taskIds)) + '\n')
  if (flag('rebuild')) return writeRecording()
  const key = openRouterKey()
  const adopting = arg('adopt', '')
  if (adopting) {
    await adopt(adopting, taskIds, key)
    return writeRecording()
  }

  if (arg('plan', 'all') === 'trials') out = TRIALS
  mkdirSync(out, { recursive: true })
  const cells = plan(arg('plan', 'all'), taskIds)
  if (arg('keep', '')) keep(arg('keep', ''), cells)
  // A cell short of its trials is topped up: only the missing trials run, on another seed.
  const todo = cells.flatMap((c) => {
    const have = trialsIn(readCell(cellId(c)))
    return have >= c.trials ? [] : [have ? { ...c, trials: c.trials - have, seed: 300 + 1000 * have } : c]
  })
  const estimate = todo.reduce((s, c) => s + estimateCell(c), 0)
  const convs = todo.reduce((s, c) => s + c.taskIds.length * c.trials, 0)
  console.log(`${todo.length} of ${cells.length} cells to record on ${taskIds.length} tasks: ${convs} conversations, estimated $${estimate.toFixed(2)}`)
  for (const c of todo) console.log(`  ${cellId(c).padEnd(34)} ${String(c.taskIds.length * c.trials).padStart(4)} conv  ≈ $${estimateCell(c).toFixed(3)}`)
  const budget = checkBudget(readLedger(), TRACK, TRACK_BUDGET_USD, estimate)
  const maxUsd = Number(arg('max-usd', String(Math.max(0, budget.remaining))))
  console.log(budget.message)
  const keyCheck = checkKey(await keyInfo(key), estimate)
  console.log(keyCheck.message)
  if (flag('dry-run')) return
  if (!keyCheck.ok && todo.length) {
    console.error('refusing to start: the OpenRouter key limit does not cover this run.')
    process.exitCode = 1
    return
  }
  if (!budget.ok || estimate > maxUsd) {
    console.error(`refusing to start: estimate $${estimate.toFixed(2)} against ${budget.ok ? `--max-usd $${maxUsd}` : 'the track budget'}. Sample fewer tasks (--tasks), narrow --plan, or raise the budget in an ADR.`)
    process.exitCode = 1
    return
  }
  if (!flag('no-pilot') && !(await pilot(key))) {
    process.exitCode = 1
    return
  }

  const parallel = Number(arg('parallel', '4'))
  const before = await keyUsage(key)
  let running = 0
  const queue = [...todo]
  const pending: Promise<number>[] = []
  // Each worker has its own sandbox address, so the gateway log attributes every call (and its exact cost) to a cell.
  // Cost lookups run in the background so the next cell starts at once; the cap counts estimates until then.
  const worker = async (w: number) => {
    const ip = `10.231.0.${150 + w}`
    for (let c = queue.shift(); c; c = queue.shift()) {
      if (running + estimateCell(c) > maxUsd) return void console.log(`cap: not starting ${cellId(c)} (≈ $${running.toFixed(2)} committed of $${maxUsd})`)
      running += estimateCell(c)
      const t0 = Date.now()
      const { result, raw } = await runCell(c, { ip })
      const t1 = Date.now()
      const fresh = summariseCell(c, raw, result.workspace)
      const trace = fresh ? mergeTrials(readCell(cellId(c)), fresh) : null
      if (trace) writeCell(trace)
      pending.push(settle(c, trace, ip, t0, t1, key))
    }
  }
  await Promise.all([...Array(parallel)].map((_, w) => worker(w)))
  const exactTotal = (await Promise.all(pending)).reduce((s, x) => s + x, 0)
  writeRecording()
  const after = await keyUsage(key)
  console.log(`exact spend this session $${exactTotal.toFixed(2)} against an estimate of $${estimate.toFixed(2)}; key usage $${before.toFixed(2)} → $${after.toFixed(2)}`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main()
