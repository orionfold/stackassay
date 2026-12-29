/**
 * Everything the stories put on disk (ADR 0034), as path → content relative to apps/hub. `gen:pages` writes it and
 * stories.test.ts fails when a file is stale:
 *   src/stories/stories.gen.json   pre-rendered bodies and head tags, read by src/entries.ts
 *   public/stories/<slug>.md       the Markdown download
 *   public/stories/feed.xml|json   Atom and JSON Feed
 *   public/llms.txt                the site for answer engines and agents
 *   public/llms-full.txt           every story and Markdown twin in one file
 *   public/sitemap.xml, robots.txt
 */
import { IDEAS, IDEAS_TARGET, leadPrice, ROLES, roleTally, STACKS, TRACKS } from '@stackassay/tracks'
import { storiesLite, type StoriesGen } from '../../src/stories/types'
import { DATASETS, markdownTwins, roleMd, trackMd } from '../data/build'
import { compileAll, SITE_ORIGIN, storyUrl, type Compiled } from './compile'
import { storyActions } from './pills'
import { BOOKS, bookName, bookPath } from '@stackassay/pages/books'
import { booksGen } from '../books/assemble'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export const STORIES_TITLE = 'Lab stories'
export const STORIES_DESCRIPTION = 'Why an AI trend matters, who the players are, what the outside evidence says and what our lab measured, one trend at a time.'

function indexBody(all: Compiled[]): string {
  const items = all
    .map(
      (s) =>
        `<li><a class="thumb" href="/stories/${s.meta.slug}/" tabindex="-1" aria-hidden="true"><img src="${s.hero.file}" alt="" width="1200" loading="lazy" decoding="async"></a>` +
        `<div><p class="when">${esc(s.meta.kind)}. <time datetime="${s.meta.date}">${s.meta.date}</time>, ${s.readingMinutes} min read</p><h2><a href="/stories/${s.meta.slug}/">${esc(s.meta.title)}</a></h2><p class="subtitle">${esc(s.meta.subtitle)}</p>` +
        `<p>${esc(s.description)}</p><p class="downloads">${storyActions(BOOKS.find((b) => b.story === s.meta.slug) ? bookPath(BOOKS.find((b) => b.story === s.meta.slug)!.slug) : undefined, `/stories/${s.meta.slug}.md`)}</p></div></li>`,
    )
    .join('')
  return (
    `<div class="story-index"><header class="story-head"><h1>${STORIES_TITLE}</h1><p class="subtitle">${esc(STORIES_DESCRIPTION)} Each story leads to a track's full research and a lab with every recorded run.</p>` +
    `<p class="downloads">Follow by <a href="/stories/feed.xml">Atom</a> or <a href="/stories/feed.json">JSON Feed</a>. Every story is also a Markdown file, and a <a href="/books/">book</a> in EPUB and PDF, under <a href="https://creativecommons.org/licenses/by/4.0/" rel="license">CC BY 4.0</a>.</p></header>` +
    `<ol class="story-list">${items}</ol></div>`
  )
}

