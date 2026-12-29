/**
 * The Stack Assay mark (ADR 0036): four plates in the site's 2:1 dimetric projection, stacked into a cube, with a white
 * origami star lying on the blue top plate, turned 45 degrees so its top arm points along the plate's north-east edge.
 * Drawn as plain SVG paths (no fonts, no ids), so the same function feeds the site header, favicons, app icons, social
 * avatars and share cards.
 *
 * Colours come from the design tokens: accent blue, a lighter `ai` teal, ochre and a brighter `warn` brick, cool to warm.
 */

export type MarkMode = 'colour' | 'grey'
/** The ground the mark sits on, which sets the greyscale tones. */
export type MarkGround = 'light' | 'dark'

export interface MarkOptions {
  /** Rendered width and height in px; omit for a scalable SVG (width 100%). */
  size?: number
  mode?: MarkMode
  ground?: MarkGround
  /** Draw the mark on a rounded tile of this colour (favicons, avatars). */
  tile?: string
  /** Fill the whole square with this colour, no radius (app icons the OS masks). */
  background?: string
  /** Accessible name; omitted means decorative (aria-hidden). */
  title?: string
  /** Crop the square to the drawing (no margin): favicons, where every pixel of a 16 px tab icon counts. Unframed only. */
  tight?: boolean
}

/** The drawing's bounds on the 32-unit square, with a hair of room for antialiasing: x and y 3 to 29. */
export const TIGHT_VIEWBOX = '2.75 2.75 26.5 26.5'

/** The plates' top colours, top to bottom. */
export const BRAND_PLATES = ['#0b63b6', '#13876d', '#d4961f', '#b8420f'] as const
const GREY_ON_LIGHT = ['#9aa0a8', '#6b7179', '#474c54', '#2c3035']
const GREY_ON_DARK = ['#f5f6f7', '#c3c8cf', '#9aa0a8', '#6b7179']

export function shade(hex: string, f: number): string {
  const c = [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))))
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

// Geometry on a 32-unit square. A plate's top is a rhombus from x 3 to 29, half-height 6.5; plates are 1.5 thick and
// spaced so the stack is as tall as the top is wide, which makes the whole read as a cube.
const X0 = 3
const X1 = 29
const M = (X0 + X1) / 2
const HH = 6.5
const TH = 1.5
const STEP = (2 * HH - 4 * TH) / 3 + TH
const CS = [0, 1, 2, 3].map((i) => 10 + i * STEP)

const n2 = (v: number) => Number(v.toFixed(2))

function plate(c: number, top: string, side: string): string {
  return (
    `<polygon points="${X0},${n2(c)} ${M},${n2(c + HH)} ${M},${n2(c + HH + TH)} ${X0},${n2(c + TH)}" fill="${side}"/>` +
    `<polygon points="${M},${n2(c + HH)} ${X1},${n2(c)} ${X1},${n2(c + TH)} ${M},${n2(c + HH + TH)}" fill="${side}"/>` +
    `<polygon points="${X0},${n2(c)} ${M},${n2(c - HH)} ${X1},${n2(c)} ${M},${n2(c + HH)}" fill="${top}"/>`
  )
}

/** Plate coordinates (x right, y toward the viewer, -1..1) onto the top plate's face. */
function iso(x: number, y: number): [number, number] {
  const u = (x + y) / Math.SQRT2
  const v = (y - x) / Math.SQRT2
  const e = (X1 - M) / 2
  return [M + u * e - v * e, CS[0] + (u + v) * (HH / 2)]
}

function starPoints(r: number, ri: number, rot: number): [number, number][] {
  return Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + rot + (i * Math.PI) / 5
    const rr = i % 2 === 0 ? r : ri
    return [rr * Math.cos(a), rr * Math.sin(a)]
  })
}

/** The folded paper star: ten facets from a slightly raised centre, lit from the front left. */
function origamiStar(topPlate: string): string {
  const K = 9
  const h = 0.15
  const light = [-0.6, 0.45, 0.75]
  const ln = Math.hypot(...light)
  const [lx, ly, lz] = light.map((c) => c / ln)
  const pts = starPoints(0.84, 0.4, Math.PI / 4)
  const P = (x: number, y: number, z: number) => {
    const [sx, sy] = iso(x, y)
    return `${n2(sx)},${n2(sy - z * K)}`
  }
  const faces = pts.map((a, i) => {
    const b = pts[(i + 1) % 10]
    const u = [a[0], a[1], -h]
    const v = [b[0], b[1], -h]
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const nl = Math.hypot(...n) || 1
    n = n.map((c) => c / nl)
    if (n[2] < 0) n = n.map((c) => -c)
    const lam = Math.max(0, n[0] * lx + n[1] * ly + n[2] * lz)
    const t = Math.max(0, Math.min(1, (lam - 0.62) / 0.3))
    const lo = [0xc4, 0xcb, 0xd3]
    const col = `#${lo.map((c) => Math.round(c + (255 - c) * t).toString(16).padStart(2, '0')).join('')}`
    return {
      depth: (a[1] + b[1]) / 2,
      svg: `<polygon points="${P(0, 0, h)} ${P(a[0], a[1], 0)} ${P(b[0], b[1], 0)}" fill="${col}" stroke="${col}" stroke-width=".06" stroke-linejoin="round"/>`,
    }
  })
  faces.sort((p, q) => p.depth - q.depth)
  const shadow = pts.map(([x, y]) => iso(x + 0.07, y + 0.1).map(n2).join(',')).join(' ')
  return `<polygon points="${shadow}" fill="${shade(topPlate, 0.72)}" opacity=".55"/>` + faces.map((f) => f.svg).join('')
}

/** The mark's drawing (no outer <svg>), on the 32-unit square. */
export function markBody(opts: Pick<MarkOptions, 'mode' | 'ground' | 'tile' | 'background'> = {}): string {
  const mode = opts.mode ?? 'colour'
  const ground = opts.ground ?? 'light'
  const tops = mode === 'colour' ? [...BRAND_PLATES] : ground === 'light' ? GREY_ON_LIGHT : GREY_ON_DARK
  const sideF = mode === 'colour' ? 0.72 : 0.75
  const plates = CS.map((c, i) => plate(c, tops[i], shade(tops[i], sideF)))
  const stack = plates.slice(1).reverse().join('') + plates[0] + origamiStar(tops[0])
  const framed = Boolean(opts.tile || opts.background)
  const bg = opts.background
    ? `<rect width="32" height="32" fill="${opts.background}"/>`
    : opts.tile
      ? `<rect width="32" height="32" rx="4" fill="${opts.tile}"/>`
      : ''
  const scale = framed ? 0.8 : 1
  return `${bg}<g transform="translate(16 16) scale(${scale}) translate(-16 -16.5)">${stack}</g>`
}

/** The mark as a standalone SVG string. */
export function markSvg(opts: MarkOptions = {}): string {
  const size = opts.size ? ` width="${opts.size}" height="${opts.size}"` : ''
  const a11y = opts.title ? ` role="img" aria-label="${opts.title}"><title>${opts.title}</title>` : ' aria-hidden="true">'
  const box = opts.tight && !opts.tile && !opts.background ? TIGHT_VIEWBOX : '0 0 32 32'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"${size}${a11y}${markBody(opts)}</svg>`
}
