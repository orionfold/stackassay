/**
 * Build every lab story as a book: EPUB and PDF into .books/ (never the site build: the files are given behind the
 * newsletter form and to licensed Platforms), and the cover and its 3D render into public/books/<slug>/ for the landing
 * pages and emails. Playwright draws the covers and prints the PDF, offline; epubcheck checks each EPUB when it is
 * installed (`brew install epubcheck`), and fails the build on any error or warning.
 *
 *   pnpm --filter @stackassay/hub build:books [slug…] [--no-check]
 *
 * Then `pnpm --filter @stackassay/hub upload:books` puts the files in R2 for the newsletter and fulfilment Workers.
 */
import { BOOKS, bookFile } from '@stackassay/pages/books'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, type Page } from 'playwright'
import { FONTS } from '../card-style'
import { compileAll } from '../stories/compile'
import { REPO } from '../stories/refs'
import { assemble, PUBLIC, type Assembled } from './assemble'
import { COVER, coverHtml, cover3dHtml } from './cover'
import { writeEpub } from './epub'
import { pdfHtml } from './pdf'

export const OUT = join(REPO, '.books')

const args = process.argv.slice(2)
const check = !args.includes('--no-check')
const only = args.filter((a) => !a.startsWith('--'))
mkdirSync(OUT, { recursive: true })

const stories = compileAll()
const browser = await chromium.launch()
const ctx = await browser.newContext({ reducedMotion: 'reduce' })
await ctx.route((url) => url.protocol === 'http:' || url.protocol === 'https:', (r) => r.abort())
const page = await ctx.newPage()
// The 3D cover at twice the pixels, for sharp text on high-density screens.
const ctx2x = await browser.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 2 })
await ctx2x.route((url) => url.protocol === 'http:' || url.protocol === 'https:', (r) => r.abort())
const page2x = await ctx2x.newPage()

async function shot(html: string, width: number, height: number, type: 'jpeg' | 'png', transparent = false, p: Page = page): Promise<Buffer> {
  await p.setViewportSize({ width, height })
  // From a file, so file:// fonts and images load (a blank page may not read them)
  const tmp = join(OUT, `shot-${width}x${height}.html`)
  writeFileSync(tmp, html)
  await p.goto(pathToFileURL(tmp).href, { waitUntil: 'load' })
  await p.evaluate(async () => Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => (i.onload = i.onerror = r))))))
  await p.evaluate(() => document.fonts.ready)
  return p.screenshot(type === 'jpeg' ? { type, quality: 88 } : { type, omitBackground: transparent })
}

/** WebP to JPEG in the browser: a data URL is same-origin, so the canvas stays readable. */
async function webpToJpeg(p: Page, bytes: Buffer): Promise<Buffer> {
  const b64 = await p.evaluate(async (src) => {
    const img = new Image()
    img.src = src
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.naturalWidth
    c.height = img.naturalHeight
    c.getContext('2d')!.drawImage(img, 0, 0)
    return c.toDataURL('image/jpeg', 0.86).split(',')[1]
  }, `data:image/webp;base64,${bytes.toString('base64')}`)
  return Buffer.from(b64, 'base64')
}

async function imageBytes(a: Assembled): Promise<Map<string, Uint8Array>> {
  const out = new Map<string, Uint8Array>()
  await page.setContent('<!doctype html><title>convert</title>')
  for (const src of a.images) {
    const file = join(PUBLIC, src)
    if (!existsSync(file)) throw new Error(`book ${a.book.slug}: missing image ${src} (run stories:figures)`)
    const bytes = readFileSync(file)
    out.set(src, src.endsWith('.webp') ? await webpToJpeg(page, bytes) : bytes)
  }
  return out
}

for (const def of BOOKS.filter((b) => !only.length || only.includes(b.slug))) {
  const story = stories.find((s) => s.meta.slug === def.story)
  if (!story) throw new Error(`book ${def.slug}: no story ${def.story}`)

  const epubBook = assemble(def, story, 'epub')
  const { book } = epubBook
  const coverDir = join(PUBLIC, 'books', def.slug)
  mkdirSync(coverDir, { recursive: true })
  const heroFile = pathToFileURL(join(PUBLIC, story.hero.file)).href
  const cover = await shot(coverHtml(book, heroFile, FONTS), COVER.w, COVER.h, 'jpeg')
  writeFileSync(join(coverDir, 'cover.jpg'), cover)
  const coverFile = pathToFileURL(join(coverDir, 'cover.jpg')).href
  writeFileSync(join(coverDir, 'cover-3d.png'), await shot(cover3dHtml(coverFile, def.slug), 900, 1000, 'png', true, page2x))

  const epub = writeEpub({ ...epubBook, cover, imageBytes: await imageBytes(epubBook), modified: `${book.updated}T00:00:00Z` })
  const epubPath = join(OUT, bookFile(def.slug, 'epub'))
  writeFileSync(epubPath, epub)

  const pdfBook = assemble(def, story, 'pdf')
  await page.setViewportSize({ width: 1200, height: 1600 })
  const htmlPath = join(OUT, `${def.slug}.print.html`)
  writeFileSync(htmlPath, pdfHtml(pdfBook, coverFile, FONTS))
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => (i.onload = i.onerror = r)))))
  })
  await page.emulateMedia({ media: 'print' })
  const pdfPath = join(OUT, bookFile(def.slug, 'pdf'))
  await page.pdf({
    path: pdfPath, format: 'A4', printBackground: true, preferCSSPageSize: true, outline: true, tagged: true,
  })
  await page.emulateMedia({ media: 'screen' })

  const kib = (p: string) => `${Math.round(statSync(p).size / 1024)} KiB`
  console.log(`${def.slug}: ${book.contents.length} chapters, ${book.words} words, epub ${kib(epubPath)}, pdf ${kib(pdfPath)}`)

  if (check) {
    try {
      execFileSync('epubcheck', ['--failonwarnings', '-q', epubPath], { stdio: 'pipe' })
    } catch (e) {
      const err = e as { code?: string; stdout?: Buffer; stderr?: Buffer }
      if (err.code === 'ENOENT') console.warn('epubcheck not installed: skipped (brew install epubcheck)')
      else {
        await browser.close()
        throw new Error(`epubcheck failed for ${def.slug}:\n${err.stdout?.toString() ?? ''}${err.stderr?.toString() ?? ''}`)
      }
    }
  }
}
await browser.close()