function atom(all: Compiled[]): string {
  const updated = all.map((s) => s.meta.updated).sort().at(-1) ?? '2026-11-20'
  const entries = all
    .map(
      (s) => `  <entry>
    <id>${storyUrl(s.meta.slug)}</id>
    <title>${esc(s.meta.title)}</title>
    <link rel="alternate" type="text/html" href="${storyUrl(s.meta.slug)}"/>
    <link rel="alternate" type="text/markdown" href="${SITE_ORIGIN}/stories/${s.meta.slug}.md"/>
    <published>${s.meta.date}T00:00:00Z</published>
    <updated>${s.meta.updated}T00:00:00Z</updated>
    <summary>${esc(s.abstract.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'))}</summary>
  </entry>`,
    )
    .join('\n')
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${SITE_ORIGIN}/stories/</id>
  <title>Stack Assay: ${STORIES_TITLE}</title>
  <subtitle>${esc(STORIES_DESCRIPTION)}</subtitle>
  <link rel="self" href="${SITE_ORIGIN}/stories/feed.xml"/>
  <link rel="alternate" type="text/html" href="${SITE_ORIGIN}/stories/"/>
  <author><name>Stack Assay</name></author>
  <rights>Text under CC BY 4.0</rights>
  <updated>${updated}T00:00:00Z</updated>
${entries}
</feed>
`
}

function jsonFeed(all: Compiled[]): string {
  return (
    JSON.stringify(
      {
        version: 'https://jsonfeed.org/version/1.1',
        title: `Stack Assay: ${STORIES_TITLE}`,
        description: STORIES_DESCRIPTION,
        home_page_url: `${SITE_ORIGIN}/stories/`,
        feed_url: `${SITE_ORIGIN}/stories/feed.json`,
        language: 'en',
        authors: [{ name: 'Stack Assay', url: `${SITE_ORIGIN}/` }],
        items: all.map((s) => ({
          id: storyUrl(s.meta.slug),
          url: storyUrl(s.meta.slug),
          title: s.meta.title,
          summary: s.description,
          content_text: s.markdown,
          image: `${SITE_ORIGIN}/stories/og/${s.meta.slug}.png`,
          date_published: `${s.meta.date}T00:00:00Z`,
          date_modified: `${s.meta.updated}T00:00:00Z`,
          tags: [s.meta.kind, ...s.meta.tracks],
        })),
      },
      null,
      1,
    ) + '\n'
  )
}

function llmsTxt(all: Compiled[]): string {
  return `# Stack Assay

> An independent lab for AI stacks. Most leaderboards rank models, but teams ship a stack: the model plus the harness, tools and settings around it. We run whole stacks on real tasks and publish what wins and what it costs per solved task, with the traces, then ship the winner as a Stack: code you own, updated as the lab measures what comes next. Every number on the site comes from a recorded run or a cited source.

Every story, track, idea brief and role profile, the findings and the Stacks page have a Markdown copy written for agents and answer engines, and the research is also JSON under /data/. Text and data are under CC BY 4.0: quote them with a link. Everything in one file: ${SITE_ORIGIN}/llms-full.txt

## Idea briefs

Businesses a person could start from what they already know, each with who pays, the price, why now and the parts it takes. Prices are estimates.

- [Every brief](${SITE_ORIGIN}/ideas.md): ${IDEAS.length} of a planned ${IDEAS_TARGET.toLocaleString('en-US')}, one line each
${IDEAS.map((i) => `- [${i.name}](${SITE_ORIGIN}/ideas/${i.slug}.md): ${i.buyer} would pay ${leadPrice(i)}.`).join('\n')}

## Role profiles

How a job is changing with AI. Most of what is written about AI and jobs is a forecast. This is a record. Each role is a short list of jobs traced from the oldest source found to this year's job postings, every line beside a quote found word for word in the page it cites, with the idea briefs the role's jobs already answer.

- [Every role](${SITE_ORIGIN}/roles.md): ${ROLES.length} roles, one line each
${ROLES.map((r) => `- [${r.title}](${roleMd(r.role)}): ${r.jobs.length} jobs (${roleTally(r)}), ${r.sources} sources, ${r.span}.`).join('\n')}

## Lab stories

${all.map((s) => `- [${s.meta.title}](${SITE_ORIGIN}/stories/${s.meta.slug}.md): ${s.description}`).join('\n')}

## Tracks

${TRACKS.map((t) => `- [${t.title}](${trackMd(t.id)}): ${t.tagline}. ${t.findings[0].title}.`).join('\n')}

## Findings

- [Findings across tracks](${SITE_ORIGIN}/findings.md): every track's recommended stack side by side, and the claims ledger

## Stacks

Stacks are built by Stack Assay and are free and open source (Apache 2.0); each runs as an arm in its own track's lab, published whether it wins or loses.

- [All Stacks](${SITE_ORIGIN}/stacks.md): what each is, its defaults and the result behind each, and its measured results
${STACKS.map((s) => `- [${s.name}](${SITE_ORIGIN}/stacks/${s.id}/): ${s.summary}`).join('\n')}

## Lab books

Each Track to Stack story is also a book, an EPUB and a PDF, free by email from its page. The same address gets one email per new lab story.

${booksGen(all).map((b) => `- [${bookName(b.title)}](${SITE_ORIGIN}${bookPath(b.slug)}): ${b.subtitle}`).join('\n')}
- [All books as JSON](${SITE_ORIGIN}/data/books.json): each book's title, subtitle, cover and page

## Data

${DATASETS.map((d) => `- [${d.title}](${SITE_ORIGIN}/data/${d.file}): ${d.description}`).join('\n')}

## Optional

- [About](${SITE_ORIGIN}/about/): how the lab tests and the independence rules
- [Stories feed](${SITE_ORIGIN}/stories/feed.json): JSON Feed with each story's full Markdown
- [Stack release notes](${SITE_ORIGIN}/stacks/releases.xml): Atom feed of every Stack release
`
}

/** Every story and Markdown twin in one file, for agents that read a site in one request. */
function llmsFull(all: Compiled[]): string {
  const docs = [...all.map((s) => ({ url: `${SITE_ORIGIN}/stories/${s.meta.slug}.md`, text: s.markdown })), ...markdownTwins()]
  return `# Stack Assay: everything in one file\n\n> The lab's stories, tracks, findings and Stacks as Markdown. Text under CC BY 4.0. Quote it with a link to the page. Index: ${SITE_ORIGIN}/llms.txt\n\n` + docs.map((d) => `<!-- source: ${d.url} -->\n\n${d.text.trim()}\n`).join('\n---\n\n')
}

