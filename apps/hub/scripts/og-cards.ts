/**
 * Draw each public page's share card (1200×630 PNG) with Playwright (ADR 0035, 0036): the mark and name, the page's
 * title, description and address on the left, and art on the right. A track's card shows its explainer (the iso view,
 * first step); home and the remaining pages show the mark; Stacks lists the Stacks. Lab
 * stories draw their own (stories:figures). Offline; no network.
 *
 *   pnpm --filter @stackassay/hub og:cards
 *
 * Writes public/og/<name>.png and src/og-cards.json (what each card shows); pages.test.ts fails when a page's title or
 * description no longer matches its card. Run it again after a track's explainer changes, too.
 */
import { renderScene } from '@stackassay/scenes'
import { EXPLAINERS, IDEA_CAST, ideaBySlug, ideaPerson, roleFace, ROLES, STACKS, TRACKS } from '@stackassay/tracks'
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { BRAND_PLATES, markSvg } from '../../../packages/lab-kit/src/brand'
import { entries, type Entry } from '../src/entries'
import { card, cardName, needsCard, SITE_NAME, SITE_ORIGIN, type Card } from '../src/seo'
import { FONTS } from './card-style'
import { fitIsoStill } from './iso-still'
import { REPO } from './stories/refs'

const HUB = join(REPO, 'apps/hub')
const TMP = join(REPO, '.stories', 'tmp')
mkdirSync(TMP, { recursive: true })
mkdirSync(join(HUB, 'public/og'), { recursive: true })
mkdirSync(join(HUB, 'public/explainers'), { recursive: true })

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const INK = '#16181b'
const INK2 = '#474c54'
const INK3 = '#5b616a'
const LINE = '#dadee3'

/** Each Stack in a line short enough for a share card's list. */
const CARD_LINES: Record<string, string> = {
  'software-factories': 'One sandboxed agent per ticket and a merge gate that never merges on green alone.',
  'agent-harnesses': 'Four coding harnesses on your own tasks, sandboxed, with cost per solved task and cache hit rate.',
  'agent-simulation': 'Your own agent under simulated customers on your policy and tools, a stored baseline, and a gate that fails the change that makes it worse.',
  'model-migration': 'Your own calls replayed on the model you must move to, several trials a side, and a go or no-go that names each lost case.',
}

/** The art panel for a page: an explainer frame (a file), the mark, or a short list. */
function art(e: Entry, explainerPng?: string): string {
  if (explainerPng) return `<div class="art scene"><img src="${pathToFileURL(explainerPng).href}" alt=""></div>`
  if (e.page === 'stacks' || e.page === 'platform') {
    const rows = STACKS.map(
      (o, i) => `<li><span class="sq" style="background:${BRAND_PLATES[i % 4]}"></span><div><b>${esc(o.name)} Stack</b><span>${esc(CARD_LINES[o.id] ?? o.summary)}</span></div></li>`,
    ).join('')
    return `<div class="art list"><ul>${rows}</ul></div>`
  }
  // A brief shows the person who could build it; the Ideas page, six of them (AI-generated models; the Privacy page says so).
  const face = (f: string) => pathToFileURL(join(HUB, 'public/ideas/faces', `${f}.jpg`)).href
  const idea = e.page === 'idea' ? ideaBySlug(e.slug ?? '') : undefined
  if (idea) return `<div class="art face"><img src="${face(ideaPerson(idea).face)}" alt=""></div>`
  if (e.page === 'role') return `<div class="art face"><img src="${face(roleFace(e.slug ?? ''))}" alt=""></div>`
  if (e.page === 'roles') return `<div class="art faces">${ROLES.slice(0, 6).map((r) => `<img src="${face(roleFace(r.role))}" alt="">`).join('')}</div>`
  if (e.page === 'ideas') return `<div class="art faces">${IDEA_CAST.slice(0, 6).map((c) => `<img src="${face(c.face)}" alt="">`).join('')}</div>`
  return `<div class="art mark">${markSvg({ size: e.page === 'home' ? 380 : 320 })}</div>`
}

