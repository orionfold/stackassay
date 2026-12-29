/**
 * FROZEN renderer v1, exactly as explorables Experiments 1 and 2 recorded and measured it (ADR 0013). Do not edit:
 * the lab's trace tests re-render recorded scenes and compare byte for byte. The live renderer is render.ts (ADR 0022).
 *
 * The grammar's renderer: a Scene in, one self-contained HTML document out (inline SVG, CSS and a small step player,
 * no network). The same document is what the recorder probes in a headless browser and what the lab shows in a
 * sandboxed iframe, so the spec arm and the code arm are measured on identical terms.
 *
 * Several views of the same scene, chosen by the renderer, never by the model:
 *   iso       the grid projected isometrically, each entity a block on a floor (the designed-to-scale look; default)
 *   flat      boxes on a 2D grid
 *   sequence  a sequence diagram: lifelines across, steps down, every flow as arrows (the whole story at once)
 *   chart     each metric across the steps, flows per step, and an entity-status grid
 * A 3D view (three.js) lives in the lab app as a React component, since it needs a library the pages cannot load.
 */
import { type Scene, type SceneEntity } from './grammar'

import type { View } from './render'

const KIND_FILL: Record<string, string> = {
  user: '#dfe7fb', client: '#dfe7fb', balancer: '#fbe0cc', server: '#d8ebf8', service: '#d8ebf8', cache: '#d9f1e2',
  database: '#e6dcf8', replica: '#ece4f9', queue: '#f9ecc4', worker: '#d8ebf8', cdn: '#d9f1e2', origin: '#e6dcf8',
  store: '#e6dcf8', limiter: '#fbe0cc', breaker: '#fbe0cc',
  model: '#d9f1e2', agent: '#d8ebf8', tool: '#f9ecc4', sandbox: '#ece4f9', browser: '#dfe7fb', gate: '#fbe0cc', page: '#f3efe6', judge: '#e6dcf8',
}
const FLOW_COLOR: Record<string, string> = { request: '#2f5fd0', response: '#137a52', write: '#7a3fc4', fail: '#c0362c' }

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Darken a #rrggbb color by a factor (0–1). */
function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16)
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - f)))
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

interface Layout {
  w: number
  h: number
  /** Where flows travel: the entity's floor point. */
  pos: Record<string, { x: number; y: number }>
  floor: string
  entities: string
  fillWidth: number
}

/* ---------- Flat: boxes on a 2D grid ---------- */

const FLAT = { cw: 150, ch: 112, bw: 116, bh: 54, pad: 20 }

function flatLayout(s: Scene): Layout {
  const cols = Math.max(...s.entities.map((e) => e.col)) + 1
  const rows = Math.max(...s.entities.map((e) => e.row)) + 1
  const at = (e: SceneEntity) => ({ x: FLAT.pad + e.col * FLAT.cw + FLAT.cw / 2, y: FLAT.pad + e.row * FLAT.ch + FLAT.ch / 2 })
  const entities = s.entities
    .map((e) => {
      const c = at(e)
      const x = c.x - FLAT.bw / 2
      const y = c.y - FLAT.bh / 2
      return `<g class="ent" data-id="${e.id}"><rect class="face" x="${x}" y="${y}" width="${FLAT.bw}" height="${FLAT.bh}" rx="10" fill="${KIND_FILL[e.kind] ?? '#eee'}"/>` +
        `<text class="kind" x="${c.x}" y="${y + 17}" text-anchor="middle">${e.kind}</text>` +
        `<text class="label" x="${c.x}" y="${y + 37}" text-anchor="middle">${escapeHtml(e.label)}</text>` +
        `<g class="badge-slot" transform="translate(${c.x},${y - 9})"></g>` +
        `<g class="fill-slot" transform="translate(${x},${y + FLAT.bh + 5})"></g></g>`
    })
    .join('')
  return { w: FLAT.pad * 2 + cols * FLAT.cw, h: FLAT.pad * 2 + rows * FLAT.ch, pos: Object.fromEntries(s.entities.map((e) => [e.id, at(e)])), floor: '', entities, fillWidth: FLAT.bw }
}

/* ---------- Isometric: blocks on a floor ---------- */

const ISO = { tw: 184, th: 106, bw: 52, bh: 30, height: 40, pad: 56 }

