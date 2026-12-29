/**
 * The 3D view (ADR 0022): the same Scene as a model you can turn. Entities are 3D versions of the iso glyphs (racks,
 * cylinders, a person, upright panels, a wire box, a queue), links run along the floor's two axes, and a step's flows
 * are dashed tubes whose stripes travel toward the destination, ending in an arrowhead. No moving dots.
 *
 * Visible controls rotate, tilt and zoom; drag, scroll and pinch work too. The view opens with a slow turntable spin
 * so it reads as 3D at once; it stops on the first interaction and never runs under reduced motion. Labels are DOM
 * elements (CSS2DRenderer), so they stay upright and are never hidden behind a glyph.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js'
import type { Scene } from './grammar'
import { FLOW_COLOR, KIND, TONE, type Base } from './render'

const SPACING = 3.4

type Api = { setStep: (i: number) => void; orbit: (dAz: number, dPol: number) => void; zoom: (f: number) => void; reset: () => void }

/** Stripes for a flowing dashed tube: a 64×4 canvas, half colour, half transparent. */
function stripeTexture(color: string, fail: boolean) {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 4
  const g = c.getContext('2d')!
  g.fillStyle = color
  g.fillRect(0, 0, fail ? 18 : 38, 4)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  return t
}

/** A glyph from the same primitives as the iso view. Returns the group and its height. */
function glyph(base: Base, tone: readonly string[]): { g: THREE.Group; h: number; mats: THREE.Material[] } {
  const g = new THREE.Group()
  const mats: THREE.Material[] = []
  const mat = (c: string, opacity = 1) => {
    const m = new THREE.MeshLambertMaterial({ color: c, transparent: opacity < 1, opacity })
    mats.push(m)
    return m
  }
  const outline = (mesh: THREE.Mesh, opacity = 0.9) => {
    const lm = new THREE.LineBasicMaterial({ color: '#3a4048', transparent: true, opacity })
    mats.push(lm)
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 30), lm))
    return mesh
  }
  const add = (geo: THREE.BufferGeometry, y: number, c: string, opacity = 1) => {
    const m = outline(new THREE.Mesh(geo, mat(c, opacity)))
    m.position.y = y
    g.add(m)
    return m
  }
  switch (base) {
    case 'slab':
      add(new THREE.BoxGeometry(1.7, 0.42, 1.7), 0.21, tone[0])
      return { g, h: 0.42, mats }
    case 'prism':
      add(new THREE.BoxGeometry(1.7, 1.0, 1.7), 0.5, tone[0])
      return { g, h: 1.0, mats }
    case 'tall':
      add(new THREE.BoxGeometry(1.7, 0.82, 1.7), 0.41, tone[0])
      add(new THREE.BoxGeometry(1.7, 0.82, 1.7), 1.31, tone[0])
      return { g, h: 1.72, mats }
    case 'cyl':
      add(new THREE.CylinderGeometry(0.9, 0.9, 0.9, 40), 0.45, tone[0])
      return { g, h: 0.9, mats }
    case 'stack':
      for (let k = 0; k < 3; k++) add(new THREE.CylinderGeometry(0.9, 0.9, 0.42, 40), 0.22 + k * 0.46, tone[0])
      return { g, h: 1.36, mats }
    case 'person':
      add(new THREE.CylinderGeometry(0.42, 0.5, 0.85, 28), 0.43, tone[0])
      add(new THREE.SphereGeometry(0.3, 24, 16), 1.15, tone[0])
      return { g, h: 1.45, mats }
    case 'frame': {
      add(new THREE.BoxGeometry(1.7, 0.12, 1.0), 0.06, TONE.infra[0])
      const panel = add(new THREE.BoxGeometry(1.6, 1.15, 0.1), 0.72, '#ffffff')
      panel.position.z = -0.2
      const bar = add(new THREE.BoxGeometry(1.6, 0.18, 0.11), 1.21, tone[1])
      bar.position.z = -0.2
      return { g, h: 1.3, mats }
    }
    case 'wire': {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.1, 1.9), mat(tone[0], 0.28))
      outline(box, 0.7)
      box.position.y = 0.55
      g.add(box)
      return { g, h: 1.1, mats }
    }
    case 'queue':
      add(new THREE.BoxGeometry(2.6, 0.3, 1.1), 0.15, tone[0])
      for (const x of [-0.8, 0, 0.8]) add(new THREE.BoxGeometry(0.55, 0.45, 0.55), 0.53, TONE.tool[1]).position.x = x
      return { g, h: 0.75, mats }
  }
}

