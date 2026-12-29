import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { BLUEPRINT_CSS, blueprintSvg, GLYPH_CSS, ISO_TILE, isoGlyph, roundedPath } from './index'

/**
 * The isometric track map (ADR 0023), shared by the hub's hero and Assay Platform's Home: each node an iso glyph on a
 * floor cell; faint links for every group; and the groups cycling one at a time, lighting their nodes with flowing
 * dashed lines and a caption. Hover or focus a node to light its links and show the caller's panel for it. Same
 * projection, glyphs and flow style as the explainers (ADR 0022). Auto-advance pauses on interaction, has a pause
 * button (WCAG 2.2.2) and never runs under reduced motion.
 *
 * The map knows nothing about tracks or Stacks: the caller gives the nodes (place, glyph, link, the two label lines),
 * the groups, and what the caption says.
 */

export interface TrackMapNode {
  id: string
  /** First label line. */
  title: string
  /** Second label line, e.g. "6 experiments" or "Your Stack". */
  sub: string
  /** The second line's colour (a CSS colour); ink-3 when absent. */
  subColor?: string
  /** Floor cell (column, row) and the iso glyph kind. */
  c: number
  r: number
  kind: string
  href: string
  ariaLabel: string
}

export interface TrackMapGroup {
  title: string
  body: string
  /** Node ids. A one-node group lights its node with no links. */
  nodes: string[]
}

export interface TrackMapProps {
  nodes: TrackMapNode[]
  /** Groups with no node are dropped. */
  groups: TrackMapGroup[]
  ariaLabel: string
  /** Names the groups for the counter and controls: { counter: k => "Across tracks, 2 of 6", one: "Theme", many: "themes" }. */
  words: { counter: (k: number, n: number) => string; one: string; many: string }
  /** The caption while a node is focused: `partners` counts the other nodes that share a group with it. */
  renderNode: (id: string, partners: number) => ReactNode
  /** Under the group's title and body while no node is focused, e.g. an action link. */
  renderGroupFooter?: (group: TrackMapGroup, k: number) => ReactNode
  /** Grid placement of the map and its caption as separate cells (the figure is `display: contents` on wide screens). */
  mapClass?: string
  captionClass?: string
}

type P = [number, number]
/** The explainers' 2:1 projection, spread 30% wider so every glyph and label has room. */
const SPREAD = 1.3
const project = (c: number, r: number): P => [((c - r) * ISO_TILE.w * SPREAD) / 2, ((c + r) * ISO_TILE.h * SPREAD) / 2]

/** Group edges: every node in a group links to the group's best-connected node (a star), routed on the floor axes. */
function groupEdges(nodes: string[], degree: Map<string, number>): [string, string][] {
  const hub = [...nodes].sort((a, b) => (degree.get(b) ?? 0) - (degree.get(a) ?? 0))[0]
  return nodes.filter((t) => t !== hub).map((t) => [hub, t])
}

const CAPTION_CSS = `.hm-panel{opacity:0;transform:translateY(4px);pointer-events:none;transition:opacity 400ms cubic-bezier(.4,0,.2,1),transform 400ms cubic-bezier(.4,0,.2,1)}
.hm-panel.hm-on{opacity:1;transform:none;pointer-events:auto}
.hm-swap{animation:hm-in 450ms cubic-bezier(.4,0,.2,1)}
@keyframes hm-in{from{opacity:0;transform:translateY(3px)}}
@media (prefers-reduced-motion:reduce){.hm-panel{transition:none;transform:none}.hm-swap{animation:none}}`

/**
 * The same map as a still picture, for a thumbnail: every glyph on its floor cell and the faint links between the
 * groups, with no labels, motion or links to follow. One accessible name for the whole drawing.
 */
