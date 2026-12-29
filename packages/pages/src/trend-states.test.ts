import { SIGNALS, TRENDS } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'
import { trendStates } from './Home'

describe('trendStates (a trend is watched until it is read)', () => {
  const { read, watching } = trendStates(TRENDS)

  it('shows every Signal read, newest first', () => {
    expect(read).toHaveLength(SIGNALS.length)
    expect(read.map((s) => s.date)).toEqual([...read.map((s) => s.date)].sort().reverse())
  })

  it('drops a trend from watching once its read exists', () => {
    const ids = new Set(SIGNALS.map((s) => s.id))
    for (const t of watching) expect(t.read && ids.has(t.read)).toBeFalsy()
    const joined = TRENDS.filter((t) => t.read && ids.has(t.read))
    expect(watching).toHaveLength(TRENDS.length - joined.length)
  })

  it('names only reads that exist', () => {
    const ids = new Set(SIGNALS.map((s) => s.id))
    for (const t of TRENDS) if (t.read) expect(ids.has(t.read)).toBe(true)
  })
})
