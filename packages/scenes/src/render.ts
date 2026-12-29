/**
 * The grammar's renderer, v2 (ADR 0022): a Scene in, one self-contained HTML document out (inline SVG, CSS and a small
 * step player, no network). v1, frozen for the explorables traces, is render-v1.ts.
 *
 * Views, chosen by the renderer, never by the model:
 *   iso       2:1 dimetric. Each entity is a glyph built from a few primitives (prism, slab, cylinder, upright frame,
 *             wire box) on one footprint, with a 2D icon on its top or front face that says what it is
 *   flat      the same layout seen from above: each entity is its icon on a tinted tile
 *   sequence  lifelines across, steps down, every flow as arrows (the whole story at once)
 *   chart     each metric across the steps, flows per step, and an entity-status grid
 *
 * Style rules (research notes in ADR 0022; IBM Design Language isometric and technical-diagram guides):
 *   - one projection, one light: top face lightest, left mid, right darkest; flat fills
 *   - heavy outer silhouette, light inner edges; one stroke width at every size
 *   - labels upright, on the floor in front of the glyph, drawn in a top layer so nothing hides them
 *   - links run along the two floor axes with rounded elbows; a step's flows are dashed lines that move toward the
 *     destination, with an arrowhead, while unrelated links and entities dim. No moving dots. Under reduced motion
 *     the dashes stand still
 *   - the view box fits the drawn content, not the grid
 */
import { BLUEPRINT_CSS, blueprintSvg } from './blueprint'
import { type Scene, type SceneEntity } from './grammar'

export type View = 'iso' | 'flat' | 'sequence' | 'chart'
export const VIEWS: View[] = ['iso', 'flat', 'sequence', 'chart']

/* ---------- Kinds: what each entity looks like ---------- */

export type Base = 'prism' | 'slab' | 'tall' | 'cyl' | 'stack' | 'person' | 'frame' | 'wire' | 'queue'
type Icon = 'chip' | 'loop' | 'gear' | 'check' | 'shield' | 'person' | 'screen' | 'browser' | 'doc' | 'db' | 'rows' | 'rack' | 'globe' | 'bar' | 'fork' | 'bolt' | 'gauge' | 'cubes' | 'persona'

/** Tonal families (no violet; DESIGN.md): [top, left, right, ink]. */
export const TONE = {
  person: ['#dbe7f6', '#bfd2ea', '#a4bcdc', '#1d4f86'],
  compute: ['#d7efe9', '#b6ded4', '#97cbbf', '#0d5e52'],
  tool: ['#f6e9c8', '#ead39c', '#dcbd73', '#7a5600'],
  data: ['#dfe4ea', '#c6ced8', '#adb8c5', '#34495e'],
  web: ['#dcecf5', '#bcd8e8', '#9cc4dc', '#1a5d80'],
  guard: ['#f8e1d3', '#efc6ab', '#e3ab86', '#8a3a0e'],
  infra: ['#e6e8eb', '#d0d4d9', '#b9bfc6', '#3d434b'],
} as const
type Tone = keyof typeof TONE

export const KIND: Record<string, { base: Base; icon: Icon; tone: Tone }> = {
  user: { base: 'person', icon: 'person', tone: 'person' },
  client: { base: 'frame', icon: 'screen', tone: 'person' },
  browser: { base: 'frame', icon: 'browser', tone: 'web' },
  page: { base: 'frame', icon: 'doc', tone: 'web' },
  cdn: { base: 'slab', icon: 'globe', tone: 'web' },
  agent: { base: 'cyl', icon: 'loop', tone: 'compute' },
  model: { base: 'prism', icon: 'chip', tone: 'compute' },
  service: { base: 'prism', icon: 'rack', tone: 'compute' },
  server: { base: 'tall', icon: 'rack', tone: 'infra' },
  worker: { base: 'prism', icon: 'gear', tone: 'infra' },
  origin: { base: 'tall', icon: 'rack', tone: 'infra' },
  balancer: { base: 'slab', icon: 'fork', tone: 'infra' },
  tool: { base: 'slab', icon: 'gear', tone: 'tool' },
  queue: { base: 'queue', icon: 'cubes', tone: 'tool' },
  database: { base: 'stack', icon: 'db', tone: 'data' },
  store: { base: 'stack', icon: 'db', tone: 'data' },
  replica: { base: 'stack', icon: 'db', tone: 'data' },
  cache: { base: 'cyl', icon: 'bolt', tone: 'data' },
  sandbox: { base: 'wire', icon: 'shield', tone: 'guard' },
  gate: { base: 'slab', icon: 'bar', tone: 'guard' },
  judge: { base: 'prism', icon: 'check', tone: 'guard' },
  /** Hub map only (not in the scene grammar): the agent simulation track. */
  simulator: { base: 'frame', icon: 'persona', tone: 'guard' },
  limiter: { base: 'slab', icon: 'gauge', tone: 'guard' },
  breaker: { base: 'slab', icon: 'gauge', tone: 'guard' },
}
const kindOf = (k: string) => KIND[k] ?? { base: 'prism' as Base, icon: 'chip' as Icon, tone: 'infra' as Tone }

/** The top-face colour per kind (also used by the 3D view). */
export const KIND_FILL: Record<string, string> = Object.fromEntries(Object.entries(KIND).map(([k, v]) => [k, TONE[v.tone][0]]))
/** Flow colours and line styles: request, response, write, fail (fail also breaks the line). */
export const FLOW_COLOR: Record<string, string> = { request: '#0b63b6', response: '#0c6e56', write: '#8a6200', fail: '#b42318' }
export const FLOW_DASH: Record<string, string> = { request: '9 7', response: '9 7', write: '14 5', fail: '3 6' }

export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const r1 = (n: number) => Math.round(n * 10) / 10
const pts = (p: [number, number][]) => p.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ')

/* ---------- 2D icons, drawn in a [-1, 1] box and mapped onto a face ---------- */

const ICON: Record<Icon, string> = {
  chip: '<rect x="-.55" y="-.55" width="1.1" height="1.1" rx=".08"/><rect x="-.25" y="-.25" width=".5" height=".5"/><path d="M-.3 -.55V-.8M0 -.55V-.8M.3 -.55V-.8M-.3 .55V.8M0 .55V.8M.3 .55V.8M-.55 -.3H-.8M-.55 0H-.8M-.55 .3H-.8M.55 -.3H.8M.55 0H.8M.55 .3H.8"/>',
  loop: '<path d="M.6 -.1A.62 .62 0 1 1 .3 -.55"/><path d="M.12 -.72L.36 -.56L.18 -.33"/><circle cx="0" cy="0" r=".14"/>',
  gear: '<circle r=".34"/><circle r=".12"/><path d="M0 -.48V-.72M0 .48V.72M-.48 0H-.72M.48 0H.72M-.34 -.34L-.51 -.51M.34 .34L.51 .51M-.34 .34L-.51 .51M.34 -.34L.51 -.51"/>',
  check: '<circle r=".72"/><path d="M-.36 .02L-.1 .28L.38 -.26"/>',
  shield: '<path d="M0 -.72L.6 -.48V0C.6 .38 .3 .6 0 .74C-.3 .6 -.6 .38 -.6 0V-.48Z"/><path d="M-.22 .02L-.04 .2L.26 -.16"/>',
  person: '<circle cx="0" cy="-.32" r=".26"/><path d="M-.55 .62C-.5 .18 -.25 .02 0 .02C.25 .02 .5 .18 .55 .62"/>',
  screen: '<rect x="-.78" y="-.6" width="1.56" height="1.04" rx=".06"/><path d="M-.5 -.25H.3M-.5 0H.5M-.5 .22H.1"/>',
  browser: '<rect x="-.78" y="-.66" width="1.56" height="1.32" rx=".06"/><path d="M-.78 -.36H.78"/><circle cx="-.6" cy="-.51" r=".05"/><circle cx="-.45" cy="-.51" r=".05"/><circle cx="-.3" cy="-.51" r=".05"/><path d="M-.55 -.08H.5M-.55 .16H.3M-.55 .4H.42"/>',
  doc: '<path d="M-.5 -.72H.24L.5 -.46V.72H-.5Z"/><path d="M.24 -.72V-.46H.5"/><path d="M-.3 -.2H.3M-.3 .06H.3M-.3 .32H.12"/>',
  db: '<ellipse cx="0" cy="-.45" rx=".55" ry=".2"/><path d="M-.55 -.45V.45C-.55 .56 -.3 .66 0 .66C.3 .66 .55 .56 .55 .45V-.45M-.55 0C-.55 .11 -.3 .21 0 .21C.3 .21 .55 .11 .55 0"/>',
  rows: '<path d="M-.6 -.4H.6M-.6 0H.6M-.6 .4H.6"/>',
  rack: '<rect x="-.62" y="-.62" width="1.24" height=".52" rx=".05"/><rect x="-.62" y=".1" width="1.24" height=".52" rx=".05"/><circle cx=".38" cy="-.36" r=".06"/><circle cx=".38" cy=".36" r=".06"/>',
  globe: '<circle r=".62"/><ellipse rx=".26" ry=".62"/><path d="M-.62 0H.62"/>',
  bar: '<path d="M-.6 .6V-.6M.6 .6V-.6M-.6 -.2H.6"/>',
  fork: '<path d="M0 .66V.05M0 .05L-.5 -.55M0 .05L.5 -.55M0 .05V-.55"/>',
  bolt: '<path d="M.12 -.72L-.38 .08H.02L-.12 .72L.4 -.12H0Z"/>',
  gauge: '<path d="M-.6 .3A.6 .6 0 1 1 .6 .3"/><path d="M0 .3L.28 -.18"/>',
  // A person with a speech bubble: a simulated customer in conversation.
  persona: '<circle cx="-.3" cy="-.12" r=".2"/><path d="M-.72 .66C-.68 .3 -.5 .16 -.3 .16C-.1 .16 .08 .3 .12 .66"/><path d="M.12 -.7H.72Q.8 -.7 .8 -.62V-.24Q.8 -.16 .72 -.16H.38L.22 -.02V-.16H.12Q.04 -.16 .04 -.24V-.62Q.04 -.7 .12 -.7Z"/>',
  cubes: '<rect x="-.75" y="-.22" width=".42" height=".42"/><rect x="-.21" y="-.22" width=".42" height=".42"/><rect x=".33" y="-.22" width=".42" height=".42"/>',
}
/** Versions for a box's top face, where topMatrix shears the icon: an upright 45° tick would land as one vertical and
 *  one horizontal stroke (a right angle). These are drawn pre-sheared so they read correctly after the mapping. */
