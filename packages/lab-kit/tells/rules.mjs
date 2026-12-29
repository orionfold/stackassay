/**
 * AI design tells: deterministic rules over a rendered page (design systems track, Experiment 6; ADR 0020).
 *
 * The catalogue comes from public sources, cited per rule in TELLS. The method follows Krebs's Show HN study: read
 * computed styles from the DOM, no model. `collect.mjs` runs in the browser and returns a snapshot; `detectTells`
 * here is pure, so the rules are unit-tested on synthetic snapshots.
 *
 * Opt out for an intentional use: put data-tell-ok="T1" (space-separated ids) on the element. Keep a reason nearby.
 */

/** @typedef {{ id: string, name: string, why: string, blocking: boolean, sources: string[] }} Tell */

const K = 'https://adriankrebs.ch/blog/design-slop/'
const I = 'https://impeccable.style/slop'
const A = 'https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md'
const AB = 'https://claude.com/blog/improving-frontend-design-through-skills'

/** @type {Tell[]} */
export const TELLS = [
  { id: 'T1', name: 'One-edge accent stripe on a card', why: 'An accent with no status turns a card into something that looks like an alert', blocking: true, sources: [K, I] },
  { id: 'T2', name: 'Violet or indigo colour', why: 'The most common default in training data', blocking: true, sources: [AB, K, I] },
  { id: 'T3', name: 'Gradient text', why: 'Decoration standing in for hierarchy', blocking: true, sources: [I] },
  { id: 'T4', name: 'A font models reach for by default', why: 'Unrelated products end up looking alike', blocking: true, sources: [AB, K, I] },
  { id: 'T5', name: 'Italic or coloured accent word in the headline', why: 'A borrowed editorial shortcut', blocking: true, sources: [A, K, I] },
  { id: 'T6', name: 'Tracked all-caps label above headings', why: 'Template chrome whatever the subject', blocking: true, sources: [A, K, I] },
  { id: 'T7', name: 'Pill badge above the main headline', why: 'Looks clickable and competes with the message', blocking: true, sources: [K, I] },
  { id: 'T9', name: 'One radius on every card (the card kit)', why: 'One radius regardless of hierarchy', blocking: false, sources: [A] },
  { id: 'T10', name: 'Cards nested in cards', why: 'Extra depth and noise', blocking: false, sources: [I] },
  { id: 'T11', name: 'Glass, glow or coloured shadow', why: 'Atmosphere as decoration', blocking: true, sources: [K, I] },
  { id: 'T12', name: 'Emoji as icons', why: 'Stands in for a chosen icon system', blocking: true, sources: [K] },
  { id: 'T13', name: 'Stat banner row or fake numbered labels', why: 'Big numbers with small labels three across, or 01/02/03 on items that are not a sequence: landing-page templates', blocking: true, sources: [K, I, A] },
  { id: 'T16', name: 'Cream paper with a serif display face', why: 'The newer default Anthropic now calls out by name; Impeccable flags cream as a stand-in for a palette', blocking: true, sources: [A, I] },
  { id: 'T19', name: 'Arrow glyph on buttons and links ("Open →")', why: 'Named in Anthropic’s list of newer defaults', blocking: true, sources: [A] },
  { id: 'T20', name: 'Middle-dot meta strings ("A · B · C")', why: 'Named in Anthropic’s list of newer defaults; reported, not gated, as only one source names it', blocking: false, sources: [A] },
]

/** Faces models reach for (Krebs: Inter, Space Grotesk, Instrument Serif, Geist; Impeccable: Inter, Geist), plus
 * Fraunces, which the design systems track saw replace Inter once Inter was banned (Experiment 5). */
export const DEFAULT_FONTS = ['inter', 'geist', 'space grotesk', 'instrument serif', 'fraunces', 'roboto', 'arial', 'helvetica', 'helvetica neue', 'system-ui', '-apple-system', 'blinkmacsystemfont', 'segoe ui', 'poppins', 'open sans', 'montserrat']

