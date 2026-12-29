import { describe, expect, it } from 'vitest'
import { CATALOG } from './catalog'
import { REQUESTS } from './requests'
import { searchTools, SIZES, toolSet } from './toolsets'

describe('catalog and requests', () => {
  it('has 120 uniquely named tools and every request targets one of them', () => {
    expect(CATALOG.length).toBe(120)
    expect(new Set(CATALOG.map((c) => c.name)).size).toBe(120)
    for (const r of REQUESTS) expect(CATALOG.some((c) => c.name === r.tool), r.id).toBe(true)
    expect(new Set(REQUESTS.map((r) => r.id)).size).toBe(REQUESTS.length)
  })
})

describe('toolSet', () => {
  it('always contains the target and its domain siblings, at the requested size, deterministically', () => {
    for (const r of REQUESTS.slice(0, 10)) {
      for (const n of SIZES) {
        const set = toolSet(r.tool, n)
        expect(set.length).toBe(n)
        expect(set.some((c) => c.name === r.tool)).toBe(true)
        const domain = CATALOG.find((c) => c.name === r.tool)!.domain
        expect(set.filter((c) => c.domain === domain).length).toBe(10)
        expect(toolSet(r.tool, n).map((c) => c.name)).toEqual(set.map((c) => c.name))
      }
    }
  })
  it('grows by adding tools, never swapping them', () => {
    const small = toolSet('sms_send', 30).map((c) => c.name)
    const big = toolSet('sms_send', 60).map((c) => c.name)
    for (const n of small) expect(big).toContain(n)
  })
})

describe('searchTools', () => {
  it('finds the right tool for a plain capability query', () => {
    const set = toolSet('sms_send', 120)
    expect(searchTools(set, 'send a text message').map((c) => c.name)).toContain('sms_send')
    expect(searchTools(set, 'book a hotel').map((c) => c.name)).toContain('hotel_book')
  })
})