const ICON_TOP: Partial<Record<Icon, string>> = {
  // Ring lies on the face as a flat disc; the tick's points are the inverse mapping of an upright tick.
  check: '<circle r=".95"/><path d="M-.415 .355L.17 .45L0 -.84"/>',
}
const iconG = (icon: Icon, matrix: string, ink: string, onTop = false) =>
  `<g class="icon" transform="matrix(${matrix})" stroke="${ink}" fill="none">${(onTop && ICON_TOP[icon]) || ICON[icon]}</g>`

/* ---------- Isometric (2:1 dimetric) geometry ---------- */

const ISO = { tw: 216, th: 108, a: 50, h: { slab: 13, mid: 30, tall: 50 } }
type P = [number, number]

/** A box on the floor at (x, y): half-lengths p along the column axis and q along the row axis, height h. */
function boxPts(x: number, y: number, p: number, q: number, h: number) {
  const u: P = [1, 0.5]
  const w: P = [-1, 0.5]
  const c = (su: number, sw: number, z: number): P => [x + su * p * u[0] + sw * q * w[0], y + su * p * u[1] + sw * q * w[1] - z]
  return {
    N: c(-1, -1, h), E: c(1, -1, h), S: c(1, 1, h), W: c(-1, 1, h),
    Eb: c(1, -1, 0), Sb: c(1, 1, 0), Wb: c(-1, 1, 0),
  }
}

function prism(x: number, y: number, p: number, q: number, h: number, t: readonly string[]) {
  const b = boxPts(x, y, p, q, h)
  return `<polygon class="f" points="${pts([b.W, b.S, b.Sb, b.Wb])}" fill="${t[1]}"/>` +
    `<polygon class="f" points="${pts([b.S, b.E, b.Eb, b.Sb])}" fill="${t[2]}"/>` +
    `<polygon class="f" points="${pts([b.N, b.E, b.S, b.W])}" fill="${t[0]}"/>` +
    `<polygon class="sil" points="${pts([b.N, b.E, b.Eb, b.Sb, b.Wb, b.W])}"/>`
}

/** The matrix that maps the [-1, 1] icon box onto the top face of a box (p = q = half-size `s`), scaled by k. */
const topMatrix = (x: number, yTop: number, s: number, k = 0.62) => `${r1(s * k)},${r1((s * k) / 2)},${r1(-s * k)},${r1((s * k) / 2)},${r1(x)},${r1(yTop)}`

function glyphIso(e: SceneEntity, x: number, y: number): { svg: string; top: number } {
  const g = kindOf(e.kind)
  const t = TONE[g.tone]
  const s = ISO.a / 2
  const H = ISO.h
  const ink = t[3]
  switch (g.base) {
    case 'slab':
      return { svg: prism(x, y, s, s, H.slab, t) + iconG(g.icon, topMatrix(x, y - H.slab, s), ink, true), top: y - H.slab - s / 2 }
    case 'prism':
      return { svg: prism(x, y, s, s, H.mid, t) + iconG(g.icon, topMatrix(x, y - H.mid, s), ink, true), top: y - H.mid - s / 2 }
    case 'tall': {
      // A rack: two stacked units with a gap, LED on each front face.
      const u = H.tall / 2
      const lo = prism(x, y, s, s, u - 2, t)
      const hi = prism(x, y - u, s, s, u - 2, t)
      const led = (yy: number) => `<circle cx="${r1(x + s * 0.55)}" cy="${r1(yy)}" r="1.8" fill="${ink}"/>`
      return { svg: lo + led(y - u / 2 + 2) + hi + led(y - u - u / 2 + 2) + iconG('rows', topMatrix(x, y - u - (u - 2), s, 0.5), ink), top: y - H.tall - s / 2 }
    }
    case 'cyl':
    case 'stack': {
      const rx = ISO.a * 0.52
      const ry = rx / 2
      const h = g.base === 'stack' ? H.mid + 6 : H.mid - 4
      const body = `<path class="f" d="M${r1(x - rx)} ${r1(y - h)}V${r1(y)}A${r1(rx)} ${r1(ry)} 0 0 0 ${r1(x + rx)} ${r1(y)}V${r1(y - h)}Z" fill="${t[1]}"/>` +
        `<path class="f" d="M${r1(x)} ${r1(y + ry - 0.01)}A${r1(rx)} ${r1(ry)} 0 0 0 ${r1(x + rx)} ${r1(y)}V${r1(y - h)}H${r1(x)}Z" fill="${t[2]}" stroke="none"/>`
      const rims = g.base === 'stack' ? [1, 2].map((k) => `<path class="rim" d="M${r1(x - rx)} ${r1(y - (h * k) / 3)}A${r1(rx)} ${r1(ry)} 0 0 0 ${r1(x + rx)} ${r1(y - (h * k) / 3)}"/>`).join('') : ''
      const top = `<ellipse class="f" cx="${r1(x)}" cy="${r1(y - h)}" rx="${r1(rx)}" ry="${r1(ry)}" fill="${t[0]}"/>`
      const sil = `<path class="sil" d="M${r1(x - rx)} ${r1(y - h)}V${r1(y)}A${r1(rx)} ${r1(ry)} 0 0 0 ${r1(x + rx)} ${r1(y)}V${r1(y - h)}A${r1(rx)} ${r1(ry)} 0 0 0 ${r1(x - rx)} ${r1(y - h)}Z"/>`
      return { svg: body + rims + top + sil + iconG(g.icon, `${r1(rx * 0.5)},${r1(ry * 0.5)},${r1(-rx * 0.5)},${r1(ry * 0.5)},${r1(x)},${r1(y - h)}`, ink), top: y - h - ry }
    }
    case 'person': {
      const rx = ISO.a * 0.26
      const h = 20
      const body = `<path class="f" d="M${r1(x - rx)} ${r1(y - h)}V${r1(y)}A${r1(rx)} ${r1(rx / 2)} 0 0 0 ${r1(x + rx)} ${r1(y)}V${r1(y - h)}Z" fill="${t[1]}"/><ellipse class="f" cx="${r1(x)}" cy="${r1(y - h)}" rx="${r1(rx)}" ry="${r1(rx / 2)}" fill="${t[0]}"/>`
      const head = `<circle class="f" cx="${r1(x)}" cy="${r1(y - h - 11)}" r="7.5" fill="${t[0]}"/><circle class="sil" cx="${r1(x)}" cy="${r1(y - h - 11)}" r="7.5"/>`
      const sil = `<path class="sil" d="M${r1(x - rx)} ${r1(y - h)}V${r1(y)}A${r1(rx)} ${r1(rx / 2)} 0 0 0 ${r1(x + rx)} ${r1(y)}V${r1(y - h)}A${r1(rx)} ${r1(rx / 2)} 0 0 0 ${r1(x - rx)} ${r1(y - h)}Z"/>`
      return { svg: body + sil + head, top: y - h - 19 }
    }
    case 'frame': {
      // An upright panel standing on the floor, facing front-left, with the icon on its face; a thin base slab.
      const base = prism(x, y, s, s, 3, TONE.infra)
      const fw = ISO.a * 0.95
      const fh = 34
      const x0 = x - fw / 2
      const y0 = y - 3 - fw / 4
      const face: P[] = [[x0, y0], [x0 + fw, y0 + fw / 2], [x0 + fw, y0 + fw / 2 - fh], [x0, y0 - fh]]
      const side: P[] = [[x0 + fw, y0 + fw / 2], [x0 + fw + 4, y0 + fw / 2 - 2], [x0 + fw + 4, y0 + fw / 2 - fh - 2], [x0 + fw, y0 + fw / 2 - fh]]
      const topEdge: P[] = [[x0, y0 - fh], [x0 + fw, y0 + fw / 2 - fh], [x0 + fw + 4, y0 + fw / 2 - fh - 2], [x0 + 4, y0 - fh - 2]]
      const m = `${r1((fw / 2) * 0.8)},${r1((fw / 4) * 0.8)},0,${r1((fh / 2) * 0.82)},${r1(x0 + fw / 2)},${r1(y0 + fw / 4 - fh / 2)}`
      return {
        svg: base + `<polygon class="f" points="${pts(side)}" fill="${t[2]}"/><polygon class="f" points="${pts(topEdge)}" fill="${t[1]}"/><polygon class="f" points="${pts(face)}" fill="#ffffff"/>` +
          `<polygon class="sil" points="${pts([face[0], face[1], side[1], side[2], topEdge[3], face[3]])}"/>` + iconG(g.icon, m, ink),
        top: y0 - fh - 2,
      }
    }
    case 'wire': {
      // A boundary, not a thing: translucent faces, all edges drawn, the shield on top.
      const b = boxPts(x, y, s * 1.05, s * 1.05, H.mid)
      const back = boxPts(x, y, s * 1.05, s * 1.05, 0)
      const Nb: P = [b.N[0], b.N[1] + H.mid]
      return {
        svg: `<polygon points="${pts([b.N, b.E, b.S, b.W])}" fill="${t[0]}" fill-opacity=".55" class="f"/>` +
          `<path class="wire" d="M${pts([b.N, Nb])}M${pts([Nb, back.Eb])}M${pts([Nb, back.Wb])}"/>` +
          `<polygon points="${pts([b.W, b.S, b.Sb, b.Wb])}" fill="${t[1]}" fill-opacity=".35" class="f"/><polygon points="${pts([b.S, b.E, b.Eb, b.Sb])}" fill="${t[2]}" fill-opacity=".35" class="f"/>` +
          `<polygon class="sil" points="${pts([b.N, b.E, b.Eb, b.Sb, b.Wb, b.W])}"/>` + iconG(g.icon, topMatrix(x, y - H.mid, s * 1.05, 0.55), ink),
        top: y - H.mid - s / 2,
      }
    }
    case 'queue': {
      const body = prism(x, y, s * 1.5, s * 0.7, H.slab, t)
      const cubes = [-1, 0, 1].map((k) => prism(x + k * s * 0.95, y + k * s * 0.475 - H.slab, s * 0.32, s * 0.32, 9, TONE.tool)).join('')
      return { svg: body + cubes, top: y - H.slab - 14 }
    }
  }
}