function isoLayout(s: Scene): Layout {
  const cols = Math.max(...s.entities.map((e) => e.col)) + 1
  const rows = Math.max(...s.entities.map((e) => e.row)) + 1
  const raw = (c: number, r: number) => ({ x: ((c - r) * ISO.tw) / 2, y: ((c + r) * ISO.th) / 2 })
  // Bounds over the whole used floor, plus room for badges above blocks and labels below.
  const corners = [raw(-0.5, -0.5), raw(cols - 0.5, -0.5), raw(-0.5, rows - 0.5), raw(cols - 0.5, rows - 0.5)]
  const minX = Math.min(...corners.map((p) => p.x)) - ISO.pad
  const maxX = Math.max(...corners.map((p) => p.x)) + ISO.pad
  const minY = Math.min(...corners.map((p) => p.y)) - ISO.height - ISO.bh - 34
  const maxY = Math.max(...corners.map((p) => p.y)) + 44
  const at = (c: number, r: number) => {
    const p = raw(c, r)
    return { x: Math.round(p.x - minX), y: Math.round(p.y - minY) }
  }
  const tiles: string[] = []
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++) {
      const p = at(c, r)
      const hw = ISO.tw / 2
      const hh = ISO.th / 2
      tiles.push(`<polygon class="tile" points="${p.x},${p.y - hh} ${p.x + hw},${p.y} ${p.x},${p.y + hh} ${p.x - hw},${p.y}"/>`)
    }
  const { bw, bh, height: H } = ISO
  const entities = [...s.entities]
    .sort((a, b) => a.col + a.row - (b.col + b.row) || a.col - b.col)
    .map((e) => {
      const { x, y } = at(e.col, e.row)
      const base = KIND_FILL[e.kind] ?? '#eeeeee'
      const top = `${x},${y - H - bh} ${x + bw},${y - H} ${x},${y - H + bh} ${x - bw},${y - H}`
      const left = `${x - bw},${y - H} ${x},${y - H + bh} ${x},${y + bh} ${x - bw},${y}`
      const right = `${x},${y - H + bh} ${x + bw},${y - H} ${x + bw},${y} ${x},${y + bh}`
      return `<g class="ent" data-id="${e.id}">` +
        `<ellipse class="shadow" cx="${x}" cy="${y + 4}" rx="${bw + 6}" ry="${bh + 4}"/>` +
        `<polygon class="face side" points="${left}" fill="${shade(base, 0.14)}"/>` +
        `<polygon class="face side" points="${right}" fill="${shade(base, 0.26)}"/>` +
        `<polygon class="face top" points="${top}" fill="${base}"/>` +
        `<text class="kind" x="${x}" y="${y - H + 4}" text-anchor="middle">${e.kind}</text>` +
        `<text class="label halo" x="${x}" y="${y + bh + 19}" text-anchor="middle">${escapeHtml(e.label)}</text>` +
        `<g class="badge-slot" transform="translate(${x},${y - H - bh - 14})"></g>` +
        `<g class="fill-slot" transform="translate(${x - 40},${y + bh + 27})"></g></g>`
    })
    .join('')
  return { w: Math.round(maxX - minX), h: Math.round(maxY - minY), pos: Object.fromEntries(s.entities.map((e) => [e.id, at(e.col, e.row)])), floor: tiles.join(''), entities, fillWidth: 80 }
}

/* ---------- Sequence: lifelines × steps, the whole story at once ---------- */

/** Order entities left to right as they sit on the grid. */
const lifelineOrder = (s: Scene) => [...s.entities].sort((a, b) => a.col - b.col || a.row - b.row)