export function TrackMapThumb({ nodes, groups = [], ariaLabel, className = '', lit }: { nodes: Pick<TrackMapNode, 'id' | 'c' | 'r' | 'kind'>[]; groups?: Pick<TrackMapGroup, 'nodes'>[]; ariaLabel: string; className?: string; /** The tracks to pick out: the rest fade (the site menu: the track the reader points at, or the tracks that have a Stack). */ lit?: string | string[] | null }) {
  const uid = useId().replace(/:/g, '')
  const ids = new Set(nodes.map((n) => n.id))
  const on = (Array.isArray(lit) ? lit : lit ? [lit] : []).filter((t) => ids.has(t))
  const at = new Map(nodes.map((n) => [n.id, project(n.c, n.r)]))
  const cell = new Map(nodes.map((n) => [n.id, n]))
  // Links run on the floor's two axes, like the full map's: straight along a row or column, else one elbow.
  const route = (a: string, b: string): P[] => {
    const A = cell.get(a)!
    const B = cell.get(b)!
    return A.c === B.c || A.r === B.r ? [at.get(a)!, at.get(b)!] : [at.get(a)!, project(B.c, A.r), at.get(b)!]
  }
  const live = groups.map((g) => g.nodes.filter((t) => ids.has(t))).filter((g) => g.length > 1)
  const degree = new Map<string, number>()
  for (const g of live) for (const t of g) degree.set(t, (degree.get(t) ?? 0) + g.length - 1)
  const edges = [...new Map(live.flatMap((g) => groupEdges(g, degree)).map(([a, b]) => [[a, b].sort().join('|'), [a, b] as [string, string]])).values()]
  const drawn = nodes
    .map((n) => {
      const [x, y] = at.get(n.id)!
      return { id: n.id, x, y, g: isoGlyph(n.kind, x, y) }
    })
    .sort((a, b) => a.y - b.y || a.x - b.x)
  const xs = drawn.flatMap((n) => [n.x - ISO_TILE.w / 2, n.x + ISO_TILE.w / 2])
  const ys = drawn.flatMap((n) => [n.g.top - 12, n.y + 22])
  // The frame follows the glyphs with some floor around them, at least 16:9 like the Stacks' pictures; the blueprint
  // plane runs far past it, so the grid fills the frame to every edge.
  const box = { x: Math.min(...xs) - 44, y: Math.min(...ys) - 26, w: 0, h: 0 }
  box.w = Math.max(...xs) + 44 - box.x
  box.h = Math.max(...ys) + 26 - box.y
  const minH = box.w * 0.5625
  if (box.h < minH) {
    box.y -= (minH - box.h) / 2
    box.h = minH
  }
  const cs = nodes.map((n) => n.c)
  const rs = nodes.map((n) => n.r)
  return (
    <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} className={`h-auto w-full ${className}`} role="img" aria-label={ariaLabel}>
      <style>{`${GLYPH_CSS}${BLUEPRINT_CSS}`}</style>
      {/* The site's blueprint floor (DESIGN.md, Isometric pictures), as under the Stacks' pictures. */}
      <g dangerouslySetInnerHTML={{ __html: blueprintSvg({ project, cols: [Math.min(...cs) - 6, Math.max(...cs) + 6], rows: [Math.min(...rs) - 6, Math.max(...rs) + 6], box, id: `bp${uid}` }) }} />
      {drawn.map((n) => (
        <ellipse key={n.id} cx={n.x + 6} cy={n.y + 5} rx={n.g.footprint * 0.95} ry={n.g.footprint * 0.42} fill="#16181b" opacity="0.07" />
      ))}
      {edges.map(([a, b]) => (
        <path key={`${a}|${b}`} d={roundedPath(route(a, b), 12)} fill="none" stroke="#b8bfc8" strokeWidth="1.6" opacity="0.55" />
      ))}
      {/* Our own markup from isoGlyph(): a fixed kind table and numbers, so nothing to inject. */}
      {drawn.map((n) => (
        <g key={n.id} opacity={on.length && !on.includes(n.id) ? 0.28 : 1} style={{ transition: 'opacity 150ms' }} dangerouslySetInnerHTML={{ __html: n.g.svg }} />
      ))}
    </svg>
  )
}

