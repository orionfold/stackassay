import { TRACK_PLACE, TRACKS } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'

describe('hero map', () => {
  it('places every track on its own cell of the floor', () => {
    expect(TRACKS.map((t) => t.id).filter((id) => !TRACK_PLACE[id])).toEqual([])
    const cells = Object.values(TRACK_PLACE).map((p) => `${p.c},${p.r}`)
    expect(new Set(cells).size).toBe(cells.length)
  })
})
