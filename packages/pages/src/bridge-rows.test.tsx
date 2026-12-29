import { BRIDGE_FULL } from '@stackassay/tracks/bridge'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BridgeBody } from './Bridge'

const html = renderToStaticMarkup(<BridgeBody />)
const section = html.slice(html.indexOf('id="rows"'), html.indexOf('id="around"'))

describe('Row by row, as a tabbed viewer', () => {
  it('has one tab and one panel per row, under the address the maps link to, with only the first showing', () => {
    expect(section.match(/role="tab"/g)).toHaveLength(BRIDGE_FULL.rows.length)
    expect(section.match(/role="tab" [^>]*aria-selected="true"/g)).toHaveLength(1)
    expect(section.match(/role="tabpanel"/g)).toHaveLength(BRIDGE_FULL.rows.length)
    expect(section.match(/role="tabpanel" [^>]*hidden=""/g)).toHaveLength(BRIDGE_FULL.rows.length - 1)
    for (const r of BRIDGE_FULL.rows) expect(section, r.id).toContain(`role="tabpanel" id="row-${r.id}" aria-labelledby="tab-row-${r.id}"`)
  })

  it('opens one claim per row that has a source, and gives every sourced claim a control', () => {
    const sourced = BRIDGE_FULL.rows.flatMap((r) => r.cells).filter((c) => c.cites.length).length
    expect(section.match(/aria-expanded="/g)).toHaveLength(sourced)
    expect(section.match(/aria-expanded="true"/g)).toHaveLength(BRIDGE_FULL.rows.filter((r) => r.cells.some((c) => c.cites.length)).length)
  })
})

describe('asking for what we do not have yet', () => {
  it('lists an ask for every row side and part with nothing from the lab, and none for physical rows', async () => {
    const { BRIDGE_WANTS } = await import('./Bridge')
    const rows = BRIDGE_FULL.rows.filter((r) => !r.physical)
    expect(BRIDGE_WANTS.filter((w) => w.kind === 'decide').map((w) => w.key)).toEqual(rows.filter((r) => !r.publish.length).map((r) => `decide-${r.id}`))
    expect(BRIDGE_WANTS.filter((w) => w.kind === 'deliver').map((w) => w.key)).toEqual(rows.filter((r) => !r.ship.length).map((r) => `deliver-${r.id}`))
    expect(BRIDGE_WANTS.filter((w) => w.kind === 'part').map((w) => w.key)).toEqual(BRIDGE_FULL.techs.filter((t) => t.packaged === 'none').map((t) => `part-${t.id}`))
    // The list keeps a form's placement only in this shape, so every ask must fit it.
    for (const w of BRIDGE_WANTS) expect(`want-${w.key}`, w.key).toMatch(/^[a-z0-9-]{1,40}$/)
  })

  it('draws no ask and no form where the list is off', () => {
    expect(html).not.toContain('Tell us you want it')
    expect(html).not.toContain('id="want"')
  })
})

describe('asking from an idea brief, and the help form', () => {
  it('offers the ask on exactly the parts the list of asks takes, and links the form with the part picked', async () => {
    const { partAskable, wantHref } = await import('./Ideas')
    const { askForPart } = await import('@stackassay/tracks/asks')
    const { IDEA_PARTS } = await import('@stackassay/tracks')
    for (const [id, p] of Object.entries(IDEA_PARTS)) expect(partAskable({ id, status: p.status }), id).toBe(Boolean(askForPart(id)))
    expect(Object.keys(IDEA_PARTS).filter((id) => partAskable({ id, status: IDEA_PARTS[id].status })).length).toBeGreaterThan(0)
    expect(wantHref('schedule')).toBe('what-ai-can-do/?want=part-schedule#want')
  })

  it('files a help request from a brief under its own topic, with the brief named', async () => {
    const { helpInquiry } = await import('./Ideas')
    expect(helpInquiry({ name: 'Payroll for home care', slug: 'payroll-home-care' }, { name: 'Ada', email: 'a@b.co', said: 'We are two people.', website: '' })).toEqual({
      name: 'Ada',
      email: 'a@b.co',
      company: '',
      message: 'Help building an idea brief: Payroll for home care (ideas/payroll-home-care/). We are two people.',
      website: '',
      topic: 'build',
    })
  })

  it('opens the ask form on what the reader gets', async () => {
    const { WANT_COPY } = await import('./Bridge')
    expect(WANT_COPY.intro.indexOf('we write to you when it is out')).toBeGreaterThan(-1)
    expect(WANT_COPY.intro.indexOf('we write to you')).toBeLessThan(WANT_COPY.intro.indexOf('counted'))
  })
})
