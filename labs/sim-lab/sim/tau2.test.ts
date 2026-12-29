import { describe, expect, it } from 'vitest'
import { parseCellId, plan, RETAIL_TEST, RETAIL_TEST_NL, sampleTasks } from '../scripts/record-grid'
import { cellId, estimateCell, MODELS, shouldAbort, tau2Args, type Cell } from './tau2'

const cell: Cell = { domain: 'retail', agent: 'haiku', user: 'glm', agentKind: 'llm_agent', persona: 'default', taskIds: ['5', '9'], trials: 2 }

describe('tau2Args', () => {
  it('routes both sides through OpenRouter at temperature 0 with a fixed seed', () => {
    const a = tau2Args(cell)
    const at = (flag: string) => a[a.indexOf(flag) + 1]
    expect(at('--agent-llm')).toBe(`openrouter/${MODELS.haiku.id}`)
    expect(at('--user-llm')).toBe(`openrouter/${MODELS.glm.id}`)
    expect(JSON.parse(at('--agent-llm-args'))).toEqual({ temperature: 0 })
    expect(at('--seed')).toBe('300')
    expect(at('--num-trials')).toBe('2')
    expect(a.slice(a.indexOf('--task-ids') + 1, a.indexOf('--task-ids') + 3)).toEqual(['5', '9'])
    expect(a).not.toContain('--user-persona')
  })

  it('adds τ²-bench’s terse persona only when asked', () => {
    const a = tau2Args({ ...cell, persona: 'minimal' })
    expect(JSON.parse(a[a.indexOf('--user-persona') + 1])).toEqual({ verbosity: 'minimal' })
  })

  it('names cells so the ground-truth agent and persona are visible', () => {
    expect(cellId(cell)).toBe('retail.haiku.u-glm.default')
    expect(cellId({ ...cell, agentKind: 'llm_agent_gt', persona: 'minimal' })).toBe('retail.gt-haiku.u-glm.minimal')
  })
})

describe('plan', () => {
  it('uses the 40-task retail test split', () => {
    expect(RETAIL_TEST).toHaveLength(40)
    expect(new Set(RETAIL_TEST).size).toBe(40)
  })

  it('records a 3 × 5 grid, tester, persona and access rows, with unique cells and no subscription agent', () => {
    const all = plan('all', RETAIL_TEST)
    expect(plan('grid', RETAIL_TEST)).toHaveLength(15)
    expect(plan('persona', RETAIL_TEST).every((c) => c.persona === 'minimal' && c.user === 'cc')).toBe(true)
    expect(plan('tester', RETAIL_TEST).every((c) => c.agentKind === 'llm_agent_gt' && c.agent === 'glm')).toBe(true)
    expect(new Set(all.map(cellId)).size).toBe(all.length)
    expect(all.every((c) => MODELS[c.agent].provider === 'openrouter')).toBe(true)
    for (const c of all) expect(parseCellId(cellId(c), RETAIL_TEST)).toEqual(c)
  })

  it('samples tasks with the same share judged by assertions', () => {
    const s = sampleTasks(20)
    expect(s).toHaveLength(20)
    expect(new Set(s).size).toBe(20)
    expect(s.filter((t) => RETAIL_TEST_NL.includes(t))).toHaveLength(6)
    expect(sampleTasks(40)).toEqual(RETAIL_TEST)
    expect(sampleTasks(20)).toEqual(sampleTasks(20))
  })
})

