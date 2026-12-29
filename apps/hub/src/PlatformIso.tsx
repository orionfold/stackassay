import { BLUEPRINT_CSS, blueprintSvg, GLYPH_CSS, ISO_TILE, isoGlyph, roundedPath, TONE } from '@stackassay/scenes'
import { STACKS, TRACKS, trackPlace } from '@stackassay/tracks'
import { useId } from 'react'

/**
 * Assay Platform as one isometric picture (founder, 2026-12-29): every track on one deck, in its place on the track
 * map, wired to a shared line that ends at the owner's projects. The tracks with a released Stack carry a Stack tag
 * and their wire flows, because their assays are what runs on those projects; the rest are wired in grey, because
 * their findings are what Ask answers from. Same projection, glyphs and blueprint floor as every other isometric
 * picture on the site (DESIGN.md, Isometric pictures). Still under reduced motion.
 */

type P = [number, number]
const SPREAD = 1.2
const project = (c: number, r: number): P => [((c - r) * ISO_TILE.w * SPREAD) / 2, ((c + r) * ISO_TILE.h * SPREAD) / 2]
const pts = (p: P[]) => p.map(([x, y]) => `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`).join(' ')

/** The owner's projects: the one cell the track map leaves free. */
const HUB = { c: 3, r: 0, kind: 'server' }
/** The deck's edge, in cells past the outer tracks, and its thickness. */
const EDGE = 0.62
const DECK_H = 16
/** 13 px at the band's width on a wide screen (DESIGN.md, Type: nothing under 13 px). */
const FONT = 21
const INK = { ink: '#16181b', ink2: '#474c54', accent: '#0b63b6', ai: '#0c6e56', line: '#aab3be' }

/** A long name breaks at its last space, so its label stays clear of the glyphs either side of it. */
function lines(title: string): string[] {
  const at = title.lastIndexOf(' ')
  return title.length > 11 && at > 0 ? [title.slice(0, at), title.slice(at + 1)] : [title]
}

/** Trim a polyline's first leg so it starts clear of the glyph it leaves. */
function clear(p: P[], d = 34): P[] {
  const [[x1, y1], [x2, y2]] = p
  const f = Math.min(d / Math.hypot(x2 - x1, y2 - y1), 0.6)
  return [[x1 + (x2 - x1) * f, y1 + (y2 - y1) * f], ...p.slice(1)]
}

