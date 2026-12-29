/**
 * What each experiment reports, computed from the recording (src/traces/recording.json). Pure, so the lab UI, the
 * explainer's sources and the ADR all read the same numbers.
 */
import type { CellTrace, Recording, SimRecord, StackArm } from '../traces/types'
import { kendallTau, passHatK, passRate, ranking } from './summary'

export const AGENTS = ['haiku', 'deepseek', 'glm'] as const
export const USERS = ['cc', 'luna', 'deepseek', 'qwen', 'glm'] as const
/** The cheapest agent: the known-better check, the noise check and the access-path check run on it. */
export const CHEAP_AGENT = 'glm'

/** Runs that count: infrastructure errors (the run never finished for reasons outside the models) are excluded. */
export const valid = (runs: SimRecord[]) => runs.filter((r) => r.end !== 'infrastructure_error')

export function cell(rec: Recording, agent: string, user: string, agentKind: CellTrace['agentKind'] = 'llm_agent', persona: CellTrace['persona'] = 'default'): CellTrace | undefined {
  return rec.cells.find((c) => c.agent === agent && c.user === user && c.agentKind === agentKind && c.persona === persona)
}

/** First trial only, so every grid cell has the same sample size (the cheapest agent's row has two trials). */
const firstTrial = (runs: SimRecord[]) => valid(runs).filter((r) => r.trial === 0)

export interface GridEntry {
  agent: string
  user: string
  n: number
  k: number
  rate: number
  lo: number
  hi: number
}

export function grid(rec: Recording): GridEntry[] {
  const out: GridEntry[] = []
  for (const agent of AGENTS)
    for (const user of USERS) {
      const c = cell(rec, agent, user)
      if (c) out.push({ agent, user, ...passRate(firstTrial(c.runs)) })
    }
  return out
}

/** For each simulator: the agents' scores, their order, and the top pick. */
export function leaderboards(rec: Recording) {
  const g = grid(rec)
  return USERS.filter((u) => g.some((e) => e.user === u)).map((user) => {
    const scores = Object.fromEntries(g.filter((e) => e.user === user).map((e) => [e.agent, e.rate]))
    const order = ranking(scores)
    // A tie for first is reported as a tie, not a pick.
    const top = order.filter((a) => scores[a] === scores[order[0]])
    return { user, scores, order, top }
  })
}

/** Kendall τ between every pair of simulators' leaderboards (agents present under both). */
export function tauMatrix(rec: Recording): { a: string; b: string; tau: number }[] {
  const boards = leaderboards(rec)
  const out: { a: string; b: string; tau: number }[] = []
  for (let i = 0; i < boards.length; i++)
    for (let j = i + 1; j < boards.length; j++) out.push({ a: boards[i].user, b: boards[j].user, tau: kendallTau(boards[i].scores, boards[j].scores) })
  return out
}

/** How far the same agent's score moves when only the simulator changes, in percentage points. */
export function spreadByAgent(rec: Recording) {
  const g = grid(rec)
  return AGENTS.map((agent) => {
    const rates = g.filter((e) => e.agent === agent).map((e) => e.rate)
    return { agent, min: rates.length ? Math.min(...rates) : 0, max: rates.length ? Math.max(...rates) : 0, spreadPts: rates.length ? Math.round((Math.max(...rates) - Math.min(...rates)) * 1000) / 10 : 0 }
  })
}

/** Simulator behaviour, pooled over every agent it talked to: length, volunteering and how it ended things. */
export function simulatorProfile(rec: Recording) {
  return USERS.map((user) => {
    const runs = rec.cells.filter((c) => c.user === user && c.agentKind === 'llm_agent' && c.persona === 'default').flatMap((c) => firstTrial(c.runs))
    const n = runs.length || 1
    const cells = rec.cells.filter((c) => c.user === user && c.agentKind === 'llm_agent' && c.persona === 'default')
    const userUsd = cells.flatMap((c) => firstTrial(c.runs)).reduce((s, r) => s + r.userUsd, 0)
    return {
      user,
      runs: runs.length,
      meanUserTurns: runs.reduce((s, r) => s + r.userTurns, 0) / n,
      volunteered: runs.filter((r) => r.volunteered).length / n,
      maxSteps: runs.filter((r) => r.end === 'max_steps').length / n,
      userUsdPerConv: userUsd / n,
    }
  })
}

