/**
 * The blueprint floor under every isometric picture on the site (founder, 2026-11-23; DESIGN.md, Isometric pictures):
 * a pale blue plane on the floor's two axes, a line on every cell edge and a fainter one through each cell's middle,
 * running past the frame and washed by a radial mask so it is strongest under the parts. One source for the Stack and
 * case-study pictures, the home hero's map and the explainers' isometric view.
 */
type P = [number, number]

export interface BlueprintOptions {
  /** Floor point of (col, row) in the drawing's user space. */
  project: (c: number, r: number) => P
  /** Cell range the plane covers (run it well past the parts; the frame clips it). */
  cols: [number, number]
  rows: [number, number]
  /** The frame the wash is centred on, in the same user space. */
  box: { x: number; y: number; w: number; h: number }
  /** Unique per picture on a page (mask and gradient ids). */
  id: string
  /**
   * How far the wash falls off: "fill" keeps the grid to the frame's edges at reduced strength (framed pictures),
   * "vanish" fades it to nothing (pictures with no frame), "quiet" is a lighter grid with no wash at all, drawn far
   * past the frame so a host that lets the SVG overflow shows it edge to edge (the interactive explainers and the story
   * figures, where flows and dimmed parts must stay legible over it).
   */
  wash?: 'fill' | 'vanish' | 'quiet'
}

export const BLUEPRINT_CSS =
  '.bp-plane{fill:#eef4fb}.bp-grid{stroke:#bcd3ee;stroke-width:1}.bp-grid.minor{stroke:#d9e6f5;stroke-width:.75}' +
  '.bp-quiet .bp-plane{fill:#f2f6fb}.bp-quiet .bp-grid{stroke:#d0dff1}.bp-quiet .bp-grid.minor{stroke:#e4edf7}'

const r1 = (n: number) => Math.round(n * 10) / 10

/** The plane, grid and wash as SVG markup (ours: numbers only, no data text). Pure. */
export function blueprintSvg(o: BlueprintOptions): string {
  const { project: pr, cols: [c0, c1], rows: [r0, r1_], box, id } = o
  const wash = o.wash ?? 'fill'
  const corners = [pr(c0, r0), pr(c1, r0), pr(c1, r1_), pr(c0, r1_)]
  const lines: string[] = []
  for (let c = c0 + 0.5; c < c1 - 0.01; c += 0.5) {
    const [a, b] = [pr(c, r0), pr(c, r1_)]
    lines.push(`<line class="bp-grid${Number.isInteger(c - 0.5) ? '' : ' minor'}" x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}"/>`)
  }
  for (let r = r0 + 0.5; r < r1_ - 0.01; r += 0.5) {
    const [a, b] = [pr(c0, r), pr(c1, r)]
    lines.push(`<line class="bp-grid${Number.isInteger(r - 0.5) ? '' : ' minor'}" x1="${r1(a[0])}" y1="${r1(a[1])}" x2="${r1(b[0])}" y2="${r1(b[1])}"/>`)
  }
  const plane = `<polygon class="bp-plane" points="${corners.map((p) => `${r1(p[0])},${r1(p[1])}`).join(' ')}"/>${lines.join('')}`
  if (wash === 'quiet') return `<g class="bp bp-quiet">${plane}</g>`
  const [inner, edge, radius] = wash === 'fill' ? ['40%', '#8a8a8a', '72%'] : ['45%', '#000', '60%']
  const rect = `x="${r1(box.x)}" y="${r1(box.y)}" width="${r1(box.w)}" height="${r1(box.h)}"`
  return (
    `<defs><radialGradient id="${id}-fade" cx="50%" cy="50%" r="${radius}"><stop offset="${inner}" stop-color="#fff"/><stop offset="100%" stop-color="${edge}"/></radialGradient>` +
    `<mask id="${id}-wash" maskUnits="userSpaceOnUse" ${rect}><rect ${rect} fill="url(#${id}-fade)"/></mask></defs>` +
    `<g class="bp" mask="url(#${id}-wash)">${plane}</g>`
  )
}
