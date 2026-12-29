import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { EXPERIMENT_RUNS } from './runs'
import { labResults, type TraceRun } from './lab-results'
import { LAB_RESULTS } from './lab-results.gen'

const REPO = new URL('../../../', import.meta.url).pathname

describe('lab results', () => {
  it('match the traces (run sync:lab-results after re-recording)', () => {
    const runs = (JSON.parse(readFileSync(join(REPO, 'labs/harness-lab/src/traces/runs.json'), 'utf8')) as { runs: TraceRun[] }).runs
    expect(LAB_RESULTS).toEqual(labResults(runs))
  })

  it('key real experiments that can be re-run, with the hard set the Stack ships', () => {
    for (const r of LAB_RESULTS) {
      expect(EXPERIMENT_RUNS[r.key]?.level, r.key).not.toBe('replay')
      expect(r.tasks).toEqual(['h-csv', 'h-intervals', 'h-ledger', 'h-promo', 'h-recurrence', 'h-ttl-cache'])
      expect(Object.keys(r.arms)).toEqual(['claude-code', 'hermes', 'mini-swe-agent', 'ori'])
    }
  })
})
