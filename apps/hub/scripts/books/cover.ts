/**
 * Book covers, drawn with Playwright from the lab-kit palette, fonts and mark (DESIGN.md): the flat cover (1600×2560,
 * the shape Kindle and Apple Books want) and the same cover as a 3D book for the landing pages and emails.
 */
import { titleCase, type Book } from '@stackassay/pages/books'
import { markSvg } from '../../../../packages/lab-kit/src/brand'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Each book's leather, so the four read as a set on a shelf: [base, deep]. */
const LEATHER: Record<string, [string, string]> = {
  'agent-harnesses': ['#83302a', '#4a1814'],
  'software-factories': ['#2f5a45', '#173326'],
  'agent-simulation': ['#2e4570', '#16243f'],
  'assay-platform': ['#4a4239', '#221e1a'],
}
const leather = (slug: string) => LEATHER[slug] ?? LEATHER['assay-platform']

/** The cover's size: a hardback's proportions (about 1 : 1.45), not a phone screen's. */
export const COVER = { w: 1650, h: 2400 }

const GOLD = 'linear-gradient(170deg,#8a6424 0%,#e9cf8a 28%,#b48a3e 46%,#f6e3a8 62%,#9c7430 82%,#d9b86a 100%)'
/** Fine grain for the leather: SVG noise, tiled. */
const GRAIN = `url("data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0"/></filter><rect width="400" height="400" filter="url(#n)"/></svg>')}")`
const PEBBLE = `url("data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><filter id="p"><feTurbulence type="turbulence" baseFrequency=".035" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .07 0"/></filter><rect width="600" height="600" filter="url(#p)"/></svg>')}")`

export function coverHtml(book: Book, _heroUrl: string, fonts: string): string {
  const [base, deep] = leather(book.slug)
  // The mark as a gold-foil seal: its shape as a mask over the foil gradient (foil carries no colours of its own).
  const mark = `url("data:image/svg+xml;utf8,${encodeURIComponent(markSvg())}")`
  const titleSize = book.title.length > 16 ? 190 : 230
  return `<!doctype html><html><head><meta charset="utf-8"><style>${fonts}
*{box-sizing:border-box;margin:0}
html,body{width:${COVER.w}px;height:${COVER.h}px}
body{position:relative;overflow:hidden;font-family:'Serif';color:#e8d9b5;
  background:${GRAIN},${PEBBLE},radial-gradient(ellipse 95% 80% at 42% 36%,${base} 0%,${base} 35%,${deep} 100%)}
body::after{content:'';position:absolute;inset:0;box-shadow:inset 0 0 120px rgba(0,0,0,.42),inset 18px 0 30px -10px rgba(0,0,0,.5)}
.blind{position:absolute;inset:90px;border-radius:14px;box-shadow:inset 0 3px 4px rgba(0,0,0,.55),0 2px 1px rgba(255,255,255,.07)}
.blind.two{inset:118px;border-radius:8px}
.gilt{position:absolute;inset:150px;border:4px solid transparent;border-radius:4px;background:${GOLD} border-box;-webkit-mask:linear-gradient(#000 0 0) padding-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;opacity:.9}
.foil{background:${GOLD};-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 1px rgba(0,0,0,.6)) drop-shadow(0 -1px 0 rgba(255,240,200,.15))}
.inner{position:absolute;inset:150px;padding:140px 110px 130px;display:flex;flex-direction:column;align-items:center;text-align:center}
.house{font-size:78px;font-weight:600}
.orn{display:flex;align-items:center;gap:28px;margin-top:150px;width:62%}
.orn i{flex:1;height:4px;background:${GOLD}}
.orn b{width:24px;height:24px;transform:rotate(45deg);background:${GOLD}}
h1{font-weight:600;font-size:${titleSize}px;line-height:1.02;letter-spacing:-0.005em;margin-top:90px}
.sub{font-family:'Sans';font-size:66px;font-weight:500;line-height:1.38;color:#f3e7c9;margin-top:100px;max-width:1150px;text-wrap:balance;text-shadow:0 2px 3px rgba(0,0,0,.45)}
.seal{margin-top:auto;width:260px;height:260px;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 4px 6px rgba(0,0,0,.6),0 2px 1px rgba(255,255,255,.08)}
.seal div{width:150px;height:150px;background:${GOLD};-webkit-mask:${mark} center/contain no-repeat;mask:${mark} center/contain no-repeat;filter:drop-shadow(0 2px 1px rgba(0,0,0,.6))}
.foot{margin-top:90px;font-size:60px;font-weight:600}
</style></head><body>
<div class="blind"></div><div class="blind two"></div><div class="gilt"></div>
<div class="inner">
<div class="house foil">Stack Assay</div>
<div class="orn"><i></i><b></b><i></i></div>
<h1 class="foil">${esc(titleCase(book.title))}</h1>
<p class="sub">${esc(book.subtitle)}</p>
<div class="seal"><div></div></div>
<div class="foot foil">A lab book &middot; version ${book.version}</div>
</div>
</body></html>`
}