/** One iso glyph as SVG markup at a floor point, for host pages that draw their own scene (the hub's hero). */
export function isoGlyph(kind: string, x: number, y: number): { svg: string; top: number; footprint: number } {
  const g = glyphIso({ id: 'x', kind: kind as SceneEntity['kind'], label: '', col: 0, row: 0 }, x, y)
  return { ...g, footprint: ISO.a }
}
/** The projection the iso view uses (2:1 dimetric) and the CSS its glyphs need. */
export const ISO_TILE = { w: ISO.tw, h: ISO.th }
export const GLYPH_CSS = `.f{stroke:#fff;stroke-opacity:.55;stroke-width:.75;stroke-linejoin:round}.sil{fill:none;stroke:#3a4048;stroke-width:1.4;stroke-linejoin:round}.rim{fill:none;stroke:#3a4048;stroke-opacity:.35;stroke-width:.9}.wire{fill:none;stroke:#3a4048;stroke-opacity:.45;stroke-width:1;stroke-dasharray:3 3}.icon{stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}.icon *{vector-effect:non-scaling-stroke}`

/* ---------- Layout: positions, routes, labels and bounds, shared by iso and flat ---------- */

interface Placed {
  e: SceneEntity
  x: number
  y: number
  glyph: string
  /** Topmost y of the glyph, for badges. */
  top: number
  /** Where the label's baseline sits. */
  ly: number
}
interface Layout {
  w: number
  h: number
  floor: string
  ents: string
  labels: string
  links: string
  /** Screen polylines per ordered pair "a|b", trimmed to stop short of the glyphs. */
  routes: Record<string, [number, number][]>
  slots: Record<string, { bx: number; by: number; fx: number; fy: number }>
  /** Where each entity's label and glyph land, for the collision check. */
  boxes: SceneBox[]
  /** Per step, each badge's centre: placed where it covers no label, glyph or other badge (see placeBadges). */
  badges: Record<string, [number, number]>[]
  /** Per step, each flow label's baseline centre (by flow index), placed the same way. */
  flowLabels: Record<number, [number, number]>[]
}

/** A drawn rectangle in view coordinates. */
export interface SceneBox { id: string; kind: 'label' | 'glyph' | 'badge' | 'link' | 'flow'; x0: number; x1: number; y0: number; y1: number }

const textW = (s: string, px = 13) => s.length * px * 0.56 + 6
/** A badge's width for its text at 13 px semibold: per character, padding and minimum (the player uses the same numbers). */
const BADGE = { ch: 7.6, pad: 14, min: 40 }
const BADGE_W = (tag: string) => Math.max(BADGE.min, tag.length * BADGE.ch + BADGE.pad)

/** Grid route between two cells: along columns first, then rows (two floor axes, one elbow). */
function gridRoute(a: SceneEntity, b: SceneEntity): [number, number][] {
  if (a.col === b.col || a.row === b.row) return [[a.col, a.row], [b.col, b.row]]
  return [[a.col, a.row], [b.col, a.row], [b.col, b.row]]
}

function trim(line: P[], start: number, end: number): P[] {
  const out = line.map((p) => [...p] as P)
  const cut = (i: number, j: number, d: number) => {
    const [x1, y1] = out[i]
    const [x2, y2] = out[j]
    const L = Math.hypot(x2 - x1, y2 - y1)
    if (L < 1) return
    const f = Math.min(d / L, 0.45)
    out[i] = [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f]
  }
  cut(0, 1, start)
  cut(out.length - 1, out.length - 2, end)
  return out
}

/** A polyline as a path with rounded elbows. */
export function roundedPath(p: P[], r = 10): string {
  if (p.length < 3) return `M${pts(p).replace(' ', 'L')}`
  let d = `M${r1(p[0][0])} ${r1(p[0][1])}`
  for (let i = 1; i < p.length - 1; i++) {
    const [ax, ay] = p[i - 1]
    const [bx, by] = p[i]
    const [cx, cy] = p[i + 1]
    const l1 = Math.hypot(bx - ax, by - ay)
    const l2 = Math.hypot(cx - bx, cy - by)
    const k = Math.min(r, l1 / 2, l2 / 2)
    d += `L${r1(bx - ((bx - ax) / l1) * k)} ${r1(by - ((by - ay) / l1) * k)}Q${r1(bx)} ${r1(by)} ${r1(bx + ((cx - bx) / l2) * k)} ${r1(by + ((cy - by) / l2) * k)}`
  }
  const z = p[p.length - 1]
  return d + `L${r1(z[0])} ${r1(z[1])}`
}

function layout(s: Scene, view: 'iso' | 'flat', sfx = ''): Layout {
  const FL = { cw: 150, ch: 118 }
  const project = (c: number, r: number): P =>
    view === 'iso' ? [((c - r) * ISO.tw) / 2, ((c + r) * ISO.th) / 2] : [c * FL.cw, r * FL.ch]
  const byId = Object.fromEntries(s.entities.map((e) => [e.id, e]))

  // Glyphs and label positions in raw (unshifted) coordinates.
  const placed: Placed[] = [...s.entities]
    .sort((a, b) => a.col + a.row - (b.col + b.row) || a.col - b.col)
    .map((e) => {
      const [x, y] = project(e.col, e.row)
      if (view === 'iso') {
        const g = glyphIso(e, x, y)
        return { e, x, y, glyph: g.svg, top: g.top, ly: y + ISO.a / 4 + 22 }
      }
      const k = kindOf(e.kind)
      const t = TONE[k.tone]
      const tile = `<rect class="f tile-k" x="${x - 30}" y="${y - 30}" width="60" height="60" rx="6" fill="${t[0]}"/><rect class="sil" x="${x - 30}" y="${y - 30}" width="60" height="60" rx="6"/>`
      return { e, x, y, glyph: tile + iconG(k.icon, `20,0,0,20,${x},${y}`, t[3]), top: y - 30, ly: y + 50 }
    })

  // Glyph outlines first, so labels can keep off every glyph, not just off each other.
  const glyphs = placed.flatMap((p) => glyphBoxes(p, view))
  const drawn: SceneBox[] = [...glyphs]
  const labelSvg: string[] = []
  const slots: Layout['slots'] = {}
  // Labels: under the glyph by default; when that covers another label or glyph, slide sideways, then down (with a
  // leader back to the glyph). When nothing is free, the spot with the least overlap wins.
  const LABEL_SPOTS: [number, number][] = [[0, 0], [-22, 0], [22, 0], [-44, 0], [44, 0], [0, 17], [-30, 17], [30, 17], [0, 34], [-66, 0], [66, 0], [-50, 34], [50, 34]]
  for (const p of placed) {
    const w = textW(p.e.label, 14.5)
    const boxAt = (lx: number, ly: number): SceneBox => ({ id: p.e.id, kind: 'label', x0: lx - w / 2, x1: lx + w / 2, y0: ly - 13, y1: ly + 4 })
    const [ox, oy] = bestSpot(LABEL_SPOTS.map(([dx, dy]) => [p.x + dx, p.ly + dy] as [number, number]), (sp) => boxAt(sp[0], sp[1]), drawn, p.e.id)
    const leader = oy !== p.ly ? `<path class="leader" d="M${r1(p.x)} ${r1(p.ly - 10)}L${r1(ox)} ${r1(oy - 12)}"/>` : ''
    labelSvg.push(`<g class="lab" data-id="${p.e.id}">${leader}<text class="label halo" x="${r1(ox)}" y="${r1(oy)}" text-anchor="middle">${escapeHtml(p.e.label)}</text></g>`)
    slots[p.e.id] = { bx: p.x, by: p.top - 12, fx: ox - 28, fy: oy + 9 }
    drawn.push(boxAt(ox, oy))
  }

  // Routes for every link, both directions.
  const routes: Layout['routes'] = {}
  const linkSvg: string[] = []
  const linkLabels: string[] = []
  const end = view === 'iso' ? ISO.a * 0.62 : 36
  for (const l of s.links) {
    const a = byId[l.from]
    const b = byId[l.to]
    if (!a || !b) continue
    const raw = gridRoute(a, b).map(([c, r]) => project(c, r))
    const fwd = trim(raw, end, end)
    routes[`${a.id}|${b.id}`] = fwd
    routes[`${b.id}|${a.id}`] = [...fwd].reverse()
    linkSvg.push(`<path class="link" data-pair="${a.id}|${b.id}" d="${roundedPath(fwd)}"/>`)
    if (l.label) {
      // Along the link, in the label layer so no glyph covers it: the longest segment's middle first, then other
      // points along it, above or below the line, wherever it covers no glyph or label.
      const lw = textW(l.label, 13)
      const id = `${a.id}|${b.id}`
      const boxAt = (sp: [number, number]): SceneBox => ({ id, kind: 'link', x0: sp[0] - lw / 2, x1: sp[0] + lw / 2, y0: sp[1] - 11, y1: sp[1] + 3 })
      const at = bestSpot([...alongPath(fwd, [-6, 15]), ...alongPath(fwd, [-24, 32, [-60, -6], [60, -6], [-60, 15], [60, 15], -44, 52, [-90, -6], [90, -6], [-90, 15], [90, 15]])], boxAt, drawn, '')
      linkLabels.push(`<text class="link-label halo" data-pair="${id}" x="${r1(at[0])}" y="${r1(at[1])}" text-anchor="middle">${escapeHtml(l.label)}</text>`)
      drawn.push(boxAt(at))
    }
  }

  // Floor: a faint grid only under the used cells (iso) or nothing (flat).
  let floor = ''
  if (view === 'iso') {
    const t: string[] = []
    // One soft ground shadow per glyph, offset away from the light; no tiles.
    for (const e of s.entities) {
      const [x, y] = project(e.col, e.row)
      t.push(`<ellipse class="ground" cx="${r1(x + 6)}" cy="${r1(y + 5)}" rx="${r1(ISO.a * 0.95)}" ry="${r1(ISO.a * 0.42)}"/>`)
    }
    floor = t.join('')
  }

  const { badges, flowLabels } = placeMarks(s, placed, drawn, routes, view === 'iso' ? ISO.a : 30)

  // Fit the view box to what is drawn: glyphs, badges, labels and the floor.
  const xs: number[] = []
  const ys: number[] = []
  badges.forEach((step, i) => {
    for (const [id, [cx, cy]] of Object.entries(step)) {
      const b = badgeBox(id, tagOf(s.steps[i].state?.[id]), { bx: cx, by: cy })
      xs.push(b.x0 - 4, b.x1 + 4)
      ys.push(b.y0 - 4, b.y1 + 4)
    }
  })
  flowLabels.forEach((step, i) => {
    for (const [k, at] of Object.entries(step)) {
      const b = flowBox(flowText(s.steps[i].flows[+k]), at)
      xs.push(b.x0 - 4, b.x1 + 4)
      ys.push(b.y0 - 4, b.y1 + 4)
    }
  })
  for (const b of drawn) {
    xs.push(b.x0, b.x1)
    ys.push(b.y0, b.y1)
  }
  for (const p of placed) {
    const w = textW(p.e.label, 14.5) / 2
    xs.push(p.x - Math.max(w, ISO.a + 6), p.x + Math.max(w, ISO.a + 6))
    ys.push(p.top - 26, slots[p.e.id].fy + 10)
  }
  if (view === 'iso')
    for (const p of placed) {
      xs.push(p.x - ISO.tw / 2, p.x + ISO.tw / 2)
      ys.push(p.y - ISO.th / 2, p.y + ISO.th / 2)
    }
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const mx = (maxX - minX) * 0.05 + 12
  const my = (maxY - minY) * 0.05 + 12
  const dx = -minX + mx
  const dy = -minY + my
  const shift = (p: P): P => [p[0] + dx, p[1] + dy]
  for (const k of Object.keys(routes)) routes[k] = routes[k].map(shift)
  for (const k of Object.keys(slots)) slots[k] = { bx: slots[k].bx + dx, by: slots[k].by + dy, fx: slots[k].fx + dx, fy: slots[k].fy + dy }
  const shifted = drawn.map((b) => ({ ...b, x0: b.x0 + dx, x1: b.x1 + dx, y0: b.y0 + dy, y1: b.y1 + dy }))
  const placedBadges = badges.map((step) => Object.fromEntries(Object.entries(step).map(([id, [cx, cy]]) => [id, [r1(cx + dx), r1(cy + dy)] as [number, number]])))
  const placedFlows = flowLabels.map((step) => Object.fromEntries(Object.entries(step).map(([k, [cx, cy]]) => [k, [r1(cx + dx), r1(cy + dy)] as [number, number]])))

  const ents = placed.map((p) => `<g class="ent" data-id="${p.e.id}"><title>${escapeHtml(`${p.e.label} (${p.e.kind})`)}</title>${p.glyph}</g>`).join('')
  const T = `translate(${r1(dx)},${r1(dy)})`
  // The iso view stands on the site's blueprint floor (DESIGN.md, Isometric pictures), quiet so the flows and the
  // parts a step dims stay legible over it. It runs far past the view box on every side, so an embedding canvas that
  // lets the SVG overflow (EMBED_CSS) shows it edge to edge however wide the panel is.
  if (view === 'iso') {
    const cs = s.entities.map((e) => e.col)
    const rs = s.entities.map((e) => e.row)
    const bp = blueprintSvg({ project, cols: [Math.min(...cs) - 14, Math.max(...cs) + 14], rows: [Math.min(...rs) - 14, Math.max(...rs) + 14], box: { x: minX - mx, y: minY - my, w: maxX - minX + 2 * mx, h: maxY - minY + 2 * my }, id: `bp${sfx}`, wash: 'quiet' })
    floor = bp + floor
  }
  return {
    w: Math.round(maxX - minX + 2 * mx),
    h: Math.round(maxY - minY + 2 * my),
    floor: `<g transform="${T}">${floor}</g>`,
    ents: `<g transform="${T}">${ents}</g>`,
    labels: `<g transform="${T}">${linkLabels.join('')}${labelSvg.join('')}</g>`,
    links: `<g transform="${T}">${linkSvg.join('')}</g>`,
    routes,
    slots,
    boxes: shifted,
    badges: placedBadges,
    flowLabels: placedFlows,
  }
}

