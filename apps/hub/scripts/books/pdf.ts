/**
 * The book's print document: the cover as the first page, then every chapter on a new page, in the lab-kit faces
 * (Source Serif headings, Source Sans text), with links between chapters turned into in-document anchors so the PDF's
 * outline and cross references work.
 */
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import type { Assembled } from './assemble'
import { PUBLIC } from './assemble'
import { titleCase } from '@stackassay/pages/books'

const css = (s: string) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function pdfHtml(a: Assembled, coverUrl: string, fonts: string): string {
  const imgs = new Map(a.images.map((src) => [src.split('/').pop()!.replace(/\.webp$/, '.jpg'), pathToFileURL(join(PUBLIC, src)).href]))
  const fix = (body: string) =>
    body
      .replace(/href="(ch\d+\.xhtml)#([^"]+)"/g, 'href="#$2"')
      .replace(/href="(ch\d+)\.xhtml"/g, 'href="#$1"')
      .replace(/src="images\/([^"]+)"/g, (_, n: string) => `src="${imgs.get(n) ?? ''}"`)
  const contents = a.chapters.map((c) => `<li><a href="#${c.file.replace('.xhtml', '')}">${esc(c.title)}</a></li>`).join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(`${titleCase(a.book.title)}: ${a.book.subtitle}`)}</title><style>${fonts}
@page{size:A4;margin:18mm 17mm 20mm;@bottom-left{content:'${css(titleCase(a.book.title))}';font:7.5pt 'Sans';color:#5b616a}@bottom-right{content:'Stack Assay, CC BY 4.0. Page ' counter(page) ' of ' counter(pages);font:7.5pt 'Sans';color:#5b616a}}
@page cover{@bottom-left{content:none}@bottom-right{content:none}}
*{box-sizing:border-box}
body{font-family:'Sans';font-size:10.5pt;line-height:1.5;color:#16181b;margin:0}
.cover{page:cover;height:255mm;width:100%;display:flex;align-items:center;justify-content:center;break-after:page}
.cover img{height:255mm;width:auto;display:block;box-shadow:0 0 0 0.5pt #dadee3}
h1,h2{font-family:'Serif';font-weight:600;line-height:1.2;break-after:avoid}
h1{font-size:24pt;margin:0 0 10pt}
h2{font-size:16pt;margin:18pt 0 6pt}
h3{font-size:12pt;margin:14pt 0 4pt;break-after:avoid}
h4{font-size:10.5pt;margin:10pt 0 3pt}
p,li{margin:0 0 6pt}
a{color:#0b63b6;text-decoration:none}
.chapter{break-before:page}
.subtitle{font-size:13pt;color:#474c54}
figure{margin:10pt 0;break-inside:avoid}
figure img,.story-hero img{max-width:100%;height:auto}
figcaption{font-size:9pt;color:#474c54;margin:4pt 0}
.label{font-weight:600;color:#16181b}
table{border-collapse:collapse;width:100%;font-size:8.5pt;margin:4pt 0}
th,td{overflow-wrap:anywhere;border-bottom:0.5pt solid #dadee3;padding:3pt 4pt;text-align:left;vertical-align:top}
thead th{border-bottom:1pt solid #16181b}
td.num,th.num{text-align:right;font-variant-numeric:tabular-nums}
.source,.note,.when{font-size:8.5pt;color:#5b616a}
blockquote{margin:10pt 18pt;font-family:'Serif';font-size:12pt}
blockquote footer{font-family:'Sans';font-size:9pt;color:#474c54}
.story-box,.story-experiment{border:0.75pt solid #dadee3;border-radius:3pt;padding:6pt 9pt;margin:10pt 0;break-inside:avoid}
pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:8pt;background:#eceef1;padding:6pt;border-radius:3pt}
code{font-size:0.9em}
.edition{color:#474c54;font-size:9.5pt}
.toc ol{padding-left:14pt}
</style></head><body>
<section class="cover"><img src="${coverUrl}" alt="${esc(`${titleCase(a.book.title)}: ${a.book.subtitle}`)}"></section>
<nav class="toc chapter" aria-labelledby="contents"><h1 id="contents">Contents</h1><ol>${contents}</ol></nav>
${a.chapters.map((c) => `<section class="chapter" id="${c.file.replace('.xhtml', '')}">${fix(c.body)}</section>`).join('\n')}
</body></html>`
}
