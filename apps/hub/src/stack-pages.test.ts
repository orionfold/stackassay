import { STACKS } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'
import { entries, entryHtml } from './entries'

describe('Stack product pages', () => {
  it('give every Stack its own page under the catalog, and Assay Platform one beside them', () => {
    const files = entries().map((e) => e.file)
    for (const s of STACKS) expect(files, s.id).toContain(`stacks/${s.id}/index.html`)
    expect(files).toContain('platform/index.html')
  })
  it('lead each Stack with a key result drawn only from its measured values, and say what the package includes', () => {
    for (const s of STACKS) {
      expect(s.includes.length, s.id).toBeGreaterThanOrEqual(3)
      expect(s.shot.length, s.id).toBeGreaterThanOrEqual(3)
      const nums = s.keyResult.match(/\d+(?:[.,]\d+)?(?:–\d+)?/g) ?? []
      const measured = s.measured.map((m) => `${m.label} ${m.value}`).join(' ')
      for (const n of nums) expect(measured, `${s.id}: ${n}`).toContain(n)
    }
  })
  it('describe each Stack page as free, open-source software, never with a price above zero', () => {
    for (const s of STACKS) {
      const e = entries().find((x) => x.file === `stacks/${s.id}/index.html`)!
      const ld = JSON.parse(entryHtml(e).match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1]) as { '@graph': Record<string, unknown>[] }
      const product = ld['@graph'].find((n) => n['@type'] === 'SoftwareApplication') as { name: string; license: string; isAccessibleForFree: boolean; offers: { price: string; priceCurrency: string } }
      expect(product.name, s.id).toBe(`${s.name} Stack`)
      expect(product.license, s.id).toMatch(/apache\.org\/licenses\/LICENSE-2\.0/)
      expect(product.isAccessibleForFree, s.id).toBe(true)
      expect(product.offers, s.id).toMatchObject({ price: '0', priceCurrency: 'USD' })
    }
  })
  it('sell nothing: no page for checkout, a proposal, terms of sale or refunds, and the old pricing address says free and open source', () => {
    const all = entries()
    for (const gone of ['checkout', 'proposal', 'terms', 'refunds']) expect(all.some((e) => e.file === `${gone}/index.html`), gone).toBe(false)
    const open = all.find((e) => e.file === 'pricing/index.html')!
    expect(open.title).toBe('Free and open source | Stack Assay')
    for (const e of all.filter((x) => !['idea', 'role', 'story', 'stories', 'signal'].includes(x.page))) expect(`${e.title} ${e.description}`, e.file).not.toMatch(/\$\d|refund|checkout|licence key|\bBuy\b/i)
  })
})