const tagOf = (v?: { badge?: string; status?: string }) => (v ? v.badge || (v.status && v.status !== 'up' ? v.status : '') : '')

const overlapArea = (p: SceneBox, q: SceneBox) => Math.max(0, Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0)) * Math.max(0, Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0))

/** The first spot whose box (with a small margin) covers nothing in `taken`, ignoring boxes of `own`; else the least overlap. */
function bestSpot(spots: [number, number][], boxAt: (sp: [number, number]) => SceneBox, taken: SceneBox[], own: string, extra?: (b: SceneBox) => number): [number, number] {
  let best = spots[0]
  let bestCost = Infinity
  for (const [k, sp] of spots.entries()) {
    // A few units of air around the box, so placed text never sits flush against other text.
    const raw = boxAt(sp)
    const b = { ...raw, x0: raw.x0 - 4, x1: raw.x1 + 4, y0: raw.y0 - 2, y1: raw.y1 + 2 }
    const cost = taken.reduce((t, q) => t + (own && q.id === own ? 0 : overlapArea(b, q)), 0) + k * 0.01 + (extra ? extra(raw) : 0)
    if (cost < bestCost) {
      best = sp
      bestCost = cost
    }
    if (cost < 1) break
  }
  return best
}

/** Points along a polyline for a label: each segment's middle (the longest first), then its thirds, at each y offset. */
function alongPath(path: P[], offsets: (number | [number, number])[]): [number, number][] {
  const segs = path.slice(1).map((b, k) => ({ a: path[k], b, len: Math.hypot(b[0] - path[k][0], b[1] - path[k][1]) })).filter((g) => g.len > 1)
  segs.sort((g, h) => h.len - g.len)
  const out: [number, number][] = []
  for (const t of [0.5, 0.33, 0.67, 0.2, 0.8])
    for (const g of segs)
      for (const o of offsets) {
        const [ox, oy] = typeof o === 'number' ? [0, o] : o
        out.push([g.a[0] + (g.b[0] - g.a[0]) * t + ox, g.a[1] + (g.b[1] - g.a[1]) * t + oy])
      }
  return out
}

/** Outline of an iso glyph as a few stacked boxes (a hexagon's wide middle, then narrower toward its top and bottom tips). */
function glyphBoxes(p: Placed, view: 'iso' | 'flat'): SceneBox[] {
  const B = (x0: number, x1: number, y0: number, y1: number): SceneBox => ({ id: p.e.id, kind: 'glyph', x0, x1, y0, y1 })
  const { x, y } = p
  if (view === 'flat') return [B(x - 30, x + 30, y - 30, y + 30)]
  const s = ISO.a / 2
  // A box on the floor of half-width hw (to its E and W corners) and height h: corners at y-h..y, tips at ±hw/2.
  const hex = (hw: number, h: number, cx = x) => [0.95, 0.66, 0.33].map((f) => B(cx - hw * f, cx + hw * f, y - h - (hw / 2) * (1 - f), y + (hw / 2) * (1 - f)))
  switch (kindOf(p.e.kind).base) {
    case 'slab': return hex(2 * s, ISO.h.slab)
    case 'prism': return hex(2 * s, ISO.h.mid)
    case 'tall': return hex(2 * s, ISO.h.tall)
    case 'wire': return hex(2.1 * s, ISO.h.mid)
    case 'queue': return [...hex(2.2 * s, ISO.h.slab), B(x - 1.3 * s, x + 1.3 * s, p.top, y)]
    case 'cyl':
    case 'stack': return [B(x - ISO.a * 0.5, x + ISO.a * 0.5, y - (y - p.top) + ISO.a * 0.26, y), B(x - ISO.a * 0.36, x + ISO.a * 0.36, p.top, y + ISO.a * 0.2)]
    case 'person': return [B(x - ISO.a * 0.26, x + ISO.a * 0.26, p.top, y + 6)]
    case 'frame': return [B(x - ISO.a * 0.48, x + ISO.a * 0.56, p.top, y + 10), ...hex(2 * s, 3)]
  }
}

/** Cost of a badge spot nearer another glyph than its own, in overlap units (a badge is about 36 × 18). */
const STRAY_COST = 400
const STRAY_SLACK = 8

/** A flow's label text as the player draws it. */
const flowText = (f: Scene['steps'][number]['flows'][number]) => f.label || (f.kind === 'fail' ? 'failed' : '')
const flowBox = (text: string, at: [number, number], id = ''): SceneBox => {
  const w = textW(text, 13)
  return { id, kind: 'flow', x0: at[0] - w / 2, x1: at[0] + w / 2, y0: at[1] - 12, y1: at[1] + 3 }
}

/**
 * Each step's badges and flow labels, placed one by one where they cover nothing already drawn. Badges: above the
 * glyph (the default), then beside it, higher up, or under its label. Flow labels: along the flow's own path, above or
 * below the line. When every spot is taken, the one with the least overlap wins.
 */
function placeMarks(s: Scene, placed: Placed[], drawn: SceneBox[], routes: Layout['routes'], gw: number): { badges: Layout['badges']; flowLabels: Layout['flowLabels'] } {
  const badges: Layout['badges'] = []
  const flowLabels: Layout['flowLabels'] = []
  const parts = drawn.filter((b) => b.kind === 'glyph' || b.kind === 'label')
  for (const st of s.steps) {
    const out: Record<string, [number, number]> = {}
    const taken: SceneBox[] = [...drawn]
    for (const p of placed) {
      const tag = tagOf(st.state?.[p.e.id])
      if (!tag) continue
      const w = BADGE_W(tag)
      const lab = drawn.find((b) => b.id === p.e.id && b.kind === 'label')!
      const mid = (p.top + p.y) / 2 - 2
      const side = gw + 8 + w / 2
      // Small nudges around the spot above the glyph (and under the label) keep a badge on its own part when a
      // neighbour's glyph or label takes the exact spot.
      const nudge = (cx: number, cy: number): [number, number][] => [[-16, 0], [16, 0], [0, -8], [-16, -8], [16, -8], [-32, 0], [32, 0], [-32, -8], [32, -8]].map(([dx, dy]) => [cx + dx, cy + dy])
      const spots: [number, number][] = [
        [p.x, p.top - 12],
        ...nudge(p.x, p.top - 12),
        [p.x + side, mid],
        [p.x - side, mid],
        [p.x + side, p.top - 6],
        [p.x - side, p.top - 6],
        [p.x + side, p.y + 8],
        [p.x - side, p.y + 8],
        [p.x, p.top - 34],
        [p.x, lab.y1 + 16],
        ...nudge(p.x, lab.y1 + 24),
      ]
      // A spot nearer another glyph than its own reads as that part's badge: worth more than a small overlap.
      const stray = (b: SceneBox) => (strayBy(b, parts).nearer ? STRAY_COST : 0)
      const best = bestSpot(spots, (sp) => badgeBox(p.e.id, tag, { bx: sp[0], by: sp[1] }), taken, p.e.id, stray)
      out[p.e.id] = best
      taken.push(badgeBox(p.e.id, tag, { bx: best[0], by: best[1] }))
    }
    badges.push(out)
    const labels: Record<number, [number, number]> = {}
    st.flows.forEach((f, k) => {
      const text = flowText(f)
      if (!text) return
      const path = flowPath(f.path, routes, k)
      if (path.length < 2) return
      // On the line first; then further off it, so a label on a short hop between neighbours can clear both glyphs.
      const near = alongPath(path, [-8, 17])
      const far = alongPath(path, [-26, 34, [-56, -8], [56, -8], [-56, 17], [56, 17], -44, 52, [-90, -8], [90, -8], [-90, 30], [90, 30], -64, 72, [-130, -8], [130, -8]])
      const at = bestSpot([...near, ...far], (sp) => flowBox(text, sp), taken, '')
      labels[k] = at
      taken.push(flowBox(text, at, `flow${k}`))
    })
    flowLabels.push(labels)
  }
  return { badges, flowLabels }
}