/** The cover as a standing hardback: leather boards, raised bands on the spine, gilt page edges. */
export function cover3dHtml(coverUrl: string, slug = ''): string {
  const [base, deep] = leather(slug)
  const w = 560
  const h = Math.round((w * COVER.h) / COVER.w)
  const d = 64
  return `<!doctype html><html><head><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}
html,body{width:900px;height:1000px;background:transparent}
.stage{width:900px;height:1000px;display:flex;align-items:center;justify-content:center;perspective:2600px}
.book{position:relative;width:${w}px;height:${h}px;transform-style:preserve-3d;transform:rotateY(-18deg) rotateX(3deg)}
.face{position:absolute;top:0;left:0;backface-visibility:hidden}
.front{width:${w}px;height:${h}px;border-radius:3px 8px 8px 3px;transform:translateZ(${d / 2}px);
  background:linear-gradient(112deg,rgba(255,255,255,0) 28%,rgba(255,240,220,.12) 42%,rgba(255,255,255,0) 56%),linear-gradient(90deg,rgba(0,0,0,.55) 0,rgba(255,255,255,.07) 14px,rgba(0,0,0,.25) 26px,rgba(0,0,0,0) 40px),url(${coverUrl}) center/cover}
.back{width:${w}px;height:${h}px;background:${deep};border-radius:8px 3px 3px 8px;transform:rotateY(180deg) translateZ(${d / 2}px)}
.pages{width:${d - 8}px;height:${h - 14}px;top:7px;left:${w / 2 - (d - 8) / 2}px;transform:rotateY(90deg) translateZ(${w / 2 - 6}px);
  background:linear-gradient(180deg,rgba(60,40,10,.35),rgba(0,0,0,0) 10%,rgba(255,245,210,.25) 45%,rgba(0,0,0,0) 70%,rgba(60,40,10,.4)),repeating-linear-gradient(90deg,rgba(120,85,30,.18) 0 1px,rgba(0,0,0,0) 1px 4px),linear-gradient(90deg,#b8924a,#e6cd8c 40%,#d4b26a 70%,#a98440)}
.spine{width:${d}px;height:${h}px;left:${w / 2 - d / 2}px;transform:rotateY(-90deg) translateZ(${w / 2}px);border-radius:6px;
  background:repeating-linear-gradient(180deg,transparent 0 ${Math.round(h * 0.18)}px,rgba(0,0,0,.45) ${Math.round(h * 0.18)}px ${Math.round(h * 0.18) + 3}px,rgba(255,255,255,.12) ${Math.round(h * 0.18) + 3}px ${Math.round(h * 0.18) + 6}px,transparent ${Math.round(h * 0.18) + 6}px ${Math.round(h * 0.2)}px),linear-gradient(90deg,${deep},${base} 50%,${deep})}
.floor{position:absolute;left:50%;top:50%;width:${w * 1.2}px;height:80px;margin-left:-${w * 0.58}px;margin-top:${h / 2 - 26}px;background:radial-gradient(ellipse at center,rgba(22,24,27,.42),rgba(22,24,27,0) 70%);filter:blur(10px)}
</style></head><body><div class="stage"><div class="floor"></div><div class="book"><div class="face back"></div><div class="face spine"></div><div class="face pages"></div><div class="face front"></div></div></div></body></html>`
}
