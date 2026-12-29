import { describe, expect, it } from 'vitest'
import { newMilestones, readPercent } from './story-tracking'

describe('story read depth', () => {
  it('is the share of the article above the bottom of the viewport', () => {
    expect(readPercent(200, 80_000, 844)).toBe(1) // the first screen of a 94-screen story
    expect(readPercent(-7_156, 80_000, 844)).toBe(10)
    expect(readPercent(-90_000, 80_000, 844)).toBe(100)
    expect(readPercent(900, 80_000, 844)).toBe(0)
    expect(readPercent(0, 0, 844)).toBe(0)
  })
  it('sends each milestone once, and none on the first screen', () => {
    expect(newMilestones(1, new Set())).toEqual([])
    expect(newMilestones(30, new Set())).toEqual([10, 25])
    expect(newMilestones(30, new Set([10, 25]))).toEqual([])
    expect(newMilestones(100, new Set([10, 25]))).toEqual([50, 75, 100])
  })
})