/** A flow's drawn polyline: its hops' routes joined, nudged sideways by its index so parallel flows stay apart. */
function flowPath(ids: string[], routes: Layout['routes'], k: number): P[] {
  let p: P[] = []
  for (let j = 1; j < ids.length; j++) {
    const r = routes[`${ids[j - 1]}|${ids[j]}`]
    if (r) p = p.concat(r)
  }
  const off = ((k % 3) - 1) * 5
  return p.map((q) => [q[0] + off, q[1] + off * 0.5])
}

/** A badge's box at its slot: the same size the player draws (see PLAYER). */
const badgeBox = (id: string, tag: string, o: { bx: number; by: number }): SceneBox => {
  const w = BADGE_W(tag)
  return { id, kind: 'badge', x0: o.bx - w / 2, x1: o.bx + w / 2, y0: o.by - 11, y1: o.by + 9 }
}

/**
 * Where text covers something in the iso or flat view: a part's label over another part or label, a link label over
 * a part or label, and per step a badge or flow label over anything (step -1 for what every step shows). Placement
 * avoids these when it can (layout, placeMarks); a scene built in code checks for what is left. Boxes are estimates
 * from the sizes the renderer uses; overlaps under 6 square units (a corner touching) do not count.
 */
export function sceneCollisions(s: Scene, view: 'iso' | 'flat'): { step: number; a: string; b: string; what: SceneBox['kind'] }[] {
  const L = layout(s, view)
  const out: { step: number; a: string; b: string; what: SceneBox['kind'] }[] = []
  const hit = (p: SceneBox, q: SceneBox) => p.id !== q.id && overlapArea(p, q) > 6
  const text = L.boxes.filter((b) => b.kind === 'label' || b.kind === 'link')
  text.forEach((p) => {
    for (const q of L.boxes) {
      // Each pair once: text against glyphs, and text against text only forward.
      if (q.kind !== 'glyph' && text.indexOf(q) <= text.indexOf(p)) continue
      if (p.kind === 'link' && q.kind === 'glyph' && p.id.split('|').includes(q.id)) continue
      if (hit(p, q)) out.push({ step: -1, a: p.id, b: q.id, what: q.kind })
    }
  })
  s.steps.forEach((st, step) => {
    const marks = [
      ...Object.entries(L.badges[step]).map(([id, [bx, by]]) => badgeBox(id, tagOf(st.state?.[id]), { bx, by })),
      ...Object.entries(L.flowLabels[step]).map(([k, at]) => flowBox(flowText(st.flows[+k]), at, `flow${k}`)),
    ]
    marks.forEach((p, i) => {
      for (const q of marks.slice(i + 1)) if (hit(p, q)) out.push({ step, a: p.id, b: q.id, what: q.kind })
      for (const q of L.boxes) if (hit(p, q)) out.push({ step, a: p.id, b: q.id, what: q.kind })
    })
  })
  return out
}

/** Gap between two boxes (0 when they touch or overlap). */
const boxGap = (p: SceneBox, q: SceneBox) => Math.hypot(Math.max(0, q.x0 - p.x1, p.x0 - q.x1), Math.max(0, q.y0 - p.y1, p.y0 - q.y1))

/** For a badge box, the part whose glyph or label sits nearest it, and how much nearer than its own (0 when its own is nearest, within STRAY_SLACK). */
function strayBy(b: SceneBox, parts: SceneBox[]): { nearer: string; by: number } {
  let own = Infinity
  let other = { id: '', d: Infinity }
  for (const g of parts) {
    const d = boxGap(b, g)
    if (g.id === b.id) own = Math.min(own, d)
    else if (d < other.d) other = { id: g.id, d }
  }
  // A few units of slack: a badge centred between two parts (a tie on screen) still reads as the one it is above.
  return own <= other.d + STRAY_SLACK ? { nearer: '', by: 0 } : { nearer: other.id, by: own - other.d }
}

/**
 * Badges that read as another part's: the badge sits nearer some other part's glyph or label than its own (iso or flat). Placement
 * avoids this when it can (placeMarks); a scene built in code checks for what is left.
 */
export function badgeStrays(s: Scene, view: 'iso' | 'flat'): { step: number; id: string; nearer: string }[] {
  const L = layout(s, view)
  const parts = L.boxes.filter((b) => b.kind === 'glyph' || b.kind === 'label')
  const out: { step: number; id: string; nearer: string }[] = []
  s.steps.forEach((st, step) => {
    for (const [id, [bx, by]] of Object.entries(L.badges[step])) {
      const { nearer } = strayBy(badgeBox(id, tagOf(st.state?.[id]), { bx, by }), parts)
      if (nearer) out.push({ step, id, nearer })
    }
  })
  return out
}

/* ---------- Sequence: lifelines × steps, the whole story at once ---------- */

/** Order entities left to right as they sit on the grid. */
const lifelineOrder = (s: Scene) => [...s.entities].sort((a, b) => a.col - b.col || a.row - b.row)

/** Cut text to fit `w` px at `px` font size (the same average glyph width the layout uses). */
const fitText = (t: string, w: number, px: number) => {
  const n = Math.max(3, Math.floor((w - 10) / (px * 0.56)))
  return t.length <= n ? t : `${t.slice(0, n - 1).trimEnd()}…`
}

/** Up to `lines` lines of at most `w` px, broken at spaces; the last line is cut if the text runs on. */
const wrapText = (t: string, w: number, px: number, lines: number) => {
  const n = Math.max(3, Math.floor((w - 10) / (px * 0.56)))
  const out: string[] = []
  let rest = t.trim()
  while (rest && out.length < lines - 1 && rest.length > n) {
    const sp = rest.slice(0, n + 1).lastIndexOf(' ')
    if (sp <= 0) break
    out.push(rest.slice(0, sp))
    rest = rest.slice(sp + 1)
  }
  return [...out, fitText(rest, w, px)]
}

/**
 * Lanes narrow as parts are added so the whole diagram stays about 1100 units wide: hosts scale it to their width, so a
 * wider drawing would shrink its text. Narrow lanes put the part headers on two alternating rows; a step's notes each
 * take a row of their own under its hops, so they never overlap or run off the edge.
 */
function sequenceSvg(s: Scene): { body: string; w: number; h: number } {
  const ents = lifelineOrder(s)
  const GUT = 190
  const LANE = Math.max(78, Math.min(128, Math.floor((1100 - GUT) / Math.max(1, ents.length))))
  const STAGGER = LANE < 118
  const HW = STAGGER ? Math.min(2 * LANE - 12, 150) : LANE - 20
  const headY = (k: number) => (STAGGER && k % 2 ? 58 : 8)
  const HEAD = STAGGER ? 110 : 60
  // Room on the right for the last header, which can be wider than its lane.
  const W = GUT + ents.length * LANE + Math.max(10, HW / 2 - LANE / 2 + 8)
  const x = Object.fromEntries(ents.map((e, k) => [e.id, GUT + k * LANE + LANE / 2]))
  let y = HEAD + 12
  const bands: string[] = []
  const marks: string[] = []
  s.steps.forEach((st, i) => {
    const hops = st.flows.flatMap((f) => f.path.slice(1).map((to, j) => ({ from: f.path[j], to, kind: f.kind, label: j === 0 ? f.label : undefined, last: j === f.path.length - 2 })))
    const notes = Object.entries(st.state ?? {})
      .filter(([id]) => id in x)
      .map(([id, v]) => ({ id, v, tag: v.badge || (v.status && v.status !== 'up' ? v.status : '') }))
    // Notes share a row when they do not overlap: each goes in the first row with room, right of its lifeline (or
    // left of it at the right edge).
    const rows: number[][] = []
    const placedNotes = notes
      .filter((n) => n.tag)
      .sort((a, b) => x[a.id] - x[b.id])
      .map((n) => {
        const tw = n.tag.length * 13 * 0.58
        const right = x[n.id] + 10 + tw <= W - 6
        const x0 = right ? x[n.id] - 6 : x[n.id] - 10 - tw
        const x1 = right ? x[n.id] + 10 + tw : x[n.id] + 6
        let row = rows.findIndex((r) => r.every((start, k) => k % 2 === 1 || !(x0 < r[k + 1] + 8 && x1 + 8 > start)))
        if (row < 0) row = rows.push([]) - 1
        rows[row].push(x0, x1)
        return { ...n, right, row }
      })
    const tagged = placedNotes
    const title = wrapText(st.title, GUT - 34, 13.5, 2)
    const h = Math.max(56 + (title.length - 1) * 17, 30 + hops.length * 24 + rows.length * 20 + (rows.length ? 6 : 0))
    bands.push(`<g data-step="${i}" class="band"><rect x="0" y="${y}" width="${W - 10}" height="${h}" class="band-bg"/>` +
      `<text class="band-n" x="10" y="${y + 20}">${i + 1}</text>${title.map((t, k) => `<text class="band-title" x="30" y="${y + 20 + k * 17}">${escapeHtml(t)}</text>`).join('')}` +
      `<text class="band-chapter" x="30" y="${y + 37 + (title.length - 1) * 17}">${st.chapter}</text></g>`)
    for (const n of notes) if (n.v.status === 'down') marks.push(`<rect class="down-seg" x="${x[n.id] - 5}" y="${y + 2}" width="10" height="${h - 4}"/>`)
    tagged.forEach((n) => {
      const yn = y + 30 + hops.length * 24 + n.row * 20 + 8
      const right = n.right
      marks.push(`<circle class="note-dot" cx="${x[n.id]}" cy="${yn - 4}" r="3.5"/><text class="note halo" x="${x[n.id] + (right ? 10 : -10)}" y="${yn}"${right ? '' : ' text-anchor="end"'}>${escapeHtml(n.tag)}</text>`)
    })
    hops.forEach((hp, j) => {
      if (!(hp.from in x) || !(hp.to in x)) return
      const yy = y + 24 + j * 24
      const c = FLOW_COLOR[hp.kind]
      const dir = x[hp.to] > x[hp.from] ? -1 : 1
      marks.push(`<line x1="${x[hp.from]}" y1="${yy}" x2="${x[hp.to] + dir * 6}" y2="${yy}" stroke="${c}" stroke-width="2.5" ${hp.kind === 'fail' ? 'stroke-dasharray="6 4"' : ''} marker-end="url(#arrow-${hp.kind})"/>`)
      if (hp.label) marks.push(`<text class="flow-label halo" x="${(x[hp.from] + x[hp.to]) / 2}" y="${yy - 5}" text-anchor="middle" fill="${c}">${escapeHtml(hp.label)}</text>`)
      if (hp.kind === 'fail' && hp.last) marks.push(`<text class="flow-label" x="${x[hp.to] + 8}" y="${yy + 4}" fill="${c}">✕</text>`)
    })
    y += h
  })
  const heads = ents.map((e, k) => {
    const hy = headY(k)
    return `<g><rect class="head" x="${x[e.id] - HW / 2}" y="${hy}" width="${HW}" height="46" rx="8" fill="${KIND_FILL[e.kind] ?? '#eee'}"/><text class="kind" x="${x[e.id]}" y="${hy + 17}" text-anchor="middle">${escapeHtml(fitText(e.kind, HW, 13))}</text><text class="label sm" x="${x[e.id]}" y="${hy + 36}" text-anchor="middle">${escapeHtml(fitText(e.label, HW, 13))}</text>` +
      `<line class="lifeline" x1="${x[e.id]}" y1="${hy + 46}" x2="${x[e.id]}" y2="${y}"/></g>`
  }).join('')
  const defs = `<defs>${Object.entries(FLOW_COLOR).map(([k, c]) => `<marker id="arrow-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`).join('')}</defs>`
  return { body: `${defs}<g>${bands.join('')}</g><g>${heads}</g><g>${marks.join('')}</g>`, w: W, h: y + 10 }
}