function sequenceSvg(s: Scene): { body: string; w: number; h: number } {
  const ents = lifelineOrder(s)
  const GUT = 190
  const LANE = 128
  const HEAD = 64
  const x = Object.fromEntries(ents.map((e, k) => [e.id, GUT + k * LANE + LANE / 2]))
  let y = HEAD + 12
  const bands: string[] = []
  const marks: string[] = []
  s.steps.forEach((st, i) => {
    const hops = st.flows.flatMap((f) => f.path.slice(1).map((to, j) => ({ from: f.path[j], to, kind: f.kind, label: j === 0 ? f.label : undefined, last: j === f.path.length - 2 })))
    const h = Math.max(56, 30 + hops.length * 24)
    bands.push(`<g data-step="${i}" class="band"><rect x="0" y="${y}" width="${GUT + ents.length * LANE}" height="${h}" class="band-bg"/>` +
      `<text class="band-n" x="10" y="${y + 20}">${i + 1}</text><text class="band-title" x="30" y="${y + 20}">${escapeHtml(st.title.slice(0, 26))}</text>` +
      `<text class="band-chapter" x="30" y="${y + 36}">${st.chapter}</text></g>`)
    for (const [id, v] of Object.entries(st.state ?? {})) {
      if (!(id in x)) continue
      const tag = v.badge || (v.status && v.status !== 'up' ? v.status : '')
      if (v.status === 'down') marks.push(`<rect class="down-seg" x="${x[id] - 5}" y="${y + 2}" width="10" height="${h - 4}"/>`)
      if (tag) marks.push(`<text class="note halo" x="${x[id] + 8}" y="${y + h - 8}">${escapeHtml(tag)}</text>`)
    }
    hops.forEach((hp, j) => {
      if (!(hp.from in x) || !(hp.to in x)) return
      const yy = y + 22 + j * 24
      const c = FLOW_COLOR[hp.kind]
      const dir = x[hp.to] > x[hp.from] ? -1 : 1
      marks.push(`<line x1="${x[hp.from]}" y1="${yy}" x2="${x[hp.to] + dir * 6}" y2="${yy}" stroke="${c}" stroke-width="2.5" ${hp.kind === 'fail' ? 'stroke-dasharray="6 4"' : ''} marker-end="url(#arrow-${hp.kind})"/>`)
      if (hp.label) marks.push(`<text class="flow-label halo" x="${(x[hp.from] + x[hp.to]) / 2}" y="${yy - 5}" text-anchor="middle" fill="${c}">${escapeHtml(hp.label)}</text>`)
      if (hp.kind === 'fail' && hp.last) marks.push(`<text class="flow-label" x="${x[hp.to] + 8}" y="${yy + 4}" fill="${c}">✕</text>`)
    })
    y += h
  })
  const heads = ents.map((e) => `<g><rect class="head" x="${x[e.id] - 54}" y="8" width="108" height="44" rx="8" fill="${KIND_FILL[e.kind] ?? '#eee'}"/><text class="kind" x="${x[e.id]}" y="24" text-anchor="middle">${e.kind}</text><text class="label sm" x="${x[e.id]}" y="42" text-anchor="middle">${escapeHtml(e.label.slice(0, 14))}</text>` +
    `<line class="lifeline" x1="${x[e.id]}" y1="52" x2="${x[e.id]}" y2="${y}"/></g>`).join('')
  const defs = `<defs>${Object.entries(FLOW_COLOR).map(([k, c]) => `<marker id="arrow-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${c}"/></marker>`).join('')}</defs>`
  return { body: `${defs}<g>${bands.join('')}</g><g>${heads}</g><g>${marks.join('')}</g>`, w: GUT + ents.length * LANE + 10, h: y + 10 }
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
  const COLW = Math.max(56, Math.min(96, 560 / N))
  const W = LEFT + N * COLW + 20
  const cx = (i: number) => LEFT + i * COLW + COLW / 2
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
      const H = 64
      const present = nums.filter((v): v is number => v !== null)
      const lo = Math.min(0, ...present)
      const hi = Math.max(...present, lo + 1)
      const py = (v: number) => y + H - ((v - lo) / (hi - lo)) * (H - 12) - 4
      const pts = nums.map((v, i) => (v === null ? null : `${cx(i)},${py(v)}`)).filter(Boolean)
      parts.push(`<line class="baseline" x1="${LEFT}" y1="${y + H}" x2="${W - 20}" y2="${y + H}"/><polyline class="series" points="${pts.join(' ')}"/>` +
        nums.map((v, i) => (v === null ? '' : `<circle class="pt" cx="${cx(i)}" cy="${py(v)}" r="4"/><text class="val halo" x="${cx(i)}" y="${py(v) - 8}" text-anchor="middle">${escapeHtml(String(vals[i]).slice(0, 10))}</text>`)).join(''))
      y += H + 18
    } else {
      parts.push(vals.map((v, i) => (v == null ? '' : `<text class="cat" x="${cx(i)}" y="${y + 18}" text-anchor="middle">${escapeHtml(String(v).slice(0, 9))}</text>`)).join(''))
      y += 34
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
  const STATUS_FILL: Record<string, string> = { up: '#d9f1e2', down: '#c9c4ba', busy: '#fbd3b5', open: '#f6c3bd', closed: '#d9f1e2', 'half-open': '#f9ecc4' }
  for (const e of lifelineOrder(s)) {
    parts.push(`<text class="row-label sm" x="10" y="${y + 13}">${escapeHtml(e.label)}</text>`)
    s.steps.forEach((st, i) => {
      const v = st.state?.[e.id]
      const fill = v?.status ? STATUS_FILL[v.status] : '#f1ebdf'
      const tag = v?.status && v.status !== 'up' ? v.status : v?.badge ? '•' : ''
      parts.push(`<rect x="${LEFT + i * COLW + 3}" y="${y}" width="${COLW - 6}" height="18" rx="4" fill="${fill}"/>${tag ? `<text class="cell" x="${cx(i)}" y="${y + 13}" text-anchor="middle">${escapeHtml(tag)}</text>` : ''}`)
    })
    y += 22
  }
  const H = y + 10
  return { body: cols.replaceAll('__H__', String(H)) + parts.join(''), w: W, h: H }
}