/** Public pages for the sitemap: every hub page that is not founder-only, Platform-only or the 404 page. */
function sitemap(paths: string[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${SITE_ORIGIN}/${p}</loc></url>`).join('\n')}
</urlset>
`
}

/**
 * `pages` turns the stories data into the public page paths (from src/entries.ts), for the sitemap; it is passed in so
 * this file stays clear of the app's entry list.
 */
export function storyOutputs(pages: (gen: StoriesGen) => string[]): { gen: StoriesGen; files: Record<string, string> } {
  const all = compileAll()
  const gen: StoriesGen = {
    stories: all.map((s) => ({ slug: s.meta.slug, title: s.meta.title, description: s.description, head: s.head, body: s.html })),
    index: {
      head: [
        `<link rel="canonical" href="${SITE_ORIGIN}/stories/" />`,
        `<link rel="alternate" type="application/atom+xml" href="/stories/feed.xml" title="${STORIES_TITLE}" />`,
        `<link rel="alternate" type="application/feed+json" href="/stories/feed.json" title="${STORIES_TITLE}" />`,
      ].join('\n    '),
      body: indexBody(all),
    },
  }
  const out: Record<string, string> = {
    'src/stories/stories.gen.json': JSON.stringify(gen, null, 1) + '\n',
    // What the browser needs on every page (the menu's stories, the home page's cards), without the bodies.
    'src/stories/stories-lite.gen.json': JSON.stringify(storiesLite(gen), null, 1) + '\n',
    '../../packages/pages/src/books.gen.json': JSON.stringify(booksGen(all), null, 1) + '\n',
    // The lab books the newsletter Worker gives behind the form (it checks a request against this list).
    'public/data/books.json': JSON.stringify(booksGen(all).map((b) => ({ slug: b.slug, title: b.title, name: bookName(b.title), subtitle: b.subtitle, story: b.story, landing: `${SITE_ORIGIN}/books/${b.slug}/`, cover3d: `${SITE_ORIGIN}${b.cover3d}` })), null, 1) + '\n',
    'public/stories/feed.xml': atom(all),
    'public/stories/feed.json': jsonFeed(all),
    'public/llms.txt': llmsTxt(all),
    'public/llms-full.txt': llmsFull(all),
    'public/sitemap.xml': sitemap(pages(gen)),
    'public/robots.txt': `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`,
  }
  for (const s of all) out[`public/stories/${s.meta.slug}.md`] = s.markdown
  return { gen, files: out }
}