/* ---------- Charts: metrics, flows and status over the steps ---------- */

const num = (v: unknown): number | null => {
  if (typeof v === 'number') return v
  const m = String(v ?? '').match(/-?\d+(?:\.\d+)?/)
  return m ? Number(m[0]) : null
}

function chartSvg(s: Scene): { body: string; w: number; h: number } {
  const N = s.steps.length
  const LEFT = 170
  // Wide enough for a range value ("17.5–28.5") at 13 px in the column.
  const COLW = Math.max(64, Math.min(104, 680 / N))
  const W = LEFT + N * COLW + 20
  const cx = (i: number) => LEFT + i * COLW + COLW / 2
  // A value too wide for its column wraps onto a second line (upward from y for a point's value) instead of being cut.
  const valText = (cls: string, t: string, x: number, y: number, up: boolean) => {
    const lines = wrapText(t, COLW + 8, 13, 2)
    const y0 = up ? y - (lines.length - 1) * 15 : y
    return `<text class="${cls}" x="${x}" y="${y0}" text-anchor="middle">${lines.map((l, k) => `<tspan x="${x}"${k ? ' dy="15"' : ''}>${escapeHtml(l)}</tspan>`).join('')}</text>`
  }
  const parts: string[] = []
  let y = 14
  // Current-step column, highlighted by the player.
  const cols = s.steps.map((_, i) => `<rect data-step="${i}" class="col-hl" x="${LEFT + i * COLW}" y="0" width="${COLW}" height="__H__"/>`).join('')
  parts.push(`<g>${s.steps.map((_, i) => `<text class="axis" x="${cx(i)}" y="${y + 8}" text-anchor="middle">${i + 1}</text>`).join('')}<text class="axis" x="${LEFT - 10}" y="${y + 8}" text-anchor="end">step</text></g>`)
  y += 26
  for (const m of s.metrics) {
    const vals = s.steps.map((st) => st.metrics?.[m.key])
    const nums = vals.map(num)
    const numeric = nums.filter((v) => v !== null).length >= Math.max(2, Math.ceil(vals.filter((v) => v != null).length * 0.6))
    parts.push(`<text class="row-label" x="10" y="${y + 18}">${escapeHtml(m.label)}${m.unit ? ` (${escapeHtml(m.unit)})` : ''}</text>`)
    if (numeric) {
      // Headroom for a value that wraps to two lines above the highest point.
      if (vals.some((v) => v != null && wrapText(String(v), COLW + 8, 13, 2).length > 1)) y += 15
      const H = 64
      const present = nums.filter((v): v is number => v !== null)
      const lo = Math.min(0, ...present)
      const hi = Math.max(...present, lo + 1)
      const py = (v: number) => y + H - ((v - lo) / (hi - lo)) * (H - 12) - 4
      const pts = nums.map((v, i) => (v === null ? null : `${cx(i)},${py(v)}`)).filter(Boolean)
      parts.push(`<line class="baseline" x1="${LEFT}" y1="${y + H}" x2="${W - 20}" y2="${y + H}"/><polyline class="series" points="${pts.join(' ')}"/>` +
        nums.map((v, i) => (v === null ? '' : `<circle class="pt" cx="${cx(i)}" cy="${py(v)}" r="4"/>${valText('val halo', String(vals[i]), cx(i), py(v) - 8, true)}`)).join(''))
      y += H + 18
    } else {
      parts.push(vals.map((v, i) => (v == null ? '' : valText('cat', String(v), cx(i), y + 18, false))).join(''))
      y += 34 + (vals.some((v) => v != null && wrapText(String(v), COLW + 8, 13, 2).length > 1) ? 15 : 0)
    }
  }
  // Flows per step, stacked by kind.
  parts.push(`<text class="row-label" x="10" y="${y + 18}">Flows</text>`)
  const FH = 54
  const maxF = Math.max(1, ...s.steps.map((st) => st.flows.length))
  s.steps.forEach((st, i) => {
    let top = y + FH
    for (const k of ['request', 'response', 'write', 'fail'] as const) {
      const n = st.flows.filter((f) => f.kind === k).length
      if (!n) continue
      const h = (n / maxF) * (FH - 6)
      top -= h
      parts.push(`<rect x="${cx(i) - 12}" y="${top}" width="24" height="${h}" fill="${FLOW_COLOR[k]}"><title>${n} ${k}</title></rect>`)
    }
  })
  parts.push(`<line class="baseline" x1="${LEFT}" y1="${y + FH}" x2="${W - 20}" y2="${y + FH}"/>`)
  y += FH + 22
  // Entity status grid.
  const STATUS_FILL: Record<string, string> = { up: '#d9f1e2', down: '#c5cbd2', busy: '#fbd3b5', open: '#f6c3bd', closed: '#d9f1e2', 'half-open': '#f9ecc4' }
  for (const e of lifelineOrder(s)) {
    parts.push(`<text class="row-label sm" x="10" y="${y + 15}">${escapeHtml(e.label)}</text>`)
    s.steps.forEach((st, i) => {
      const v = st.state?.[e.id]
      const fill = v?.status ? STATUS_FILL[v.status] : '#eef0f2'
      const tag = v?.status && v.status !== 'up' ? v.status : v?.badge ? '•' : ''
      parts.push(`<rect x="${LEFT + i * COLW + 3}" y="${y}" width="${COLW - 6}" height="20" rx="4" fill="${fill}"/>${tag ? `<text class="cell" x="${cx(i)}" y="${y + 15}" text-anchor="middle">${escapeHtml(fitText(tag, COLW + 6, 13))}</text>` : ''}`)
    })
    y += 24
  }
  const H = y + 10
  return { body: cols.replaceAll('__H__', String(H)) + parts.join(''), w: W, h: H }
}

/* ---------- Document ---------- */

