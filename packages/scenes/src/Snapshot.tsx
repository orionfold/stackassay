import { BLUEPRINT_CSS, blueprintSvg, GLYPH_CSS, ISO_TILE, isoGlyph, roundedPath } from './index'
import { useId } from 'react'

/**
 * A Stack's or a case study's picture, drawn like the home hero's map (founder, 2026-11-23): the lab's iso glyphs
 * standing on a rectangular isometric grid plane, climbing it in a staircase (one cell right, one cell down), with the
 * request flow routed along the floor axes between them. Same projection, glyphs and flow style as the explainers and
 * the hero (ADR 0022). Static (no motion), so it also captures as a still for stories. Shared by the hub and Assay
 * Platform's Stacks page (`@stackassay/scenes/snapshot`); its classes need the app's Tailwind to scan this folder.
 */

/** One part of the picture: a glyph kind from the lab's table (`agent`, `sandbox`, `gate`, `user`…) and two or three words. */
export interface SnapshotPart {
  kind: string
  label: string
}

type P = [number, number]
/** The hero's 2:1 projection, spread a little less: these pictures have three or four parts, not ten. */
const SPREAD = 0.9
const project = (c: number, r: number): P => [((c - r) * ISO_TILE.w * SPREAD) / 2, ((c + r) * ISO_TILE.h * SPREAD) / 2]

/** Part i's cell, for n parts: two cells along the floor's c axis, then two back along its r axis, and so on, so the
 *  parts zigzag left to right across the plane (down-right, up-right on screen) with a cell of floor between
 *  neighbours for the flow to run along. Pure. */
export const cellOf = (i: number, n: number): P => [2 * Math.ceil(i / 2), 2 * Math.floor((n - 1) / 2) - 2 * Math.floor(i / 2)]

/** The plane: far past the parts on every side, so the grid fills the whole frame whatever its shape. */
function plane(cells: P[]) {
  const maxC = Math.max(...cells.map((c) => c[0]))
  const maxR = Math.max(...cells.map((c) => c[1]))
  const c0 = -6
  const r0 = -6
  const c1 = maxC + 6
  const r1 = maxR + 6
  return { c0, r0, c1, r1 }
}

/** How far a flow stops short of a glyph's centre on the floor: the sandbox's wire box is wider than the rest. */
const reach = (kind: string) => (kind === 'sandbox' ? 0.72 : 0.55)

export function CaseSnapshot({ parts, label }: { parts: SnapshotPart[]; label: string }) {
  const uid = useId().replace(/:/g, '')
  const cells = parts.map((_, i) => cellOf(i, parts.length))
  const nodes = parts.map((p, i) => {
    const [x, y] = project(...cells[i])
    return { p, c: cells[i], x, y, g: isoGlyph(p.kind, x, y) }
  })
  const pl = plane(cells)
  // Flows between neighbours run along one floor axis, cut short of each glyph so the arrow lands at its edge.
  const flows = nodes.slice(1).map((n, i) => {
    const a = nodes[i]
    const [dc, dr] = [Math.sign(n.c[0] - a.c[0]), Math.sign(n.c[1] - a.c[1])]
    const from = project(a.c[0] + dc * reach(a.p.kind), a.c[1] + dr * reach(a.p.kind))
    const to = project(n.c[0] - dc * reach(n.p.kind), n.c[1] - dr * reach(n.p.kind))
    return roundedPath([from, to], 12)
  })
  const ISO = { footprint: nodes[0]?.g.footprint ?? 50 }
  /** A label's top edge below a glyph's floor point: past the footprint's front corner, plus a little air. */
  const LABEL = ISO.footprint / 2 + 12
  // The frame follows the parts, not the plane: the plane runs past it and the wash fades it out at the edges.
  const xs = nodes.flatMap((n) => [n.x - ISO_TILE.w * 0.62, n.x + ISO_TILE.w * 0.62])
  const ys = [...nodes.map((n) => n.g.top - 14), ...nodes.map((n) => n.y + LABEL + 34)]
  const box = { x: Math.min(...xs) - 2, y: Math.min(...ys) - 2, w: 0, h: 0 }
  box.w = Math.max(...xs) + 2 - box.x
  box.h = Math.max(...ys) + 2 - box.y
  // At least 16:9, grown evenly top and bottom, so the picture keeps a steady shape and shows more of the plane.
  const minH = box.w * 0.5625
  if (box.h < minH) {
    box.y -= (minH - box.h) / 2
    box.h = minH
  }
  return (
    <figure className="m-0" role="img" aria-label={label}>
      <div className="relative">
        <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} className="h-auto w-full" aria-hidden="true">
          <style>{`${GLYPH_CSS}${BLUEPRINT_CSS}
.cs-flow{fill:none;stroke:#0b63b6;stroke-width:2.4;stroke-dasharray:9 7;stroke-linecap:round}`}</style>
          <defs>
            <marker id="cs-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
              <path d="M0 0L10 5L0 10Z" fill="#0b63b6" />
            </marker>
          </defs>
          <g dangerouslySetInnerHTML={{ __html: blueprintSvg({ project, cols: [pl.c0, pl.c1], rows: [pl.r0, pl.r1], box, id: `bp${uid}` }) }} />
          {nodes.map((n) => (
            <ellipse key={`s${n.x},${n.y}`} cx={n.x + 6} cy={n.y + 5} rx={n.g.footprint * 0.95} ry={n.g.footprint * 0.42} fill="#16181b" opacity="0.07" />
          ))}
          {flows.map((d, i) => (
            <path key={`f${i}`} className="cs-flow" d={d} markerEnd="url(#cs-ah)" />
          ))}
          {/* Our own markup from isoGlyph(): a fixed kind table and numbers, no data text, so nothing to inject. Drawn
              back to front so nearer glyphs overlap farther ones. */}
          {[...nodes]
            .sort((a, b) => a.y - b.y || a.x - b.x)
            .map((n) => (
              <g key={`g${n.x},${n.y}`} dangerouslySetInnerHTML={{ __html: n.g.svg }} />
            ))}
        </svg>
        {/* Labels in HTML under each glyph, so they keep the site's type size however small the drawing scales. */}
        {nodes.map((n) => (
          <span
            key={`t${n.x},${n.y}`}
            aria-hidden="true"
            className="absolute -translate-x-1/2 rounded bg-white/90 px-1.5 py-px text-center text-[13px] leading-[1.25] font-semibold whitespace-nowrap text-ink"
            style={{ left: `${((n.x - box.x) / box.w) * 100}%`, top: `${((n.y + LABEL - box.y) / box.h) * 100}%` }}
          >
            {n.p.label}
          </span>
        ))}
      </div>
    </figure>
  )
}
