import { CLAIMS, SIGNALS, TRACKS, TRENDS } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'
import { labCounts } from './lab-counts'

describe('labCounts', () => {
  const n = labCounts()

  it('counts only experiments that have been built', () => {
    const all = TRACKS.reduce((s, t) => s + t.experiments.length, 0)
    const planned = TRACKS.reduce((s, t) => s + t.experiments.filter((e) => e.status !== 'built').length, 0)
    expect(n.experiments).toBe(all - planned)
  })

  it('counts only claims with a verdict from a recorded run', () => {
    const noRun = CLAIMS.filter((c) => c.verdict === 'untested' || c.verdict === 'not-testable').length
    expect(n.claims).toBe(CLAIMS.length - noRun)
  })

  it('counts each source address once, across the tracks, the reads and the watched trends', () => {
    const trackSources = new Set(TRACKS.flatMap((t) => t.sources.map((s) => s.url)))
    const readPosts = new Set(SIGNALS.flatMap((s) => s.posts.map((p) => p.url)))
    const watched = new Set(TRENDS.map((t) => t.source.url))
    expect(n.sources).toBe(new Set([...trackSources, ...readPosts, ...watched]).size)
    expect(n.sources).toBeGreaterThanOrEqual(trackSources.size)
    expect(n.reads).toBe(SIGNALS.length)
  })

  it('dates the counts by the newest track or read', () => {
    for (const t of TRACKS) expect(n.asOf >= t.asOf).toBe(true)
    for (const s of SIGNALS) expect(n.asOf >= s.updated).toBe(true)
  })
})
