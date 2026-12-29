import { describe, expect, it } from 'vitest'
import { hubFor, SITE_PATHS, siteUrl, toHub, variantFrom } from './site'

describe('siteUrl', () => {
  it('maps lab dev URLs to site paths in a build, keeping the hash', () => {
    expect(siteUrl('http://localhost:5170/', false)).toBe('/')
    expect(siteUrl('http://localhost:5180/#spec-vs-code', false)).toBe('/labs/explorables/#spec-vs-code')
    expect(siteUrl('http://localhost:5174/#perception', false)).toBe('/labs/browser-use/#perception')
  })
  it('leaves dev URLs alone in dev, and other URLs alone always', () => {
    expect(siteUrl('http://localhost:5180/', true)).toBe('http://localhost:5180/')
    expect(siteUrl('https://example.com/x', false)).toBe('https://example.com/x')
    expect(siteUrl('http://localhost:8787/api', false)).toBe('http://localhost:8787/api')
  })
  it('keeps each dev tab on its own hub when several hubs run side by side', () => {
    expect(toHub('http://localhost:5170/findings/', 'http://localhost:5190')).toBe('http://localhost:5190/findings/')
    expect(toHub('http://localhost:5181/#exp7', 'http://localhost:5190')).toBe('http://localhost:5181/#exp7')
    expect(toHub('http://localhost:5170/', null)).toBe('http://localhost:5170/')
    // a hub on any non-lab port is its own hub
    expect(hubFor({ origin: 'http://localhost:5190', port: '5190' }, '', null)).toBe('http://localhost:5190')
    // a lab takes the hub that linked to it, then remembers it across lab-to-lab clicks
    expect(hubFor({ origin: 'http://localhost:5181', port: '5181' }, 'http://localhost:5190/', null)).toBe('http://localhost:5190')
    expect(hubFor({ origin: 'http://localhost:5181', port: '5181' }, 'http://localhost:5176/', 'http://localhost:5190')).toBe('http://localhost:5190')
    expect(hubFor({ origin: 'http://localhost:5181', port: '5181' }, '', null)).toBeNull()
  })
  it('matches every lab vite.config base', async () => {
    const { readFileSync, readdirSync } = await import('node:fs')
    const labs = new URL('../../../labs/', import.meta.url)
    for (const lab of readdirSync(labs)) {
      const cfg = readFileSync(new URL(`${lab}/vite.config.ts`, labs), 'utf8')
      const port = Number(cfg.match(/port:\s*(\d{4})/)![1])
      expect(cfg, lab).toContain(`'${SITE_PATHS[port]}'`)
    }
  })
})

describe('variantFrom', () => {
  it('defaults to public in dev and has no variant in a build', () => {
    expect(variantFrom({ DEV: true })).toBe('public')
    expect(variantFrom({ DEV: false, VITE_STACKASSAY_VARIANT: 'public' })).toBeNull()
    expect(variantFrom(undefined)).toBeNull()
  })
  it('reads public and platform, and rejects a typo', () => {
    expect(variantFrom({ DEV: true, VITE_STACKASSAY_VARIANT: 'public' })).toBe('public')
    expect(variantFrom({ DEV: true, VITE_STACKASSAY_VARIANT: 'platform' })).toBe('platform')
    expect(() => variantFrom({ DEV: true, VITE_STACKASSAY_VARIANT: 'pubic' })).toThrow(/public or platform/)
    expect(() => variantFrom({ DEV: true, VITE_STACKASSAY_VARIANT: 'strategy' })).toThrow(/public or platform/)
  })
})