// ---------- colour

/** Parse a computed CSS colour (rgb/rgba, as getComputedStyle returns) to [r, g, b, a] in 0–1. */
export function parseRgb(s) {
  const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/.exec(s ?? '')
  if (!m) return null
  const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4])
  return [m[1] / 255, m[2] / 255, m[3] / 255, a]
}

/** sRGB (0–1) to OKLCH { l, c, h }. */
export function oklch([r, g, b]) {
  const lin = (u) => (u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4)
  const [R, G, B] = [lin(r), lin(g), lin(b)]
  const l_ = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
  const m_ = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
  const s_ = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_
  const bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_
  const c = Math.hypot(a, bb)
  const h = ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360
  return { l: L, c, h }
}

const color = (s) => {
  const p = parseRgb(s)
  return p && p[3] > 0.05 ? { ...oklch(p), a: p[3] } : null
}
const chromatic = (s, min = 0.04) => (color(s)?.c ?? 0) >= min
const violet = (s) => {
  const c = color(s)
  return !!c && c.c >= 0.08 && c.h >= 265 && c.h <= 320
}
const ok = (el, id) => (el.ok ?? '').split(/\s+/).includes(id)

/** First family of a font-family list, lower case, unquoted. */
export const firstFamily = (f) => (f ?? '').split(',')[0].trim().replace(/^['"]|['"]$/g, '').toLowerCase()

/** Parse box-shadow layers: [{ inset, x, y, blur, spread, color }]. */
export function shadows(s) {
  if (!s || s === 'none') return []
  return s.split(/,(?![^()]*\))/).map((layer) => {
    const col = /(rgba?\([^)]*\))/.exec(layer)?.[1] ?? ''
    const nums = layer.replace(col, '').match(/-?[\d.]+px/g)?.map(parseFloat) ?? []
    return { inset: /inset/.test(layer), x: nums[0] ?? 0, y: nums[1] ?? 0, blur: nums[2] ?? 0, spread: nums[3] ?? 0, color: col }
  })
}

// ---------- element helpers

/** A card-like box: rounded or bordered or shadowed, or a different background from its parent, and big enough. */
function boxed(el, els) {
  const parentBg = el.parent >= 0 ? els[el.parent].bg : null
  const ownBg = color(el.bg)
  const bgDiffers = !!ownBg && ownBg.a > 0.5 && el.bg !== parentBg
  const bordered = el.borders.filter((b) => b.w >= 1).length >= 3
  const shadowed = shadows(el.shadow).some((s) => !s.inset && (s.blur > 0 || s.spread > 0))
  if (['tr', 'td', 'th', 'tbody', 'thead', 'table', 'iframe', 'img', 'input', 'textarea', 'select', 'button'].includes(el.tag)) return false
  // An inset row (a tinted background with a small radius, no border) is the allowed alternative to a nested card.
  return el.w >= 120 && el.h >= 48 && (bordered || shadowed || (bgDiffers && el.radius >= 8))
}

const STATUS_TAGS = new Set(['blockquote', 'td', 'th', 'input', 'textarea', 'select', 'hr'])

/** T1: the stripe as a border or as an inset shadow. Returns the edge, or null. */
export function sideTab(el) {
  if (STATUS_TAGS.has(el.tag) || el.role === 'alert' || el.role === 'status' || (el.role === 'tab' && el.selected)) return null
  if (el.w < 60 || el.h < 32) return null
  const [t, r, b, l] = el.borders
  const pairs = [['top', t, b], ['bottom', b, t], ['left', l, r], ['right', r, l]]
  for (const [edge, s, o] of pairs) if (s.w >= 2 && s.w >= 2 * Math.max(o.w, 0.5) && chromatic(s.c)) return edge
  for (const sh of shadows(el.shadow)) {
    if (!sh.inset || sh.blur > 1 || !chromatic(sh.color)) continue
    if (Math.abs(sh.y) >= 2 && Math.abs(sh.x) < 1) return sh.y > 0 ? 'top' : 'bottom'
    if (Math.abs(sh.x) >= 2 && Math.abs(sh.y) < 1) return sh.x > 0 ? 'left' : 'right'
  }
  return null
}

