import { describe, expect, it } from 'vitest'
import type { CellTrace, Recording, SimRecord, StackArm } from '../traces/types'
import { accessPath, grid, leaderboards, persona, publicNoise, publicSwitch, sameFamily, simulatorProfile, spreadByAgent, stackArmRows, tauMatrix, tester } from './analysis'

const run = (task: string, pass: boolean, extra: Partial<SimRecord> = {}): SimRecord => ({
  task, trial: 0, pass, dbMatch: pass, end: 'user_stop', userTurns: 6, agentTurns: 10, toolCalls: 4,
  agentIn: 1000, agentOut: 100, userIn: 200, userOut: 20, agentUsd: 0.01, userUsd: 0.001, durationS: 20, volunteered: false, ...extra,
})
/** n tasks, the first k passing. */
const runs = (k: number, n = 10, extra: Partial<SimRecord> = {}) => [...Array(n)].map((_, i) => run(String(i), i < k, extra))
const c = (agent: string, user: string, rs: SimRecord[], over: Partial<CellTrace> = {}): CellTrace => ({
  id: `${agent}.${user}`, domain: 'retail', agent, user, agentKind: 'llm_agent', persona: 'default', recordedAt: '2026-11-19', runs: rs, samples: [], ...over,
})
const rec = (cells: CellTrace[]): Recording => ({ tau2: '2.0.0', image: 'x', domain: 'retail', taskIds: [], models: {}, cells })

describe('winner flip', () => {
  // Under the Claude Code simulator, haiku wins; under the deepseek simulator, deepseek wins.
  const r = rec([
    c('haiku', 'cc', runs(8)), c('deepseek', 'cc', runs(6)),
    c('haiku', 'deepseek', runs(5)), c('deepseek', 'deepseek', runs(9)),
  ])

  it('builds the grid from first trials, skipping infrastructure errors', () => {
    const withInfra = rec([c('haiku', 'cc', [...runs(8), run('x', false, { end: 'infrastructure_error' }), run('y', true, { trial: 1 })])])
    expect(grid(withInfra)[0]).toMatchObject({ n: 10, k: 8, rate: 0.8 })
  })

  it('finds a different top pick per simulator and a negative τ between them', () => {
    expect(leaderboards(r).map((b) => [b.user, b.top])).toEqual([['cc', ['haiku']], ['deepseek', ['deepseek']]])
    expect(tauMatrix(r)).toEqual([{ a: 'cc', b: 'deepseek', tau: -1 }])
  })

  it('reports how far one agent moves with the simulator', () => {
    expect(spreadByAgent(r).find((s) => s.agent === 'haiku')).toMatchObject({ spreadPts: 30 })
  })

  it('reports ties for first as ties', () => {
    const t = rec([c('haiku', 'qwen', runs(7)), c('glm', 'qwen', runs(7))])
    expect(leaderboards(t)[0].top).toEqual(['haiku', 'glm'])
  })
})

describe('simulator profile and same-family', () => {
  it('pools a simulator’s behaviour across agents', () => {
    const r = rec([c('haiku', 'luna', runs(5, 10, { volunteered: true, userTurns: 4 })), c('qwen', 'luna', runs(5, 10, { userTurns: 8, end: 'max_steps' }))])
    const p = simulatorProfile(r).find((x) => x.user === 'luna')!
    expect(p).toMatchObject({ runs: 20, meanUserTurns: 6, volunteered: 0.5, maxSteps: 0.5 })
  })

  it('compares the own-vendor simulator with the rest', () => {
    const r = rec([c('haiku', 'cc', runs(9)), c('haiku', 'glm', runs(5)), c('haiku', 'luna', runs(5)), c('haiku', 'qwen', runs(5))])
    expect(sameFamily(r).find((x) => x.agent === 'haiku')).toMatchObject({ own: 0.9, others: 0.5, deltaPts: 40, ownUsers: ['cc'] })
  })
})

describe('persona and tester', () => {
  it('compares the terse persona with the default under the same simulator', () => {
    const r = rec([c('haiku', 'cc', runs(8, 10, { volunteered: true })), c('haiku', 'cc', runs(5, 10, { userTurns: 9 }), { persona: 'minimal' })])
    const p = persona(r).find((x) => x.agent === 'haiku')!
    expect(p).toMatchObject({ recorded: true, turnsDefault: 6, turnsMinimal: 9, volDefault: 1, volMinimal: 0 })
    expect(p.default.rate - p.minimal.rate).toBeCloseTo(0.3)
  })

  it('passes a simulator that ranks the ground-truth agent higher, on shared tasks only', () => {
    const r = rec([c('glm', 'qwen', runs(5)), c('glm', 'qwen', runs(8, 8), { agentKind: 'llm_agent_gt' })])
    const t = tester(r).find((x) => x.user === 'qwen')!
    expect(t).toMatchObject({ recorded: true, tasks: 8, passes: true })
    if (t.recorded) expect(t.plain.rate).toBeCloseTo(5 / 8)
  })
})

