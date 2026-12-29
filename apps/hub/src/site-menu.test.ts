import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SitePhoneMenu, siteMenus } from '@stackassay/lab-kit'
import { STATIONS } from '@stackassay/station'
import { SIGNALS, stackOnSale, STACKS, TRACKS } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'
import { entries } from './entries'
import { bookStories } from '@stackassay/pages'
import { hubMenuStories } from './site-menu-art'

/** The top menus (lab-kit site-menu.tsx, tracks site-menu.ts): every link is a page the site builds. */
describe('site menus', () => {
  const menus = siteMenus()
  const files = new Set(entries().map((e) => e.file))
  const page = (href: string) => {
    const path = new URL(href, 'http://localhost:5170/').pathname.replace(/^\//, '')
    return path.endsWith('/') || path === '' ? `${path}index.html` : path
  }

  it('is the five menus in the order that says what the lab does, then Ideas', () => {
    expect(menus.map((m) => m.label)).toEqual(['Signal', 'Tracks', 'Stacks', 'Platform', 'Stories', 'Ideas'])
  })

  // A launch's entry points (founder, 2026-12-01): a new track, Stack, read or story must be in the menu, not only on its own page.
  it('lists every track, every Stack on sale or in prototype, the latest read and the latest story', () => {
    const hrefs = (id: string) => menus.find((m) => m.id === id)!.groups.flatMap((g) => g.items.map((i) => i.href))
    for (const t of TRACKS) expect(hrefs('tracks').some((h) => h.includes(`tracks/${t.id}/`)), `track ${t.id}`).toBe(true)
    for (const s of STACKS.filter((x) => x.status === 'prototype' || stackOnSale(x))) expect(hrefs('stacks').some((h) => h.includes(`stacks/${s.id}/`)), `Stack ${s.id}`).toBe(true)
    const read = [...SIGNALS].sort((a, b) => b.date.localeCompare(a.date))[0]
    expect(hrefs('signal').some((h) => h.includes(`signal/${read.id}/`)), `read ${read.id}`).toBe(true)
    // A Stack with a station says so in its data, and the menu and its page link to it.
    expect(STACKS.filter((s) => s.station).map((s) => s.id)).toEqual(STATIONS.map((s) => s.stack))
    for (const s of STACKS.filter((x) => x.station && stackOnSale(x))) expect(hrefs('stacks').some((h) => h.includes(`stacks/${s.id}/station/`)), `station ${s.id}`).toBe(true)
    // One entry for each Stack on sale with a station, however many there are, and none for any other.
    expect(hrefs('stacks').filter((h) => /stacks\/[a-z-]+\/station\/$/.test(h))).toEqual(STACKS.filter((x) => x.station && stackOnSale(x)).map((x) => expect.stringContaining(`stacks/${x.id}/station/`)))
    const story = bookStories()[0]
    expect(hrefs('stories').some((h) => h.includes(`stories/${story.slug}/`)), `story ${story.slug}`).toBe(true)
  })

  it('links only to pages the site builds', () => {
    for (const m of menus) {
      const hrefs = [m.href, m.card.href, ...m.groups.flatMap((g) => [...g.items.flatMap((i) => [i.href, ...(i.card ? [i.card.href] : [])]), ...(g.all ? [g.all.href] : [])])]
      for (const h of hrefs) {
        if (h.startsWith('#') || h.endsWith('.xml')) continue
        expect(h, `${m.label}: ${h}`).not.toMatch(/undefined|null/)
        expect(files.has(page(h)), `${m.label}: ${h}`).toBe(true)
      }
    }
  })

  it('keeps a group to five items, the tracks apart', () => {
    for (const m of menus) for (const g of m.groups) if (g.title !== 'The tracks') expect(g.items.length, `${m.label}, ${g.title}`).toBeLessThanOrEqual(5)
  })

  it('has no Pricing menu, no price and nothing to buy', () => {
    expect(menus.some((m) => m.id === 'pricing')).toBe(false)
    const words = JSON.stringify(menus)
    expect(words).not.toMatch(/\$\d|refund|checkout|a year|a month|"buy"|\bBuy\b/)
  })

  it('leads Platform with running every Stack together', () => {
    const platform = menus.find((m) => m.id === 'platform')!
    expect(platform.card.title).toBe('Run every Stack, together')
    // No count: Platform includes every Stack.
    expect(platform.card.line).toContain('Every Stack in one install')
    expect(platform.card.line).not.toMatch(/All \d+ Stacks/)
  })

  it('lists every story, each with its book on the card', () => {
    const stories = menus.find((m) => m.id === 'stories')!
    expect(stories.groups[0].items.length).toBeGreaterThan(0)
    for (const i of stories.groups[0].items) expect(i.card?.href).toMatch(/\/books\//)
  })

  it('gives the labs the same stories: every story the hub lists has a book', () => {
    // The labs register the menus with the stories that have a book (site-menus.tsx); the hub lists every story.
    expect(bookStories()).toEqual(hubMenuStories)
  })

  it('puts every menu link in the phone Menu, Findings and Inform included', () => {
    const html = renderToStaticMarkup(createElement(SitePhoneMenu, { menus, current: 'findings' }))
    expect(html).toContain('aria-controls="site-phone-menu"')
    for (const m of menus) for (const g of m.groups) for (const i of g.items) expect(html, `${m.label}: ${i.label}`).toContain(`>${i.label.replace(/&/g, '&amp;')}<`)
    expect(html).toMatch(/href="[^"]*findings\/"/)
    expect(html).toMatch(/href="[^"]*inform-my-stack\/"/)
    // The section this page belongs to (Findings sits under Tracks) starts open; the rest are closed.
    expect(html).toMatch(/aria-expanded="true" aria-controls="site-phone-menu-tracks"/)
    expect(html).toMatch(/aria-expanded="false" aria-controls="site-phone-menu-signal"/)
  })

  it('registers the whole menus in every lab', () => {
    const mains = import.meta.glob<string>('../../../labs/*-lab/src/main.tsx', { query: '?raw', import: 'default', eager: true })
    expect(Object.keys(mains).length).toBeGreaterThanOrEqual(10)
    for (const [file, text] of Object.entries(mains)) expect(text, file).toContain("import '@stackassay/hub/site-menus'")
  })
})
