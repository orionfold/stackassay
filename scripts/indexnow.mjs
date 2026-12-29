/**
 * Plan an IndexNow submission (ADR 0035): the URLs in the built sitemap that are new or have a newer <lastmod> than
 * the live sitemap. CI writes the plan before deploying and posts it after (Bing, Yandex, Seznam, Naver and others
 * share IndexNow; Google reads the sitemap's lastmod instead). The key is public by design: a file at the site root.
 *
 *   node scripts/indexnow.mjs [--live https://stackassay.com] [--out site/indexnow.json]
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const dist = join(root, 'site', 'dist')
const arg = (name, fallback) => {
  const i = process.argv.indexOf(name)
  return i > 0 ? process.argv[i + 1] : fallback
}
const live = arg('--live', 'https://stackassay.com')
const out = arg('--out', join(root, 'site', 'indexnow.json'))

const parse = (xml) => new Map([...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]*)<\/lastmod>)?<\/url>/g)].map((m) => [m[1], m[2] ?? '']))

const built = parse(readFileSync(join(dist, 'sitemap.xml'), 'utf8'))
let deployed = new Map()
try {
  const res = await fetch(`${live}/sitemap.xml`, { headers: { 'user-agent': 'stackassay-ci' } })
  if (res.ok) deployed = parse(await res.text())
} catch (e) {
  console.warn(`indexnow: could not read the live sitemap (${e.message}); submitting every URL`)
}
const changed = [...built].filter(([loc, lastmod]) => !deployed.has(loc) || (lastmod && lastmod !== deployed.get(loc))).map(([loc]) => loc)

const key = readdirSync(dist).find((f) => /^[0-9a-f]{32}\.txt$/.test(f))?.slice(0, -4)
if (!key) throw new Error('indexnow: no key file at the site root')
const host = new URL(live).host
writeFileSync(out, JSON.stringify({ host, key, keyLocation: `${live}/${key}.txt`, urlList: changed }, null, 1) + '\n')
console.log(`indexnow: ${changed.length} of ${built.size} URLs changed since the live sitemap`)
for (const u of changed) console.log(`  ${u}`)