/**
 * `height` is the canvas height. `fit` instead gives the height the whole view (canvas, help line and, on narrow
 * screens, the step panel under it) should fill; the canvas takes what is left, measured before the first paint.
 * `bleed`: the canvas runs edge to edge with no frame, and the help line and step panel sit under it at every width.
 */
/** `start` is the step shown first (0 by default): a page that leads with one step's result opens on it. `compact`
 *  is for a small box beside other content: no list of steps or how-to line, and the camera stands back far enough
 *  that a narrow canvas still holds the whole floor. */
export function Scene3D({ scene, height: fixed = 560, fit, bleed = false, start = 0, compact = false }: { scene: Scene; height?: number; fit?: number; bleed?: boolean; start?: number; compact?: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number | null>(fit ? null : fixed)
  useLayoutEffect(() => {
    if (!fit) return setHeight(fixed)
    const measure = () => {
      const el = root.current
      const h = host.current
      if (!el || !h) return
      setHeight(Math.max(240, Math.floor(fit - (el.offsetHeight - h.offsetHeight)) - 1))
    }
    measure()
    addEventListener('resize', measure)
    return () => removeEventListener('resize', measure)
  }, [fit, fixed])
  const [step, setStep] = useState(start)
  const [spinning, setSpinning] = useState(false)
  const api = useRef<Api | null>(null)
  const needle = useRef<SVGGElement>(null)

  useEffect(() => {
    if (height === null) return
    const el = host.current!
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const W = () => el.clientWidth
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(W(), height)
    renderer.domElement.setAttribute('aria-hidden', 'true')
    el.appendChild(renderer.domElement)
    const labels = new CSS2DRenderer()
    labels.setSize(W(), height)
    Object.assign(labels.domElement.style, { position: 'absolute', top: '0', left: '0', pointerEvents: 'none' })
    el.appendChild(labels.domElement)

    const world = new THREE.Scene()
    world.background = new THREE.Color('#f9fafb')
    const cols = Math.max(...scene.entities.map((e) => e.col)) + 1
    const rows = Math.max(...scene.entities.map((e) => e.row)) + 1
    const at = (c: number, r: number) => new THREE.Vector3((c - (cols - 1) / 2) * SPACING, 0, (r - (rows - 1) / 2) * SPACING)

    // A low perspective camera, unlike the iso view's fixed top-down angle.
    const camera = new THREE.PerspectiveCamera(36, W() / height, 0.1, 300)
    const span = Math.max(cols, rows) * SPACING
    const home = new THREE.Vector3(span * 0.55, span * 0.34, span * 0.72)
    if (compact) home.multiplyScalar(Math.min(1.4, Math.max(1, 2.1 / (W() / height))))
    camera.position.copy(home)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.maxPolarAngle = Math.PI * 0.48
    controls.minDistance = span * 0.45
    controls.maxDistance = span * (compact ? 4 : 2.6)
    controls.target.set(0, 0.4, 0)
    controls.autoRotate = !reduce
    controls.autoRotateSpeed = 0.9
    setSpinning(!reduce)
    const stopSpin = () => {
      controls.autoRotate = false
      setSpinning(false)
    }
    controls.addEventListener('start', stopSpin)
    // Don't take over page scrolling: wheel and pinch zoom only after the scene is clicked or tapped, until the
    // pointer leaves it. The dial's zoom buttons always work.
    controls.enableZoom = false
    const arm = () => (controls.enableZoom = true)
    const disarm = () => (controls.enableZoom = false)
    renderer.domElement.addEventListener('pointerdown', arm)
    renderer.domElement.addEventListener('pointerleave', disarm)

    world.add(new THREE.HemisphereLight('#ffffff', '#cfd5dc', 1.5))
    const sun = new THREE.DirectionalLight('#ffffff', 1.5)
    sun.position.set(-6, 12, 8)
    world.add(sun)

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(cols * SPACING + 3, rows * SPACING + 3), new THREE.MeshLambertMaterial({ color: '#eef0f2' }))
    floor.rotation.x = -Math.PI / 2
    world.add(floor)
    const grid = new THREE.GridHelper(Math.max(cols, rows) * SPACING + 3, Math.max(cols, rows) + 1, '#dfe3e8', '#e8ebee')
    grid.position.y = 0.005
    world.add(grid)

    // Links along the floor's two axes (columns, then rows), like the iso view.
    const pos = Object.fromEntries(scene.entities.map((e) => [e.id, e]))
    const route = (a: string, b: string): THREE.Vector3[] => {
      const A = pos[a]
      const B = pos[b]
      if (!A || !B) return []
      const pts = [at(A.col, A.row)]
      if (A.col !== B.col && A.row !== B.row) pts.push(at(B.col, A.row))
      pts.push(at(B.col, B.row))
      return pts
    }
    const linkMats = new Map<string, THREE.LineBasicMaterial>()
    for (const l of scene.links) {
      const pts = route(l.from, l.to).map((p) => p.clone().setY(0.03))
      if (pts.length < 2) continue
      const m = new THREE.LineBasicMaterial({ color: '#b8bfc8', transparent: true, opacity: 1 })
      world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), m))
      linkMats.set(`${l.from}|${l.to}`, m)
      linkMats.set(`${l.to}|${l.from}`, m)
    }

    // Entities: glyphs with an upright DOM label above each.
    const ents = new Map<string, { g: THREE.Group; mats: THREE.Material[]; badge: HTMLSpanElement; label: HTMLDivElement }>()
    for (const e of scene.entities) {
      const k = KIND[e.kind] ?? { base: 'prism' as Base, tone: 'infra' as const }
      const { g, h, mats } = glyph(k.base, TONE[k.tone])
      g.position.copy(at(e.col, e.row))
      world.add(g)
      const label = document.createElement('div')
      label.className = 'rounded bg-white/90 px-1.5 py-0.5 text-center text-[13px] font-semibold text-ink shadow-sm'
      label.textContent = e.label
      const badge = document.createElement('span')
      badge.className = 'mt-0.5 hidden rounded bg-ink px-1.5 text-[13px] font-medium text-white'
      label.appendChild(document.createElement('br'))
      label.appendChild(badge)
      const obj = new CSS2DObject(label)
      obj.position.set(0, h + 0.55, 0)
      g.add(obj)
      ents.set(e.id, { g, mats, badge, label })
    }

    // Flows: dashed tubes with travelling stripes and an arrowhead, rebuilt per step.
    const flowGroup = new THREE.Group()
    world.add(flowGroup)
    let stripes: THREE.Texture[] = []
    const show = (i: number) => {
      const st = scene.steps[i]
      const live = new Set(st.flows.flatMap((f) => f.path))
      const pairs = new Set(st.flows.flatMap((f) => f.path.slice(1).map((p, j) => `${f.path[j]}|${p}`)))
      const any = st.flows.length > 0
      for (const [id, x] of ents) {
        const s = st.state?.[id]
        const down = s?.status === 'down'
        const dim = any && !live.has(id)
        for (const m of x.mats) {
          m.transparent = true
          m.opacity = (down ? 0.45 : 1) * (dim ? 0.35 : 1)
        }
        const tag = s?.badge || (s?.status && s.status !== 'up' ? s.status : '')
        x.badge.textContent = tag
        x.badge.classList.toggle('hidden', !tag)
        x.badge.classList.toggle('inline-block', !!tag)
        x.label.style.textDecoration = down ? 'line-through' : ''
        x.label.style.opacity = dim ? '0.55' : '1'
      }
      for (const [k, m] of linkMats) m.opacity = any && !pairs.has(k) && !pairs.has(k.split('|').reverse().join('|')) ? 0.3 : 1
      flowGroup.clear()
      stripes.forEach((t) => t.dispose())
      stripes = []
      st.flows.forEach((f, k) => {
        const pts: THREE.Vector3[] = []
        for (let j = 1; j < f.path.length; j++) {
          const seg = route(f.path[j - 1], f.path[j])
          pts.push(...(pts.length ? seg.slice(1) : seg))
        }
        if (pts.length < 2) return
        const lift = 0.35 + k * 0.14
        const lifted = pts.map((p) => p.clone().setY(lift))
        // Stop short of the destination glyph so the arrowhead shows.
        const last = lifted[lifted.length - 1]
        const prev = lifted[lifted.length - 2]
        const dir = last.clone().sub(prev).normalize()
        lifted[lifted.length - 1] = last.clone().sub(dir.clone().multiplyScalar(1.15))
        const curve = new THREE.CurvePath<THREE.Vector3>()
        for (let j = 1; j < lifted.length; j++) curve.add(new THREE.LineCurve3(lifted[j - 1], lifted[j]))
        const color = FLOW_COLOR[f.kind]
        const tex = stripeTexture(color, f.kind === 'fail')
        tex.repeat.set(Math.max(2, Math.round(curve.getLength() * 1.6)), 1)
        stripes.push(tex)
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve as unknown as THREE.Curve<THREE.Vector3>, 96, 0.075, 8, false),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
        )
        flowGroup.add(tube)
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 18), new THREE.MeshBasicMaterial({ color }))
        cone.position.copy(lifted[lifted.length - 1])
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
        flowGroup.add(cone)
        const text = f.label ?? (f.kind === 'fail' ? 'failed' : '')
        if (text) {
          const tag = document.createElement('div')
          tag.className = 'rounded bg-white/90 px-1 text-[13px] font-semibold'
          tag.style.color = color
          tag.textContent = text
          const o = new CSS2DObject(tag)
          o.position.copy(curve.getPoint(0.5)).setY(lift + 0.45)
          flowGroup.add(o)
        }
      })
    }
    show(0)

    const sph = new THREE.Spherical()
    const orbit = (dAz: number, dPol: number) => {
      stopSpin()
      const off = camera.position.clone().sub(controls.target)
      sph.setFromVector3(off)
      sph.theta += dAz
      sph.phi = Math.min(controls.maxPolarAngle, Math.max(0.15, sph.phi + dPol))
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph))
    }
    const zoom = (f: number) => {
      stopSpin()
      const off = camera.position.clone().sub(controls.target).multiplyScalar(f)
      const d = Math.min(controls.maxDistance, Math.max(controls.minDistance, off.length()))
      camera.position.copy(controls.target).add(off.setLength(d))
    }
    const reset = () => {
      stopSpin()
      camera.position.copy(home)
      controls.target.set(0, 0.4, 0)
    }
    api.current = { setStep: show, orbit, zoom, reset }

    let raf = 0
    const t0 = performance.now()
    const loop = () => {
      const t = (performance.now() - t0) / 1000
      if (!reduce) for (const tex of stripes) tex.offset.x = -t * 0.9
      controls.update()
      if (needle.current) {
        const off = camera.position.clone().sub(controls.target)
        needle.current.setAttribute('transform', `rotate(${((Math.atan2(off.x, off.z) * 180) / Math.PI).toFixed(1)} 40 40)`)
      }
      renderer.render(world, camera)
      labels.render(world, camera)
      raf = requestAnimationFrame(loop)
    }
    loop()
    const ro = new ResizeObserver(() => {
      camera.aspect = W() / height
      camera.updateProjectionMatrix()
      renderer.setSize(W(), height)
      labels.setSize(W(), height)
    })
    ro.observe(el)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      controls.removeEventListener('start', stopSpin)
      renderer.domElement.removeEventListener('pointerdown', arm)
      renderer.domElement.removeEventListener('pointerleave', disarm)
      controls.dispose()
      stripes.forEach((t) => t.dispose())
      renderer.dispose()
      world.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose?.()
        const mat = m.material as THREE.Material | THREE.Material[] | undefined
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose())
        else mat?.dispose?.()
      })
      el.replaceChildren()
      api.current = null
    }
  }, [scene, height])

  useEffect(() => {
    api.current?.setStep(step)
  }, [step])
  useEffect(() => setStep(start), [scene, start])

  const st = scene.steps[Math.min(step, scene.steps.length - 1)]
  const turn = Math.PI / 8
  const controls = (
    <div className="flex items-center gap-2">
      <button type="button" className="rounded border border-line bg-surface px-3 py-1.5 disabled:opacity-40" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
      <span className="text-xs text-ink-3">Step {step + 1} of {scene.steps.length}</span>
      <button type="button" className="rounded bg-ink px-3 py-1.5 text-white disabled:opacity-40" disabled={step === scene.steps.length - 1} onClick={() => setStep(step + 1)}>Next</button>
    </div>
  )
  return (
    <div ref={root} className={bleed ? 'grid gap-3' : 'grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]'}>
      <div>
        <div className="relative">
          <div ref={host} className={`relative overflow-hidden ${bleed ? '' : 'rounded-md border border-line'}`} style={{ height: height ?? 240 }} />
          <NavDial api={api} needle={needle} turn={turn} />
          {spinning && <p className="pointer-events-none absolute top-2 left-2 rounded bg-surface/90 px-2 py-1 text-[13px] text-ink-2">Turning slowly. Drag or use the dial to take over.</p>}
        </div>
        {!compact && <p className={`mt-1.5 text-[13px] text-ink-3 ${bleed ? 'px-3.5' : ''}`}>Drag the scene or the dial’s ring to turn it; click the scene, then scroll or pinch to zoom; press the centre to reset. This step’s flows run as moving dashed tubes.</p>}
        <div className="sr-only">
          <p>{scene.title}: 3D diagram with {scene.entities.map((e) => `${e.label} (${e.kind})`).join(', ')}.</p>
          <p>Flows this step: {st.flows.map((f) => `${f.kind} ${f.path.join(' to ')}`).join('; ') || 'none'}.</p>
        </div>
      </div>
      {/* Bleed: the step controls and the list of steps sit between the scene and the step text, as in the 2D views. */}
      {bleed && (
        <div className={compact ? 'px-3.5 pt-1' : 'px-3.5'}>
          {controls}
          {!compact && (
          <ol aria-label="All steps" className="mt-2 flex flex-wrap gap-1.5 text-[13px]">
            {scene.steps.map((x, k) => (
              <li key={k}>
                <button
                  type="button"
                  aria-current={k === step ? 'step' : undefined}
                  onClick={() => setStep(k)}
                  className={`rounded border px-2.5 py-1 ${k === step ? 'border-accent bg-highlight' : 'border-line bg-surface hover:border-ink-3'}`}
                >
                  {k + 1}. {x.title}
                </button>
              </li>
            ))}
          </ol>
          )}
        </div>
      )}
      <div className={`self-start bg-surface-2 p-4 text-sm ${bleed ? '' : 'rounded-md'}`}>
        {/* Every step's text shares one grid cell, so the panel keeps the tallest step's height and the buttons stay put. */}
        <div className={`grid ${bleed ? 'max-w-[46rem]' : ''}`} aria-live="polite">
          {scene.steps.map((x, k) => (
            <div
              key={k}
              className={`[grid-area:1/1] transition-opacity duration-400 ease-[cubic-bezier(.4,0,.2,1)] motion-reduce:transition-none ${x === st ? 'opacity-100' : 'invisible opacity-0'}`}
            >
              <div className="text-[13px] text-ink-3">{x.chapter.charAt(0).toUpperCase() + x.chapter.slice(1)}</div>
              <h4 className="mt-0.5 text-[16px] font-semibold text-ink">{x.title}</h4>
              <p className="mt-1 text-ink-2">{x.body}</p>
              <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-xs">
                {scene.metrics.map((m) => (x.metrics?.[m.key] == null ? null : [<dt key={m.key + 't'} className="text-ink-3">{m.label}</dt>, <dd key={m.key + 'd'} className="text-right font-mono font-semibold">{String(x.metrics[m.key])}{m.unit ? ` ${m.unit}` : ''}</dd>]))}
              </dl>
            </div>
          ))}
        </div>
        {!bleed && <div className="mt-3">{controls}</div>}
      </div>
    </div>
  )
}

