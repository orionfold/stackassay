/**
 * The social kit for each lab story (ADR 0034): drafts only, for a person to edit and post. Written to the gitignored
 * `.stories/social/<slug>/`:
 *   thread.md         one post per key finding, then the link; alt text for every image
 *   quote-<n>.png     a card per key finding (1200×675)
 *   carousel.pdf      the story's figures, one per page, with captions (LinkedIn document post)
 *   parts/<n>-<slug>.md  each part of a long story as a standalone article draft (a blog post, LinkedIn article or
 *                     newsletter issue), linking back to its section of the story
 *
 *   pnpm --filter @stackassay/hub stories:social
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { compileAll, SITE_ORIGIN, slugify, storyUrl } from './compile'
import { REPO } from './refs'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const plain = (s: string) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*`]/g, '')
const CARD_CSS = `*{margin:0;box-sizing:border-box}body{background:#f5f6f7;color:#16181b;font-family:'Source Serif 4',Georgia,serif}`

const all = compileAll()
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 675 } })
await page.route(/^https?:/, (r) => r.abort())
for (const s of all) {
  const dir = join(REPO, '.stories', 'social', s.meta.slug)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  const url = storyUrl(s.meta.slug)
  const findings = s.keyFindings.map(plain)
  const posts = [`${s.meta.title}\n\n${s.meta.subtitle}`, ...findings.map((f, i) => `${i + 1}/ ${f}`), `The full story, with the data behind every number, and the book (EPUB and PDF):\n${url}`]
  const alt = [
    `OG card: "${s.meta.title}", Stack Assay lab story.`,
    ...findings.map((f, i) => `quote-${i + 1}.png: ${f}`),
    ...s.figures.map((f) => `Figure ${f.n}: ${f.alt}`),
  ]
  writeFileSync(join(dir, 'thread.md'), `# Thread draft: ${s.meta.title}\n\nDraft only. Check each post fits the network's limit before posting.\n\n${posts.map((p) => `---\n\n${p}`).join('\n\n')}\n\n## Alt text\n\n${alt.map((a) => `- ${a}`).join('\n')}\n`)

  for (const [i, f] of findings.entries()) {
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>${CARD_CSS}body{width:1200px;height:675px;padding:72px;display:flex;flex-direction:column}p{font-size:${f.length > 160 ? 40 : 48}px;line-height:1.25}.foot{margin-top:auto;font-family:sans-serif;font-size:22px;color:#5b616a;border-top:1px solid #dadee3;padding-top:18px}</style></head><body><p>${esc(f)}</p><div class="foot">Stack Assay lab story: ${esc(s.meta.title)}. ${esc(SITE_ORIGIN.replace(/^https:\/\//, ''))}</div></body></html>`
    const tmp = join(dir, `quote-${i + 1}.html`)
    writeFileSync(tmp, html)
    await page.goto(pathToFileURL(tmp).href)
    await page.screenshot({ path: join(dir, `quote-${i + 1}.png`) })
    rmSync(tmp)
  }

  const slides = s.figures
    .map((f) => `<section><img src="${pathToFileURL(join(REPO, 'apps/hub/public', f.file)).href}"><p><b>Figure ${f.n}.</b> ${esc(plain(f.caption))}</p></section>`)
    .join('')
  const deck = `<!doctype html><html><head><meta charset="utf-8"><style>${CARD_CSS}@page{size:1080px 1080px;margin:0}section{width:1080px;height:1080px;padding:64px;display:flex;flex-direction:column;justify-content:center;break-after:page}img{width:100%;border:1px solid #dadee3;border-radius:6px;background:#fff}p{margin-top:28px;font-size:32px;line-height:1.3}h1{font-size:64px;font-weight:500;line-height:1.1}</style></head><body><section><h1>${esc(s.meta.title)}</h1><p>${esc(s.meta.subtitle)}</p></section>${slides}<section><h1>Read it</h1><p>${esc(url)}</p></section></body></html>`
  const tmp = join(dir, 'carousel.html')
  writeFileSync(tmp, deck)
  await page.goto(pathToFileURL(tmp).href)
  await page.pdf({ path: join(dir, 'carousel.pdf'), width: '1080px', height: '1080px', printBackground: true })
  rmSync(tmp)
  // A long story is several articles: each part, from the Markdown copy, stands alone with a link back to its section.
  const pieces = s.markdown.split(/^(?=## Part \d+\.\s)/m).slice(1)
  if (pieces.length) mkdirSync(join(dir, 'parts'), { recursive: true })
  for (const [i, piece] of pieces.entries()) {
    const body = piece.split(/^## (?:References|Where the numbers come from|Cite this)$/m)[0].trim()
    const heading = body.match(/^## (Part \d+\.\s.*)$/m)![1]
    const title = heading.replace(/^Part \d+\.\s/, '')
    const draft = `# ${title}\n\nDraft only: from the lab story “${s.meta.title.replace(/\.$/, '')}”. Edit for the outlet before posting.\n\n${body.replace(/^## Part .*$/m, '').replace(/^### /gm, '## ').trim()}\n\n---\n\nThis is ${heading.split('.')[0].toLowerCase()} of a longer lab story, with the data behind every number, references, a PDF and a Markdown copy: ${url}#${slugify(heading)}\n`
    writeFileSync(join(dir, 'parts', `${i + 1}-${slugify(title)}.md`), draft)
  }
  console.log(`.stories/social/${s.meta.slug}/ (${findings.length} quote cards, ${s.figures.length + 2} carousel pages, ${pieces.length} part drafts)`)
}
await browser.close()
