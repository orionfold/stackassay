import { describe, expect, it } from 'vitest'
import { refs } from './refs'

describe('story number keys', () => {
  it('give a benchmark row its table number, and drop the short key when two tables share a row name', () => {
    const r = refs()
    // Software factories has Devin in its accepted-PRs table and its AI review table: two values, no short key.
    const tables = Object.keys(r).filter((k) => /^bench\.software-factories\.t\d+\.devin$/.test(k))
    expect(tables.length).toBe(2)
    expect(new Set(tables.map((k) => r[k].text)).size).toBe(2)
    expect(r['bench.software-factories.devin']).toBeUndefined()
    // A row name in one table only keeps its short key, which stories already use.
    expect(r['bench.software-factories.luxor']?.text).toBeDefined()
  })
})
