import { describe, expect, it } from 'vitest'
import { CLAIM_SOURCES, CLAIMS } from './claims'
import { TRACKS } from './index'

/** Tracks that exist as data, plus ones researched but not yet built. */
const KNOWN_TRACKS = new Set([...TRACKS.map((t) => t.id), 'agents-and-bots'])

describe('claims ledger', () => {
  it('has unique ids and every claim points at a source', () => {
    expect(new Set(CLAIMS.map((c) => c.id)).size).toBe(CLAIMS.length)
    expect(new Set(CLAIM_SOURCES.map((s) => s.id)).size).toBe(CLAIM_SOURCES.length)
    const sources = new Set(CLAIM_SOURCES.map((s) => s.id))
    for (const c of CLAIMS) expect(sources.has(c.source), c.id).toBe(true)
  })

  it('maps every claim to known tracks', () => {
    for (const c of CLAIMS) {
      expect(c.tracks.length, c.id).toBeGreaterThan(0)
      for (const t of c.tracks) expect(KNOWN_TRACKS.has(t), `${c.id}: ${t}`).toBe(true)
    }
  })

  it('backs every verdict: evidence for a verdict, an experiment and priority for untested', () => {
    for (const c of CLAIMS) {
      if (c.verdict === 'untested') {
        expect(c.experiment, c.id).toBeTruthy()
        expect(c.priority, c.id).toBeTruthy()
      } else {
        expect(c.ourEvidence, c.id).toBeTruthy()
      }
    }
  })

  it('dates sources as YYYY-MM-DD', () => {
    for (const s of CLAIM_SOURCES) {
      expect(s.date, s.id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(s.addedOn, s.id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })
})
