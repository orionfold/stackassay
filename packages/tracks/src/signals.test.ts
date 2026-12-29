import { describe, expect, it } from 'vitest'
import { CLAIMS } from './claims'
import { STACKS, TRACKS } from './index'
import { RECORD_KINDS, SIGNAL_ROUTES, SIGNALS, recordPublishers, recordReading } from './signals'

const KNOWN_TRACKS = new Set([...TRACKS.map((t) => t.id), 'agents-and-bots'])
const LEDGER = new Map(CLAIMS.map((c) => [c.id, c]))
const ROUTES = new Set(SIGNAL_ROUTES.map((r) => r.id))

describe('signal reads', () => {
  it('has unique ids, dates and a headline, lede and close', () => {
    expect(new Set(SIGNALS.map((s) => s.id)).size).toBe(SIGNALS.length)
    for (const s of SIGNALS) {
      expect(s.id).toMatch(/^[a-z][a-z0-9-]+$/)
      expect(s.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(s.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(s.headline && s.lede.length && s.close.length, s.id).toBeTruthy()
    }
  })

  it('cites public posts by https link and date', () => {
    for (const s of SIGNALS) {
      expect(new Set(s.posts.map((p) => p.id)).size).toBe(s.posts.length)
      for (const p of s.posts) {
        expect(p.url, p.id).toMatch(/^https:\/\//)
        expect(p.date, p.id).toMatch(/^\d{4}-\d{2}(-\d{2})?$/)
        expect(p.says.length, p.id).toBeGreaterThan(20)
      }
    }
  })

  it('ties every claim to a post in the read, known tracks and one of the four calls', () => {
    for (const s of SIGNALS) {
      const posts = new Set(s.posts.map((p) => p.id))
      expect(new Set(s.claims.map((c) => c.id)).size).toBe(s.claims.length)
      for (const c of s.claims) {
        expect(c.saidBy.length, c.id).toBeGreaterThan(0)
        for (const p of c.saidBy) expect(posts.has(p), `${c.id}: ${p}`).toBe(true)
        for (const t of c.tracks) expect(KNOWN_TRACKS.has(t), `${c.id}: ${t}`).toBe(true)
        expect(ROUTES.has(c.route), c.id).toBe(true)
        expect(c.why.length, c.id).toBeGreaterThan(20)
      }
    }
  })

  it('never gives a verdict without a recorded run in the ledger behind it', () => {
    for (const s of SIGNALS) {
      for (const c of s.claims) {
        expect(c.ourEvidence, c.id).toBeTruthy()
        for (const id of c.ledger ?? []) expect(LEDGER.has(id), `${c.id}: ${id}`).toBe(true)
        if (c.verdict === 'supported' || c.verdict === 'mixed' || c.verdict === 'contradicted') {
          expect(c.ledger?.length, c.id).toBeGreaterThan(0)
          expect(c.experiment, c.id).toBeTruthy()
          // A ledger claim still waiting for its experiment cannot back a verdict.
          expect(c.ledger!.some((id) => LEDGER.get(id)!.verdict !== 'untested'), c.id).toBe(true)
        }
      }
    }
  })

  it('names what to run for a claim to test or decide, and only pages that exist', () => {
    const paths = new Set(['findings/', 'inform-my-stack/', 'ideas/', 'what-ai-can-do/', 'stacks/', 'platform/', ...STACKS.map((s) => `stacks/${s.id}/`), ...TRACKS.map((t) => `tracks/${t.id}/`)])
    for (const s of SIGNALS) {
      for (const c of s.claims) {
        if (c.route === 'test' || c.route === 'decide') expect(c.next, c.id).toBeTruthy()
        if (c.next) expect(paths.has(c.next.path), `${c.id}: ${c.next.path}`).toBe(true)
      }
    }
  })

  it('keeps the public record apart from the verdict: listed sources are in the read and say how they know', () => {
    for (const s of SIGNALS) {
      const posts = new Map(s.posts.map((p) => [p.id, p]))
      for (const c of s.claims) {
        if (!c.record) continue
        const ids = [...c.record.for, ...c.record.against]
        expect(ids.length, c.id).toBeGreaterThan(0)
        expect(new Set(ids).size, `${c.id}: a source on both sides`).toBe(ids.length)
        for (const id of ids) expect(posts.get(id)?.kind, `${c.id}: ${id}`).toBeTruthy()
        expect(c.record.says.length, c.id).toBeGreaterThan(40)
        expect(recordReading(s, c), c.id).toBeTruthy()
      }
    }
  })

  it('lets a claim be decided only on a settled verdict, or on a record that reads one way from two publishers', () => {
    for (const s of SIGNALS) {
      for (const c of s.claims) {
        if (c.route !== 'decide') continue
        const settled = c.verdict === 'supported' || c.verdict === 'mixed' || c.verdict === 'contradicted'
        const reading = recordReading(s, c)
        const oneWay = (reading === 'for' && recordPublishers(s, c.record!.for) >= 2) || (reading === 'against' && recordPublishers(s, c.record!.against) >= 2)
        expect(settled || oneWay, c.id).toBe(true)
      }
    }
  })

  it('counts only data, studies and first-hand reports toward a side', () => {
    expect(RECORD_KINDS).toEqual(['data', 'study', 'report'])
    const s = { ...SIGNALS[0], posts: [{ id: 'a', author: 'A', url: 'https://a', date: '2026-01-01', says: 'x', kind: 'own-claim' as const }, { id: 'b', author: 'B', url: 'https://b', date: '2026-01-01', says: 'x', kind: 'study' as const }] }
    const claim = (f: string[], a: string[]) => ({ ...SIGNALS[0].claims[0], record: { for: f, against: a, says: '' } })
    expect(recordReading(s, claim(['a'], []))).toBe('thin')
    expect(recordReading(s, claim(['a'], ['b']))).toBe('against')
    expect(recordReading(s, claim(['b'], ['a']))).toBe('for')
    expect(recordReading(s, { ...SIGNALS[0].claims[0], record: undefined })).toBeUndefined()
  })

  it('keeps the house style: no dashes used as punctuation', () => {
    for (const s of SIGNALS) expect(JSON.stringify(s)).not.toMatch(/[—–]| - /)
  })
})
