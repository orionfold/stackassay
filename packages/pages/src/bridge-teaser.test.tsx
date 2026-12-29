import { BRIDGE, BRIDGE_ROWS } from '@stackassay/tracks'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BridgeTeaser, TEASER_COPY, TEASER_PICKS, teaserBriefs } from './BridgeTeaser'

describe('the map of What AI can do on the home page', () => {
  const html = renderToStaticMarkup(<BridgeTeaser headingClass="h" ledeClass="l" chipClass="c" />)

  it('draws every row in scope against the five claims and links to the page with the lit brief', () => {
    expect(html.match(/role="rowheader"/g)?.length).toBe(BRIDGE_ROWS.length)
    expect(html.match(/role="cell"/g)?.length).toBe(BRIDGE_ROWS.length * BRIDGE.claims.length)
    const first = teaserBriefs()[0]
    expect(html).toContain(`what-ai-can-do/?brief=${first.idea.slug}#map`)
    expect(html).toContain(TEASER_COPY.title)
    for (const r of BRIDGE_ROWS) expect(html).toContain(`what-ai-can-do/#row-${r.id}`)
  })

  it('offers a short list, never every matched brief: six that two readers matched by their own task, one pressed', () => {
    const briefs = teaserBriefs()
    expect(briefs.length).toBe(Math.min(TEASER_PICKS, BRIDGE.totals.matched))
    expect(TEASER_PICKS).toBe(6)
    expect(html.match(/aria-pressed=/g)?.length).toBe(briefs.length)
    for (const b of briefs) expect(BRIDGE.briefs[b.idea.slug]?.byTask?.length).toBeGreaterThan(0)
    for (const b of briefs) expect(html).toContain(b.idea.name.replace(/&/g, '&amp;').replace(/'/g, '&#x27;'))
    expect(html.match(/aria-pressed="true"/g)?.length).toBe(1)
    expect([...briefs].sort((a, b) => b.rows.length - a.rows.length)[0].rows.length).toBe(briefs[0].rows.length)
  })

  it('carries the counts from the data and no citation text', () => {
    expect(html).toContain(`${BRIDGE.totals.cites} citations from ${BRIDGE.totals.sources} sources`)
    expect(html).not.toMatch(/https?:\/\/(?!localhost|stackassay)/)
  })
})