export function PlatformIso({ className = '' }: { className?: string }) {
  const uid = useId().replace(/:/g, '')
  const withStack = new Set(STACKS.filter((s) => s.status === 'available').map((s) => s.track))
  const nodes = TRACKS.map((t, i) => ({ id: t.id, title: t.title, stack: withStack.has(t.id), ...trackPlace(t.id, i) })).filter((n) => n.r <= 2 && n.c <= 3)

  // The shared line runs in the two lanes between the rows, where no glyph stands, and ends at the projects.
  const laneOf = (r: number) => (r < 2 ? 0.5 : 1.5)
  const trunkA: P[] = [project(0, 0.5), project(HUB.c, 0.5), project(HUB.c, HUB.r)]
  const trunkB: P[] = [project(0, 1.5), project(2.5, 1.5), project(2.5, 0.5)]
  const tail: P[] = [project(3, 1.5), project(2.5, 1.5)]
  const spur = (n: { c: number; r: number }): P[] => clear([project(n.c, n.r), project(n.c, laneOf(n.r))])
  const hubEnd = clear([...trunkA].reverse(), 40).reverse()

  const drawn = [...nodes.map((n) => ({ ...n, hub: false })), { id: 'projects', title: 'Your projects', stack: false, hub: true, ...HUB }]
    .map((n) => {
      const [x, y] = project(n.c, n.r)
      return { ...n, x, y, g: isoGlyph(n.kind, x, y) }
    })
    .sort((a, b) => a.y - b.y || a.x - b.x)

  // The deck: one slab under every track.
  const top = [project(-EDGE, -EDGE), project(3 + EDGE, -EDGE), project(3 + EDGE, 2 + EDGE), project(-EDGE, 2 + EDGE)]
  const [, east, south, west] = top
  const down = ([x, y]: P): P => [x, y + DECK_H]
  const box = { x: west[0] - 26, y: top[0][1] - 78, w: east[0] - west[0] + 52, h: 0 }
  box.h = south[1] + DECK_H + 64 - box.y
  // At least 4:3, so the picture stands as tall as the pitch beside it; the extra is floor, shared above and below.
  const minH = box.w * 0.74
  if (box.h < minH) {
    box.y -= (minH - box.h) / 2
    box.h = minH
  }

  return (
    <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} className={`block h-auto w-full ${className}`} role="img" aria-label={`Assay Platform as one deck. All ${nodes.length} tracks stand on it, each wired to one shared line that ends at your projects. The ${withStack.size} tracks with a released Stack are tagged, and their lines flow toward your projects.`}>
      <style>{`${GLYPH_CSS}${BLUEPRINT_CSS}
.pi-wire{fill:none;stroke:${INK.line};stroke-width:1.8;stroke-linecap:round}
.pi-flow{fill:none;stroke:${INK.accent};stroke-width:2.8;stroke-dasharray:9 7;stroke-linecap:round;animation:pi-flow 1.1s linear infinite}
@keyframes pi-flow{to{stroke-dashoffset:-32}}
.pi-t{font:600 ${FONT}px var(--font-sans,system-ui);fill:${INK.ink};paint-order:stroke;stroke:#fff;stroke-width:6px;stroke-linejoin:round}
.pi-t.quiet{font-weight:500;fill:${INK.ink2}}
.pi-tag{font:600 ${FONT - 1}px var(--font-sans,system-ui);fill:#fff}
.pi-deck{font:600 ${FONT + 1}px var(--font-sans,system-ui);fill:${INK.ink}}
@media (prefers-reduced-motion:reduce){.pi-flow{animation:none}}`}</style>
      <defs>
        <marker id={`${uid}-ah`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10Z" fill={INK.accent} />
        </marker>
      </defs>
      <g dangerouslySetInnerHTML={{ __html: blueprintSvg({ project, cols: [-8, 11], rows: [-8, 10], box, id: `bp${uid}` }) }} />
      <g aria-hidden="true">
        {/* The deck, with a soft footprint under it. */}
        <polygon points={pts(top.map(([x, y]) => [x + 10, y + DECK_H + 12] as P))} fill="#16181b" opacity="0.06" />
        <polygon points={pts([west, south, down(south), down(west)])} fill={TONE.infra[1]} />
        <polygon points={pts([south, east, down(east), down(south)])} fill={TONE.infra[2]} />
        <polygon points={pts(top)} fill="#fff" fillOpacity="0.86" />
        <polygon className="sil" points={pts([top[0], east, down(east), down(south), down(west), west])} />
        <path className="rim" d={`M${pts([west, south, east]).replace(/ /g, 'L')}M${pts([south, down(south)]).replace(' ', 'L')}`} />

        {/* Every track is wired to the shared line. */}
        {nodes.filter((n) => !n.stack).map((n) => (
          <path key={n.id} className="pi-wire" d={roundedPath(spur(n))} />
        ))}
        <path className="pi-flow" d={roundedPath(tail)} />
        <path className="pi-flow" d={roundedPath(trunkB, 14)} />
        <path className="pi-flow" d={roundedPath(hubEnd, 14)} markerEnd={`url(#${uid}-ah)`} />
        {nodes.filter((n) => n.stack).map((n) => (
          <path key={n.id} className="pi-flow" d={roundedPath(spur(n))} />
        ))}

        {drawn.map((n) => (
          <ellipse key={n.id} cx={n.x + 6} cy={n.y + 5} rx={n.g.footprint * 0.95} ry={n.g.footprint * 0.42} fill="#16181b" opacity="0.07" />
        ))}
        {/* Our own markup from isoGlyph(): a fixed kind table and numbers, so nothing to inject. */}
        {drawn.map((n) => (
          <g key={n.id} dangerouslySetInnerHTML={{ __html: n.g.svg }} />
        ))}
        {drawn.map((n) => {
          const tag = n.stack ? 'Stack' : null
          const w = 74
          return (
            <g key={n.id}>
              {tag && (
                <>
                  <rect x={n.x - w / 2} y={n.g.top - 36} width={w} height={28} rx={4} fill={INK.ai} />
                  <text className="pi-tag" x={n.x} y={n.g.top - 15} textAnchor="middle">
                    {tag}
                  </text>
                </>
              )}
              {lines(n.title).map((l, i) => (
                <text key={l} className={`pi-t ${n.stack || n.hub ? '' : 'quiet'}`} x={n.x} y={n.y + 38 + i * (FONT + 2)} textAnchor="middle" style={n.hub ? { fill: INK.accent } : undefined}>
                  {l}
                </text>
              ))}
            </g>
          )
        })}
        <text className="pi-deck" x={south[0]} y={south[1] + DECK_H + 34} textAnchor="middle">
          Assay Platform, on your machine
        </text>
      </g>
    </svg>
  )
}
