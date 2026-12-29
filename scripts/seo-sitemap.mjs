/**
 * Stamp each URL in site/dist/sitemap.xml with <lastmod>: the last commit that touched the page's sources
 * (scripts/seo-sources.mjs; ADR 0035). Search engines recrawl what changed; indexnow.mjs tells IndexNow engines.
 * Needs full git history: CI checks out with fetch-depth 0. Run by build-site.mjs; also runs alone:
 *
 *   node scripts/seo-sitemap.mjs
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { sourcesFor } from './seo-sources.mjs'

const root = new URL('..', import.meta.url).pathname
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()

export function stampSitemap(dist = join(root, 'site', 'dist')) {
  if (git('rev-parse', '--is-shallow-repository') === 'true') {
    const msg = 'seo-sitemap: shallow clone, so commit dates are wrong; check out with fetch-depth: 0'
    if (process.env.CI) throw new Error(msg)
    console.warn(`${msg} (skipping lastmod)`)
    return
  }
  const file = join(dist, 'sitemap.xml')
  const xml = readFileSync(file, 'utf8')
  const missing = []
  const out = xml.replace(/<url><loc>([^<]+)<\/loc>(?:<lastmod>[^<]*<\/lastmod>)?<\/url>/g, (_, loc) => {
    const path = new URL(loc).pathname.slice(1)
    const sources = sourcesFor(path)?.filter((p) => existsSync(join(root, p)))
    if (!sources?.length) {
      missing.push(path || '/')
      return `<url><loc>${loc}</loc></url>`
    }
    const when = git('log', '-1', '--format=%cI', '--', ...sources)
    return when ? `<url><loc>${loc}</loc><lastmod>${when}</lastmod></url>` : `<url><loc>${loc}</loc></url>`
  })
  writeFileSync(file, out)
  if (missing.length) console.warn(`seo-sitemap: no sources rule for ${missing.join(', ')} (scripts/seo-sources.mjs)`)
  console.log('sitemap.xml: lastmod stamped')
}

if (import.meta.url === `file://${process.argv[1]}`) stampSitemap()