const CSS = `${BLUEPRINT_CSS}
*{box-sizing:border-box}html,body{margin:0}body{font:15px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;background:#f9fafb;color:#16181b}
main{padding:14px}header h1{margin:0;font-size:19px;font-weight:600}header p{margin:2px 0 0;color:#474c54;font-size:14px}
.stage{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;margin-top:12px}
@media (min-width:980px){.stage{grid-template-columns:minmax(0,1fr) 290px}}
.canvas{background:#fff;border:1px solid #dadee3;border-radius:6px;padding:6px}.views{display:grid;position:relative}.views>.v:not(.on){position:absolute;top:0;left:0;right:0}.views>.v{grid-area:1/1;display:flex;flex-direction:column;justify-content:flex-start;visibility:hidden;opacity:0;transition:opacity .35s cubic-bezier(.4,0,.2,1),visibility 0s .35s}.views>.v.on{visibility:visible;opacity:1;transition-delay:0s}svg{width:100%;height:auto;display:block;max-height:78vh}svg.sequence{max-height:none}
aside{background:#fff;border:1px solid #dadee3;border-radius:6px;padding:14px;align-self:start}
.say{display:grid}.say>.st{grid-area:1/1;visibility:hidden;opacity:0;transform:translateY(3px);transition:opacity .4s cubic-bezier(.4,0,.2,1),transform .4s cubic-bezier(.4,0,.2,1),visibility 0s .4s}.say>.st.on{visibility:visible;opacity:1;transform:none;transition-delay:0s}
.chapter{margin:0;font-size:13px;color:#5b616a}aside h2{margin:2px 0 6px;font-size:17px;line-height:1.3}aside p.body{margin:0;font-size:14.5px}
dl{display:grid;grid-template-columns:1fr auto;gap:4px 12px;margin:12px 0 0;font-size:13px}dt{color:#474c54}dd{margin:0;font:600 13px ui-monospace,monospace;text-align:right}
nav{display:flex;align-items:center;gap:10px;margin-top:14px}#count{font-size:13px;color:#474c54}
button{font:inherit;font-size:14px;border:1px solid #c5cbd2;background:#fff;color:#16181b;border-radius:4px;padding:7px 14px;cursor:pointer;min-height:38px}
button:disabled{opacity:.45;cursor:default}button:focus-visible{outline:3px solid #0b63b6;outline-offset:2px}#next{background:#16181b;color:#fff;border-color:#16181b}
ol{display:flex;flex-wrap:wrap;gap:6px;list-style:none;padding:0;margin:12px 0 0}ol button{padding:3px 10px;font-size:13px;min-height:30px}ol button[aria-current="step"]{background:#e7eff9;border-color:#0b63b6}
.legend{display:flex;flex-wrap:wrap;gap:4px 14px;margin:8px 4px 0;font-size:13px;color:#474c54}.legend span{display:inline-flex;align-items:center;gap:6px}
.ground{fill:#16181b;opacity:.07}
.f{stroke:#ffffff;stroke-opacity:.55;stroke-width:.75;stroke-linejoin:round}.sil{fill:none;stroke:#3a4048;stroke-width:1.4;stroke-linejoin:round}
.rim{fill:none;stroke:#3a4048;stroke-opacity:.35;stroke-width:.9}.wire{fill:none;stroke:#3a4048;stroke-opacity:.45;stroke-width:1;stroke-dasharray:3 3}
.icon{stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}.icon *{vector-effect:non-scaling-stroke}
.link{fill:none;stroke:#b8bfc8;stroke-width:1.6;transition:opacity .5s cubic-bezier(.4,0,.2,1)}.link-label{font:13px ui-sans-serif,system-ui,sans-serif;fill:#5b616a}
.leader{stroke:#9aa2ac;stroke-width:1}
.halo{paint-order:stroke;stroke:#ffffff;stroke-width:5px;stroke-linejoin:round}
.label{font:600 14.5px ui-sans-serif,system-ui,sans-serif;fill:#16181b}.label.sm{font-size:13px}
.ent,.lab{transition:opacity .5s cubic-bezier(.4,0,.2,1)}.dim{opacity:.38}
.ent.down .f{fill:#eceef1}.ent.down .sil{stroke-dasharray:4 3}.lab.down .label{fill:#5b616a;text-decoration:line-through}.ent.busy .sil{stroke:#a3370a;stroke-width:2.4}
.badge rect{fill:#16181b}.badge text{font:600 13px ui-sans-serif,system-ui,sans-serif;fill:#fff}
.flow{fill:none;stroke-width:2.6;stroke-linecap:round;animation:flow 1.1s linear infinite,ease-in .45s cubic-bezier(.4,0,.2,1)}.marks>*{animation:ease-in .45s cubic-bezier(.4,0,.2,1)}
@keyframes flow{to{stroke-dashoffset:-32}}@keyframes ease-in{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.flow,.marks>*{animation:none}.ent,.lab,.link,.say>.st,.views>.v{transition:none}}
.flow-label{font:600 13px ui-sans-serif,system-ui,sans-serif}
.band-bg{fill:transparent}.band:nth-child(even) .band-bg{fill:#f8f9fa}.band.cur .band-bg{fill:#e7eff9}.band-n{font:700 13px ui-monospace,monospace;fill:#5b616a}.band-title{font:600 13.5px ui-sans-serif,system-ui,sans-serif;fill:#16181b}.band-chapter{font:13px ui-sans-serif,system-ui,sans-serif;fill:#5b616a}
.head{stroke:#3a4048;stroke-width:1.2}.lifeline{stroke:#c5cbd2;stroke-width:1.5;stroke-dasharray:4 4}.down-seg{fill:#d4d8dd}.note{font:600 13px ui-sans-serif,system-ui,sans-serif;fill:#16181b}.note-dot{fill:#3a4048}.sequence .label.sm{font-size:13px}.sequence .kind{font:500 13px ui-monospace,monospace;fill:#3a4048}
.col-hl{fill:transparent}.col-hl.cur{fill:#e7eff9}.axis{font:600 13px ui-monospace,monospace;fill:#5b616a}.row-label{font:600 13px ui-sans-serif,system-ui,sans-serif;fill:#16181b}.row-label.sm{font-size:13px;font-weight:500}
.baseline{stroke:#d4d8dd;stroke-width:1}.series{fill:none;stroke:#0b63b6;stroke-width:2.4}.pt{fill:#0b63b6;stroke:#fff;stroke-width:1.5}.val{font:600 13px ui-monospace,monospace;fill:#16181b}.cat{font:13px ui-sans-serif,system-ui,sans-serif;fill:#3a4048}.cell{font:600 13px ui-sans-serif,system-ui,sans-serif;fill:#16181b}
.fill-bg{fill:#e6e9ed}.fill-fg{fill:#0b63b6}
`

/** The step player. Reads SCENE, ROUTES and SLOTS; draws state, flows, narration and metrics for the current step. */
const PLAYER = `
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg',BADGE_W=t=>Math.max(${BADGE.min},t.length*${BADGE.ch}+${BADGE.pad});
const COLORS=${JSON.stringify(FLOW_COLOR)},DASH=${JSON.stringify(FLOW_DASH)};
let i=0;
function el(t,a,txt){const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);if(txt!=null)n.textContent=txt;return n}
function rounded(p,r){if(p.length<3)return 'M'+p.map(q=>q[0]+' '+q[1]).join('L');let d='M'+p[0][0]+' '+p[0][1];for(let k=1;k<p.length-1;k++){const a=p[k-1],b=p[k],c=p[k+1],l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]),m=Math.min(r,l1/2,l2/2);if(l1<.5||l2<.5){d+='L'+b[0]+' '+b[1];continue}d+='L'+(b[0]-(b[0]-a[0])/l1*m)+' '+(b[1]-(b[1]-a[1])/l1*m)+'Q'+b[0]+' '+b[1]+' '+(b[0]+(c[0]-b[0])/l2*m)+' '+(b[1]+(c[1]-b[1])/l2*m)}const z=p[p.length-1];return d+'L'+z[0]+' '+z[1]}
function post(){try{const m=document.querySelector('main');let h=m.getBoundingClientRect().height+parseFloat(getComputedStyle(document.body).marginTop||0)*2;
  if(EMBED){const say=$('.say');h=say.getBoundingClientRect().top-m.getBoundingClientRect().top+Math.max(...[...say.children].map(c=>c.offsetHeight))+28}
  parent.postMessage({sceneHeight:Math.ceil(h),view:(document.querySelector('.views>.v.on')||{}).dataset?.v},'*')}catch(e){}}
function draw(){
  const st=SCENE.steps[i],flows=st.flows||[];
  const live=new Set(),pairs=new Set();
  flows.forEach(f=>{f.path.forEach(p=>live.add(p));for(let k=1;k<f.path.length;k++){pairs.add(f.path[k-1]+'|'+f.path[k]);pairs.add(f.path[k]+'|'+f.path[k-1])}});
  const any=flows.length>0;
  document.querySelectorAll('.ent,.lab').forEach(g=>{
    const s=(st.state||{})[g.dataset.id]||{};
    g.setAttribute('class',(g.classList.contains('lab')?'lab ':'ent ')+(s.status||'')+(any&&!live.has(g.dataset.id)?' dim':''));
  });
  document.querySelectorAll('[data-pair]').forEach(l=>l.classList.toggle('dim',any&&!pairs.has(l.dataset.pair)));
  document.querySelectorAll('svg[data-view]').forEach(svg=>{
    const v=svg.dataset.view,R=ROUTES[v]||{},S=SLOTS[v]||{},mk=svg.dataset.mk;
    const marks=svg.querySelector('.marks'),lines=svg.querySelector('.flows');marks.replaceChildren();lines.replaceChildren();
    const B=(BADGES[v]||[])[i]||{};
    for(const id in S){const s=(st.state||{})[id]||{},o=S[id],at=B[id]||[o.bx,o.by];
      const tag=s.badge||(s.status&&s.status!=='up'?s.status:'');
      if(tag){const w=BADGE_W(tag);const g=el('g',{class:'badge',transform:'translate('+at[0]+','+at[1]+')'});g.append(el('rect',{x:-w/2,y:-11,width:w,height:20,rx:4}),el('text',{x:0,y:4,'text-anchor':'middle'},tag));marks.append(g)}
      if(typeof s.fill==='number'){marks.append(el('rect',{class:'fill-bg',x:o.fx,y:o.fy,width:56,height:5,rx:2}),el('rect',{class:'fill-fg',x:o.fx,y:o.fy,width:56*s.fill,height:5,rx:2}))}
    }
    flows.forEach((f,k)=>{
      let p=[];for(let j=1;j<f.path.length;j++){const r=R[f.path[j-1]+'|'+f.path[j]];if(!r)continue;p=p.concat(p.length?r.slice(0):r)}
      if(p.length<2)return;
      const off=(k%3-1)*5;p=p.map(q=>[q[0]+off,q[1]+off*.5]);
      const c=COLORS[f.kind];
      lines.append(el('path',{class:'flow',d:rounded(p,10),stroke:c,'stroke-dasharray':DASH[f.kind],'marker-end':'url(#'+mk+'-'+f.kind+')'}));
      const m=p[Math.floor((p.length-1)/2)],n=p[Math.floor((p.length-1)/2)+1];
      const lab=f.label||(f.kind==='fail'?'failed':''),at=((FLABELS[v]||[])[i]||{})[k]||[(m[0]+n[0])/2,(m[1]+n[1])/2-8];
      if(lab)marks.append(el('text',{class:'flow-label halo',x:at[0],y:at[1],'text-anchor':'middle',fill:c},lab));
    })});
  document.querySelectorAll('[data-say]').forEach(n=>n.classList.toggle('on',+n.dataset.say===i));
  document.querySelectorAll('[data-step]').forEach(n=>n.classList.toggle('cur',+n.dataset.step===i));
  $('#count').textContent='Step '+(i+1)+' of '+SCENE.steps.length;
  $('#prev').disabled=i===0;$('#next').disabled=i===SCENE.steps.length-1;
  document.querySelectorAll('ol button').forEach((b,k)=>{if(k===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
  post();
}
$('#prev').onclick=()=>{if(i>0){i--;draw()}};$('#next').onclick=()=>{if(i<SCENE.steps.length-1){i++;draw()}};
document.querySelectorAll('ol button').forEach((b,k)=>b.onclick=()=>{i=k;draw()});
addEventListener('keydown',e=>{if(e.key==='ArrowRight')$('#next').click();if(e.key==='ArrowLeft')$('#prev').click()});
addEventListener('resize',post);addEventListener('load',post);
addEventListener('message',e=>{const v=e.data&&e.data.view;if(e.source!==parent||typeof v!=='string')return;const t=document.querySelector('.views>.v[data-v="'+v+'"]');if(!t)return;document.querySelectorAll('.views>.v').forEach(n=>n.classList.toggle('on',n===t));post()});
draw();setTimeout(post,120);
`

