/**
 * Search and answer-engine gate on the built site (ADR 0035). Fails on:
 *   - a sitemap URL with no page, or an indexable hub page missing from the sitemap
 *   - a page without its title, description, canonical (= its URL), Open Graph, Twitter card or valid JSON-LD
 *   - a share card that is missing or not a 1200×630 PNG
 *   - duplicate titles or descriptions; a missing or invalid <lastmod> (when stamped from full history)
 *   - robots.txt that blocks the site or omits the sitemap; an llms.txt link to a file that is not there
 * Warns on titles over 70 and descriptions over 160 characters. Writes site/seo.json.
 *
 *   pnpm check:seo
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const dist = join(root, 'site', 'dist')
const ORIGIN = 'https://stackassay.com'
const errors = []
const warnings = []
const err = (where, what) => errors.push(`${where}: ${what}`)
const warn = (where, what) => warnings.push(`${where}: ${what}`)

if (!existsSync(dist)) throw new Error('site/dist is missing; run pnpm build:site first')

const read = (p) => readFileSync(join(dist, p), 'utf8')
const attr = (html, re) => html.match(re)?.[1]?.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<')
/** The file a site URL is served from, or null if it is not on this site. */
function fileFor(url) {
  if (!url.startsWith(ORIGIN + '/')) return null
  const path = decodeURIComponent(new URL(url).pathname)
  const file = path.endsWith('/') ? `${path}index.html` : path
  return existsSync(join(dist, file)) && statSync(join(dist, file)).isFile() ? file.slice(1) : null
}

// Sitemap
const sitemap = read('sitemap.xml')
const urls = [...sitemap.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]*)<\/lastmod>)?<\/url>/g)].map((m) => ({ loc: m[1], lastmod: m[2] }))
const stamped = urls.some((u) => u.lastmod)
if (!urls.length) err('sitemap.xml', 'no URLs')

// Hub pages: every index.html outside /labs/, plus the home page
function htmlFiles(dir) {
  return readdirSync(join(dist, dir), { withFileTypes: true }).flatMap((d) => {
    const rel = dir ? `${dir}/${d.name}` : d.name
    if (d.isDirectory()) return rel === 'labs' || rel === 'assets' ? [] : htmlFiles(rel)
    return d.name === 'index.html' ? [rel] : []
  })
}
const listed = new Set(urls.map((u) => fileFor(u.loc)).filter(Boolean))
for (const f of htmlFiles('')) {
  if (!listed.has(f) && !/name="robots" content="[^"]*noindex/.test(read(f))) err(f, 'indexable page missing from sitemap.xml')
}