/**
 * A compact navigation dial (map-style): chevrons on a ring rotate and tilt, the centre resets, and dragging around the
 * ring spins the view. The needle on the ring follows the camera, so the current rotation is always visible. Click
 * steps once; press and hold keeps turning. Arrow keys work when the dial has focus; + and - zoom.
 */
function NavDial({ api, needle, turn }: { api: React.RefObject<Api | null>; needle: React.RefObject<SVGGElement | null>; turn: number }) {
  const hold = useRef<number | null>(null)
  const drag = useRef<{ a: number } | null>(null)
  const ring = useRef<HTMLDivElement>(null)
  const stop = () => {
    if (hold.current !== null) clearInterval(hold.current)
    hold.current = null
  }
  useEffect(() => stop, [])
  /** Pointer press: act once now, then keep acting in small steps while held. Keyboard "clicks" (detail 0) step once. */
  const press = (step: () => void, fine: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.stopPropagation()
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      step()
      stop()
      hold.current = window.setInterval(fine, 40)
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onLostPointerCapture: stop,
    onClick: (e: React.MouseEvent) => {
      if (e.detail === 0) step()
    },
  })
  const angle = (e: React.PointerEvent) => {
    const r = ring.current!.getBoundingClientRect()
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2))
  }
  const orbit = (az: number, pol: number) => api.current?.orbit(az, pol)
  const zoom = (f: number) => api.current?.zoom(f)
  // Sizes in px, not rem: each button stays a 24px target clear of its neighbours whatever the root size (WCAG 2.5.8).
  const chev = 'absolute grid size-[24px] place-items-center rounded-full text-ink-2 hover:bg-highlight hover:text-ink focus-visible:outline-2 focus-visible:outline-accent'
  const icon = (d: string) => (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
  return (
    <div className="absolute right-3 bottom-3 flex items-end gap-2 select-none">
      <div
        ref={ring}
        role="group"
        aria-label="Turn the view: arrow keys rotate and tilt, plus and minus zoom, drag around the ring to spin"
        tabIndex={0}
        className="relative size-[84px] touch-none rounded-full border border-line bg-surface/95 shadow-sm focus-visible:outline-2 focus-visible:outline-accent"
        onKeyDown={(e) => {
          const k: Record<string, () => void> = {
            ArrowLeft: () => orbit(-turn, 0),
            ArrowRight: () => orbit(turn, 0),
            ArrowUp: () => orbit(0, -0.18),
            ArrowDown: () => orbit(0, 0.18),
            '+': () => zoom(0.82),
            '=': () => zoom(0.82),
            '-': () => zoom(1.22),
            Home: () => api.current?.reset(),
          }
          if (k[e.key]) {
            e.preventDefault()
            e.stopPropagation()
            k[e.key]()
          }
        }}
        onPointerDown={(e) => {
          if (e.target !== e.currentTarget && !(e.target as Element).closest('svg[data-ring]')) return
          ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
          drag.current = { a: angle(e) }
        }}
        onPointerMove={(e) => {
          if (!drag.current) return
          const a = angle(e)
          let d = a - drag.current.a
          if (d > Math.PI) d -= 2 * Math.PI
          if (d < -Math.PI) d += 2 * Math.PI
          drag.current.a = a
          orbit(-d, 0)
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <svg data-ring viewBox="0 0 80 80" className="absolute inset-0 size-full cursor-grab active:cursor-grabbing" aria-hidden="true">
          <circle cx="40" cy="40" r="30" fill="none" stroke="var(--line)" strokeWidth="9" />
          <g ref={needle}>
            <path d="M40 6 L44 13 L36 13 Z" fill="var(--accent)" />
          </g>
        </svg>
        <button type="button" aria-label="Tilt up" className={`${chev} top-[3px] left-1/2 -translate-x-1/2`} {...press(() => orbit(0, -0.18), () => orbit(0, -0.03))}>
          {icon('M3.5 8.5L7 5l3.5 3.5')}
        </button>
        <button type="button" aria-label="Tilt down" className={`${chev} bottom-[3px] left-1/2 -translate-x-1/2`} {...press(() => orbit(0, 0.18), () => orbit(0, 0.03))}>
          {icon('M3.5 5.5L7 9l3.5-3.5')}
        </button>
        <button type="button" aria-label="Rotate left" className={`${chev} top-1/2 left-[3px] -translate-y-1/2`} {...press(() => orbit(-turn, 0), () => orbit(-turn / 10, 0))}>
          {icon('M8.5 3.5L5 7l3.5 3.5')}
        </button>
        <button type="button" aria-label="Rotate right" className={`${chev} top-1/2 right-[3px] -translate-y-1/2`} {...press(() => orbit(turn, 0), () => orbit(turn / 10, 0))}>
          {icon('M5.5 3.5L9 7l-3.5 3.5')}
        </button>
        <button
          type="button"
          aria-label="Reset view"
          title="Reset view"
          className="absolute top-1/2 left-1/2 grid size-[26px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-ink text-white hover:opacity-85 focus-visible:outline-2 focus-visible:outline-accent"
          onClick={() => api.current?.reset()}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="6" cy="6" r="3.6" />
            <circle cx="6" cy="6" r="0.9" fill="currentColor" stroke="none" />
          </svg>
        </button>
      </div>
      <div role="group" aria-label="Zoom" className="flex flex-col overflow-hidden rounded-full border border-line bg-surface/95 shadow-sm">
        <button type="button" aria-label="Zoom in" className="grid size-8 place-items-center text-ink-2 hover:bg-highlight hover:text-ink focus-visible:outline-2 focus-visible:outline-accent" {...press(() => zoom(0.82), () => zoom(0.975))}>
          {icon('M7 3v8M3 7h8')}
        </button>
        <span className="mx-1.5 h-px bg-line" aria-hidden="true" />
        <button type="button" aria-label="Zoom out" className="grid size-8 place-items-center text-ink-2 hover:bg-highlight hover:text-ink focus-visible:outline-2 focus-visible:outline-accent" {...press(() => zoom(1.22), () => zoom(1.025))}>
          {icon('M3 7h8')}
        </button>
      </div>
    </div>
  )
}