export const VENDOR: Record<string, string> = { haiku: 'Anthropic', cc: 'Anthropic', luna: 'OpenAI', glm: 'Zhipu', deepseek: 'DeepSeek', qwen: 'Qwen' }

/** Each agent with a simulator from its own vendor against the mean of the other vendors' simulators. */
export function sameFamily(rec: Recording) {
  const g = grid(rec)
  return AGENTS.map((agent) => {
    const mine = g.filter((e) => e.agent === agent && VENDOR[e.user] === VENDOR[agent])
    const others = g.filter((e) => e.agent === agent && VENDOR[e.user] !== VENDOR[agent])
    const mean = (xs: GridEntry[]) => (xs.length ? xs.reduce((s, e) => s + e.rate, 0) / xs.length : 0)
    return { agent, own: mean(mine), others: mean(others), deltaPts: Math.round((mean(mine) - mean(others)) * 1000) / 10, ownUsers: mine.map((e) => e.user) }
  })
}

/** The terse persona against the default, same simulator (Haiku 5.5 on the Claude Code plan), per agent. */
export function persona(rec: Recording) {
  return AGENTS.map((agent) => {
    const d = cell(rec, agent, 'cc')
    const m = cell(rec, agent, 'cc', 'llm_agent', 'minimal')
    const dr = firstTrial(d?.runs ?? [])
    const mr = valid(m?.runs ?? [])
    const turns = (rs: SimRecord[]) => (rs.length ? rs.reduce((s, r) => s + r.userTurns, 0) / rs.length : 0)
    const vol = (rs: SimRecord[]) => (rs.length ? rs.filter((r) => r.volunteered).length / rs.length : 0)
    return { agent, recorded: Boolean(d && m), default: passRate(dr), minimal: passRate(mr), turnsDefault: turns(dr), turnsMinimal: turns(mr), volDefault: vol(dr), volMinimal: vol(mr) }
  })
}

/** Tester check: the agent handed the expected actions (τ²-bench's llm_agent_gt) should beat the same model
 *  without them, under every simulator. Compared on the tasks both ran (the ground-truth agent skips tasks it
 *  cannot be given actions for). */
export function tester(rec: Recording) {
  return USERS.map((user) => {
    const plain = cell(rec, CHEAP_AGENT, user)
    const gt = cell(rec, CHEAP_AGENT, user, 'llm_agent_gt')
    if (!plain || !gt) return { user, recorded: false as const }
    const gtRuns = valid(gt.runs)
    const tasks = new Set(gtRuns.map((r) => r.task))
    const p = passRate(firstTrial(plain.runs).filter((r) => tasks.has(r.task)))
    const q = passRate(gtRuns)
    return { user, recorded: true as const, tasks: tasks.size, plain: p, gt: q, marginPts: Math.round((q.rate - p.rate) * 1000) / 10, passes: q.rate > p.rate }
  })
}

/** Exact spend across the recording, and per conversation by cell. */
export function spend(rec: Recording) {
  const total = rec.cells.reduce((s, c) => s + (c.exactUsd ?? 0), 0)
  const convs = rec.cells.reduce((s, c) => s + c.runs.length, 0)
  return { total, convs, perConv: convs ? total / convs : 0, calls: rec.cells.reduce((s, c) => s + (c.calls ?? 0), 0) }
}

/** The same model (Haiku 5.5) as the simulated user through two paths: the API, and the Claude Code plan through
 *  the bridge (transcript prompt, CLI default sampling). Both cells use the cheapest agent. */
export function accessPath(rec: Recording) {
  const api = cell(rec, CHEAP_AGENT, 'haiku')
  const plan = cell(rec, CHEAP_AGENT, 'cc')
  if (!api || !plan) return null
  const a = valid(api.runs)
  const p = valid(plan.runs)
  const byTask = (rs: SimRecord[]) => {
    const m = new Map<string, boolean[]>()
    for (const r of rs) m.set(r.task, [...(m.get(r.task) ?? []), r.pass])
    return m
  }
  const ma = byTask(a)
  const mp = byTask(p)
  const share = (v: boolean[]) => v.filter(Boolean).length / v.length
  const tasks = [...ma.keys()].filter((t) => mp.has(t))
  const agree = tasks.filter((t) => Math.round(share(ma.get(t)!)) === Math.round(share(mp.get(t)!))).length
  const turns = (rs: SimRecord[]) => (rs.length ? rs.reduce((s, r) => s + r.userTurns, 0) / rs.length : 0)
  return {
    api: passRate(a),
    plan: passRate(p),
    deltaPts: Math.round((passRate(p).rate - passRate(a).rate) * 1000) / 10,
    tasks: tasks.length,
    agree,
    turnsApi: turns(a),
    turnsPlan: turns(p),
    apiUserUsdPerConv: a.length ? a.reduce((s, r) => s + r.userUsd, 0) / a.length : 0,
  }
}

