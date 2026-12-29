import { describe, expect, it } from 'vitest'
import { TRIAGE } from '../data/triage'
import { scoreTrace } from '../decision/metrics'
import { RECORDED } from '.'

const groups = [...new Set(RECORDED.traces.map((t) => `${t.set}|${t.model}|${t.effort}`))]

describe('recorded traces', () => {
  it('include the runs every experiment reads', () => {
    expect(groups.sort()).toEqual(
      [
        'atomic|claude-haiku-5-5|low',
        'holistic|claude-haiku-5-5|low',
        'holistic|claude-opus-5-5|medium',
        'triage|claude-haiku-5-5|low',
        'triage|claude-opus-5-5|medium',
        // Experiment 4, through OpenRouter
        ...['typesafe/jev-1.14', 'openai/gpt-6-luna-decisions'].flatMap((m) => ['triage', 'holistic', 'atomic'].map((s) => `${s}|${m}|none`)),
        'triage|anthropic/claude-haiku-5.5|low',
      ].sort(),
    )
  })

  it.each(groups)('%s covers all 40 items exactly once', (g) => {
    const ids = RECORDED.traces.filter((t) => `${t.set}|${t.model}|${t.effort}` === g).map((t) => t.itemId)
    expect(ids.sort()).toEqual(TRIAGE.map((t) => t.id).sort())
  })

  it('every recorded reply validates against the contract (Claude JSON or a Decisions response)', () => {
    const bad = RECORDED.traces.filter((t) => t.error || !scoreTrace(t).ok).map((t) => `${t.set}/${t.model}/${t.itemId}`)
    expect(bad).toEqual([])
  })

  it('every trace has API timing', () => {
    expect(RECORDED.traces.every((t) => typeof t.meta.apiMs === 'number' && t.meta.apiMs > 0)).toBe(true)
  })
})
