/**
 * Turn a compiled lab story into a book: front matter, one chapter per part, the sources, then appendices the web page
 * does not carry (each Stack's spec and each track's full research, from the Markdown twins). The EPUB writer and the
 * PDF printer both read the result, so the two formats always hold the same text.
 *
 * Links back to stackassay.com carry UTMs (source `book`, campaign `book-<slug>`, content the format).
 */
import { BOOKS, bookPath, inSentence, titleCase, type Book, type BookChapter, type BookDef, type BookFormat } from '@stackassay/pages/books'
import { STACKS, TRACKS } from '@stackassay/tracks'
import MarkdownIt from 'markdown-it'
import { join } from 'node:path'
import { stackMarkdown, trackMarkdown } from '../data/build'
import { AUTHOR, LICENCE, plainNums, SITE_ORIGIN, slugify, storyUrl, type Compiled } from '../stories/compile'
import { REPO } from '../stories/refs'
import { attr, find, first, fragment, hasClass, isEl, remove, serialize, setAttr, textOf, walk, type El, type Parent } from './dom'

export const PUBLIC = join(REPO, 'apps/hub/public')

export interface Chapter extends BookChapter {
  /** File name inside the EPUB (`ch03.xhtml`); the PDF uses it as the section id. */
  file: string
  /** XHTML body content. */
  body: string
  /** Sub-headings for the navigation: id and text. */
  sections: { id: string; title: string }[]
}