export interface PublicAgent {
  agent: string
  user: string
  runs: SimRecord[]
}

/** τ²-bench's own published retail runs (4 trials, GPT-4.1 as the user): pass^k and how often a task flips. */
export function publicNoise(agents: PublicAgent[]) {
  return agents.map(({ agent, user, runs }) => {
    const v = valid(runs)
    const byTask = new Map<string, boolean[]>()
    for (const r of v) byTask.set(r.task, [...(byTask.get(r.task) ?? []), r.pass])
    const mixed = [...byTask.values()].filter((xs) => xs.some(Boolean) && !xs.every(Boolean)).length
    const trialRates = [0, 1, 2, 3].map((t) => passRate(v.filter((r) => r.trial === t)).rate)
    return {
      agent,
      user,
      tasks: byTask.size,
      pass1: passHatK(v, 1),
      pass2: passHatK(v, 2),
      pass4: passHatK(v, 4),
      mixed,
      trialMin: Math.min(...trialRates),
      trialMax: Math.max(...trialRates),
      meanUserTurns: v.length ? v.reduce((s, r) => s + r.userTurns, 0) / v.length : 0,
      volunteered: v.length ? v.filter((r) => r.volunteered).length / v.length : 0,
    }
  })
}

/** A model switch read from τ²-bench's published runs: for each ordered pair of agents, the tasks that passed before
 *  and failed after when one trial of each is compared (the first), and the tasks that passed every trial before and
 *  failed every trial after. The gap between the two is how much of a single before-and-after comparison is noise. */
export function publicSwitch(agents: PublicAgent[]) {
  const byTask = (runs: SimRecord[]) => {
    const m = new Map<string, Map<number, boolean>>()
    for (const r of valid(runs)) m.set(r.task, (m.get(r.task) ?? new Map()).set(r.trial, r.pass))
    return m
  }
  const read = agents.map((a) => ({ agent: a.agent, tasks: byTask(a.runs) }))
  return read.flatMap((from) =>
    read.filter((to) => to !== from).map((to) => {
      const shared = [...from.tasks.keys()].filter((t) => to.tasks.has(t))
      const first = (m: Map<number, boolean>) => m.get(Math.min(...m.keys()))
      const lostOnce = shared.filter((t) => first(from.tasks.get(t)!) === true && first(to.tasks.get(t)!) === false).length
      const gainedOnce = shared.filter((t) => first(from.tasks.get(t)!) === false && first(to.tasks.get(t)!) === true).length
      const lostEvery = shared.filter((t) => [...from.tasks.get(t)!.values()].every(Boolean) && ![...to.tasks.get(t)!.values()].some(Boolean)).length
      return { from: from.agent, to: to.agent, tasks: shared.length, lostOnce, gainedOnce, lostEvery }
    }),
  )
}

/** The Stack arm beside the lab: each Stack cell's pass rate, the lab's own cell for the same agent, simulated user
 *  and agent kind where it recorded one, and how many tasks the two scored alike. The same pinned τ²-bench run by a
 *  second pipeline, so differences are run-to-run noise plus any difference in setup. */
export function stackArmRows(rec: Recording, arm: StackArm) {
  return arm.cells.map((c) => {
    const lab = cell(rec, c.agent, c.simulator, c.kind === 'known-better' ? 'llm_agent_gt' : 'llm_agent')
    const mine = valid(c.runs as SimRecord[])
    const theirs = lab ? firstTrial(lab.runs) : []
    const byTask = new Map(theirs.map((r) => [r.task, r.pass]))
    const shared = mine.filter((r) => byTask.has(r.task))
    return {
      id: c.id,
      agent: c.agent,
      simulator: c.simulator,
      kind: c.kind,
      stack: passRate(mine),
      lab: lab ? passRate(theirs) : null,
      shared: shared.length,
      agree: shared.filter((r) => byTask.get(r.task) === r.pass).length,
      usd: c.exactUsd ?? 0,
    }
  })
}
