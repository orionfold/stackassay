import { BOOKS, BOOKS_GEN, bookName, titleCase } from '@stackassay/pages/books'
import { unzipSync, strFromU8 } from 'fflate'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { compileAll } from '../stories/compile'
import { REPO } from '../stories/refs'
import { assemble, booksGen, utmLink } from './assemble'
import { fragment, serialize } from './dom'
import { bookUuid, writeEpub } from './epub'

const stories = compileAll()

describe('lab books', () => {
  it('has a book for every Track to Stack story and the Platform story, and books.gen.json is current (run gen:pages)', () => {
    for (const s of stories) expect(BOOKS.some((b) => b.story === s.meta.slug), `${s.meta.slug} has a book`).toBe(true)
    const gen = JSON.parse(readFileSync(join(REPO, 'packages/pages/src/books.gen.json'), 'utf8'))
    expect(gen).toEqual(JSON.parse(JSON.stringify(booksGen(stories))))
    expect(BOOKS_GEN.map((b) => b.slug)).toEqual(BOOKS.map((b) => b.slug))
  })

  it('serialises HTML as XHTML', () => {
    expect(serialize(fragment('<p>a &amp; b<br><img src="x.png" alt=""></p>'))).toBe('<p>a &amp; b<br/><img src="x.png" alt=""/></p>')
    expect(serialize(fragment('<p>\u0007bell</p>'))).toBe('<p>bell</p>')
  })

  it('sets book titles in title case', () => {
    expect(bookName('Agent harnesses')).toBe('The Agent Harnesses Lab Book')
    expect(bookName('Assay Platform')).toBe('The Assay Platform Lab Book')
    expect(titleCase('Agent harnesses')).toBe('Agent Harnesses')
    expect(titleCase('Assay Platform')).toBe('Assay Platform')
    expect(titleCase('state of the art')).toBe('State of the Art')
  })

  it('tags links back to the site', () => {
    expect(utmLink('https://stackassay.com/tracks/x/', 'agent-harnesses', 'epub')).toBe('https://stackassay.com/tracks/x/?utm_source=book&utm_medium=referral&utm_campaign=book-agent-harnesses&utm_content=epub')
  })

  for (const def of BOOKS) {
    it(`assembles ${def.slug}: chapters, appendices, local links, no web chrome`, () => {
      const s = stories.find((x) => x.meta.slug === def.story)!
      const a = assemble(def, s, 'epub')
      const all = a.chapters.map((c) => c.body).join('')
      expect(a.chapters[0].title).toBe(titleCase(def.title))
      expect(a.chapters.some((c) => c.title === 'Sources')).toBe(true)
      expect(a.chapters.filter((c) => c.appendix).length).toBe(s.meta.stacks.length + s.meta.tracks.length)
      expect(all).not.toMatch(/class="(downloads|story-book|story-offer|story-toc|lk-pill)"/)
      expect(all).not.toMatch(/<svg/)
      expect(all).not.toMatch(/href="\/[^/]/)
      // A link to another chapter's anchor names that chapter's file, and the anchor exists there
      for (const m of all.matchAll(/href="(ch\d+\.xhtml)#([^"]+)"/g)) expect(a.chapters.find((c) => c.file === m[1])!.body, `${m[1]}#${m[2]}`).toContain(`id="${m[2]}"`)
      // XHTML: a figcaption is the first or last child of its figure
      for (const fig of all.matchAll(/<figure[^>]*>([\s\S]*?)<\/figure>/g)) {
        const inner = fig[1]
        if (inner.includes('<figcaption')) expect(inner.startsWith('<figcaption') || inner.endsWith('</figcaption>'), inner.slice(0, 120)).toBe(true)
      }
      for (const src of a.images) expect(src).toMatch(/^\/(stories|platform|stations)\//)
    })
  }

  // Release notes start at the open-source release (2026-12-28), so a Stack has one release
  // to show until its next one. The fold is checked once there is an earlier release to fold.
  it('folds a Stack’s earlier releases on the web page and prints them all in its book', () => {
    const s = stories.find((x) => x.meta.slug === 'model-migration-to-stack')!
    const def = BOOKS.find((b) => b.story === 'model-migration-to-stack')!
    const all = assemble(def, s, 'epub').chapters.map((c) => c.body).join('')
    expect(all).not.toContain('<details')
    expect(all).not.toContain('Earlier releases')
    expect(all).toContain('0.5.0')
    const shown = (all.match(/class="when"/g) ?? []).length
    expect(shown).toBeGreaterThan(0)
    if (shown > 1) expect(s.html).toMatch(/<details class="earlier"><summary>Earlier releases \(\d+\)<\/summary>/)
    else expect(s.html).not.toContain('<details class="earlier">')
  })

  it('writes an EPUB with mimetype first and stored, and a stable identifier', () => {
    const def = BOOKS[0]
    const a = assemble(def, stories.find((x) => x.meta.slug === def.story)!, 'epub')
    const pixel = new Uint8Array([0xff, 0xd8, 0xff, 0xd9])
    const zip = writeEpub({ ...a, cover: pixel, imageBytes: new Map(a.images.map((i) => [i, pixel])), modified: '2026-11-26T00:00:00Z' })
    // Local file header: name at offset 30, compression method at offset 8 (0 = stored)
    expect(strFromU8(zip.subarray(30, 38))).toBe('mimetype')
    expect(zip[8]).toBe(0)
    expect(strFromU8(zip.subarray(38, 58))).toBe('application/epub+zip')
    const files = unzipSync(zip)
    const opf = strFromU8(files['OEBPS/content.opf'])
    expect(opf).toContain(`urn:uuid:${bookUuid(def.slug)}`)
    expect(opf).toContain('properties="cover-image"')
    expect(strFromU8(files['OEBPS/nav.xhtml'])).toContain('epub:type="toc"')
    expect(bookUuid(def.slug)).toBe(bookUuid(def.slug))
    expect(bookUuid(def.slug)).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })
})