export function TrackMap({ nodes: input, groups: allGroups, ariaLabel, words, renderNode, renderGroupFooter, mapClass = '', captionClass = '' }: TrackMapProps) {
  const reduce = useMemo(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const [group, setGroup] = useState(0)
  const [playing, setPlaying] = useState(!reduce)
  const [focus, setFocus] = useState<string | null>(null)
  // The last focused node stays in the (hidden) node panel so it fades out with its content, not blank.
  const [lastFocus, setLastFocus] = useState<string>(input[0]?.id ?? '')
  // Moving between glyphs must not flash back to the group: un-focus only after a short pause.
  const leaveTimer = useRef<number | null>(null)
  const enter = (id: string) => {
    if (leaveTimer.current !== null) clearTimeout(leaveTimer.current)
    leaveTimer.current = null
    setFocus(id)
    setLastFocus(id)
  }
  const leave = () => {
    if (leaveTimer.current !== null) clearTimeout(leaveTimer.current)
    leaveTimer.current = window.setTimeout(() => setFocus(null), 180)
  }
  useEffect(() => () => void (leaveTimer.current !== null && clearTimeout(leaveTimer.current)), [])

  // The caller builds nodes and groups each render; the geometry only changes when what is drawn does.
  const shape = JSON.stringify([input.map((n) => [n.id, n.c, n.r, n.kind]), allGroups.map((g) => g.nodes)])
  const geo = useMemo(() => {
    const ids = input.map((n) => n.id)
    const place = Object.fromEntries(input.map((n) => [n.id, n]))
    const groups = allGroups.map((g) => ({ ...g, nodes: g.nodes.filter((t) => ids.includes(t)) })).filter((g) => g.nodes.length > 0)
    const degree = new Map<string, number>()
    for (const g of groups) for (const t of g.nodes) degree.set(t, (degree.get(t) ?? 0) + g.nodes.length - 1)
    const edgesOf = groups.map((g) => groupEdges(g.nodes, degree))
    const key = (a: string, b: string) => [a, b].sort().join('|')
    const allEdges = [...new Map(edgesOf.flat().map(([a, b]) => [key(a, b), [a, b] as [string, string]])).values()]
    // Route on the floor's two axes, trimmed short of the glyphs.
    // An elbow never turns on another node's cell (that would read as a link to it): use a free elbow cell, or else
    // run along the lane between the columns. One canonical route per pair, reversed for the other direction.
    const occupied = new Set(input.map((p) => `${p.c},${p.r}`))
    const cellsOf = (a: string, b: string): P[] => {
      const A = place[a]
      const B = place[b]
      if (A.c === B.c || A.r === B.r) return [[A.c, A.r], [B.c, B.r]]
      if (!occupied.has(`${B.c},${A.r}`)) return [[A.c, A.r], [B.c, A.r], [B.c, B.r]]
      if (!occupied.has(`${A.c},${B.r}`)) return [[A.c, A.r], [A.c, B.r], [B.c, B.r]]
      const m = (A.c + B.c) / 2
      return [[A.c, A.r], [m, A.r], [m, B.r], [B.c, B.r]]
    }
    const routeOf = (a: string, b: string): P[] => {
      const flip = a > b
      const cells = flip ? cellsOf(b, a).reverse() : cellsOf(a, b)
      const pts = cells.map(([c, r]) => project(c, r))
      const cut = (i: number, j: number) => {
        const [x1, y1] = pts[i]
        const [x2, y2] = pts[j]
        const L = Math.hypot(x2 - x1, y2 - y1)
        const f = Math.min(30 / L, 0.4)
        pts[i] = [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f]
      }
      cut(0, 1)
      cut(pts.length - 1, pts.length - 2)
      return pts
    }
    const drawn = input
      .map((n) => {
        const [x, y] = project(n.c, n.r)
        return { id: n.id, x, y, g: isoGlyph(n.kind, x, y) }
      })
      .sort((a, b) => a.y - b.y || a.x - b.x)
    const xs = drawn.flatMap((n) => [n.x - ISO_TILE.w / 2, n.x + ISO_TILE.w / 2])
    const ys = drawn.flatMap((n) => [n.g.top - 30, n.y + 54])
    const minX = Math.min(...xs) - 10
    const minY = Math.min(...ys) - 10
    return { groups, edgesOf, allEdges, routeOf, drawn, key, box: { x: minX, y: minY, w: Math.max(...xs) - minX + 10, h: Math.max(...ys) - minY + 10 } }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape])

  const count = geo.groups.length
  const k = count ? group % count : 0
  // Advance one group every 4.5 s while playing and nothing is focused.
  useEffect(() => {
    if (!playing || focus || reduce || count < 2) return
    const t = window.setInterval(() => setGroup((x) => (x + 1) % count), 4500)
    return () => clearInterval(t)
  }, [playing, focus, reduce, count])

  const byId = new Map(input.map((n) => [n.id, n]))
  const g = geo.groups[k]
  const focused = focus && byId.has(focus) ? focus : null
  // What is lit: the focused node and its group partners, or the current group.
  // A focused node lights only its own edges: in each of its groups, the edge between it and that group's hub.
  const litEdges: [string, string][] = focused
    ? [...new Map(geo.edgesOf.flatMap((edges) => edges.filter(([a, b]) => a === focused || b === focused)).map((e) => [geo.key(e[0], e[1]), e] as const)).values()]
    : (geo.edgesOf[k] ?? [])
  const partners = focused ? geo.groups.filter((x) => x.nodes.includes(focused)).flatMap((x) => x.nodes) : []
  const litNodes = new Set(focused ? [focused, ...partners] : (g?.nodes ?? input.map((n) => n.id)))
  const litKeys = new Set(litEdges.map(([a, b]) => geo.key(a, b)))
  const shown = focused ?? lastFocus
  const shownPartners = new Set(geo.groups.filter((x) => x.nodes.includes(shown)).flatMap((x) => x.nodes).filter((x) => x !== shown)).size

  return (
    <figure className="m-0 lg:contents">
      <style>{CAPTION_CSS}</style>
      <svg viewBox={`${geo.box.x} ${geo.box.y} ${geo.box.w} ${geo.box.h}`} className={`h-auto w-full ${mapClass}`} role="group" aria-label={ariaLabel}>
        <style>{`${GLYPH_CSS}
.hm-link{fill:none;stroke:#b8bfc8;stroke-width:1.6;transition:opacity .5s cubic-bezier(.4,0,.2,1)}
.hm-flow{fill:none;stroke:var(--accent);stroke-width:2.6;stroke-dasharray:9 7;stroke-linecap:round;opacity:0;transition:opacity .5s cubic-bezier(.4,0,.2,1);animation:hm-flow 1.1s linear infinite}
.hm-flow.on{opacity:1}
@keyframes hm-flow{to{stroke-dashoffset:-32}}
.hm-node,.hm-lab{transition:opacity .5s cubic-bezier(.4,0,.2,1)}.hm-node:focus{outline:none}.hm-node:focus-visible .hm-ring{opacity:1}
.hm-ring{fill:none;stroke:var(--accent);stroke-width:2;opacity:0}
.hm-dim{opacity:.55}
.hm-label{font:600 14px var(--font-sans,system-ui);fill:var(--ink);paint-order:stroke;stroke:var(--bg);stroke-width:5px;stroke-linejoin:round}
.hm-count{font:13px var(--font-sans,system-ui);fill:var(--ink-3);paint-order:stroke;stroke:var(--bg);stroke-width:5px;stroke-linejoin:round}
@media (prefers-reduced-motion:reduce){.hm-flow{animation:none}.hm-link,.hm-node,.hm-lab,.hm-flow{transition:none}}`}</style>
        <defs>
          <marker id="hm-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10Z" fill="var(--accent)" />
          </marker>
        </defs>
        <g aria-hidden="true">
          {geo.drawn.map((n) => (
            <ellipse key={n.id} cx={n.x + 6} cy={n.y + 5} rx={n.g.footprint * 0.95} ry={n.g.footprint * 0.42} fill="#16181b" opacity="0.07" />
          ))}
          {geo.allEdges.map(([a, b]) => (
            <path key={geo.key(a, b)} className={`hm-link ${litKeys.has(geo.key(a, b)) ? '' : 'hm-dim'}`} d={roundedPath(geo.routeOf(a, b), 12)} />
          ))}
          {/* Every edge has a flow path that fades in when lit and out when not, so changes ease rather than snap. */}
          {geo.allEdges.map(([a, b]) => {
            const key = geo.key(a, b)
            const lit = litKeys.has(key)
            const inGroup = (geo.edgesOf[k] ?? []).find(([x, y]) => geo.key(x, y) === key)
            const from = focused && (a === focused || b === focused) ? focused : inGroup ? inGroup[0] : a
            const to = from === a ? b : a
            return <path key={`f-${key}`} className={`hm-flow ${lit ? 'on' : ''}`} d={roundedPath(geo.routeOf(from, to), 12)} markerEnd="url(#hm-ah)" />
          })}
        </g>
        {geo.drawn.map((d) => {
          const n = byId.get(d.id)!
          return (
            <a
              key={d.id}
              href={n.href}
              className={`hm-node ${litNodes.has(d.id) ? '' : 'hm-dim'}`}
              aria-label={n.ariaLabel}
              onMouseEnter={() => enter(d.id)}
              onMouseLeave={leave}
              onFocus={() => enter(d.id)}
              onBlur={leave}
            >
              <ellipse className="hm-ring" cx={d.x} cy={d.y - 8} rx={d.g.footprint + 8} ry={d.g.footprint * 0.62} />
              {/* Our own markup from isoGlyph(): a fixed kind table and numbers, no user or data text, so nothing to inject. */}
              <g dangerouslySetInnerHTML={{ __html: d.g.svg }} />
            </a>
          )
        })}
        <g aria-hidden="true" className="pointer-events-none">
          {geo.drawn.map((d) => {
            const n = byId.get(d.id)!
            return (
              <g key={d.id} className={`hm-lab ${litNodes.has(d.id) ? '' : 'hm-dim'}`}>
                <text className="hm-label" x={d.x} y={d.y + 34} textAnchor="middle">
                  {n.title}
                </text>
                <text className="hm-count" x={d.x} y={d.y + 51} textAnchor="middle" style={n.subColor ? { fill: n.subColor, fontWeight: 500 } : undefined}>
                  {n.sub}
                </text>
              </g>
            )
          })}
        </g>
      </svg>

      {/* Both states share one grid cell, so the box keeps one height and nothing around it moves. */}
      <figcaption className={`mt-2 grid rounded-md bg-surface p-4 lg:mt-0 ${captionClass}`} aria-live="polite">
        <div className={`hm-panel [grid-area:1/1] ${focused ? 'hm-on' : ''}`} aria-hidden={!focused} inert={!focused}>
          {shown && (
            <div key={shown} className="hm-swap">
              {renderNode(shown, shownPartners)}
            </div>
          )}
        </div>
        <div className={`hm-panel [grid-area:1/1] ${focused ? '' : 'hm-on'}`} aria-hidden={!!focused} inert={!!focused}>
          {g && (
            <>
              <div className="flex h-7 items-center gap-3">
                <p className="text-[14px] text-ink-3">{words.counter(k + 1, count)}</p>
                {count > 1 && (
                  <div className="ml-auto flex items-center gap-1" role="group" aria-label={words.many.replace(/^./, (c) => c.toUpperCase())}>
                    {geo.groups.map((x, j) => (
                      <button
                        key={x.title}
                        type="button"
                        aria-label={`${words.one} ${j + 1}: ${x.title}`}
                        aria-pressed={j === k}
                        onClick={() => {
                          setGroup(j)
                          setPlaying(false)
                        }}
                        className="grid h-6 w-5 place-items-center"
                      >
                        <span className={`block h-1.5 w-4 rounded-full transition-colors duration-500 ${j === k ? 'bg-accent' : 'bg-line hover:bg-ink-3'}`} />
                      </button>
                    ))}
                    {!reduce && (
                      <button
                        type="button"
                        aria-label={playing ? `Pause the ${words.many}` : `Play the ${words.many}`}
                        onClick={() => setPlaying((p) => !p)}
                        className="ml-1 grid size-7 place-items-center rounded-full border border-line text-ink-2 hover:text-ink"
                      >
                        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" fill="currentColor">
                          {playing ? <path d="M2 1h2v8H2zM6 1h2v8H6z" /> : <path d="M2 1l7 4-7 4z" />}
                        </svg>
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div key={k} className="hm-swap">
                <p className="mt-0.5 line-clamp-1 text-[17px] leading-6 font-semibold text-ink">{g.title}</p>
                <p className="mt-1 line-clamp-2 min-h-[42px] text-[15px] leading-[21px] text-ink-2">{g.body}</p>
              </div>
              {renderGroupFooter && <div className="mt-2">{renderGroupFooter(g, k)}</div>}
            </>
          )}
        </div>
      </figcaption>
    </figure>
  )
}
