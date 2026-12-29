/**
 * Search and share metadata for every public page (ADR 0035): canonical URL, Open Graph, Twitter card and JSON-LD.
 * `entryHtml` adds these to each entry; a page that brings its own tags (a lab story) keeps them, and only the missing
 * ones are added. Each page's share card is `/og/<name>.png`, drawn by `pnpm --filter @stackassay/hub og:cards`.
 */
export const SITE_ORIGIN = 'https://stackassay.com'
export const SITE_NAME = 'Stack Assay'
export const ORG_NAME = 'Orionfold LLC'
/** Our own accounts, for JSON-LD `sameAs`. */
export const SAME_AS = ['https://x.com/stackassay']
export const X_HANDLE = '@stackassay'

/** The minimum an entry needs for its tags (a subset of entries.ts `Entry`, to keep this file free of it). */
export interface SeoEntry {
  file: string
  page: string
  title: string
  description: string
  head?: string
  platform?: true
  /** A public page that is not for search: the account and the email page (ADR 0038). */
  noindex?: true
  /** Extra JSON-LD nodes for the page's graph: a Stack page's software entry. */
  ld?: object[]
  /** The page's name in its breadcrumb when the title is a headline: a product page's product name. */
  crumb?: string
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** "tracks/browser-use/index.html" → "tracks/browser-use/"; "index.html" → "". */
export const pagePath = (file: string) => file.replace(/index\.html$/, '')
export const pageUrl = (file: string) => `${SITE_ORIGIN}/${pagePath(file)}`

/** Whether search engines should index the page: not Platform-only, not the account or the email page, not the 404 page. */
export const isPublic = (e: SeoEntry) => !e.platform && !e.noindex && e.file !== '404.html'

/** The share card's file name: "" → "home", "tracks/browser-use/" → "tracks-browser-use". */
export const cardName = (file: string) => pagePath(file).replace(/\/$/, '').replace(/\//g, '-') || 'home'
export const cardPath = (file: string) => `/og/${cardName(file)}.png`

/** A page that brings its own `og:image` (a lab story) needs no drawn card. */
export const needsCard = (e: SeoEntry) => isPublic(e) && !e.head?.includes('property="og:image"')

/** The page's own name, without the site suffix: the card's heading and og:title. */
export const shortTitle = (title: string) => title.replace(/ \| Stack Assay$/, '')

/** Bump when the card design changes, so the test asks for the cards to be drawn again. */
export const CARD_VERSION = 3

/** What a page's share card shows; og-cards.json records it per card so a test can tell a card is stale. */
export interface Card {
  v: number
  title: string
  description: string
  path: string
}

export function card(e: SeoEntry): Card {
  return { v: CARD_VERSION, title: shortTitle(e.title), description: e.description, path: pagePath(e.file) }
}

/** A short FNV-1a hash, enough to tell one card's contents from another's. */
export function shortHash(s: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(36)
}

/**
 * The card's URL with its contents' hash as `?v=`. X and LinkedIn cache an image by URL, so a redrawn card gets a new
 * URL and they fetch it again the next time they read the page.
 */
export const cardUrl = (e: SeoEntry) => `${SITE_ORIGIN}${cardPath(e.file)}?v=${shortHash(JSON.stringify(card(e)))}`

const ORG = { '@type': 'Organization', '@id': `${SITE_ORIGIN}/#org`, name: SITE_NAME, legalName: ORG_NAME, url: `${SITE_ORIGIN}/`, logo: `${SITE_ORIGIN}/brand/stack-assay-mark-512.png`, sameAs: SAME_AS }
const WEBSITE = { '@type': 'WebSite', '@id': `${SITE_ORIGIN}/#website`, name: SITE_NAME, url: `${SITE_ORIGIN}/`, publisher: { '@id': ORG['@id'] }, inLanguage: 'en' }

/** The research as data (scripts/data/build.ts), described for search engines' dataset indexes on the findings page. */
export const DATASETS_LD: object[] = [
  ['tracks', 'Stack Assay tracks', 'Every track Stack Assay measured: findings, recommended stack, players, benchmarks, experiments and sources.'],
  ['claims', 'Stack Assay claims ledger', 'Outside advice on AI stacks broken into testable claims, each with its source and what our own runs say about it.'],
  ['stacks', 'Stack Assay Stacks', 'Each Stack: its defaults and the result behind each, and its measured results as an arm in its own lab. Stacks are built by Stack Assay and are free and open source (Apache 2.0).'],
].map(([id, name, description]) => ({
  '@type': 'Dataset',
  '@id': `${SITE_ORIGIN}/data/${id}.json#dataset`,
  name,
  description,
  url: `${SITE_ORIGIN}/findings/`,
  license: 'https://creativecommons.org/licenses/by/4.0/',
  isAccessibleForFree: true,
  creator: { '@id': ORG['@id'] },
  distribution: [{ '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: `${SITE_ORIGIN}/data/${id}.json` }],
}))

const crumbs: Record<string, string> = { track: 'Tracks', story: 'Lab stories', stack: 'Stacks' }

/**
 * A Stack as a schema.org SoftwareApplication: free, open source under the Apache 2.0 licence, with a zero-price Offer
 * (how schema.org states free software). Nothing is sold (2026-12-28).
 */
export function stackProductLd(s: { id: string; name: string; summary: string; file: string }): object {
  const url = pageUrl(s.file)
  return {
    '@type': 'SoftwareApplication',
    '@id': `${url}#product`,
    name: s.name,
    description: s.summary,
    url,
    image: `${SITE_ORIGIN}${cardPath(s.file)}`,
    applicationCategory: 'DeveloperApplication',
    isAccessibleForFree: true,
    license: 'https://www.apache.org/licenses/LICENSE-2.0',
    publisher: { '@type': 'Organization', name: ORG_NAME, url: `${SITE_ORIGIN}/` },
    offers: { '@type': 'Offer', url, price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
  }
}

/** JSON-LD for a page with no structured data of its own. */
export function pageLd(e: SeoEntry): object {
  const url = pageUrl(e.file)
  const page = {
    '@type': e.page === 'about' ? 'AboutPage' : e.page === 'stories' ? 'CollectionPage' : 'WebPage',
    '@id': `${url}#page`,
    url,
    name: shortTitle(e.title),
    description: e.description,
    isPartOf: { '@id': WEBSITE['@id'] },
    publisher: { '@id': ORG['@id'] },
    inLanguage: 'en',
    primaryImageOfPage: cardUrl(e),
  }
  const graph: object[] = e.page === 'home' ? [ORG, WEBSITE, page] : [page]
  if (e.page === 'findings') graph.push(...DATASETS_LD)
  if (e.ld) graph.push(...e.ld)
  if (crumbs[e.page]) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${SITE_ORIGIN}/` },
        { '@type': 'ListItem', position: 2, name: e.crumb ?? shortTitle(e.title), item: url },
      ],
    })
  }
  return { '@context': 'https://schema.org', '@graph': graph }
}

/** The head tags the page is missing. Platform and 404 pages get `noindex` instead. */
export function seoHead(e: SeoEntry): string[] {
  if (!isPublic(e)) return ['<meta name="robots" content="noindex" />']
  const has = (needle: string) => e.head?.includes(needle) ?? false
  const url = pageUrl(e.file)
  const tags: string[] = []
  const add = (needle: string, tag: string) => {
    if (!has(needle)) tags.push(tag)
  }
  add('rel="canonical"', `<link rel="canonical" href="${url}" />`)
  add('property="og:type"', `<meta property="og:type" content="website" />`)
  add('property="og:site_name"', `<meta property="og:site_name" content="${SITE_NAME}" />`)
  add('property="og:title"', `<meta property="og:title" content="${esc(shortTitle(e.title))}" />`)
  add('property="og:description"', `<meta property="og:description" content="${esc(e.description)}" />`)
  add('property="og:url"', `<meta property="og:url" content="${url}" />`)
  if (!has('property="og:image"')) {
    tags.push(
      `<meta property="og:image" content="${cardUrl(e)}" />`,
      `<meta property="og:image:width" content="1200" />`,
      `<meta property="og:image:height" content="630" />`,
      `<meta property="og:image:alt" content="${esc(`${SITE_NAME}: ${shortTitle(e.title)}`)}" />`,
    )
  }
  add('property="og:locale"', `<meta property="og:locale" content="en_US" />`)
  add('name="twitter:card"', `<meta name="twitter:card" content="summary_large_image" />`)
  add('name="twitter:site"', `<meta name="twitter:site" content="${X_HANDLE}" />`)
  add('application/ld+json', `<script type="application/ld+json">${JSON.stringify(pageLd(e)).replace(/</g, '\\u003c')}</script>`)
  return tags
}