/**
 * Run every rule over a snapshot from collect.mjs.
 * @param {{ body: { bg: string, font: string, fontSize: number }, html: { bg: string }, elements: any[] }} snap
 * @returns {{ tells: { id: string, count: number, examples: string[] }[], distinct: number, tier: 'low'|'medium'|'high', blocking: string[] }}
 */
export function detectTells(snap) {
  const els = snap.elements
  const found = new Map()
  const hit = (id, el, note) => {
    if (el && ok(el, id)) return
    const f = found.get(id) ?? { id, count: 0, examples: [] }
    f.count++
    if (f.examples.length < 4) f.examples.push(note ?? el?.path ?? '')
    found.set(id, f)
  }
  const bodySize = snap.body.fontSize || 16

  for (const el of els) {
    const edge = sideTab(el)
    if (edge) hit('T1', el, `${el.path} (${edge})`)
    const area = el.w * el.h
    if ((area >= 400 && violet(el.bg)) || (el.borders.some((b) => b.w >= 2 && violet(b.c))) || (el.text && el.fontSize >= 14 && violet(el.color)) || /gradient/.test(el.bgImage ?? '') && (el.bgImage.match(/rgba?\([^)]*\)/g) ?? []).some(violet)) hit('T2', el)
    if (el.bgClip === 'text' && /gradient/.test(el.bgImage ?? '')) hit('T3', el)
    if (el.backdrop && el.backdrop !== 'none') hit('T11', el, `${el.path} (backdrop-filter)`)
    for (const sh of shadows(el.shadow)) if (!sh.inset && sh.blur >= 20 && chromatic(sh.color, 0.06)) hit('T11', el, `${el.path} (coloured shadow)`)
    if (el.text && /\p{Extended_Pictographic}/u.test(el.text) && (el.tag === 'button' || el.tag === 'a' || /^h[1-4]$/.test(el.tag) || el.inNav)) hit('T12', el, `${el.path}: ${el.text.slice(0, 30)}`)
    if (el.text && / · /.test(el.text)) hit('T20', el, `${el.path}: "${el.text.slice(0, 40)}"`)
    if (el.text && (el.tag === 'a' || el.tag === 'button') && /[→➜➔]\s*$/.test(el.text)) hit('T19', el, `${el.path}: "${el.text.slice(0, 30)}"`)
  }

  // T4 fonts: body text and the main headline.
  const h1 = els.find((e) => e.tag === 'h1')
  const bodyFace = firstFamily(snap.body.font)
  if (DEFAULT_FONTS.includes(bodyFace)) hit('T4', null, `body: ${bodyFace}`)
  for (const h of els.filter((e) => /^h[12]$/.test(e.tag)).slice(0, 6)) {
    const face = firstFamily(h.font)
    if (DEFAULT_FONTS.includes(face) && face !== bodyFace) { hit('T4', h, `${h.tag}: ${face}`); break }
  }

  // T5 accent word: a child of the h1 with its own style.
  if (h1) {
    for (const e of els) {
      if (e.headingAncestor !== h1.i || e.i === h1.i || !e.text) continue
      const italic = e.fontStyle === 'italic' && h1.fontStyle !== 'italic'
      const recolour = e.color !== h1.color && chromatic(e.color)
      if (italic || recolour) hit('T5', e, `${e.path}: "${e.text.slice(0, 20)}" (${italic ? 'italic' : 'colour'})`)
    }
  }

  // T6 eyebrows and T7 the hero badge: short labels directly before a heading.
  const headings = els.filter((e) => /^h[1-3]$/.test(e.tag))
  let eyebrows = 0
  for (const e of els) {
    if (e.before === undefined || e.before === null || !e.text || e.text.length > 60) continue
    const target = els[e.before]
    if (e.upper && e.tracking >= 0.05) { eyebrows++; hit('T6', e, `${e.path}: "${e.text.slice(0, 30)}"`) }
    if (target?.tag === 'h1' && e.radius >= e.h / 2 - 1 && e.h > 0 && e.fontSize < bodySize && (chromatic(e.bg) || e.borders.some((b) => b.w >= 1))) hit('T7', e)
  }
  for (const h of headings) if (h.upper && h.tag !== 'h1') { eyebrows++; hit('T6', h, `${h.path}: all-caps heading`) }
  if (found.has('T6') && eyebrows < 2) found.delete('T6')

  // T9 card kit and T10 nested cards.
  const cards = els.filter((e) => boxed(e, els))
  if (cards.length >= 6) {
    const hist = new Map()
    for (const c of cards) hist.set(Math.round(c.radius), (hist.get(Math.round(c.radius)) ?? 0) + 1)
    const [r, n] = [...hist.entries()].sort((a, b) => b[1] - a[1])[0]
    if (r >= 12 && n / cards.length >= 0.8) hit('T9', null, `${n} of ${cards.length} cards at ${r}px`)
  }
  const cardSet = new Set(cards.map((c) => c.i))
  for (const c of cards) {
    let p = c.parent
    while (p >= 0 && !cardSet.has(p)) p = els[p].parent
    if (p >= 0) hit('T10', c, `${c.path} in ${els[p].path}`)
  }
  if ((found.get('T10')?.count ?? 0) < 3) found.delete('T10')

  // T13 stat row: three or more big numbers sharing a row container.
  const big = els.filter((e) => e.text && /^[~≈$€£¢+−-]?\d[\d.,]*\s?(%|¢|ms|s|k|x|×)?$/.test(e.text.trim()) && e.fontSize >= 1.8 * bodySize)
  const byRow = new Map()
  for (const e of big) {
    const p = e.parent >= 0 ? els[e.parent].parent : -1
    byRow.set(p, [...(byRow.get(p) ?? []), e])
  }
  for (const [row, items] of byRow) if (items.length >= 3 && !items.every((e) => ok(e, 'T13'))) hit('T13', row >= 0 ? els[row] : null, `${items.length} big numbers in ${row >= 0 ? els[row].path : 'page'}`)
  // ...and fake sequence labels: three or more zero-padded "01", "02" markers on sibling items.
  const padded = els.filter((e) => e.text && /^0[1-9]\.?$/.test(e.text.trim()))
  const bySet = new Map()
  for (const e of padded) {
    const p = e.parent >= 0 ? els[e.parent].parent : -1
    bySet.set(p, [...(bySet.get(p) ?? []), e])
  }
  for (const [set, items] of bySet) if (items.length >= 3 && !items.every((e) => ok(e, 'T13'))) hit('T13', set >= 0 ? els[set] : null, `${items.length} numbered labels (01, 02…) in ${set >= 0 ? els[set].path : 'page'}`)

  // T16 cream paper with a serif display face.
  const paper = color(snap.body.bg && parseRgb(snap.body.bg)?.[3] > 0.05 ? snap.body.bg : snap.html.bg)
  const cream = !!paper && paper.l >= 0.93 && paper.c >= 0.0035 && paper.c <= 0.05 && paper.h >= 55 && paper.h <= 110
  const serifDisplay = headings.some((h) => h.generic === 'serif')
  if (cream && serifDisplay) hit('T16', null, 'cream paper with a serif display face')

  const tells = [...found.values()].sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))
  const distinct = tells.length
  return {
    tells,
    distinct,
    tier: distinct >= 4 ? 'high' : distinct >= 2 ? 'medium' : 'low',
    blocking: tells.filter((t) => TELLS.find((x) => x.id === t.id)?.blocking).map((t) => t.id),
  }
}
