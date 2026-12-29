import { describe, expect, it } from 'vitest'
import { ASKS, ASKS_OPEN, askByKey, askForPart, askStandingWord } from './asks'
import { BRIDGE_FULL } from './bridge'
import { IDEA_PARTS } from './ideas'

describe('what a reader can ask the lab for', () => {
  const rows = BRIDGE_FULL.rows.filter((r) => !r.physical)

  it('lists both sides of every row software reaches and every part, each once', () => {
    expect(ASKS.map((a) => a.key)).toEqual([...rows.map((r) => `decide-${r.id}`), ...rows.map((r) => `deliver-${r.id}`), ...BRIDGE_FULL.techs.map((t) => `part-${t.id}`)])
    expect(new Set(ASKS.map((a) => a.key)).size).toBe(ASKS.length)
    // The list keeps a form's placement, `want-<key>`, only in this shape.
    for (const a of ASKS) expect(`want-${a.key}`, a.key).toMatch(/^[a-z0-9-]{1,40}$/)
  })

  it('reads each standing from the rows and parts themselves', () => {
    for (const r of rows) {
      expect(askByKey(`decide-${r.id}`)!.standing, r.id).toBe(r.publish.length ? 'out' : 'open')
      expect(askByKey(`deliver-${r.id}`)!.standing, r.id).toBe(r.ship.length ? 'out' : 'open')
    }
    for (const t of BRIDGE_FULL.techs) {
      const a = askByKey(`part-${t.id}`)!
      const started = ['candidate', 'track', 'built'].includes(IDEA_PARTS[t.id]?.status ?? '')
      expect(a.standing, t.id).toBe(t.packaged !== 'none' ? 'out' : started ? 'taken' : 'open')
      if (a.standing === 'taken') expect(a.word, t.id).toBe(IDEA_PARTS[t.id].word)
    }
  })

  it('names what answers an ask that is out, each with a page, and nothing for one that is not', () => {
    for (const a of ASKS) {
      if (a.standing !== 'out') expect(a.answers, a.key).toBeUndefined()
      else {
        expect(a.answers!.length, a.key).toBeGreaterThan(0)
        for (const o of a.answers!) expect(o.path, `${a.key} ${o.name}`).toMatch(/^[a-z0-9][a-z0-9/-]*\/(#[a-z0-9-]+)?$/)
      }
    }
  })

  it('offers only what is not out, and finds the ask for a part of a brief', () => {
    expect(ASKS_OPEN).toEqual(ASKS.filter((a) => a.standing !== 'out'))
    for (const [id, p] of Object.entries(IDEA_PARTS)) {
      const a = askForPart(id)
      // A part a reader brings, or that software does not do, is never asked of the lab.
      if (p.status === 'yours' || p.status === 'outside' || p.status === 'live') expect(a, id).toBeUndefined()
      if (a && a.name !== p.name) expect(a.onBriefs, id).toBe(p.name)
    }
  })

  it('says a standing in the account’s words', () => {
    expect(askStandingWord({ standing: 'open' })).toBe('Asked')
    expect(askStandingWord({ standing: 'taken', word: 'Planned' })).toBe('Planned')
    expect(askStandingWord({ standing: 'taken' })).toBe('Taken up')
    expect(askStandingWord({ standing: 'out' })).toBe('Out')
  })
})
