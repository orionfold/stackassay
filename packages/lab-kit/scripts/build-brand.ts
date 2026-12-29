/**
 * Build the brand assets from the mark in src/brand.ts (ADR 0036): favicons, app icons, the web manifest, the press
 * kit's marks and lockups, and the social avatars and banners. Rasters are drawn with Playwright (offline).
 *
 *   pnpm --filter @stackassay/lab-kit build:brand
 *
 * Writes into apps/hub/public (served at the site root and /brand/) and each lab's public/favicon.svg.
 */
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { markSvg } from '../src/brand'

const REPO = new URL('../../../', import.meta.url).pathname
const PUBLIC = join(REPO, 'apps/hub/public')
const BRAND = join(PUBLIC, 'brand')
const TMP = join(REPO, '.stories', 'tmp')
mkdirSync(BRAND, { recursive: true })
mkdirSync(TMP, { recursive: true })

const INK = '#16181b'
const PAPER = '#f5f6f7'
const PAGE_BG = '#f9fafb' // tokens bg: the site's page colour
const INK2 = '#474c54'
const TAGLINE = 'Measure your AI Stack before you build on it.'

const require = createRequire(join(REPO, 'packages/lab-kit/package.json'))
const font = (pkg: string, file: string) => pathToFileURL(join(dirname(require.resolve(`${pkg}/package.json`)), 'files', file)).href
const FONTS = `@font-face{font-family:'Serif';src:url(${font('@fontsource-variable/source-serif-4', 'source-serif-4-latin-opsz-normal.woff2')})}@font-face{font-family:'Sans';src:url(${font('@fontsource-variable/source-sans-3', 'source-sans-3-latin-wght-normal.woff2')}) format('woff2');font-weight:300 900}`

const write = (path: string, text: string) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
  console.log(path.slice(REPO.length))
}

// SVGs: the scalable favicon and the press kit's marks
// Favicons crop to the drawing: browsers draw tab icons at 16 px, and a margin made ours look smaller than others.
const favicon = markSvg({ title: 'Stack Assay', tight: true })
write(join(PUBLIC, 'favicon.svg'), favicon + '\n')
for (const lab of readdirSync(join(REPO, 'labs'))) write(join(REPO, 'labs', lab, 'public/favicon.svg'), favicon + '\n')
write(join(BRAND, 'stack-assay-mark.svg'), markSvg({ title: 'Stack Assay' }) + '\n')
write(join(BRAND, 'stack-assay-mark-grey.svg'), markSvg({ title: 'Stack Assay', mode: 'grey' }) + '\n')
write(join(BRAND, 'stack-assay-mark-grey-on-dark.svg'), markSvg({ title: 'Stack Assay', mode: 'grey', ground: 'dark' }) + '\n')
write(join(BRAND, 'stack-assay-icon.svg'), markSvg({ title: 'Stack Assay', background: INK }) + '\n')

const browser = await chromium.launch()
const ctx = await browser.newContext({ deviceScaleFactor: 1, reducedMotion: 'reduce' })
await ctx.route(/^https?:/, (r) => r.abort())
const page = await ctx.newPage()

async function png(html: string, w: number, h: number, out: string, transparent = false): Promise<Buffer> {
  const doc = join(TMP, `brand-${w}x${h}.html`)
  writeFileSync(doc, `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}*{margin:0;box-sizing:border-box}html,body{width:${w}px;height:${h}px;${transparent ? 'background:transparent' : ''}}svg{display:block}</style></head><body>${html}</body></html>`)
  await page.setViewportSize({ width: w, height: h })
  await page.goto(pathToFileURL(doc).href)
  await page.evaluate(() => document.fonts.ready)
  const buf = await page.screenshot({ clip: { x: 0, y: 0, width: w, height: h }, omitBackground: transparent })
  if (out) {
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, buf)
    console.log(out.slice(REPO.length))
  }
  return buf
}
const sized = (size: number, opts: Parameters<typeof markSvg>[0] = {}) => markSvg({ ...opts, size })

// Favicon .ico: 16, 32 and 48 px PNGs in one file
const icoSizes = [16, 32, 48]
const icoPngs = []
for (const s of icoSizes) icoPngs.push(await png(sized(s, { tight: true }), s, s, '', true))
const header = Buffer.alloc(6 + 16 * icoSizes.length)
header.writeUInt16LE(0, 0)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(icoSizes.length, 4)
let offset = header.length
icoSizes.forEach((s, i) => {
  const e = 6 + 16 * i
  header.writeUInt8(s, e)
  header.writeUInt8(s, e + 1)
  header.writeUInt16LE(1, e + 4)
  header.writeUInt16LE(32, e + 6)
  header.writeUInt32LE(icoPngs[i].length, e + 8)
  header.writeUInt32LE(offset, e + 12)
  offset += icoPngs[i].length
})
writeFileSync(join(PUBLIC, 'favicon.ico'), Buffer.concat([header, ...icoPngs]))
console.log('apps/hub/public/favicon.ico')

