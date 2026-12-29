import { IDEA_RUBRIC } from '@stackassay/tracks'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { IdeasIndexBody, ORDER_COPY } from './Ideas'

describe('what sets the order of the briefs', () => {
  const html = renderToStaticMarkup(<IdeasIndexBody />)

  it('is on the Ideas page, inside How we read an idea, with the record of changes linked', () => {
    const at = html.indexOf('id="order"')
    expect(at).toBeGreaterThan(html.indexOf('id="ranked"'))
    expect(at).toBeLessThan(html.indexOf('From a brief to a paying stranger'))
    const block = html.slice(at, html.indexOf('</section>', at))
    expect(block).toContain(ORDER_COPY.title)
    for (const p of ORDER_COPY.paras) expect(block).toContain(p.replaceAll('’', '&#x27;').slice(0, 60))
    expect(block).toContain('/ideas/changes.json')
  })

  it('names as many questions as the rubric has', () => {
    expect(IDEA_RUBRIC.length).toBe(12)
    expect(ORDER_COPY.paras[0]).toContain('twelve questions')
  })

  it('states the limit and the ages of the ranking rule', () => {
    expect(ORDER_COPY.paras[1]).toContain('at most 2 of 5')
    expect(ORDER_COPY.paras[2]).toContain('after 90 days')
    expect(ORDER_COPY.paras[2]).toContain('after 180')
    expect(ORDER_COPY.paras[2]).toContain('after a year')
  })
})

describe('the day the terms behind Who can stop it were read', () => {
  it('names one day, or the first and the last when the pages were read on different days', async () => {
    const { IDEA_READ_COPY } = await import('./IdeaRead')
    expect(IDEA_READ_COPY.gatesIntro('7 December 2026', '7 December 2026')).toContain('We read these on 7 December 2026.')
    expect(IDEA_READ_COPY.gatesIntro('5 December 2026', '7 December 2026')).toContain('We read these between 5 December 2026 and 7 December 2026.')
  })
})