function svg(s: Scene, L: Layout, view: View): string {
  const links = s.links
    .filter((l) => L.pos[l.from] && L.pos[l.to])
    .map((l) => {
      const a = L.pos[l.from]
      const b = L.pos[l.to]
      const label = l.label ? `<text class="link-label halo" x="${(a.x + b.x) / 2}" y="${(a.y + b.y) / 2 - 8}" text-anchor="middle">${escapeHtml(l.label)}</text>` : ''
      return `<line class="link" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>${label}`
    })
    .join('')
  return `<svg id="dg" class="${view}" viewBox="0 0 ${L.w} ${L.h}" role="img" aria-labelledby="dg-title dg-desc"><title id="dg-title">${escapeHtml(s.title)}: diagram</title><desc id="dg-desc">${escapeHtml(s.entities.map((e) => `${e.label} (${e.kind})`).join(', '))}</desc>` +
    `<g class="floor">${L.floor}</g><g class="links">${links}</g><g id="flow-lines"></g><g class="ents">${L.entities}</g><g id="flow-marks"></g></svg>`
}

const CSS = `
*{box-sizing:border-box}body{margin:0;font:15px/1.5 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;background:#f4efe6;color:#1d1c1a}
main{max-width:1120px;margin:0 auto;padding:20px}h1{margin:0;font-size:22px}header p{margin:4px 0 0;color:#57544e}
.stage{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px;margin-top:16px}
.canvas{background:#fbf8f2;border:1px solid #e3dccf;border-radius:14px;padding:8px}svg{width:100%;height:auto;display:block}
aside{background:#fff;border:1px solid #e3dccf;border-radius:14px;padding:16px}.chapter{margin:0;font:600 11px/1.2 ui-monospace,monospace;text-transform:uppercase;letter-spacing:.08em;color:#57544e}
aside h2{margin:6px 0 8px;font-size:18px}aside p.body{margin:0}
dl{display:grid;grid-template-columns:1fr auto;gap:4px 12px;margin:14px 0 0;font-size:13px}dt{color:#57544e}dd{margin:0;font:600 13px ui-monospace,monospace;text-align:right}
nav{display:flex;align-items:center;gap:12px;margin-top:14px}button{font:inherit;border:1px solid #c9c5bc;background:#fff;color:#1d1c1a;border-radius:8px;padding:8px 14px;cursor:pointer;min-height:40px}
button:disabled{opacity:.5;cursor:default}button:focus-visible{outline:3px solid #2f5fd0;outline-offset:2px}#next{background:#1d1c1a;color:#fff;border-color:#1d1c1a}
ol{display:flex;flex-wrap:wrap;gap:6px;list-style:none;padding:0;margin:12px 0 0}ol button{padding:4px 10px;font-size:13px;min-height:32px}ol button[aria-current="step"]{background:#e8eefc;border-color:#2f5fd0}
.tile{fill:#f1ebdf;stroke:#ddd4c3;stroke-width:1}.link{stroke:#a59e90;stroke-width:2}.link-label{font:11px ui-monospace,monospace;fill:#57544e}
.halo{paint-order:stroke;stroke:#fbf8f2;stroke-width:4px;stroke-linejoin:round}
.face{stroke:#6f695f;stroke-width:1.2;stroke-linejoin:round}.shadow{fill:#000;opacity:.06}
.kind{font:600 10px ui-monospace,monospace;fill:#3f3c37;text-transform:uppercase;letter-spacing:.06em}.label{font:600 14px ui-sans-serif,system-ui,sans-serif;fill:#1d1c1a}
.ent.down .face{fill:#e2dfd8;stroke-dasharray:5 4}.ent.down .label{fill:#57544e;text-decoration:line-through}.ent.busy .face{stroke:#c2410c;stroke-width:2.5}
.badge rect{fill:#1d1c1a}.badge text{font:600 11px ui-sans-serif,system-ui,sans-serif;fill:#fff}
.band-bg{fill:transparent}.band:nth-child(even) .band-bg{fill:#f6f1e7}.band.cur .band-bg{fill:#e8eefc}.band-n{font:700 13px ui-monospace,monospace;fill:#57544e}.band-title{font:600 13px ui-sans-serif,system-ui,sans-serif;fill:#1d1c1a}.band-chapter{font:600 10px ui-monospace,monospace;fill:#57544e;text-transform:uppercase;letter-spacing:.06em}
.head{stroke:#6f695f;stroke-width:1.2}.lifeline{stroke:#a59e90;stroke-width:1.5;stroke-dasharray:4 4}.down-seg{fill:#c9c4ba}.note{font:600 11px ui-sans-serif,system-ui,sans-serif;fill:#3f3c37}.label.sm{font-size:12px}
.col-hl{fill:transparent}.col-hl.cur{fill:#e8eefc}.axis{font:600 11px ui-monospace,monospace;fill:#57544e}.row-label{font:600 13px ui-sans-serif,system-ui,sans-serif;fill:#1d1c1a}.row-label.sm{font-size:12px;font-weight:500}
.baseline{stroke:#c9c1b2;stroke-width:1}.series{fill:none;stroke:#2f5fd0;stroke-width:2.5}.pt{fill:#2f5fd0;stroke:#fff;stroke-width:1.5}.val{font:600 11px ui-monospace,monospace;fill:#1d1c1a}.cat{font:600 11px ui-monospace,monospace;fill:#3f3c37}.cell{font:600 10px ui-monospace,monospace;fill:#1d1c1a}
.fill-bg{fill:#e3dccf}.fill-fg{fill:#2f5fd0}.flow-label{font:600 11px ui-sans-serif,system-ui,sans-serif}
@media (max-width:760px){.stage{grid-template-columns:1fr}}
`