const markers = (sfx: string) =>
  `<defs>${Object.entries(FLOW_COLOR).map(([k, c]) => `<marker id="ah${sfx}-${k}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="${c}"/></marker>`).join('')}</defs>`

function viewSvg(s: Scene, view: View, sfx = ''): { svg: string; routes: Layout['routes']; slots: Layout['slots']; badges: Layout['badges']; flowLabels: Layout['flowLabels'] } {
  const desc = escapeHtml(s.entities.map((e) => `${e.label} (${e.kind})`).join(', '))
  if (view === 'iso' || view === 'flat') {
    const L = layout(s, view, sfx)
    return {
      svg: `<svg id="dg${sfx}" class="${view}" data-view="${view}" data-mk="ah${sfx}" viewBox="0 0 ${L.w} ${L.h}" role="img" aria-labelledby="dg${sfx}-title dg${sfx}-desc"><title id="dg${sfx}-title">${escapeHtml(s.title)}: diagram</title><desc id="dg${sfx}-desc">${desc}</desc>${markers(sfx)}` +
        `<g class="floor">${L.floor}</g><g class="links">${L.links}</g><g class="flows"></g><g class="ents">${L.ents}</g><g class="labels">${L.labels}</g><g class="marks"></g></svg>`,
      routes: L.routes,
      slots: L.slots,
      badges: L.badges,
      flowLabels: L.flowLabels,
    }
  }
  const v = view === 'sequence' ? sequenceSvg(s) : chartSvg(s)
  const what = view === 'sequence' ? 'sequence diagram of every step' : 'charts of metrics, flows and status across the steps'
  return {
    svg: `<svg id="dg${sfx}" class="${view}" viewBox="0 0 ${v.w} ${v.h}" role="img" aria-labelledby="dg${sfx}-title dg${sfx}-desc"><title id="dg${sfx}-title">${escapeHtml(s.title)}: ${what}</title><desc id="dg${sfx}-desc">${desc}</desc>${v.body}</svg>`,
    routes: {},
    slots: {},
    badges: [],
    flowLabels: [],
  }
}

const LEGEND = `<p class="legend" aria-hidden="true">${(['request', 'response', 'write', 'fail'] as const)
  .map((k) => `<span><svg width="28" height="8" viewBox="0 0 28 8"><line x1="1" y1="4" x2="27" y2="4" stroke="${FLOW_COLOR[k]}" stroke-width="2.4" stroke-dasharray="${FLOW_DASH[k]}"/></svg>${k === 'fail' ? 'failure' : k}</span>`)
  .join('')}</p>`

/**
 * `embed`: drop the page header and outer borders when a host page frames the document (the hub's explainers).
 * `views`: put several views in one document, stacked in one grid cell, so it keeps the tallest view's height and the
 * step survives a view change. The host switches views with `postMessage({ view })`; `view` is the one shown first.
 */
export interface RenderOptions { embed?: boolean; views?: View[] }

/**
 * Embedded, the diagram spans the host's full width (capped at this height); under it come the step controls (Back,
 * Next and the list of steps), then the step text, whose band fills any height the host gives beyond the content.
 */
const EMBED_MAX_H = 620
const EMBED_TEXT_W = 736
const EMBED_CSS = `body{background:#fff}main{padding:0;min-height:100vh;display:flex;flex-direction:column}header{display:none}.stage,aside{display:contents}` +
  // The iso view's blueprint runs past its view box, and the canvas shows it to every edge; the legend floats on it.
  `.canvas{position:relative;overflow:hidden}.v[data-v=iso]{position:relative}svg.iso{overflow:visible}.v[data-v=iso] .legend{position:absolute;left:0;bottom:0;margin:0 0 8px 14px;padding:2px 8px;border-radius:4px;background:rgba(255,255,255,.88)}` +
  `.canvas{order:1;border:0;border-radius:0;padding:0}svg{max-height:${EMBED_MAX_H}px}svg.sequence{max-height:none}.legend{margin:8px 14px 0}` +
  `nav{order:2;margin:12px 14px 0}ol{order:3;margin:8px 0 0;padding:0 14px 12px}` +
  `.say{order:4;flex:1 0 auto;align-content:start;background:#f9fafb;padding:14px max(14px,calc(100% - ${EMBED_TEXT_W + 14}px)) 14px 14px}`

export function renderScene(s: Scene, view: View = 'iso', opts: RenderOptions = {}): string {
  const list = opts.views?.length ? [...new Set([view, ...opts.views])] : [view]
  const multi = list.length > 1
  const drawn = list.map((v) => ({ v, ...viewSvg(s, v, multi ? `-${v}` : '') }))
  const canvas = `<div class="views">${drawn.map((d) => `<div class="v${d.v === view ? ' on' : ''}" data-v="${d.v}">${d.svg}${d.v === 'iso' || d.v === 'flat' ? LEGEND : ''}</div>`).join('')}</div>`
  const routes = Object.fromEntries(drawn.map((d) => [d.v, d.routes]))
  const slots = Object.fromEntries(drawn.map((d) => [d.v, d.slots]))
  const badges = Object.fromEntries(drawn.map((d) => [d.v, d.badges]))
  const flowLabels = Object.fromEntries(drawn.map((d) => [d.v, d.flowLabels]))
  const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c')
  const steps = s.steps.map((st, k) => `<li><button type="button">${k + 1}. ${escapeHtml(st.title)}</button></li>`).join('')
  // Every step's narration is in the page, stacked in one grid cell: the panel keeps the tallest step's height, so
  // the Back/Next buttons and the frame around the document never move when the step changes. They crossfade.
  const say = s.steps
    .map((st, k) => {
      const dl = s.metrics
        .map((m) => ({ m, v: st.metrics?.[m.key] }))
        .filter(({ v }) => v != null)
        .map(({ m, v }) => `<dt>${escapeHtml(m.label)}</dt><dd>${escapeHtml(String(v) + (m.unit ? ' ' + m.unit : ''))}</dd>`)
        .join('')
      const chapter = st.chapter.charAt(0).toUpperCase() + st.chapter.slice(1)
      return `<div class="st" data-say="${k}"><p class="chapter">${escapeHtml(chapter)}</p><h2>${escapeHtml(st.title)}</h2><p class="body">${escapeHtml(st.body)}</p>${dl ? `<dl>${dl}</dl>` : ''}</div>`
    })
    .join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(s.title)}</title><style>${CSS}${opts.embed ? EMBED_CSS : ''}</style></head><body><main>` +
    `<header><h1>${escapeHtml(s.title)}</h1><p>${escapeHtml(s.summary)}</p></header>` +
    `<div class="stage"><div class="canvas">${canvas}</div><aside><div class="say" aria-live="polite">${say}</div>` +
    `<nav aria-label="Steps"><button type="button" id="prev">Back</button><span id="count"></span><button type="button" id="next">Next</button></nav></aside></div>` +
    `<ol aria-label="All steps">${steps}</ol>` +
    `</main><script>const SCENE=${json(s)};const ROUTES=${json(routes)};const SLOTS=${json(slots)};const BADGES=${json(badges)};const FLABELS=${json(flowLabels)};const EMBED=${!!opts.embed};${PLAYER}</script></body></html>`
}

/** The drawn size of one view (its viewBox), for hosts that lay out space before the document loads. */
export function viewBox(s: Scene, view: View): { w: number; h: number } {
  if (view === 'iso' || view === 'flat') {
    const L = layout(s, view)
    return { w: L.w, h: L.h }
  }
  const v = view === 'sequence' ? sequenceSvg(s) : chartSvg(s)
  return { w: v.w, h: v.h }
}

/**
 * The height an embedded document (`embed`, with these `views`) will report at a given frame width, estimated from
 * the same CSS as above so a host can size its frame before the document loads and the page does not jump when the
 * real height arrives. Text wrap uses generous average glyph widths, so the estimate errs tall (about 24 to 60px on the shipped explainers, up
 * to ~120px at one narrow width); hosts take the larger of this and the reported height, so the frame never jumps.
 */
export function estimateEmbedHeight(s: Scene, views: View[], width: number): number {
  const lines = (text: string, px: number, avail: number, k: number) => Math.max(1, Math.ceil((text.length * px * k) / Math.max(40, avail)))
  const canvas = Math.max(
    ...views.map((v) => {
      const b = viewBox(s, v)
      const legend = v === 'iso' || v === 'flat' ? 8 + 19.4 * (width < 400 ? 2 : 1) : 0
      // The sequence view is never capped: capped, a long one would shrink its text to fit.
      return Math.min((width * b.h) / b.w, v === 'sequence' ? Infinity : EMBED_MAX_H) + legend
    }),
  )
  const aw = Math.min(width - 28, EMBED_TEXT_W)
  const text =
    28 +
    Math.max(
      ...s.steps.map((st) => {
        const rows = s.metrics.filter((m) => st.metrics?.[m.key] != null).length
        return 20.15 + 8 + lines(st.title, 17, aw, 0.55) * 22.1 + lines(st.body, 14.5, aw, 0.5) * 22.5 + (rows ? 12 + rows * 20.15 + (rows - 1) * 4 : 0)
      }),
    )
  let rows = 1
  let x = 0
  for (const [k, st] of s.steps.entries()) {
    const w = `${k + 1}. ${st.title}`.length * 13 * 0.52 + 22
    if (x > 0 && x + w > width - 28) {
      rows++
      x = 0
    }
    x += w + 6
  }
  // canvas, nav (12 + 38), step list (8 + rows + 12), text band; plus a margin so the estimate errs tall.
  return Math.ceil(canvas + 12 + 38 + 8 + rows * 30 + (rows - 1) * 6 + 12 + text + 24)
}