describe('guardrails', () => {
  it('sends the subscription model to the bridge route, as the simulated user only', () => {
    const c: Cell = { domain: 'retail', agent: 'glm', user: 'cc', agentKind: 'llm_agent', persona: 'default', taskIds: ['5'], trials: 1 }
    const a = tau2Args(c, 'http://10.231.0.2:8080/api/v1')
    expect(a[a.indexOf('--user-llm') + 1]).toBe('openai/claude-haiku-5-5')
    expect(JSON.parse(a[a.indexOf('--user-llm-args') + 1])).toMatchObject({ api_base: 'http://10.231.0.2:8080/bridge/v1' })
    expect(() => tau2Args({ ...c, agent: 'cc', user: 'glm' })).toThrow(/text-only/)
  })

  it('estimates a cell from the measured token profile; the subscription user adds nothing', () => {
    const c: Cell = { domain: 'retail', agent: 'glm', user: 'cc', agentKind: 'llm_agent', persona: 'default', taskIds: RETAIL_TEST, trials: 1 }
    const viaPlan = estimateCell(c)
    expect(viaPlan).toBeGreaterThan(0.1)
    expect(viaPlan).toBeLessThan(0.5)
    expect(estimateCell({ ...c, user: 'luna' })).toBeGreaterThan(viaPlan)
    expect(estimateCell({ ...c, trials: 2 })).toBeCloseTo(viaPlan * 2)
  })

  it('stops a cell once infrastructure errors pass 10% of 8 or more conversations', () => {
    expect(shouldAbort(Array(7).fill('infrastructure_error'))).toBe(false)
    expect(shouldAbort([...Array(9).fill('user_stop'), 'infrastructure_error'])).toBe(false)
    expect(shouldAbort([...Array(8).fill('user_stop'), 'infrastructure_error', 'infrastructure_error'])).toBe(true)
  })
})

describe('key limit guardrail', () => {
  it('refuses a run the key limit cannot cover, with a margin', async () => {
    const { checkKey } = await import('./tau2')
    // 2026-11-28: $17.75 of $20 used, a $4.51 estimate. The run died part-way and its cells were discarded.
    expect(checkKey({ usage: 17.75, limit: 20 }, 4.51).ok).toBe(false)
    expect(checkKey({ usage: 17.75, limit: 20 }, 4.51).message).toContain('raise the key limit')
    expect(checkKey({ usage: 20.01, limit: 30 }, 4.51).ok).toBe(true)
    // The margin: $2.25 left does not cover a $2.00 estimate × 1.25.
    expect(checkKey({ usage: 17.75, limit: 20 }, 2).ok).toBe(false)
    expect(checkKey({ usage: 5, limit: null }, 100).ok).toBe(true)
  })

  it('gives a top-up run its own seed', async () => {
    const { tau2Args } = await import('./tau2')
    const c = { domain: 'retail' as const, agent: 'glm' as const, user: 'glm' as const, agentKind: 'llm_agent' as const, persona: 'default' as const, taskIds: ['5'], trials: 2 }
    const seed = (args: string[]) => args[args.indexOf('--seed') + 1]
    expect(seed(tau2Args(c))).toBe('300')
    expect(seed(tau2Args({ ...c, seed: 2300 }))).toBe('2300')
  })
})

describe('partial save of a stopped multi-trial cell', () => {
  const run = (task: string, trial: number, end = 'user_stop', pass = true) => ({ task, trial, pass, dbMatch: pass, end, userTurns: 6, agentTurns: 10, toolCalls: 4, agentIn: 1, agentOut: 1, userIn: 1, userOut: 1, agentUsd: 0, userUsd: 0, durationS: 1, volunteered: false })
  const trace = (runs: ReturnType<typeof run>[]) => ({ id: 'retail.glm.u-cc.default', domain: 'retail' as const, agent: 'glm', user: 'cc', agentKind: 'llm_agent' as const, persona: 'default' as const, recordedAt: '2026-11-28', runs, samples: [] })

  it('keeps only trials where every task finished cleanly', async () => {
    const { completeTrials } = await import('../scripts/record-grid')
    // Trial 0 whole; trial 1 has an infrastructure error; trial 2 is missing a task.
    const runs = [run('5', 0), run('9', 0), run('5', 1), run('9', 1, 'infrastructure_error', false), run('5', 2)]
    expect(completeTrials(runs, ['5', '9'])).toEqual([0])
  })

  it('renumbers a top-up run after the kept trials and carries the cost', async () => {
    const { mergeTrials, trialsIn } = await import('../scripts/record-grid')
    const kept = { ...trace([run('5', 0), run('5', 1)]), exactUsd: 0.5, calls: 100 }
    const merged = mergeTrials(kept, trace([run('5', 0, 'user_stop', false), run('5', 1)]))
    expect(merged.runs.map((r) => r.trial)).toEqual([0, 1, 2, 3])
    expect(merged.runs[2].pass).toBe(false)
    expect(trialsIn(merged)).toBe(4)
    expect(merged).toMatchObject({ exactUsd: 0.5, calls: 100 })
    expect(mergeTrials(null, trace([run('5', 0)])).runs).toHaveLength(1)
  })
})
