import { describe, expect, it } from 'vitest'
import type { ContextRun } from '../traces/types'
import { armSummary, inventions } from './summary'

const run = (over: Partial<ContextRun> & { bad?: boolean }): ContextRun => ({
  brief: 'b', arm: 'none', run: 1, model: 'm', text: '', toolCalls: [], calls: 1, ms: 100, inputTokens: 10, outputTokens: 5, costUsd: 0.001, error: null,
  components: { parsed: true, parseError: null, imports: ['Button'], unknownImports: over.bad ? ['Box'] : [], elements: 1, propsChecked: 2, unknownProps: over.bad ? ['Button.sx'] : [], unknownElements: over.bad ? ['Box'] : [] },
  tokens: { values: over.bad ? [{ prop: 'color', value: '--x', kind: 'invented' }] : [], token: 3, invented: over.bad ? 1 : 0, raw: 1, nearMiss: 0, cssParseError: null },
  ...over,
})

describe('armSummary', () => {
  it('counts invented things, clean runs and token share', () => {
    const s = armSummary([run({ bad: true }), run({}), run({ arm: 'guide' })], 'none')
    expect(s.runs).toBe(2)
    expect(s.inventedComponentRate).toBe(0.5)
    expect(s.cleanRate).toBe(0.5)
    expect(s.inventedPropsPerRun).toBe(0.5)
    expect(s.tokenShare).toBeCloseTo(6 / 9)
  })
  it('leaves errored runs out of the rates but keeps their cost', () => {
    const s = armSummary([run({ error: 'boom', costUsd: 0.5 }), run({})], 'none')
    expect(s.errors).toBe(1)
    expect(s.cleanRate).toBe(1)
    expect(s.costUsd).toBeCloseTo(0.501)
  })
})

describe('inventions', () => {
  it('counts a component once per run even if imported and rendered', () => {
    const inv = inventions([run({ bad: true }), run({ bad: true })], 'none')
    expect(inv.components).toEqual([['Box', 2]])
    expect(inv.tokens).toEqual([['--x', 2]])
  })
})
