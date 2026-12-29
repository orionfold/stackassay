/**
 * Capture the story figures and Open Graph cards with Playwright (ADR 0034). Explainer frames are drawn by the scene
 * player at runtime, so each figure is the embedded explainer stepped to its frame with motion off, saved as a PNG
 * (the same file serves the page, the PDF, the Markdown copy and email). Offline; no network.
 *
 *   pnpm --filter @stackassay/hub stories:figures
 */
import { renderScene, type View } from '@stackassay/scenes'
import { fitIsoStill } from '../iso-still'
import { EXPLAINERS } from '@stackassay/tracks'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, extname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { FONTS, MARK } from '../card-style'
import { compileAll, SCREEN, SITE_ORIGIN, type Compiled } from './compile'
import { figureKey, FIGURES_MANIFEST } from './figures-lib'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { build } from 'vite'
import { REPO } from './refs'

const PUBLIC = join(REPO, 'apps/hub/public')
const TMP = join(REPO, '.stories', 'tmp')
mkdirSync(TMP, { recursive: true })


const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

/** The share card: brand, the story's title and subtitle on the site's paper. No numbers that are not in the title. */
function ogHtml(s: Compiled): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#f5f6f7;color:#16181b;font-family:Sans;display:flex}.text{width:640px;padding:56px 40px 48px 64px;display:flex;flex-direction:column}.art{flex:1;background:#fff;border-left:1px solid #dadee3;display:flex;align-items:center;justify-content:center;overflow:hidden}.art img{width:150%;max-width:none;height:auto;transform:translateY(-4%)}.art.screen{align-items:flex-start;justify-content:flex-start}.art.screen img{width:auto;height:100%;transform:none}
.brand{display:flex;align-items:center;gap:14px;font-family:Serif;font-size:30px}.kind{margin-top:48px;font-size:24px;color:#474c54;font-weight:500}
h1{margin-top:14px;font-family:Serif;font-weight:500;font-size:${s.meta.title.length > 70 ? 42 : 48}px;line-height:1.1}p{margin-top:22px;font-size:26px;line-height:1.4;color:#474c54}
.foot{margin-top:auto;border-top:1px solid #dadee3;padding-top:20px;font-size:21px;color:#5b616a}</style></head><body>
<div class="text"><div class="brand">${MARK}Stack Assay</div><div class="kind">Lab story: ${esc(s.meta.kind)}</div><h1>${esc(s.meta.title)}</h1><div class="foot">${SITE_ORIGIN.replace(/^https:\/\//, '')}/stories</div></div><div class="art${s.meta.hero.scene === SCREEN ? ' screen' : ''}"><img src="${pathToFileURL(join(PUBLIC, s.hero.file)).href}" alt=""></div></body></html>`
}

/**
 * The 3D view is the hub's React component, so 3D figures come from a small page built with the hub's own Vite plugins
 * (React, Tailwind, the hub's CSS): it mounts Scene3D for `?scene=<track>`, then the capture steps it like a reader.
 * The page is built into a gitignored folder inside the hub (so workspace packages resolve) and served to Chromium
 * from disk through a fake origin.
 */
const HUB = join(REPO, 'apps/hub')
const ENTRY = join(HUB, '.figures-3d')
const DIST = join(TMP, '3d')
const ORIGIN3D = 'http://figures.local'
async function build3d() {
  mkdirSync(ENTRY, { recursive: true })
  writeFileSync(join(ENTRY, 'index.html'), '<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body class="bg-white"><div id="root" style="width:1200px"></div><script type="module" src="./main.tsx"></script></body></html>')
  writeFileSync(
    join(ENTRY, 'main.tsx'),
    "import '../src/index.css'\nimport { Scene3D } from '@stackassay/scenes/3d'\nimport { EXPLAINERS } from '@stackassay/tracks'\nimport { createRoot } from 'react-dom/client'\n" +
      "const id = new URLSearchParams(location.search).get('scene') ?? ''\ncreateRoot(document.getElementById('root')!).render(<Scene3D scene={EXPLAINERS[id].scene} height={720} bleed />)\n",
  )
  try {
    await build({ configFile: false, root: HUB, base: './', logLevel: 'warn', plugins: [react(), tailwindcss()], resolve: { dedupe: ['react', 'react-dom'] }, build: { outDir: DIST, emptyOutDir: true, rollupOptions: { input: join(ENTRY, 'index.html') } } })
  } finally {
    rmSync(ENTRY, { recursive: true, force: true })
  }
}
const MIME: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png' }

const all = compileAll()
const need3d = all.some((s) => [s.meta.hero, ...s.figures].some((f) => f.view === '3d'))
if (need3d) await build3d()
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' })
await ctx.route(/^https?:/, (r) => r.abort())
// Registered last, so it wins for the 3D page's fake origin; everything else stays offline.
await ctx.route(`${ORIGIN3D}/**`, (r) => {
  const rel = new URL(r.request().url()).pathname.replace(/^\//, '') || 'index.html'
  const file = join(DIST, rel.startsWith('.figures-3d/') ? rel : rel)
  try {
    r.fulfill({ status: 200, contentType: MIME[extname(file)] ?? 'application/octet-stream', body: readFileSync(file) })
  } catch {
    r.fulfill({ status: 404, body: '' })
  }
})
const page = await ctx.newPage()
const manifest: Record<string, string> = {}

// A Platform screenshot hero is a file already (public/platform/screens/), not a frame to draw.
const frames = all.flatMap((s) => [...s.figures, ...(s.meta.hero.scene === SCREEN ? [] : [{ file: s.hero.file, ...s.meta.hero }])])
const figures = new Map(frames.map((f) => [f.file, f]))
for (const f of figures.values()) {
  const out = join(PUBLIC, f.file)
  mkdirSync(dirname(out), { recursive: true })
  if (f.view === '3d') {
    await page.goto(`${ORIGIN3D}/.figures-3d/index.html?scene=${f.scene}`)
    await page.waitForSelector('canvas')
    for (let i = 1; i < f.step; i++) await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.waitForTimeout(1500)
    // The scene's host holds the canvas and its labels; the turning dial beside it stays out of the picture.
    const host = page.locator('canvas').locator('xpath=..')
    await host.evaluate((el) => ((el.nextElementSibling as HTMLElement | null)?.style.setProperty('display', 'none')))
    await host.screenshot({ path: out })
    manifest[f.file] = figureKey(f.scene, f.view, f.step)
    console.log(f.file)
    continue
  }
  const doc = join(TMP, `${f.scene}-${f.view}.html`)
  writeFileSync(doc, renderScene(EXPLAINERS[f.scene].scene, f.view as View, { embed: true }))
  await page.goto(pathToFileURL(doc).href)
  for (let i = 1; i < f.step; i++) await page.click('#next')
  // Iso figures are 16:10 (1200 x 750), the drawing scaled to fit and centred, the blueprint to every edge, so a story's
  // hero, its list picture and its figures all fill their frames the same way (DESIGN.md, Isometric pictures).
  if (f.view === 'iso') await page.evaluate(fitIsoStill)
  await page.waitForTimeout(500)
  await page.locator('.canvas').screenshot({ path: out })
  manifest[f.file] = figureKey(f.scene, f.view, f.step)
  console.log(f.file)
}

await page.setViewportSize({ width: 1200, height: 630 })
for (const s of all) {
  const doc = join(TMP, `og-${s.meta.slug}.html`)
  writeFileSync(doc, ogHtml(s))
  await page.goto(pathToFileURL(doc).href)
  await page.evaluate(() => document.fonts.ready)
  const out = join(PUBLIC, `stories/og/${s.meta.slug}.png`)
  mkdirSync(dirname(out), { recursive: true })
  await page.screenshot({ path: out, clip: { x: 0, y: 0, width: 1200, height: 630 }, scale: 'css' })
  console.log(out.slice(PUBLIC.length))
}
await browser.close()
writeFileSync(FIGURES_MANIFEST, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 1) + '\n')