/** The step player. Reads SCENE and POS; draws state, flows, narration and metrics for the current step. */
const PLAYER = `
const $=s=>document.querySelector(s),NS='http://www.w3.org/2000/svg';
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORS=${JSON.stringify(FLOW_COLOR)};
let i=0;
function el(t,a,txt){const n=document.createElementNS(NS,t);for(const k in a)n.setAttribute(k,a[k]);if(txt!=null)n.textContent=txt;return n}
function draw(){
  const st=SCENE.steps[i];
  document.querySelectorAll('.ent').forEach(g=>{
    const s=(st.state||{})[g.dataset.id]||{};g.setAttribute('class','ent '+(s.status||''));
    const b=g.querySelector('.badge-slot');b.replaceChildren();
    const tag=s.badge||(s.status&&s.status!=='up'?s.status:'');
    if(tag){const w=Math.max(36,tag.length*6.6+14);const bg=el('g',{class:'badge'});bg.append(el('rect',{x:-w/2,y:-10,width:w,height:18,rx:9}),el('text',{x:0,y:3,'text-anchor':'middle'},tag));b.append(bg)}
    const f=g.querySelector('.fill-slot');f.replaceChildren();
    if(typeof s.fill==='number'){f.append(el('rect',{class:'fill-bg',width:FILL_W,height:6,rx:3}),el('rect',{class:'fill-fg',width:FILL_W*s.fill,height:6,rx:3}))}
  });
  document.querySelectorAll('[data-step]').forEach(n=>n.classList.toggle('cur',+n.dataset.step===i));
  const lines=$('#flow-lines'),marks=$('#flow-marks');
  if(lines){lines.replaceChildren();marks.replaceChildren();}
  if(lines)(st.flows||[]).forEach((f,k)=>{
    const pts=f.path.map(p=>POS[p]).filter(Boolean);if(pts.length<2)return;
    const off=(k%3-1)*7;const d='M'+pts.map(p=>(p.x+off)+' '+(p.y+off)).join(' L');const c=COLORS[f.kind];
    lines.append(el('path',{d,fill:'none',stroke:c,'stroke-width':3,'stroke-dasharray':f.kind==='fail'?'6 5':'none',opacity:.85}));
    const end=pts[pts.length-1];
    if(reduce){marks.append(el('circle',{cx:end.x+off,cy:end.y+off,r:6,fill:c,stroke:'#fff','stroke-width':2}))}
    else{const dot=el('circle',{r:6,fill:c,stroke:'#fff','stroke-width':2});const am=el('animateMotion',{dur:'1.6s',repeatCount:'indefinite',path:d,begin:(k*0.25)+'s'});dot.append(am);marks.append(dot)}
    if(f.label){const m=pts[Math.floor((pts.length-1)/2)],n=pts[Math.floor((pts.length-1)/2)+1];marks.append(el('text',{class:'flow-label halo',x:(m.x+n.x)/2,y:(m.y+n.y)/2+off-10,'text-anchor':'middle',fill:c},f.label))}
    if(f.kind==='fail')marks.append(el('text',{class:'flow-label halo',x:end.x+off+14,y:end.y+off-18,fill:c},'✕ failed'));
  });
  $('#chapter').textContent=st.chapter;$('#step-title').textContent=st.title;$('#step-body').textContent=st.body;
  const dl=$('#metrics');dl.replaceChildren();
  for(const m of SCENE.metrics){const v=(st.metrics||{})[m.key];if(v==null)continue;const dt=document.createElement('dt');dt.textContent=m.label;const dd=document.createElement('dd');dd.textContent=v+(m.unit?' '+m.unit:'');dl.append(dt,dd)}
  $('#count').textContent='Step '+(i+1)+' of '+SCENE.steps.length;
  $('#prev').disabled=i===0;$('#next').disabled=i===SCENE.steps.length-1;
  document.querySelectorAll('ol button').forEach((b,k)=>{if(k===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
}
$('#prev').onclick=()=>{if(i>0){i--;draw()}};$('#next').onclick=()=>{if(i<SCENE.steps.length-1){i++;draw()}};
document.querySelectorAll('ol button').forEach((b,k)=>b.onclick=()=>{i=k;draw()});
addEventListener('keydown',e=>{if(e.key==='ArrowRight')$('#next').click();if(e.key==='ArrowLeft')$('#prev').click()});
draw();
`