describe('access path and public noise', () => {
  it('compares the API and Claude Code plan simulators on shared tasks', () => {
    const api = [...runs(6), ...runs(6).map((x) => ({ ...x, trial: 1 }))]
    const plan = [...runs(4), ...runs(4).map((x) => ({ ...x, trial: 1, userTurns: 8 }))]
    const a = accessPath(rec([c('glm', 'haiku', api), c('glm', 'cc', plan)]))!
    expect(a).toMatchObject({ tasks: 10, agree: 8, deltaPts: -20, turnsApi: 6, turnsPlan: 7 })
    expect(accessPath(rec([]))).toBeNull()
  })

  it('reads pass^k and mixed tasks from four published trials', () => {
    // Task 0 passes 4/4, task 1 passes 2/4, task 2 fails 4/4.
    const r = [0, 1, 2, 3].flatMap((trial) => [run('0', true, { trial }), run('1', trial < 2, { trial }), run('2', false, { trial })])
    const [p] = publicNoise([{ agent: 'gpt-4.1', user: 'gpt-4.1', runs: r }])
    expect(p).toMatchObject({ tasks: 3, mixed: 1 })
    expect(p.pass1).toBeCloseTo(0.5)
    expect(p.pass4).toBeCloseTo(1 / 3)
  })

  it('reads a model switch from one trial and from all four', () => {
    // Before: task 0 passes 4/4, task 1 passes 4/4, task 2 passes the first trial only.
    const before = [0, 1, 2, 3].flatMap((trial) => [run('0', true, { trial }), run('1', true, { trial }), run('2', trial === 0, { trial })])
    // After: task 0 fails 4/4 (a real loss), task 1 fails the first trial only (noise), task 2 fails the first trial.
    const after = [0, 1, 2, 3].flatMap((trial) => [run('0', false, { trial }), run('1', trial > 0, { trial }), run('2', trial > 0, { trial })])
    const rows = publicSwitch([{ agent: 'old', user: 'u', runs: before }, { agent: 'new', user: 'u', runs: after }])
    expect(rows.find((r) => r.from === 'old' && r.to === 'new')).toEqual({ from: 'old', to: 'new', tasks: 3, lostOnce: 3, gainedOnce: 0, lostEvery: 1 })
    expect(rows.find((r) => r.from === 'new' && r.to === 'old')).toMatchObject({ lostOnce: 0, gainedOnce: 3, lostEvery: 0 })
  })

  it('finds 10 tasks lost on one trial and 1 on all four, GPT-4.1 to o4-mini, in the published runs', async () => {
    const PUBLIC = (await import('../traces/public.json')).default as unknown as { agents: Parameters<typeof publicSwitch>[0] }
    const row = publicSwitch(PUBLIC.agents).find((r) => r.from === 'gpt-4.1-2025-04-14' && r.to === 'o4-mini-2025-04-16')
    expect(row).toMatchObject({ tasks: 40, lostOnce: 10, gainedOnce: 7, lostEvery: 1 })
  })

  it('finds no task lost on all four trials in any switch between the lab\'s current models', async () => {
    const load = async (a: string) => (await import(`../traces/trials/retail.${a}.u-cc.default.json`)).default as unknown as Parameters<typeof publicSwitch>[0][number]
    const rows = publicSwitch([await load('deepseek'), await load('glm'), await load('haiku')])
    expect(rows).toHaveLength(6)
    expect(rows.find((r) => r.from === 'glm' && r.to === 'haiku')).toMatchObject({ tasks: 40, lostOnce: 7, gainedOnce: 1, lostEvery: 0 })
    expect(Math.max(...rows.map((r) => r.lostOnce))).toBe(7)
    expect(rows.every((r) => r.lostEvery === 0)).toBe(true)
    expect(publicNoise([await load('haiku')])[0]).toMatchObject({ tasks: 40, mixed: 16 })
  })
})

describe('stack arm', () => {
  it('sets each Stack cell beside the lab cell for the same agent, simulator and kind, task by task', () => {
    const r = rec([c('glm', 'glm', runs(8)), c('glm', 'glm', runs(9), { agentKind: 'llm_agent_gt' })])
    const arm: StackArm = {
      stack: 'agent-simulation@0.1.0', domain: 'retail', verdict: { winner: null, reason: 'x' }, noisePts: 20, trusted: ['glm'],
      cells: [
        { id: 'glm.u-glm', agent: 'glm', simulator: 'glm', kind: 'plain', runs: runs(7), exactUsd: 0.2, calls: 100, recordedAt: '2026-11-22' },
        { id: 'kb-glm.u-glm', agent: 'glm', simulator: 'glm', kind: 'known-better', runs: runs(9), exactUsd: 0.2, calls: 100, recordedAt: '2026-11-22' },
        { id: 'deepseek.u-haiku', agent: 'deepseek', simulator: 'haiku', kind: 'plain', runs: runs(6), exactUsd: 0.3, calls: 100, recordedAt: '2026-11-22' },
      ],
    }
    const rows = stackArmRows(r, arm)
    expect(rows[0]).toMatchObject({ shared: 10, agree: 9, lab: { rate: 0.8 }, stack: { rate: 0.7 } })
    expect(rows[1]).toMatchObject({ shared: 10, agree: 10 })
    expect(rows[2]).toMatchObject({ lab: null, shared: 0 })
  })
})
