import { describe, expect, it } from 'vitest'
import { pct } from './format'

describe('pct', () => {
  it('keeps a half point from 40 tasks and drops a trailing .0', () => {
    expect(pct(0.825)).toBe('82.5%')
    expect(pct(0.8)).toBe('80%')
    expect(pct(29 / 40)).toBe('72.5%')
    expect(pct(0.8, 0)).toBe('80%')
    expect(pct(null)).toBe('–')
  })
})
