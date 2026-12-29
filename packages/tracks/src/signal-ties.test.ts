import { describe, expect, it } from 'vitest'
import { BRIDGE_ROWS, briefBridge } from './bridge-lite'
import { IDEA_FIELDS } from './ideas'
import { SIGNALS } from './signals'
import { readMeetsBriefs } from './signal-ties'

const ROWS = BRIDGE_ROWS.map((r) => r.id)

describe('what a claim is about, and where a read meets a brief', () => {
  it('names only capability rows in scope and fields a published brief is in, each once', () => {
    for (const s of SIGNALS)
      for (const c of s.claims) {
        if (!c.bears) continue
        expect(c.bears.rows.length + c.bears.fields.length, `${s.id} ${c.id}`).toBeGreaterThan(0)
        for (const r of c.bears.rows) expect(ROWS, `${s.id} ${c.id}`).toContain(r)
        for (const f of c.bears.fields) expect(IDEA_FIELDS, `${s.id} ${c.id}`).toContain(f)
        expect(new Set(c.bears.rows).size).toBe(c.bears.rows.length)
        expect(new Set(c.bears.fields).size).toBe(c.bears.fields.length)
      }
  })

  it('lists a brief only in a field one of the read’s claims is about', () => {
    for (const s of SIGNALS)
      for (const m of readMeetsBriefs(s.id)) {
        expect(m.claims.length).toBeGreaterThan(0)
        for (const c of m.claims) expect(c.bears!.fields).toContain(m.field)
        for (const b of m.briefs) expect(b.idea.fields).toContain(m.field)
      }
  })

  it('quotes a task only from a brief in the claim’s field, on a row the claim is about, in the brief’s matched words', () => {
    let tasks = 0
    for (const s of SIGNALS)
      for (const m of readMeetsBriefs(s.id))
        for (const b of m.briefs)
          for (const t of b.tasks) {
            tasks++
            const bridge = briefBridge(b.idea.slug)
            expect(bridge.matched).toBe(true)
            expect(bridge.words[t.row]).toBe(t.words)
            expect(t.claims.length).toBeGreaterThan(0)
            for (const id of t.claims) {
              const c = m.claims.find((x) => x.id === id)!
              expect(c.bears!.rows).toContain(t.row)
              expect(c.bears!.fields).toContain(m.field)
            }
          }
    expect(tasks).toBeGreaterThan(0)
  })

  it('lists nothing for a claim about a row and no field', () => {
    const letter = readMeetsBriefs('situational-awareness-letter')
    expect(letter.flatMap((m) => m.claims.map((c) => c.id))).not.toContain('agent-teams')
  })
})
