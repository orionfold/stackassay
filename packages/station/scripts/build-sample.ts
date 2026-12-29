/**
 * What only the lab knows about the run the Model migration station plays: the vendor's retirement date, the models'
 * names as people write them, and each successor's result on the lab's request cases. Everything else the station
 * draws is the Stack's own state document (`src/model-migration/state.gen.json`, written in the Stacks repo by
 * `packages/model-migration/scripts/station-sample.ts` from the same lab files).
 * `pnpm --filter @stackassay/station build:sample` writes `lab.gen.json`; a test fails when it is stale, and another
 * when the state document and the lab's recording disagree.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Lab as SimLab } from '../src/agent-simulation/state'
import type { Lab } from '../src/model-migration/state'

const here = import.meta.dirname
const lab = join(here, '../../../labs/migration-lab/src/traces')
export const LAB_FILE = join(here, '../src/model-migration/lab.gen.json')
export const PAIR = 'gemini-2.5-flash--gemini-3.5-flash-lite'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const json = (f: string): any => JSON.parse(readFileSync(join(lab, f), 'utf8'))

/** The lab's own recording of the pair: what the state document is checked against. */
export function labPair() {
  const pair = json('recording.json').pairs.find((p: { id: string }) => p.id === PAIR)
  if (!pair) throw new Error(`no pair ${PAIR} in the lab's recording`)
  return pair as { trials: number; verdict: string; counts: Record<string, number>; current: { model: string; passRate: number; usd: number }; candidate: { model: string; passRate: number; usd: number }; oneRun: { apparentLosses: number[] }; cases: { id: string; kind: string; before: { passed: number; trials: number }; after: { passed: number; trials: number } }[] }
}

export function buildLab(): Lab {
  const rec = json('recording.json')
  const sw = json('switch.json')
  const pair = rec.pairs.find((p: { id: string }) => p.id === PAIR)
  const from = pair.current.model as string
  const successors = sw.pairs.filter((p: { from: string }) => p.from === from) as { to: string; breaks: unknown[] }[]
  return {
    recordedOn: rec.recordedOn,
    vendor: pair.vendor,
    retires: pair.retires,
    labels: Object.fromEntries([from, ...successors.map((p) => p.to)].map((id) => [id, sw.models.find((m: { id: string }) => m.id === id).label])),
    breaks: Object.fromEntries(successors.map((p) => [p.to, p.breaks.length])),
  }
}

export const labText = () => `${JSON.stringify(buildLab(), null, 1)}\n`

/*
 * The Agent simulation station: what only the sim lab knows about the grid its station plays. The day it was recorded,
 * the τ²-bench release, each model as the lab names it, the lab's own repeat trials of one pair and how far τ²-bench's
 * published runs swung. Everything else is the Stack's own state document (`src/agent-simulation/state.gen.json`,
 * written in the Stacks repo from the same lab files).
 */
const sim = join(here, '../../../labs/sim-lab/src/traces')
export const SIM_LAB_FILE = join(here, '../src/agent-simulation/lab.gen.json')
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const simJson = (f: string): any => JSON.parse(readFileSync(join(sim, f), 'utf8'))

/** A lab name as the Stack's document has it: the lab's subscription path is the Stack's flat-plan endpoint, and its
 *  agent handed the expected actions is the Stack's known-better cell. */
const stackName = (lab: string) => (lab === 'cc' ? 'plan' : lab.replace(/^gt-/, 'kb-'))

interface LabRun { task: string; trial: number; pass: boolean }
interface LabCell { id: string; agent: string; user: string; recordedAt: string; runs: LabRun[]; exactUsd?: number; calls?: number }

/** The lab's own recording of the grid, a cell by the id the Stack's document gives it: what the state document is checked against. */
export function simLabCells(): Record<string, { passed: number; n: number; usd: number | null; calls: number | null; recordedOn: string }> {
  // The grid's cells are the default persona's; the lab's other persona is a separate experiment.
  const cells = (simJson('recording.json').cells as (LabCell & { persona: string })[]).filter((c) => c.persona === 'default')
  // The lab's id names the agent as it ran: `gt-glm` is GLM handed the expected actions, which the cell's `agent` alone does not say.
  const key = (c: LabCell) => `${stackName(c.id.split('.')[1])}.u-${stackName(c.user)}`
  return Object.fromEntries(cells.map((c) => [key(c), { passed: c.runs.filter((r) => r.pass).length, n: c.runs.length, usd: c.exactUsd ?? null, calls: c.calls ?? null, recordedOn: c.recordedAt.slice(0, 10) }]))
}

/** Tasks passed in each trial, and the widest gap between two trials in points. */
function trialsOf(runs: LabRun[]) {
  const trials = [...new Set(runs.map((r) => r.trial))].sort((a, b) => a - b)
  const tasks = new Set(runs.map((r) => r.task)).size
  const passed = trials.map((t) => runs.filter((r) => r.trial === t && r.pass).length)
  return { tasks, passed, swingPts: Math.round(((Math.max(...passed) - Math.min(...passed)) / tasks) * 1000) / 10 }
}

/** The cells of the grid the station plays: the ones the Stack's document names, read from its own file. */
function playedCells(): string[] {
  const state = JSON.parse(readFileSync(join(here, '../src/agent-simulation/state.gen.json'), 'utf8')) as { grid: { assay: { cells: { id: string }[] } } }
  return state.grid.assay.cells.map((c) => c.id)
}

export function buildSimLab(): SimLab {
  const rec = simJson('recording.json')
  const pub = simJson('public.json') as { source: string; agents: { runs: LabRun[] }[] }
  const cells = simLabCells()
  const played = playedCells().map((id) => cells[id]).filter(Boolean)
  const trialFiles = readdirSync(join(sim, 'trials')).filter((f) => f.endsWith('.json')).sort()
  const swings = pub.agents.map((a) => trialsOf(a.runs))
  return {
    // The day the last cell of the played grid was recorded.
    recordedOn: played.map((c) => c.recordedOn).sort().at(-1) ?? '',
    tau2: rec.tau2,
    labels: Object.fromEntries(Object.entries(rec.models as Record<string, { label: string }>).map(([k, m]) => [stackName(k), m.label])),
    trials: trialFiles
      .map((f) => simJson(`trials/${f}`) as LabCell)
      .filter((c) => new Set(c.runs.map((r) => r.trial)).size >= 2)
      .map((c) => ({ agent: stackName(c.agent), simulator: stackName(c.user), recordedOn: c.recordedAt.slice(0, 10), ...trialsOf(c.runs) })),
    published: { source: pub.source, agents: pub.agents.length, trials: Math.max(...pub.agents.map((a) => new Set(a.runs.map((r) => r.trial)).size)), maxSwingPts: Math.max(...swings.map((x) => x.swingPts)) },
  }
}

export const simLabText = () => `${JSON.stringify(buildSimLab(), null, 1)}\n`

if (process.argv[1]?.endsWith('build-sample.ts')) {
  writeFileSync(LAB_FILE, labText())
  console.log(`model-migration/lab.gen.json: ${Object.keys(buildLab().labels).length} models`)
  writeFileSync(SIM_LAB_FILE, simLabText())
  console.log(`agent-simulation/lab.gen.json: ${Object.keys(buildSimLab().labels).length} models, ${buildSimLab().trials.length} repeat trials`)
}