function viewSvg(s: Scene, view: View): { svg: string; pos: Layout['pos']; fillWidth: number } {
  if (view === 'iso' || view === 'flat') {
    const L = view === 'iso' ? isoLayout(s) : flatLayout(s)
    return { svg: svg(s, L, view), pos: L.pos, fillWidth: L.fillWidth }
  }
  const v = view === 'sequence' ? sequenceSvg(s) : chartSvg(s)
  const what = view === 'sequence' ? 'sequence diagram of every step' : 'charts of metrics, flows and status across the steps'
  return {
    svg: `<svg id="dg" class="${view}" viewBox="0 0 ${v.w} ${v.h}" role="img" aria-labelledby="dg-title dg-desc"><title id="dg-title">${escapeHtml(s.title)}: ${what}</title><desc id="dg-desc">${escapeHtml(s.entities.map((e) => `${e.label} (${e.kind})`).join(', '))}</desc>${v.body}</svg>`,
    pos: {},
    fillWidth: 0,
  }
}

export function renderSceneV1(s: Scene, view: View = 'iso'): string {
  const V = viewSvg(s, view)
  const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c')
  const steps = s.steps.map((st, k) => `<li><button type="button">${k + 1}. ${escapeHtml(st.title)}</button></li>`).join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(s.title)}</title><style>${CSS}</style></head><body><main>` +
    `<header><h1>${escapeHtml(s.title)}</h1><p>${escapeHtml(s.summary)}</p></header>` +
    `<div class="stage"><div class="canvas">${V.svg}</div><aside aria-live="polite"><p class="chapter" id="chapter"></p><h2 id="step-title"></h2><p class="body" id="step-body"></p><dl id="metrics"></dl></aside></div>` +
    `<nav aria-label="Steps"><button type="button" id="prev">Back</button><span id="count"></span><button type="button" id="next">Next</button></nav><ol aria-label="All steps">${steps}</ol>` +
    `</main><script>const SCENE=${json(s)};const POS=${json(V.pos)};const FILL_W=${V.fillWidth};${PLAYER}</script></body></html>`
}
