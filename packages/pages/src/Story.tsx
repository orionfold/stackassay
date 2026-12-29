import { ActionLink } from '@stackassay/lab-kit'
import { BookOpen, Download, FileText, MessageSquareText, Quote } from 'lucide-react'

/** A lab story or the stories list, pre-rendered by gen:pages (ADR 0034). Styles: `@stackassay/pages/story.css`. */
export function StoryBody({ html }: { html: string }) {
  return <div className="story-root" dangerouslySetInnerHTML={{ __html: html }} />
}

export interface StoryOutline {
  title: string
  nav: { id: string; label: string }[]
  downloads: { href: string; label: string; external: boolean }[]
}

const SKIP = new Set(['abstract', 'key-findings', 'where-the-numbers-come-from', 'cite-this'])
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }
/** An element's text from its markup: tags dropped, entities decoded. */
const textOf = (markup: string) =>
  markup
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => (e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ENTITIES[e.toLowerCase()] ?? m)))

/** The markup of the div that opens at `start`, to its matching close; empty when there is none. */
function divAt(html: string, start: number): string {
  if (start < 0) return ''
  const tag = /<div\b|<\/div>/g
  tag.lastIndex = start
  let depth = 0
  for (let m = tag.exec(html); m; m = tag.exec(html)) {
    depth += m[0] === '</div>' ? -1 : 1
    if (depth === 0) return html.slice(start, m.index)
  }
  return html.slice(start)
}

/**
 * The outline read from the article's text alone, for the build's prerender step, which has no DOM parser. A test
 * checks it gives the same outline as the DOM reading for every story.
 */
export function storyOutlineFromText(html: string): StoryOutline {
  const body = divAt(html, html.search(/<div class="story-body"/))
  const nav = [...body.matchAll(/<h2\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g)].filter((m) => !SKIP.has(m[1])).map((m) => ({ id: m[1], label: textOf(m[2]) }))
  const pills = /<(\w+)\b[^>]*\bclass="downloads"[^>]*>([\s\S]*?)<\/\1>/.exec(html)?.[2] ?? ''
  const downloads = [...pills.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => ({ href: textOf(/\bhref="([^"]*)"/.exec(m[1])?.[1] ?? ''), label: textOf(m[2]), external: /\btarget="_blank"/.test(m[1]) }))
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(html)
  return { title: h1 ? textOf(h1[1]) : 'Lab story', nav: [{ id: 'abstract', label: 'Abstract' }, ...nav], downloads }
}

/** The story's title and its numbered sections, read from the pre-rendered article. */
export function storyOutline(html: string): StoryOutline {
  if (typeof DOMParser === 'undefined') return storyOutlineFromText(html)
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const skip = SKIP
  const nav = [...doc.querySelectorAll('.story-body h2[id]')].filter((h) => !skip.has(h.id)).map((h) => ({ id: h.id, label: h.textContent ?? '' }))
  // The pills carry their own labels (Download PDF, Markdown, Open in Claude, Open in ChatGPT).
  const downloads = [...doc.querySelectorAll<HTMLAnchorElement>('.downloads a')].map((a) => ({ href: a.getAttribute('href') ?? '', label: a.textContent ?? '', external: a.target === '_blank' }))
  return { title: doc.querySelector('h1')?.textContent ?? 'Lab story', nav: [{ id: 'abstract', label: 'Abstract' }, ...nav], downloads }
}

/** The story's side rail: its downloads and Cite this story. */
export function StoryRail({ downloads }: { downloads: StoryOutline['downloads'] }) {
  return (
    <div className="flex flex-col items-start gap-2 border-t border-line pt-4">
      {downloads.map((d) => (
        <ActionLink key={d.href} href={d.href} icon={d.href.includes('/books/') ? BookOpen : d.href.endsWith('.pdf') ? Download : d.href.endsWith('.md') ? FileText : MessageSquareText} {...(d.external ? { target: '_blank', rel: 'noopener' } : {})}>
          {d.label}
        </ActionLink>
      ))}
      <ActionLink href="#cite-this" icon={Quote}>
        Cite this story
      </ActionLink>
    </div>
  )
}