// App icons: full-bleed ink, the mark inside the maskable safe zone
await png(sized(180, { background: INK }), 180, 180, join(PUBLIC, 'apple-touch-icon.png'))
await png(sized(192, { background: INK }), 192, 192, join(PUBLIC, 'icon-192.png'))
await png(sized(512, { background: INK }), 512, 512, join(PUBLIC, 'icon-512.png'))
write(
  join(PUBLIC, 'site.webmanifest'),
  JSON.stringify(
    {
      name: 'Stack Assay',
      short_name: 'Stack Assay',
      description: 'An independent lab that measures AI stacks on real tasks before teams build on them.',
      start_url: '/',
      display: 'browser',
      background_color: PAGE_BG,
      theme_color: PAGE_BG,
      icons: [
        { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
        { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' },
      ],
    },
    null,
    1,
  ) + '\n',
)

// Press kit rasters
await png(sized(1024), 1024, 1024, join(BRAND, 'stack-assay-mark-1024.png'), true)
await png(sized(512), 512, 512, join(BRAND, 'stack-assay-mark-512.png'), true)
await png(sized(1024, { mode: 'grey' }), 1024, 1024, join(BRAND, 'stack-assay-mark-grey-1024.png'), true)
const lockup = (bg: string, fg: string, mode: 'colour' | 'grey', ground: 'light' | 'dark') =>
  `<div style="width:1200px;height:400px;background:${bg};display:flex;align-items:center;justify-content:center;gap:40px">${sized(220, { mode, ground })}<span style="font-family:Serif;font-weight:500;font-size:120px;color:${fg};letter-spacing:-0.01em">Stack Assay</span></div>`
await png(lockup(PAPER, INK, 'colour', 'light'), 1200, 400, join(BRAND, 'stack-assay-lockup.png'))
await png(lockup(INK, PAPER, 'colour', 'dark'), 1200, 400, join(BRAND, 'stack-assay-lockup-on-dark.png'))
await png(lockup(PAPER, INK, 'grey', 'light'), 1200, 400, join(BRAND, 'stack-assay-lockup-grey.png'))
await png(lockup(INK, PAPER, 'grey', 'dark'), 1200, 400, join(BRAND, 'stack-assay-lockup-grey-on-dark.png'))
// For Stripe's checkout, portal, receipts and invoices: cropped to the drawing on transparent, wordmark large. Stripe
// fits a logo into a short slot, so any margin in the image makes the mark and wordmark small.
await png(
  `<div style="width:1080px;height:240px;display:flex;align-items:center;gap:36px">${markSvg({ size: 240, tight: true })}<span style="font-family:Serif;font-weight:500;font-size:168px;line-height:1;color:${INK};letter-spacing:-0.01em;white-space:nowrap">Stack Assay</span></div>`,
  1080,
  240,
  join(BRAND, 'stack-assay-lockup-stripe.png'),
  true,
)

// Social: avatars (X crops to a circle, LinkedIn to a square) and banners
await png(sized(400, { background: INK }), 400, 400, join(BRAND, 'social/avatar-400.png'))
await png(sized(400, { background: PAPER }), 400, 400, join(BRAND, 'social/avatar-400-light.png'))
const banner = (w: number, h: number, padLeft: number) =>
  `<div style="width:${w}px;height:${h}px;background:${PAPER};display:flex;align-items:center;padding-left:${padLeft}px;gap:${Math.round(h * 0.09)}px;border-bottom:1px solid #dadee3">${sized(Math.round(h * 0.56))}<div><div style="font-family:Serif;font-weight:500;font-size:${Math.round(h * 0.17)}px;color:${INK};line-height:1.05">Stack Assay</div><div style="margin-top:${Math.round(h * 0.04)}px;font-family:Sans;font-size:${Math.round(h * 0.075)}px;color:${INK2}">${TAGLINE}</div><div style="margin-top:${Math.round(h * 0.03)}px;font-family:Sans;font-size:${Math.round(h * 0.055)}px;color:#5b616a">stackassay.com</div></div></div>`
// X puts the avatar over the banner's lower left, so the content sits right of it
await png(banner(1500, 500, 400), 1500, 500, join(BRAND, 'social/x-banner-1500x500.png'))
// LinkedIn's company page avatar overlaps the lower left too
await png(banner(1584, 396, 380), 1584, 396, join(BRAND, 'social/linkedin-banner-1584x396.png'))

await browser.close()
