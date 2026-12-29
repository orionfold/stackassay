import { BRIDGE, IDEAS, briefBridge } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'
import { NAV_OPEN, markTyped, navBriefs, type NavBrief } from './bridge-nav'

const B: NavBrief[] = [
  { slug: 'a', name: 'Payroll filing for small shops', buyer: 'Shop owners', fields: ['accounting'], matched: false, rows: ['reliability'] },
  { slug: 'b', name: 'Security questionnaire completion', buyer: 'Software vendors', fields: ['it'], matched: true, rows: ['language', 'reliability'] },
  { slug: 'c', name: 'Shop security audits', buyer: 'Retail chains', fields: ['it', 'accounting'], matched: false, rows: ['vision'] },
]
const slugs = (x: NavBrief[]) => x.map((b) => b.slug)

describe('the brief navigator on What AI can do', () => {
  it('lists every brief when nothing is typed or filtered, the ones matched by task first', () => {
    expect(slugs(navBriefs(B, NAV_OPEN))).toEqual(['b', 'a', 'c'])
  })

  it('keeps a brief only when every typed word is in its name or buyer, in any case', () => {
    expect(slugs(navBriefs(B, { ...NAV_OPEN, query: 'SHOP' }))).toEqual(['c', 'a'])
    expect(slugs(navBriefs(B, { ...NAV_OPEN, query: 'security vendors' }))).toEqual(['b'])
    expect(navBriefs(B, { ...NAV_OPEN, query: 'nothing here' })).toEqual([])
  })

  it('filters by how the brief is matched, by field and by capability, together', () => {
    expect(slugs(navBriefs(B, { ...NAV_OPEN, match: 'task' }))).toEqual(['b'])
    expect(slugs(navBriefs(B, { ...NAV_OPEN, match: 'parts' }))).toEqual(['a', 'c'])
    expect(slugs(navBriefs(B, { ...NAV_OPEN, field: 'accounting' }))).toEqual(['a', 'c'])
    expect(slugs(navBriefs(B, { ...NAV_OPEN, row: 'reliability' }))).toEqual(['b', 'a'])
    expect(slugs(navBriefs(B, { ...NAV_OPEN, field: 'it', row: 'vision', query: 'shop' }))).toEqual(['c'])
  })

  it('marks the typed words in a name and loses none of its letters', () => {
    expect(markTyped('Shop security audits', 'sec shop')).toEqual([
      { text: 'Shop', hit: true }, { text: ' ', hit: false }, { text: 'sec', hit: true }, { text: 'urity audits', hit: false },
    ])
    expect(markTyped('Payroll', '')).toEqual([{ text: 'Payroll', hit: false }])
    for (const i of IDEAS) expect(markTyped(i.name, 'for the a').map((p) => p.text).join('')).toBe(i.name)
  })

  it('finds every live brief by its own name', () => {
    const all: NavBrief[] = IDEAS.map((i) => ({ slug: i.slug, name: i.name, buyer: i.buyer, fields: i.fields, matched: !!BRIDGE.briefs[i.slug]?.byTask?.length, rows: briefBridge(i.slug).rows }))
    for (const b of all) expect(slugs(navBriefs(all, { ...NAV_OPEN, query: b.name }))).toContain(b.slug)
    expect(navBriefs(all, { ...NAV_OPEN, match: 'task' }).length).toBe(BRIDGE.totals.matched)
  })
})
