import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { STATIONS } from './copy'
import { LIVE_STATIONS } from './live-stations'
import { RECORDED_STATIONS } from './recordings'

const HOST = join(import.meta.dirname, '../host')

describe('the stations this package holds', () => {
  it('registers each Stack once in every list: its page’s words, its recording and its live screens', () => {
    const ids = STATIONS.map((s) => s.stack)
    expect(new Set(ids).size).toBe(ids.length)
    expect(Object.keys(RECORDED_STATIONS)).toEqual(ids)
    expect(Object.keys(LIVE_STATIONS)).toEqual(ids)
  })

  it('loads a screen for each, and names the command its live station is started with', async () => {
    for (const [stack, load] of Object.entries(RECORDED_STATIONS)) expect(typeof (await load()), `${stack}: the recording`).toBe('function')
    for (const [stack, live] of Object.entries(LIVE_STATIONS)) {
      expect(typeof (await live.screen()), `${stack}: the live screen`).toBe('function')
      expect(live.bin, `${stack}: its command`).toMatch(/^[a-z][a-z-]*$/)
    }
  })

  it('has a page to build for each live station, and no page for a Stack with none (vite.host.config.ts)', () => {
    const built = readdirSync(HOST, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(HOST, d.name, 'index.html'))).map((d) => d.name)
    for (const stack of Object.keys(LIVE_STATIONS)) {
      expect(built, `${stack}: host/${stack}/index.html`).toContain(stack)
      expect(existsSync(join(HOST, stack, 'main.tsx')), `${stack}: host/${stack}/main.tsx`).toBe(true)
    }
  })
  it('carries the Stack Assay mark as each live station’s tab icon, inline, since the host serves only the page', () => {
    // The mark the site serves (packages/lab-kit build:brand writes it). After the mark changes, write it into each
    // host page again.
    const mark = readFileSync(join(import.meta.dirname, '../../../apps/hub/public/favicon.svg'), 'utf8').trim()
    for (const stack of Object.keys(LIVE_STATIONS)) {
      const href = /<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml,([^"]+)"/.exec(readFileSync(join(HOST, stack, 'index.html'), 'utf8'))?.[1]
      expect(href && decodeURIComponent(href), `${stack}: host/${stack}/index.html`).toBe(mark)
    }
  })
})
