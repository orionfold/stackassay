import { FOOTER_FIELDS, FOOTER_ROLES, FOOTER_TRACKS } from '@stackassay/lab-kit'
import { HELP_COPY, partPrice, stacksFor, WAYS_IN } from '@stackassay/pages'
import { fieldName, IDEA_FIELDS, IDEAS, ROLES, stackOnSale, TRACKS } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'
import { entries, entryHtml, IDEA_SHORT_TITLES, ideaTitle, TITLE_MAX } from './entries'
import cards from './og-cards.json'
import { card, cardName, isPublic, needsCard, pageUrl, SITE_ORIGIN } from './seo'

// The HTML entries on disk, read through Vite (keys like "../tracks/browser-use/index.html").
const onDisk = import.meta.glob<string>(['../index.html', '../404.html', '../*/index.html', '../*/*/index.html', '../*/*/*/index.html', '!../node_modules/**', '!../dist/**'], { query: '?raw', import: 'default', eager: true })

describe('hub pages (static multi-page build)', () => {
  it('gives every idea brief a title a search result shows whole', () => {
    const long = IDEAS.filter((i) => ideaTitle(i).length > TITLE_MAX).map((i) => i.slug)
    expect(long, 'add a shorter title to IDEA_SHORT_TITLES in entries.ts').toEqual([])
    expect(new Set(IDEAS.map(ideaTitle)).size).toBe(IDEAS.length)
    for (const slug of Object.keys(IDEA_SHORT_TITLES)) expect(IDEAS.some((i) => i.slug === slug), slug).toBe(true)
  })
  it('marks a ready part free where its Stack, Platform or the open research covers it, and no other part', () => {
    const prices = { stack: 'free', platform: 'free' }
    expect(partPrice({ status: 'live', path: 'stacks/model-migration/' }, prices)).toBe('free')
    expect(partPrice({ status: 'live', path: 'platform/' }, prices)).toBe('free')
    expect(partPrice({ status: 'live', path: 'signal/' }, prices)).toBe('free')
    expect(partPrice({ status: 'live', path: 'stacks/' }, prices)).toBeUndefined()
    expect(partPrice({ status: 'built', path: 'stacks/agent-simulation/' }, prices)).toBeUndefined()
    expect(partPrice({ status: 'live', path: 'platform/' })).toBeUndefined()
  })
  it('shows beside a brief only Stacks that are released and behind one of its ready parts', () => {
    let offered = 0
    for (const i of IDEAS) {
      const stacks = stacksFor(i)
      offered += stacks.length
      for (const { stack, part } of stacks) {
        expect(stackOnSale(stack), `${i.slug}: ${stack.id}`).toBe(true)
        expect(part.length).toBeGreaterThan(0)
      }
      expect(new Set(stacks.map((x) => x.stack.id)).size).toBe(stacks.length)
    }
    expect(offered).toBeGreaterThan(0)
  })
  it('asks about help building without promising a match', () => {
    expect(HELP_COPY.body).toContain('We cannot promise a match or a date')
    expect(`${HELP_COPY.ask} ${HELP_COPY.body} ${HELP_COPY.sent}`).not.toMatch(/guarantee|will match|we will build|within \d/i)
  })
  it('names both ways in on the home page', () => {
    for (const ways of Object.values(WAYS_IN)) expect(ways.map((w) => w.title)).toEqual(['Start from an outcome', 'Start from the stack'])
  })
  it('lists every track in the site footer, in order', () => {
    expect(FOOTER_TRACKS).toEqual(TRACKS.map((t) => ({ id: t.id, label: t.title })))
  })
  it('lists every field of the published briefs in the site footer, by name', () => {
    expect(FOOTER_FIELDS).toEqual(IDEA_FIELDS.map((id) => ({ id, label: fieldName(id) })).sort((a, b) => a.label.localeCompare(b.label)))
  })
  it('lists every role profile in the site footer, by title', () => {
    expect(FOOTER_ROLES).toEqual(ROLES.map((r) => ({ id: r.role, label: r.title })).sort((a, b) => a.label.localeCompare(b.label)))
  })
  it('has one assay page per track', () => {
    for (const t of TRACKS) expect(entries().some((e) => e.slug === t.id), t.id).toBe(true)
  })
  it('every HTML entry is on disk and current (run gen:pages)', () => {
    for (const e of entries()) expect(onDisk[`../${e.file}`], e.file).toBe(entryHtml(e))
  })
  it('has no stray HTML entry', () => {
    const known = new Set(entries().map((e) => `../${e.file}`))
    expect(Object.keys(onDisk).filter((k) => !known.has(k))).toEqual([])
  })
  it('has no founder-only entries: those pages are the private business OS app (ADR 0024)', () => {
    expect(entries().filter((e) => /\sdata-private[\s>]/.test(entryHtml(e)))).toEqual([])
    expect(entries().map((e) => e.file).filter((f) => /^(strategy|founder-stack)\//.test(f))).toEqual([])
  })
  it('builds no Assay Platform page: Platform lives in the private Stacks monorepo (ADR 0028)', () => {
    expect(entries().filter((e) => /\sdata-platform[\s>]|platform-api/.test(entryHtml(e))).map((e) => e.page)).toEqual([])
    expect(entries().map((e) => e.page)).not.toContain('models')
  })
  it('gives every page its own title and description', () => {
    const titles = entries().map((e) => e.title)
    expect(new Set(titles).size).toBe(titles.length)
    for (const e of entries()) expect(e.description.length, e.file).toBeGreaterThan(40)
  })
})

describe('search and share metadata (ADR 0035)', () => {
  const head = (html: string, re: RegExp) => html.match(re)?.[1]
  it('gives every public page a canonical URL, Open Graph, a Twitter card and JSON-LD', () => {
    for (const e of entries().filter(isPublic)) {
      const html = entryHtml(e)
      expect(head(html, /<link rel="canonical" href="([^"]+)"/), e.file).toBe(pageUrl(e.file))
      expect(head(html, /property="og:url" content="([^"]+)"/), e.file).toBe(pageUrl(e.file))
      for (const p of ['og:title', 'og:description', 'og:image', 'og:type']) expect(html, `${e.file} ${p}`).toContain(`property="${p}"`)
      expect(html, e.file).toContain('name="twitter:card" content="summary_large_image"')
      expect(html, e.file).not.toContain('noindex')
      const ld = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)]
      expect(ld.length, e.file).toBe(1)
      expect(() => JSON.parse(ld[0][1]), e.file).not.toThrow()
      for (const tag of ['rel="canonical"', 'property="og:title"', 'property="og:image"']) expect(html.split(tag).length - 1, `${e.file} ${tag}`).toBe(1)
    }
  })
  it('versions every share card URL, so X and LinkedIn fetch a redrawn card again', () => {
    for (const e of entries().filter(isPublic)) {
      const image = head(entryHtml(e), /property="og:image" content="([^"]+)"/)
      expect(image, e.file).toMatch(new RegExp(`^${SITE_ORIGIN}/.+\\.png\\?v=[0-9a-z]+$`))
    }
    const home = entries().find((e) => e.page === 'home')!
    const before = head(entryHtml(home), /property="og:image" content="([^"]+)"/)
    const after = head(entryHtml({ ...home, description: `${home.description} Changed.` }), /property="og:image" content="([^"]+)"/)
    expect(after).not.toBe(before)
  })
  it('keeps founder-only, Platform and 404 pages out of search', () => {
    for (const e of entries().filter((x) => !isPublic(x))) expect(entryHtml(e), e.file).toContain('<meta name="robots" content="noindex" />')
  })
  it('has a current share card for every public page without its own (run og:cards)', () => {
    const want = Object.fromEntries(entries().filter(needsCard).map((e) => [cardName(e.file), card(e)]))
    expect(cards).toEqual(want)
    const drawn = Object.keys(import.meta.glob('../public/og/*.png')).map((k) => k.slice('../public/og/'.length, -4)).sort()
    expect(drawn).toEqual(Object.keys(want).sort())
  })
  it('keeps titles and descriptions inside what search results show', () => {
    for (const e of entries().filter(isPublic)) {
      // A story's title is its headline and runs long by design; check:seo reports it as a warning.
      if (e.page !== 'story') expect(e.title.length, e.file).toBeLessThanOrEqual(70)
      expect(e.description.length, e.file).toBeGreaterThanOrEqual(50)
      expect(e.description.length, e.file).toBeLessThanOrEqual(200)
    }
  })
})

describe('the label over a person\'s line', () => {
  it('names the work, never a speaker', async () => {
    const { weekAs } = await import('@stackassay/pages')
    expect(weekAs('A payroll accountant')).toBe('A week as a payroll accountant')
    expect(weekAs('A contractor’s office manager')).toBe('A week as a contractor’s office manager')
  })
})
