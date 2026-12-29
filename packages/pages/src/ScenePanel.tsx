import { Panel, SandboxFrame, Segmented } from '@stackassay/lab-kit'
import { estimateEmbedHeight, renderScene, type Scene, type View } from '@stackassay/scenes'
import { Box, ChartColumn, LayoutPanelLeft, ListOrdered, Rotate3d, type LucideIcon } from 'lucide-react'
import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'

const Scene3D = lazy(() => import('@stackassay/scenes/3d').then((m) => ({ default: m.Scene3D })))

type AnyView = View | '3d'
const HTML_VIEWS: View[] = ['iso', 'flat', 'sequence', 'chart']
const VIEWS: { value: AnyView; label: string; how: string; icon: LucideIcon }[] = [
  { value: 'iso', icon: Box, label: 'Isometric', how: 'Each part of the system as a glyph on the floor; this step’s flows run as moving dashed lines.' },
  { value: 'flat', icon: LayoutPanelLeft, label: 'Flat 2D', how: 'The same system from above, with each part as its icon and the same flows.' },
  { value: 'sequence', icon: ListOrdered, label: 'Sequence', how: 'Every step at once, with parts across the top, steps down the page and each hop an arrow.' },
  { value: 'chart', icon: ChartColumn, label: 'Charts', how: 'The numbers across the steps, flows per step, and each part’s state as a grid.' },
  { value: '3d', icon: Rotate3d, label: '3D space', how: 'A model you can turn. Use the dial, or drag the scene; click it first to zoom with scroll or pinch.' },
]

/**
 * A stepped scene (ADR 0013 grammar) in five views, edge to edge across a card: the track explainers and the Inform
 * TO-BE stack diagram. The four HTML views are one sandboxed document; `footer` sits under the diagram.
 */
export function ScenePanel({ scene, frameTitle, footer }: { scene: Scene; frameTitle: string; footer?: ReactNode }) {
  const [view, setView] = useState<AnyView>('iso')
  // One document holds all four HTML views, so switching views (a message into the frame) keeps its step. It is built
  // once per scene; the current view is sent in after it loads. The frame takes the shown view's height: the sequence
  // view runs as long as its steps need, so its text is never shrunk to fit a shorter frame.
  const frame = useRef<HTMLIFrameElement>(null)
  const viewNow = useRef(view)
  viewNow.current = view
  const html = useMemo(() => (scene ? renderScene(scene, 'iso', { embed: true, views: HTML_VIEWS }) : ''), [scene])
  const show = (v: AnyView) => v !== '3d' && frame.current?.contentWindow?.postMessage({ view: v }, '*')
  // The frame is sized before the first paint from the box width (an estimate that errs tall), then to the larger of
  // that and the height the document reports for this view, so neither loading nor stepping moves the page below.
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [reported, setReported] = useState<{ html: string; view: string; h: number } | null>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    setWidth(el.clientWidth)
    const ro = new ResizeObserver(() => setWidth(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // Under 3D the frame stays mounted at the isometric view's height.
  const htmlView: View = view === '3d' ? 'iso' : view
  const est = width ? estimateEmbedHeight(scene, [htmlView], width) : 720
  const frameH = Math.ceil(Math.max(est, reported?.html === html && reported.view === htmlView ? reported.h : 0))

  return (
    <Panel className="min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 px-4 pt-4 pb-3">
        <Segmented
          label="View"
          value={view}
          onChange={(v) => {
            setView(v)
            show(v)
          }}
          options={VIEWS.map((v) => ({ value: v.value, label: v.label, icon: v.icon }))} />
        {/* All five hints share one grid cell, so the line keeps the longest one's height when the view changes. */}
        <span className="grid min-w-0 flex-1 basis-60 text-xs text-ink-3">
          {VIEWS.map((v) => (
            <span key={v.value} className={`[grid-area:1/1] ${v.value === view ? '' : 'invisible'}`} aria-hidden={v.value !== view}>
              {v.how}
            </span>
          ))}
        </span>
      </div>
      {/* The frame stays mounted under the 3D view (same grid cell), so coming back keeps its step and its height. */}
      <div ref={box} className="grid border-y border-line bg-white" style={{ minHeight: frameH }}>
        <SandboxFrame
          html={html}
          frameRef={frame}
          title={frameTitle}
          className={`[grid-area:1/1] rounded-none! border-0! ${view === '3d' ? 'invisible' : ''}`}
          onMessage={(d) => {
            const { sceneHeight: h, view: shown } = (d ?? {}) as { sceneHeight?: unknown; view?: unknown }
            if (typeof h === 'number' && h > 200 && h < 6000) setReported({ html, view: typeof shown === 'string' ? shown : 'iso', h })
            // The document posts its height when it first draws: that is when it can take the current view.
            if (viewNow.current !== 'iso') show(viewNow.current)
          }}
          style={{ height: frameH }}
        />
        {/* The 3D view fills the same box (Scene3D fits its canvas to it), so switching to it moves nothing. */}
        {view === '3d' && (
          <div className="[grid-area:1/1] bg-white">
            <Suspense fallback={<p className="text-sm text-ink-3">Loading the 3D view…</p>}>
              <Scene3D key={scene.title} scene={scene} fit={frameH} bleed />
            </Suspense>
          </div>
        )}
      </div>
      {footer}
    </Panel>
  )
}
