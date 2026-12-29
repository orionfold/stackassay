import { RECORD_WORDS, SIGNAL_ROUTES, SIGNALS } from '@stackassay/tracks'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ClaimMap, claimMap } from './ClaimMap'

describe('the claim map on a Signal read', () => {
  it('places every claim of every read once, numbered in the order the read lists them', () => {
    for (const s of SIGNALS) {
      const marks = claimMap(s)
      expect(marks.map((m) => m.claim.id).sort(), s.id).toEqual(s.claims.map((c) => c.id).sort())
      expect(marks.map((m) => m.n), s.id).toEqual(s.claims.map((_, i) => i + 1))
      const routes = marks.map((m) => SIGNAL_ROUTES.findIndex((r) => r.id === m.claim.route))
      expect(routes, s.id).toEqual([...routes].sort((a, b) => a - b))
    }
  })

  it('draws a link to each claim’s address, the counts as column heads, and only the record rows it needs', () => {
    for (const s of SIGNALS) {
      const html = renderToStaticMarkup(<ClaimMap signal={s} />)
      for (const c of s.claims) expect(html, `${s.id}/${c.id}`).toContain(`href="#claim-${c.id}"`)
      for (const r of SIGNAL_ROUTES) expect(html.includes(`href="#${r.id}"`), `${s.id} ${r.id}`).toBe(s.claims.some((c) => c.route === r.id))
      expect(html).toContain(RECORD_WORDS.for.label)
      expect(html.includes('No record'), s.id).toBe(claimMap(s).some((m) => m.row === 'none'))
      // Nothing is the reader's until they keep or call.
      expect(html).not.toContain('kept or called by you')
    }
  })
})
