import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { appendSpend, checkBudget, parseLedger, readLedger, trackSpent } from './ledger'

describe('spend ledger', () => {
  it('appends JSON lines and reads them back, skipping junk', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'ledger-')), 'ledger.jsonl')
    appendSpend({ track: 'agent-simulation', item: 'cell-a', usd: 0.5, source: 'openrouter-exact' }, file)
    appendSpend({ track: 'agent-simulation', item: 'cell-b', usd: 0, source: 'openrouter-exact', subscriptionListUsd: 0.2 }, file)
    expect(readFileSync(file, 'utf8').split('\n').filter(Boolean)).toHaveLength(2)
    expect(parseLedger(readFileSync(file, 'utf8') + 'not json\n{broken')).toHaveLength(2)
    expect(readLedger(file)[0]).toMatchObject({ item: 'cell-a', at: expect.any(String) })
  })

  it('sums a track and refuses an estimate past the budget', () => {
    const entries = [
      { at: '', track: 'agent-simulation', item: 'a', usd: 6, source: 'key-usage' as const },
      { at: '', track: 'agent-simulation', item: 'b', usd: 1, source: 'openrouter-exact' as const, subscriptionListUsd: 0.4 },
      { at: '', track: 'software-factories', item: 'c', usd: 3, source: 'openrouter-exact' as const },
    ]
    expect(trackSpent(entries, 'agent-simulation')).toEqual({ usd: 7, subscriptionListUsd: 0.4 })
    expect(checkBudget(entries, 'agent-simulation', 16, 8.5)).toMatchObject({ ok: true, remaining: 9 })
    const over = checkBudget(entries, 'agent-simulation', 16, 9.5)
    expect(over.ok).toBe(false)
    expect(over.message).toContain('over budget by $0.50')
  })
})
