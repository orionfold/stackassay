/**
 * Experiment 6 (Tell audit), generated pages: render every Experiment 5 page (plus the banned-tells arm) in Chromium
 * with the network blocked and count the catalogued AI design tells from computed styles. No model calls.
 *
 *   pnpm --filter design-systems-lab record:tells
 *
 * What a brand file prescribes is not the model's tell: in the arms that see the brand (brand, banned), the brand's own
 * faces do not count as T4 (some chose Fraunces or Space Grotesk) and a brand with a cream surface and a serif display
 * face does not count as T16. The plain and guide arms never see the brand, so there those choices are the model's.
 * Results: src/traces/tells-generated.json. The site audit (before/after) comes from `pnpm audit:site -- --out`.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { collectSnapshot } from '@stackassay/lab-kit/tells/collect'
import { detectTells, oklch } from '@stackassay/lab-kit/tells'
import { BRAND_BRIEFS } from '../src/lib/brands'
import type { SlopRun, TellGeneratedRun } from '../src/traces/types'

const OUT = new URL('../src/traces/tells-generated.json', import.meta.url)
const SLOP = JSON.parse(readFileSync(new URL('../src/traces/slop.json', import.meta.url), 'utf8')) as { runs: SlopRun[] }
const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })
await context.route('**/*', (route) => (route.request().url().startsWith('data:') || route.request().url() === 'about:blank' ? route.continue() : route.abort()))
const page = await context.newPage()

const out: TellGeneratedRun[] = []
for (const r of SLOP.runs.filter((x) => !x.error && x.html)) {
  const brand = BRAND_BRIEFS.find((b) => b.id === r.brief)!
  await page.setContent(r.html, { waitUntil: 'load' })
  const report = detectTells(await page.evaluate(collectSnapshot as () => ReturnType<typeof collectSnapshot>))
  const own = [brand.display, brand.body].map((f) => f.toLowerCase())
  const drop = new Set<string>()
  const t4 = report.tells.find((t) => t.id === 'T4')
  if (t4 && t4.examples.every((e) => own.includes(e.split(': ')[1]))) drop.add('T4')
  if (r.arm === 'brand' || r.arm === 'banned') {
    const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    const surface = oklch(hex(brand.colors[3]))
    const cream = surface.l >= 0.93 && surface.c >= 0.0035 && surface.h >= 55 && surface.h <= 110
    if (cream && /serif/i.test(brand.display) && !/sans/i.test(brand.display)) drop.add('T16')
    if (cream && ['fraunces', 'dm serif display', 'playfair display'].includes(brand.display.toLowerCase())) drop.add('T16')
  }
  if (drop.size) {
    report.tells = report.tells.filter((t) => !drop.has(t.id))
    report.blocking = report.blocking.filter((id) => !drop.has(id))
    report.distinct = report.tells.length
    report.tier = report.distinct >= 4 ? 'high' : report.distinct >= 2 ? 'medium' : 'low'
  }
  out.push({ brief: r.brief, arm: r.arm, model: r.model, run: r.run, ...report })
  console.log(`${r.brief.padEnd(9)} ${r.model.padEnd(6)} ${r.arm.padEnd(6)} r${r.run}  ${String(report.distinct).padStart(2)} ${report.tier.padEnd(6)} ${report.tells.map((t) => t.id).join(' ')}`)
}
writeFileSync(OUT, JSON.stringify({ scoredAt: new Date().toISOString(), runs: out }, null, 1) + '\n')
const by = (arm: string) => out.filter((x) => x.arm === arm)
for (const arm of ['plain', 'guide', 'brand', 'banned']) {
  const xs = by(arm)
  if (!xs.length) continue
  console.log(`${arm.padEnd(7)} n=${xs.length}  mean distinct ${(xs.reduce((s, x) => s + x.distinct, 0) / xs.length).toFixed(2)}  high ${xs.filter((x) => x.tier === 'high').length}`)
}
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 5000))])
process.exit(0)
