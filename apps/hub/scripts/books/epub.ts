/**
 * Write an EPUB 3 by hand (the model Orionfold Flow uses): `mimetype` first and stored, container.xml, the package
 * document with a stable `urn:uuid`, a nav document with contents and landmarks, a cover page, one XHTML file per
 * chapter and a stylesheet in relative units with no fonts, colours or backgrounds, so the reader's typeface and night
 * mode apply. Reflowable, no SVG and no WebP, so the one file reads in Apple Books, Kobo and Kindle (Send to Kindle
 * takes EPUB). Checked with epubcheck by build.ts.
 */
import { createHash } from 'node:crypto'
import { zipSync, type Zippable } from 'fflate'
import { AUTHOR, LICENCE, SITE_ORIGIN } from '../stories/compile'
import type { Assembled } from './assemble'
import { titleCase } from '@stackassay/pages/books'
import { imageName } from './assemble'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const enc = (s: string) => new TextEncoder().encode(s)

/** A UUID derived from the book's slug: the same book keeps one identifier across editions, so readers update it. */
export function bookUuid(slug: string): string {
  const h = createHash('sha256').update(`stackassay-book:${slug}`).digest('hex')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`
}

export const EPUB_CSS = `body { margin: 0 5%; line-height: 1.5; }
h1 { font-size: 1.6em; line-height: 1.2; margin: 1.5em 0 0.6em; page-break-after: avoid; break-after: avoid; }
h2 { font-size: 1.3em; line-height: 1.25; margin: 1.4em 0 0.5em; page-break-after: avoid; break-after: avoid; }
h3 { font-size: 1.1em; margin: 1.2em 0 0.4em; page-break-after: avoid; break-after: avoid; }
h4 { font-size: 1em; margin: 1em 0 0.3em; }
p, li { margin: 0 0 0.7em; }
.subtitle { font-size: 1.1em; margin-bottom: 1.2em; }
figure { margin: 1.2em 0; page-break-inside: avoid; break-inside: avoid; }
figure img { max-width: 100%; height: auto; }
figcaption { font-size: 0.9em; margin: 0.4em 0; }
.label { font-weight: bold; }
.story-hero img { max-width: 100%; height: auto; }
table { border-collapse: collapse; width: 100%; font-size: 0.85em; margin: 0.4em 0; }
th, td { border: 1px solid; padding: 0.25em 0.4em; text-align: left; vertical-align: top; }
td.num, th.num { text-align: right; }
.source, .note, .when { font-size: 0.85em; }
blockquote { margin: 1em 1.5em; }
blockquote footer { font-size: 0.9em; margin-top: 0.3em; }
.story-box, .story-experiment { border: 1px solid; padding: 0.5em 0.8em; margin: 1em 0; }
.story-experiment .title { font-weight: bold; }
pre { white-space: pre-wrap; font-size: 0.8em; }
code { font-family: monospace; font-size: 0.9em; }
.edition { font-size: 0.95em; margin: 1em 0 1.5em; }
.cover { margin: 0; padding: 0; text-align: center; }
.cover img { max-width: 100%; max-height: 100%; }
`

const doc = (title: string, body: string, bodyType?: string) => `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en" xml:lang="en">
<head><meta charset="utf-8"/><title>${esc(title)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head>
<body${bodyType ? ` epub:type="${bodyType}"` : ''}>${body}</body>
</html>
`

export interface EpubInput extends Assembled {
  /** The cover as a JPEG. */
  cover: Uint8Array
  /** Image bytes by public path (PNG or JPEG; WebP already converted). */
  imageBytes: Map<string, Uint8Array>
  /** dcterms:modified, e.g. 2026-11-26T00:00:00Z. Fixed per edition so a rebuild is byte-identical. */
  modified: string
}

const mediaType = (name: string) => (name.endsWith('.png') ? 'image/png' : name.endsWith('.jpg') || name.endsWith('.jpeg') ? 'image/jpeg' : 'application/octet-stream')

export function writeEpub(input: EpubInput): Uint8Array {
  const { book, chapters } = input
  const title = `${titleCase(book.title)}: ${book.subtitle}`
  const nav =
    `<nav epub:type="toc" id="toc" role="doc-toc"><h1>Contents</h1><ol>` +
    chapters
      .map((c) => `<li><a href="${c.file}">${esc(c.title)}</a>${c.sections.length ? `<ol>${c.sections.map((s) => `<li><a href="${c.file}#${s.id}">${esc(s.title)}</a></li>`).join('')}</ol>` : ''}</li>`)
      .join('') +
    `</ol></nav>` +
    `<nav epub:type="landmarks" id="landmarks" hidden="hidden"><ol><li><a epub:type="cover" href="cover.xhtml">Cover</a></li><li><a epub:type="toc" href="nav.xhtml">Contents</a></li><li><a epub:type="bodymatter" href="${chapters[0].file}">Start</a></li></ol></nav>`

  const files: Zippable = {
    'META-INF/container.xml': enc(`<?xml version="1.0" encoding="utf-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>
`),
    'OEBPS/style.css': enc(EPUB_CSS),
    'OEBPS/nav.xhtml': enc(doc('Contents', nav)),
    'OEBPS/cover.xhtml': enc(doc(title, `<section class="cover" epub:type="cover"><img role="doc-cover" src="images/cover.jpg" alt="${esc(title)}"/></section>`)),
    'OEBPS/images/cover.jpg': [input.cover, { level: 0 }],
  }
  for (const c of chapters) files[`OEBPS/${c.file}`] = enc(doc(c.title, `<section epub:type="${c.appendix ? 'appendix' : 'chapter'}">${c.body}</section>`))
  const imageItems: string[] = []
  input.images.forEach((src, i) => {
    const bytes = input.imageBytes.get(src)
    if (!bytes) throw new Error(`book ${book.slug}: no bytes for ${src}`)
    const name = imageName(src)
    files[`OEBPS/${name}`] = [bytes, { level: 0 }]
    imageItems.push(`<item id="img${i + 1}" href="${name}" media-type="${mediaType(name)}"/>`)
  })

  const opf = `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="en">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="bookid">urn:uuid:${bookUuid(book.slug)}</dc:identifier>
<dc:title>${esc(title)}</dc:title>
<dc:language>en</dc:language>
<dc:creator>${AUTHOR}</dc:creator>
<dc:publisher>${AUTHOR}</dc:publisher>
<dc:date>${book.date}</dc:date>
<dc:description>${esc(book.description)}</dc:description>
<dc:rights>Text under ${LICENCE.name}, ${LICENCE.url}</dc:rights>
<dc:source>${SITE_ORIGIN}/stories/${book.story}/</dc:source>
<meta property="dcterms:modified">${input.modified}</meta>
<meta property="schema:accessMode">textual</meta>
<meta property="schema:accessMode">visual</meta>
<meta property="schema:accessModeSufficient">textual</meta>
<meta property="schema:accessibilityFeature">alternativeText</meta>
<meta property="schema:accessibilityFeature">tableOfContents</meta>
<meta property="schema:accessibilityFeature">structuralNavigation</meta>
<meta property="schema:accessibilityHazard">none</meta>
<meta property="schema:accessibilitySummary">Reflowable text with headings, a table of contents, data tables with header cells and text alternatives for every figure.</meta>
<meta name="cover" content="cover-image"/>
</metadata>
<manifest>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="css" href="style.css" media-type="text/css"/>
<item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>
<item id="cover-image" href="images/cover.jpg" media-type="image/jpeg" properties="cover-image"/>
${chapters.map((c, i) => `<item id="c${i + 1}" href="${c.file}" media-type="application/xhtml+xml"/>`).join('\n')}
${imageItems.join('\n')}
</manifest>
<spine>
<itemref idref="cover" linear="yes"/>
<itemref idref="nav" linear="yes"/>
${chapters.map((_, i) => `<itemref idref="c${i + 1}"/>`).join('\n')}
</spine>
</package>
`
  files['OEBPS/content.opf'] = enc(opf)

  // mimetype must be the first entry and stored uncompressed; fflate keeps insertion order. A fixed mtime keeps the
  // archive byte-identical across rebuilds of the same edition.
  const ordered: Zippable = { mimetype: [enc('application/epub+zip'), { level: 0 }], ...files }
  return zipSync(ordered, { level: 9, mtime: new Date(`${book.updated}T00:00:00Z`) })
}