export interface Assembled {
  book: Book
  chapters: Chapter[]
  /** Images used, by public path (`/stories/figures/x.png`); the writers map them to files. */
  images: string[]
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function utmLink(href: string, slug: string, format: BookFormat): string {
  const url = new URL(href)
  url.searchParams.set('utm_source', 'book')
  url.searchParams.set('utm_medium', 'referral')
  url.searchParams.set('utm_campaign', `book-${slug}`)
  url.searchParams.set('utm_content', format)
  return url.toString()
}

const LETTERS = 'ABCDEFGHIJ'

/** Book metadata from its story; the landing pages, Platform and the writers all read this. */
export function bookOf(def: BookDef, s: Compiled, chapters: BookChapter[]): Book {
  const figures = (s.html.match(/class="story-figure/g) ?? []).length
  const tables = (s.html.match(/class="story-table"/g) ?? []).length
  return {
    ...def,
    subtitle: s.meta.title,
    description: s.description,
    abstract: s.abstract.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'),
    keyFindings: s.keyFindings.map((k) => k.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*_`]/g, '')),
    date: s.meta.date,
    updated: s.meta.updated,
    version: s.meta.version,
    contents: chapters,
    words: 0,
    figures,
    tables,
    cover: `${bookPath(def.slug)}cover.jpg`,
    cover3d: `${bookPath(def.slug)}cover-3d.png`,
  }
}

/** The appendices: each Stack the story presents, then each track it draws on. */
function appendixSources(s: Compiled): { title: string; md: string }[] {
  const out: { title: string; md: string }[] = []
  for (const id of s.meta.stacks) {
    const st = STACKS.find((x) => x.id === id)!
    out.push({ title: `The ${inSentence(st.name)} Stack`, md: stackMarkdown(st) })
  }
  for (const id of s.meta.tracks) {
    const t = TRACKS.find((x) => x.id === id)!
    out.push({ title: `The ${inSentence(t.title)} track`, md: trackMarkdown(t) })
  }
  return out.map((a, i) => ({ ...a, title: `Appendix ${LETTERS[i]}. ${a.title}` }))
}

export function assemble(def: BookDef, s: Compiled, format: BookFormat): Assembled {
  // A book has no page script, so a number is plain text in it: the page's spans that open a number to its record come out.
  const root = fragment(plainNums(s.html))
  const article = first(root, (e) => e.tagName === 'article')!
  // The web page's chrome: download pills, the contents list (the reader's navigation replaces it), the meta list.
  for (const e of find(article, (e) => hasClass(e, 'downloads') || hasClass(e, 'story-book') || hasClass(e, 'story-offer') || hasClass(e, 'story-toc') || hasClass(e, 'story-meta'))) remove(e)

  const images = new Set<string>()
  const chapters: Chapter[] = []
  const add = (title: string, nodes: Parent | El[], appendix = false) => {
    const holder = Array.isArray(nodes) ? { nodeName: '#document-fragment', childNodes: nodes } as unknown as Parent : nodes
    chapters.push({ title, appendix, file: `ch${String(chapters.length + 1).padStart(2, '0')}.xhtml`, body: serialize(holder), sections: [] })
  }

  // Front matter: the story's header, hero, abstract and key findings, and what this edition is.
  const head = first(article, (e) => hasClass(e, 'story-head'))!
  const hero = first(article, (e) => hasClass(e, 'story-hero'))
  const abs = first(article, (e) => hasClass(e, 'abstract'))!
  const kf = first(article, (e) => hasClass(e, 'key-findings'))!
  const edition = fragment(
    `<section class="edition"><p>By ${AUTHOR}. Version ${s.meta.version}, published ${s.meta.date}${s.meta.updated !== s.meta.date ? `, updated ${s.meta.updated}` : ''}.</p>` +
      `<p>This book is the lab story <a href="${storyUrl(s.meta.slug)}">${esc(s.meta.title)}</a> with its figures and tables, and as appendices the full spec of the Stack and the research of the track${s.meta.tracks.length > 1 ? 's' : ''} behind it. Every number is filled in from the recorded data when the book is built.</p>` +
      `<p>Text under <a href="${LICENCE.url}">${LICENCE.name}</a>. Quote and reuse it with a link to ${SITE_ORIGIN.replace('https://', '')}.</p></section>`,
  )
  add(titleCase(def.title), [head, ...(hero ? [hero] : []), ...(edition.childNodes as El[]), abs, kf])

  // The story: one chapter per part (`<h2>` in the body), or one chapter when it has no parts.
  const body = first(article, (e) => hasClass(e, 'story-body'))!
  let current: El[] = []
  let title = 'The story'
  const flush = () => {
    if (current.length) add(title, current)
    current = []
  }
  for (const n of body.childNodes as El[]) {
    if (isEl(n) && n.tagName === 'h2') {
      flush()
      title = textOf(n).trim()
    }
    current.push(n)
  }
  flush()

  // Sources: the references, where the numbers come from, how to cite.
  const tail = (article.childNodes as El[]).filter((n) => isEl(n) && n.tagName === 'section' && !hasClass(n, 'abstract') && !hasClass(n, 'key-findings'))
  add('Sources', tail)

  // Appendices, from the Markdown twins.
  const md = new MarkdownIt({ html: false, linkify: false })
  for (const a of appendixSources(s)) {
    const frag = fragment(md.render(a.md))
    const h1 = first(frag, (e) => e.tagName === 'h1')
    if (h1) h1.childNodes = fragment(esc(a.title)).childNodes
    add(a.title, frag, true)
  }

  // One pass over every chapter: ids on headings, local links across chapters, absolute and tagged site links,
  // images collected and made relative.
  const docs = chapters.map((c) => ({ c, root: fragment(c.body) }))
  // What folds on the web page (a Stack's earlier releases) is printed open in a book: the summary goes, the rest stays.
  for (const { root } of docs)
    for (const d of find(root, (e) => e.tagName === 'details')) {
      const parent = d.parentNode as Parent
      const kids = (d.childNodes as El[]).filter((k) => !(isEl(k) && k.tagName === 'summary'))
      for (const k of kids) k.parentNode = parent
      parent.childNodes.splice(parent.childNodes.indexOf(d), 1, ...kids)
    }
  const where = new Map<string, string>()
  for (const { c, root } of docs) {
    const seen = new Set<string>()
    for (const e of walk(root)) {
      if (/^h[1-4]$/.test(e.tagName) && !attr(e, 'id')) {
        let id = slugify(textOf(e)) || 'section'
        while (seen.has(id) || where.has(id)) id += '-x'
        setAttr(e, 'id', id)
      }
      const id = attr(e, 'id')
      if (id) {
        seen.add(id)
        if (!where.has(id)) where.set(id, c.file)
      }
    }
  }
  for (const { c, root } of docs) {
    for (const e of walk(root)) {
      for (const drop of ['loading', 'decoding', 'tabindex']) setAttr(e, drop, null)
      if (e.tagName === 'figure') {
        // XHTML allows figcaption only as a figure's first or last child; the web figure has a source line after it.
        const kids = e.childNodes.filter(isEl)
        const cap = kids.find((k) => k.tagName === 'figcaption')
        const i = cap ? kids.indexOf(cap) : -1
        if (cap && i > 0 && i < kids.length - 1) {
          for (const k of kids.slice(i + 1).filter((k) => k.tagName === 'p')) {
            remove(k)
            k.tagName = k.nodeName = 'span'
            cap.childNodes.push(...fragment('<br>').childNodes, k)
            k.parentNode = cap
          }
        }
      }
      if (e.tagName === 'a') {
        const href = attr(e, 'href') ?? ''
        if (href.startsWith('#')) {
          const file = where.get(href.slice(1))
          setAttr(e, 'href', file && file !== c.file ? `${file}${href}` : href)
        } else if (href.startsWith('/')) setAttr(e, 'href', utmLink(SITE_ORIGIN + href, def.slug, format))
        else if (href.startsWith(SITE_ORIGIN)) setAttr(e, 'href', utmLink(href, def.slug, format))
        setAttr(e, 'target', null)
        setAttr(e, 'rel', null)
      }
      if (e.tagName === 'img') {
        const src = attr(e, 'src') ?? ''
        if (src.startsWith('/')) {
          images.add(src)
          setAttr(e, 'src', imageName(src))
        }
        if (!attr(e, 'alt')) setAttr(e, 'alt', '')
      }
      if ((e.tagName === 'h2' || e.tagName === 'h3') && attr(e, 'id')) {
        // The navigation lists a story part's sections (h3) and an appendix's sections (h2).
        const level = c.appendix ? 'h2' : 'h3'
        if (e.tagName === level) c.sections.push({ id: attr(e, 'id')!, title: textOf(e).trim() })
      }
    }
    c.body = serialize(root)
  }
  const book = bookOf(def, s, chapters.map(({ title, appendix }) => ({ title, appendix })))
  book.words = chapters.reduce((n, c) => n + c.body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length, 0)
  return { book, chapters, images: [...images] }
}

/** The file name an image has inside a book: WebP screenshots become JPEG (Kindle and older readers lack WebP). */
export const imageName = (src: string) => `images/${src.split('/').pop()!.replace(/\.webp$/, '.jpg')}`

export const defOf = (slug: string) => {
  const d = BOOKS.find((b) => b.slug === slug)
  if (!d) throw new Error(`no book ${slug}`)
  return d
}

/** books.gen.json: every book's metadata, for the landing pages and Platform. */
export function booksGen(stories: Compiled[]): Book[] {
  return BOOKS.map((def) => {
    const s = stories.find((x) => x.meta.slug === def.story)
    if (!s) throw new Error(`book ${def.slug}: no story ${def.story}`)
    return assemble(def, s, 'epub').book
  })
}