function cardHtml(e: Entry, c: Card, explainerPng?: string): string {
  const size = c.title.length > 56 ? 44 : c.title.length > 40 ? 50 : c.title.length > 24 ? 58 : 66
  return `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#f5f6f7;color:${INK};font-family:Sans;display:flex}
.text{width:660px;padding:52px 44px 46px 64px;display:flex;flex-direction:column}
.brand{display:flex;align-items:center;gap:12px;font-family:Serif;font-size:30px}
h1{margin-top:44px;font-family:Serif;font-weight:500;font-size:${size}px;line-height:1.08;letter-spacing:-0.01em}
p{margin-top:22px;font-size:26px;line-height:1.42;color:${INK2}}
.foot{margin-top:auto;border-top:1px solid ${LINE};padding-top:18px;font-size:21px;color:${INK3}}
.art{flex:1;background:#fff;border-left:1px solid ${LINE};display:flex;align-items:center;justify-content:center;overflow:hidden}
.art.face img{width:100%;height:100%;object-fit:cover;object-position:50% 18%}
.art.faces{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,1fr);align-items:stretch}
.art.faces img{width:100%;height:100%;min-height:0;object-fit:cover;object-position:50% 18%}
.art.scene{padding:28px}
.art.scene img{max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain}
.art.list{flex-direction:column;align-items:flex-start;justify-content:center;gap:26px;padding:0 48px}
.art.list ul{list-style:none;display:flex;flex-direction:column;gap:22px}
.art.list li{display:flex;gap:16px;align-items:flex-start}
.art.list .sq{width:16px;height:16px;border-radius:3px;margin-top:9px;flex:none}
.art.list b{display:block;font-family:Serif;font-weight:500;font-size:30px;line-height:1.2}
.art.list span{display:block;margin-top:4px;font-size:20px;line-height:1.35;color:${INK2}}
</style></head><body>
<div class="text"><div class="brand">${markSvg({ size: 52 })}${SITE_NAME}</div><h1>${esc(c.title)}</h1><p>${esc(c.description)}</p>
<div class="foot">${SITE_ORIGIN.replace(/^https:\/\//, '')}/${esc(c.path)}</div></div>${art(e, explainerPng)}</body></html>`
}

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
await ctx.route(/^https?:/, (r) => r.abort())
const page = await ctx.newPage()

// Each track's explainer, iso view at its first step, as a still
const explainers = new Map<string, string>()
for (const t of TRACKS) {
  const ex = EXPLAINERS[t.id]
  if (!ex) continue
  const doc = join(TMP, `card-scene-${t.id}.html`)
  writeFileSync(doc, renderScene(ex.scene, 'iso', { embed: true }))
  await page.goto(pathToFileURL(doc).href)
  await page.waitForTimeout(400)
  const out = join(TMP, `card-scene-${t.id}.png`)
  // The same 16:10 still as the story figures (iso-still.ts): the drawing fitted, the blueprint to every edge.
  await page.evaluate(fitIsoStill)
  await page.waitForTimeout(150)
  await page.locator('.canvas').screenshot({ path: out })
  explainers.set(t.id, out)
  // The same still is each track's picture on the home page's track list (sections.tsx TrackList).
  copyFileSync(out, join(HUB, 'public/explainers', `${t.id}.png`))
  console.log(`public/explainers/${t.id}.png`)
}

await page.setViewportSize({ width: 1200, height: 630 })
const cards = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
await cards.route(/^https?:/, (r) => r.abort())
const cardPage = await cards.newPage()
const manifest: Record<string, Card> = {}
for (const e of entries().filter(needsCard)) {
  const c = card(e)
  const name = cardName(e.file)
  const doc = join(TMP, `card-${name}.html`)
  const track = e.page === 'track' ? e.slug : e.page === 'stack' ? STACKS.find((s) => s.id === e.slug)?.track : undefined
  writeFileSync(doc, cardHtml(e, c, track ? explainers.get(track) : undefined))
  await cardPage.goto(pathToFileURL(doc).href)
  await cardPage.evaluate(() => document.fonts.ready)
  await cardPage.waitForTimeout(100)
  const overflow = await cardPage.evaluate(() => document.querySelector('.text')!.scrollHeight > 630)
  if (overflow) throw new Error(`${name}: the card's text runs past 630px; shorten the title or description`)
  await cardPage.screenshot({ path: join(HUB, `public/og/${name}.png`), clip: { x: 0, y: 0, width: 1200, height: 630 } })
  manifest[name] = c
  console.log(`public/og/${name}.png`)
}
await browser.close()
writeFileSync(join(HUB, 'src/og-cards.json'), JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 1) + '\n')