const pages = []
const titles = new Map()
const descriptions = new Map()
for (const { loc, lastmod } of urls) {
  const file = fileFor(loc)
  if (!file) {
    err(loc, 'in sitemap.xml but no page in site/dist')
    continue
  }
  const html = read(file)
  const title = attr(html, /<title>([^<]*)<\/title>/)
  const description = attr(html, /<meta name="description" content="([^"]*)"/)
  const page = { url: loc, file, title, description, lastmod }
  pages.push(page)
  if (!title) err(loc, 'no <title>')
  else {
    if (title.length > 70) warn(loc, `title is ${title.length} characters (search results show about 60)`)
    titles.set(title, [...(titles.get(title) ?? []), loc])
  }
  if (!description) err(loc, 'no meta description')
  else {
    if (description.length > 160) warn(loc, `description is ${description.length} characters (search results show about 155)`)
    if (description.length < 50) err(loc, `description is only ${description.length} characters`)
    descriptions.set(description, [...(descriptions.get(description) ?? []), loc])
  }
  if (!/<html lang="[a-z-]+"/.test(html)) err(loc, 'no <html lang>')
  if (/name="robots" content="[^"]*noindex/.test(html)) err(loc, 'listed in the sitemap but marked noindex')
  const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/)
  if (canonical !== loc) err(loc, `canonical is ${canonical ?? 'missing'}`)
  const ogUrl = attr(html, /property="og:url" content="([^"]+)"/)
  if (ogUrl !== loc) err(loc, `og:url is ${ogUrl ?? 'missing'}`)
  for (const p of ['og:type', 'og:title', 'og:description']) if (!attr(html, new RegExp(`property="${p}" content="([^"]+)"`))) err(loc, `no ${p}`)
  if (!/name="twitter:card" content="summary_large_image"/.test(html)) err(loc, 'no twitter:card')
  const image = attr(html, /property="og:image" content="([^"]+)"/)
  const imageFile = image && fileFor(image)
  if (!imageFile) err(loc, `og:image ${image ?? 'missing'} is not a file on the site`)
  else {
    const png = readFileSync(join(dist, imageFile))
    const isPng = png.subarray(1, 4).toString() === 'PNG'
    const [w, h] = isPng ? [png.readUInt32BE(16), png.readUInt32BE(20)] : [0, 0]
    if (!isPng || w / h < 1.85 || w / h > 1.95 || w < 1200) err(loc, `og:image ${imageFile} is ${isPng ? `${w}×${h}` : 'not a PNG'}; want 1200×630`)
    page.image = imageFile
  }
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  if (!ld.length) err(loc, 'no JSON-LD')
  for (const m of ld) {
    try {
      const j = JSON.parse(m[1])
      if (j['@context'] !== 'https://schema.org') err(loc, 'JSON-LD has no schema.org @context')
    } catch {
      err(loc, 'JSON-LD does not parse')
    }
  }
  if (stamped && !(lastmod && !Number.isNaN(Date.parse(lastmod)))) err(loc, `lastmod is ${lastmod ?? 'missing'} (scripts/seo-sources.mjs)`)
}
for (const [t, at] of titles) if (at.length > 1) err(at.join(', '), `share the title "${t}"`)
for (const [d, at] of descriptions) if (at.length > 1) err(at.join(', '), `share the description "${d.slice(0, 60)}…"`)
if (!stamped) warn('sitemap.xml', 'no lastmod (shallow clone or seo-sitemap not run)')

// robots.txt and llms.txt
const robots = read('robots.txt')
if (!robots.includes(`Sitemap: ${ORIGIN}/sitemap.xml`)) err('robots.txt', 'does not name the sitemap')
if (/^Disallow:\s*\/\s*$/m.test(robots)) err('robots.txt', 'blocks the whole site')
const llms = read('llms.txt')
for (const m of llms.matchAll(/\]\((https:\/\/stackassay\.com[^)\s#]*)/g)) if (!fileFor(m[1])) err('llms.txt', `links to ${m[1]}, not on the site`)

// Brand icons: the files, and the tags on every page (ADR 0036)
for (const f of ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'site.webmanifest', 'brand/stack-assay-mark-512.png']) {
  if (!existsSync(join(dist, f))) err('site root', `missing ${f} (pnpm --filter @stackassay/lab-kit build:brand)`)
}
for (const p of pages) {
  const html = read(p.file)
  for (const tag of ['rel="icon" type="image/svg+xml"', 'rel="apple-touch-icon"', 'rel="manifest"']) if (!html.includes(tag)) err(p.url, `no ${tag}`)
}

// IndexNow key: one <32 hex>.txt at the root holding its own name
const keys = readdirSync(dist).filter((f) => /^[0-9a-f]{32}\.txt$/.test(f) && read(f).trim() === f.slice(0, -4))
if (keys.length !== 1) err('site root', `want one IndexNow key file, found ${keys.length}`)

writeFileSync(join(root, 'site', 'seo.json'), JSON.stringify({ errors, warnings, pages }, null, 1) + '\n')
for (const w of warnings) console.warn(`warn  ${w}`)
for (const e of errors) console.error(`error ${e}`)
console.log(`check:seo: ${pages.length} pages, ${errors.length} errors, ${warnings.length} warnings (${relative(root, join(root, 'site', 'seo.json'))})`)
if (errors.length) process.exit(1)
