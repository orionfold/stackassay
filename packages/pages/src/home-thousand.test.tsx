import { BRIDGE, IDEA_PARTS, IDEA_RESEARCH, IDEAS } from '@stackassay/tracks'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { HomeIdeas, THOUSAND_COPY, onFile } from './Ideas'

describe('the thousand briefs on the home page', () => {
  const html = renderToStaticMarkup(<HomeIdeas map={null} actions={null} />)
  const f = onFile()

  it('counts what is on file from the data', () => {
    expect(f.briefs).toContain(String(IDEAS.length))
    expect([f.sourced, f.claims, f.pages]).toEqual([IDEA_RESEARCH.sourced, IDEA_RESEARCH.claims, IDEA_RESEARCH.pages])
    expect([f.cites, f.sources]).toEqual([BRIDGE.totals.cites, BRIDGE.totals.sources])
    expect(f.partsLive).toBeLessThanOrEqual(f.partsUsed)
    expect(f.partsUsed).toBeLessThanOrEqual(Object.keys(IDEA_PARTS).length)
  })

  it('says dozens of ideas only while a part other than the commonest sits in two dozen briefs or more', () => {
    expect(THOUSAND_COPY.parts(f.partsUsed)).toContain('dozens')
    expect(f.partReach).toBeGreaterThanOrEqual(24)
  })

  it('shows the figures and the words on the page', () => {
    expect(html).toContain(THOUSAND_COPY.onFile)
    expect(html).toContain(`${f.sourced} of ${f.claims}`)
    expect(html).toContain(`${f.partsLive} of ${f.partsUsed}`)
    expect(html).toContain(`citations from ${f.sources} sources`)
  })

  it('alternates the background from one section to the next', () => {
    const banded = [...html.matchAll(/<section[^>]*class="([^"]*)"/g)].map((m) => m[1].includes('100vmax'))
    expect(banded.length).toBeGreaterThanOrEqual(7)
    banded.forEach((b, k) => k && expect(b, `section ${k + 1}`).toBe(!banded[k - 1]))
  })
})
