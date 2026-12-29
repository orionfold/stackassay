import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const hub = new URL('../', import.meta.url).pathname
/** The one outside address a path may go to: the founder's own site. */
const OUTSIDE = 'https://manavsehgal.com/'
const all = readFileSync(`${hub}public/_redirects`, 'utf8')
  .split('\n')
  .filter((l) => l.trim() && !l.startsWith('#'))
  .map((l) => l.trim().split(/\s+/))
const rules = all.filter((r) => r[1] !== OUTSIDE)

describe('site redirects (Cloudflare Pages _redirects)', () => {
  it('sends only the old profile address off the site', () => {
    expect(all.filter((r) => r[1] === OUTSIDE).map((r) => r[0])).toEqual(['/manav-sehgal', '/manav-sehgal/*'])
    for (const r of all.filter((r) => r[1] === OUTSIDE)) expect(r[2]).toBe('301')
  })

  it('has well-formed rules: from, to, 301 or 302', () => {
    expect(rules.length).toBeGreaterThan(0)
    for (const [from, to, code, ...rest] of rules) {
      expect(from.startsWith('/'), from).toBe(true)
      expect(to.startsWith('/'), to).toBe(true)
      expect(['301', '302'], from).toContain(code)
      expect(rest, from).toEqual([])
    }
  })

  it('sends every path to a page that exists, never to itself or to another redirect', () => {
    const froms = new Set(rules.map((r) => r[0]))
    for (const [from, to] of rules) {
      expect(existsSync(`${hub}${to.replace(/^\//, '')}index.html`), `${from} -> ${to}`).toBe(true)
      expect(froms.has(to), `${to} is itself redirected`).toBe(false)
      expect(existsSync(`${hub}${from.replace(/^\//, '').replace(/\/?$/, '/')}index.html`), `${from} is a real page`).toBe(false)
    }
  })
})
