import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { IDEA_CAST, IDEAS, TRACKS } from '@stackassay/tracks'
import { prerenderHtml } from './prerender'

const entry = (page: string, slug?: string) => `<body><div id="root" data-page="${page}"${slug ? ` data-slug="${slug}"` : ''}></div></body>`

describe('prerender: pages a crawler reads without the script', () => {
  it('writes each track page with its heading into the built HTML', () => {
    for (const t of TRACKS) {
      const html = prerenderHtml(entry('track', t.id))
      expect(html, t.id).toContain('<h1')
      expect(html.length, t.id).toBeGreaterThan(5000)
    }
  }, 30_000) // eleven whole pages; the default limit was met only on a quiet machine

  it('links every track from the home page and the tracks index', () => {
    for (const page of ['home', 'tracks']) {
      const html = prerenderHtml(entry(page))
      for (const t of TRACKS) expect(html, `${page} links ${t.id}`).toContain(`/tracks/${t.id}/"`)
    }
  })

  it('writes the ideas into the home page, the Ideas page and each brief, so they read without the script', () => {
    const home = prerenderHtml(entry('home'))
    expect(home).toContain('Test AI on real work before you trust it')
    // The home page opens on the first field with a person, and lists that field's briefs in the list's order.
    expect(home).toContain(`/ideas/${IDEAS.find((i) => i.fields.includes(IDEA_CAST[0].field))!.slug}/"`)
    expect(prerenderHtml(entry('ideas'))).toContain(IDEAS[0].name)
    const brief = prerenderHtml(entry('idea', IDEAS[0].slug))
    expect(brief).toContain('<h1')
    expect(brief).toContain(IDEAS[0].buyer.replace(/&/g, '&amp;'))
  })

  it('lists the stories on the home page without a DOM parser', () => {
    const html = prerenderHtml(entry('home'))
    const links = new Set(html.match(/\/stories\/[a-z0-9-]+\//g))
    expect(links.size).toBeGreaterThanOrEqual(2)
    expect(html).toMatch(/<img[^>]+src="[^"]+\.(webp|png|svg)"/)
  })

  it('writes the whole page around a story, keeps its article where the script reads it back, and does it once', () => {
    const article = '<article class="story" lang="en"><header class="story-head"><h1>A &amp; B</h1></header><div class="story-body"><h2 id="part-one">Part one</h2><p>Text.</p><h2 id="part-two">Part two</h2><p>Text.</p><h2 id="part-three">Part three</h2><p>Text.</p></div></article>'
    const page = `<body>\n<div id="root" data-page="story" data-slug="x">${article}</div>\n<script type="module" src="/m.js"></script>\n</body>`
    const html = prerenderHtml(page)
    expect(html).toContain(`<div class="story-root">${article}</div>`)
    expect(html).toContain('<header')
    expect(html).toContain('aria-label="On this page"')
    expect(html.endsWith('</div>\n<script type="module" src="/m.js"></script>\n</body>')).toBe(true)
    expect(prerenderHtml(html)).toBe(html)
    const list = prerenderHtml('<body><div id="root" data-page="stories"><div class="story-index"><h1>Lab stories</h1></div></div></body>')
    expect(list).toContain('<div class="story-root"><div class="story-index">')
  })

  it('leaves pages that read the visitor\'s link empty', () => {
    for (const page of ['account', 'email', 'notfound']) expect(prerenderHtml(entry(page))).toBe(entry(page))
  })
})

describe('what every page loads', () => {
  it('never puts the stories’ full text in the shared script', () => {
    for (const f of ['home-data.ts', 'site-menu-art.tsx', 'pages.tsx', 'main.tsx']) expect(readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), f).not.toMatch(/stories\.gen\.json/)
    const lite = JSON.parse(readFileSync(new URL('../src/stories/stories-lite.gen.json', import.meta.url), 'utf8')) as { stories: object[] }
    for (const s of lite.stories) expect(Object.keys(s).sort()).toEqual(['slug', 'title'])
  })
})
