import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { registerRoleDocs } from '@stackassay/tracks'
import { ROLE_DOCS } from '@stackassay/tracks/roles-full'
import { Page, type PageId } from '../src/pages'

// A role's page is written whole: the browser loads the full records before it draws one (main.tsx).
registerRoleDocs(ROLE_DOCS)

/**
 * Post-build step (package.json build): writes the pages an ad or a search result lands on into their built HTML, so
 * the first screen (the promise, the price, the buy and proof links) reads before the script loads, and without it.
 * Lab stories already arrive this way from gen:pages (ADR 0034); these render after the build, with the build's environment. main.tsx then renders the same page over the markup.
 *
 * The research and reference pages (home, tracks, findings, books, about, legal) are here for search: an empty root
 * gives a crawler no text and no links to follow, and Google left the track pages uncrawled while they were empty.
 * Not here: account and email (they read the visitor's link), the recorded demo (it loads lazily) and 404.
 */
export const PRERENDERED: PageId[] = ['stack', 'station', 'platform', 'stacks', 'pricing', 'home', 'ideas', 'idea', 'roles', 'role', 'tracks', 'track', 'findings', 'signals', 'signal', 'books', 'book', 'about', 'privacy', 'inform']

const EMPTY_ROOT = /<div id="root" data-page="([a-z]+)"(?: data-slug="([a-z0-9-]+)")?><\/div>/

/** A story or the stories' list: gen:pages already wrote its article into #root, without the page around it. */
const STORY_ROOT = /<div id="root" data-page="(story|stories)"(?: data-slug="([a-z0-9-]+)")?>/

/**
 * Write the whole page around a story's article, so its first paint is the page and not the bare article (founder,
 * 2026-11-29: a story opened from the menu flashed). The article stays inside `.story-root`, where main.tsx reads
 * it back.
 */
function prerenderStory(html: string): string | null {
  const m = STORY_ROOT.exec(html)
  if (!m) return null
  const start = m.index + m[0].length
  const end = html.lastIndexOf('</div>', html.lastIndexOf('</body>'))
  if (end < start) return null
  const article = html.slice(start, end)
  if (!article.trim() || article.includes('class="story-root"')) return null
  const body = renderToStaticMarkup(<Page id={m[1] as PageId} slug={m[2]} prerendered={article} />)
  return html.slice(0, start) + body + html.slice(end)
}

export function prerenderHtml(html: string): string {
  const story = prerenderStory(html)
  if (story) return story
  const m = EMPTY_ROOT.exec(html)
  if (!m || !PRERENDERED.includes(m[1] as PageId)) return html
  const body = renderToStaticMarkup(<Page id={m[1] as PageId} slug={m[2]} />)
  return html.replace(m[0], () => m[0].replace('></div>', () => `>${body}</div>`))
}

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? (d.name === 'assets' ? [] : htmlFiles(join(dir, d.name))) : d.name === 'index.html' ? [join(dir, d.name)] : []))
}

if (process.argv[1]?.endsWith('prerender.js')) {
  const dist = join(process.cwd(), 'dist')
  let n = 0
  for (const file of htmlFiles(dist)) {
    const html = readFileSync(file, 'utf8')
    const out = prerenderHtml(html)
    if (out !== html) {
      writeFileSync(file, out)
      n++
    }
  }
  if (n === 0) throw new Error('prerender: no page was written; the entry HTML no longer matches')
  console.log(`prerendered ${n} pages`)
}
