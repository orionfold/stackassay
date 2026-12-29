import { Cite, ExperimentSection, Panel, SandboxFrame, Segmented } from '@stackassay/lab-kit'
import { explorables } from '@stackassay/tracks'
import { lazy, Suspense, useMemo, useState } from 'react'
import { BRIEFS } from '../lib/briefs'
import { MODEL_LABEL, ratio } from '../lib/format'
import { checkScene, REFERENCE_SCENE, renderScene, type View } from '@stackassay/scenes'
import { SPEC_VS_CODE, VIEWS_TRACE } from '../traces'
import type { ModelId } from '../traces/types'

const Scene3D = lazy(() => import('@stackassay/scenes/3d').then((m) => ({ default: m.Scene3D })))
const exp = explorables.experiments.find((e) => e.id === 'many-views')!

type AnyView = View | '3d'
const VIEW_META: Record<AnyView, { label: string; technique: string }> = {
  iso: { label: 'Isometric', technique: 'Grid projected at 30°, each entity a shaded block on a floor, packets animated along links (SVG + SMIL).' },
  flat: { label: 'Flat 2D', technique: 'Boxes on a 2D grid, the same links and animated flows (SVG + SMIL).' },
  sequence: { label: 'Sequence', technique: 'Lifelines across, steps down; every hop of every flow as an arrow, failures dashed. The whole story at once (SVG).' },
  chart: { label: 'Charts', technique: 'Each metric as a line across the steps (or a categorical strip), flows per step stacked by kind, and an entity-status grid (SVG).' },
  '3d': { label: '3D space', technique: 'A three.js scene you can orbit: blocks on a floor, lit flow tubes with moving packets, DOM labels (WebGL + CSS2DRenderer).' },
}
/** What each view encodes from the scene. */
const ENCODES: { field: string; views: AnyView[] }[] = [
  { field: 'Topology (entities, links)', views: ['iso', 'flat', 'sequence', '3d'] },
  { field: 'Motion (animated flows)', views: ['iso', 'flat', '3d'] },
  { field: 'Entity state per step', views: ['iso', 'flat', 'sequence', 'chart', '3d'] },
  { field: 'Metrics as values', views: ['iso', 'flat', 'chart', '3d'] },
  { field: 'Metrics as trends across steps', views: ['chart'] },
  { field: 'Every step at once', views: ['sequence', 'chart'] },
  { field: 'Depth and viewpoint', views: ['iso', '3d'] },
  { field: 'Probed in headless Chromium', views: ['iso', 'flat', 'sequence', 'chart'] },
]
const ORDER: AnyView[] = ['iso', 'flat', 'sequence', 'chart', '3d']

const VALID = SPEC_VS_CODE.runs
  .filter((r) => r.arm === 'spec' && !r.error)
  .map((r) => ({ r, scene: checkScene(r.text).scene }))
  .filter((x) => x.scene)

export function ManyViews() {
  const [source, setSource] = useState<'reference' | 'recorded'>('recorded')
  const [brief, setBrief] = useState(BRIEFS[2].id)
  const [model, setModel] = useState<ModelId>('sonnet')
  const [runNo, setRunNo] = useState(1)
  const [view, setView] = useState<AnyView>('iso')
  const picked = VALID.find((x) => x.r.brief === brief && x.r.model === model && x.r.run === runNo)
  const scene = source === 'reference' ? REFERENCE_SCENE : picked?.scene ?? null
  const html = useMemo(() => (scene && view !== '3d' ? renderScene(scene, view) : ''), [scene, view])

  const rows = (['iso', 'flat', 'sequence', 'chart'] as View[]).map((v) => {
    const rs = VIEWS_TRACE.runs.filter((x) => x.view === v)
    const audited = rs.filter((x) => x.axe)
    const rules = new Map<string, number>()
    for (const x of audited) for (const id of x.axe!) rules.set(id, (rules.get(id) ?? 0) + 1)
    return {
      v,
      pages: rs.length,
      stepped: rs.filter((x) => x.states >= 5 && x.jsErrors === 0).length,
      live: rs.reduce((n, x) => n + x.liveControls, 0),
      controls: rs.reduce((n, x) => n + x.controls, 0),
      clean: audited.filter((x) => x.axe!.length === 0).length,
      audited: audited.length,
      kb: rs.length ? rs.reduce((n, x) => n + x.bytes, 0) / rs.length / 1024 : 0,
      top: [...rules.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3),
    }
  })

  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          The model wrote each scene once, in Experiment 1. Here the lab draws every one of them five ways: an isometric scene like <Cite href="https://designed-to-scale.vercel.app/">designed-to-scale</Cite>’s, a flat diagram, a sequence diagram, charts of the numbers across the steps, and an orbitable 3D space. No model is called. The four HTML views go through the same headless probe as Experiment 1; the 3D view draws to a WebGL canvas, so it carries a text alternative instead. Related engines we surveyed but did not build: isometric architecture tools (<Cite href="https://isoflow.io">Isoflow</Cite>, <Cite href="https://likec4.dev">LikeC4</Cite>) carry no numbers, and live simulators (<Cite href="https://samwho.dev/load-balancing/">Sam Rose</Cite>, <Cite href="https://raft.github.io/raftscope/">RaftScope</Cite>) compute numbers but are bespoke code.
        </>
      }
    >
      <Panel className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented label="Scene" value={source} onChange={setSource} options={[{ value: 'recorded', label: 'A model’s scene' }, { value: 'reference', label: 'Hand-written reference' }]} />
          {source === 'recorded' && (
            <>
              <Segmented label="Concept" value={brief} onChange={setBrief} options={BRIEFS.map((x) => ({ value: x.id, label: x.title.split(' ').slice(0, 2).join(' ') }))} />
              <Segmented label="Model" value={model} onChange={setModel} options={(['haiku', 'sonnet'] as ModelId[]).map((m) => ({ value: m, label: MODEL_LABEL[m] }))} />
              <Segmented label="Run" value={String(runNo)} onChange={(v) => setRunNo(Number(v))} options={[{ value: '1', label: 'Run 1' }, { value: '2', label: 'Run 2' }]} />
            </>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Segmented label="View" value={view} onChange={setView} options={ORDER.map((v) => ({ value: v, label: VIEW_META[v].label }))} />
          <span className="text-xs text-ink-3">{VIEW_META[view].technique}</span>
        </div>
        <div className="mt-3">
          {!scene ? (
            <p className="text-sm text-warn">This model’s scene did not validate against the grammar, so there is nothing to draw.</p>
          ) : view === '3d' ? (
            <Suspense fallback={<p className="text-sm text-ink-3">Loading three.js…</p>}>
              <Scene3D scene={scene} />
            </Suspense>
          ) : (
            <SandboxFrame html={html} title={`${VIEW_META[view].label} view of ${scene.title}`} style={{ height: view === 'sequence' || view === 'chart' ? 700 : 600 }} />
          )}
        </div>
      </Panel>

      <div className="mt-4 grid gap-4 xl:grid-cols-[3fr_2fr]">
        <Panel className="overflow-x-auto p-4">
          <h3 className="font-semibold text-ink">Each view on every recorded scene</h3>
          {!VIEWS_TRACE.runs.length ? (
            <p className="mt-2 text-sm text-ink-3">Not measured yet. Run <code>pnpm --filter explorables-lab measure:views</code>.</p>
          ) : (
            <table className="mt-2 w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">View</th>
                  <th className="py-1 text-right font-medium">Loads and steps</th>
                  <th className="py-1 text-right font-medium">Controls that work</th>
                  <th className="py-1 text-right font-medium">WCAG clean</th>
                  <th className="py-1 text-right font-medium">Page size</th>
                  <th className="py-1 pl-4 font-medium">Failures (pages)</th>
                </tr>
              </thead>
              <tbody className="text-ink-2">
                {rows.map((r) => (
                  <tr key={r.v} className="border-t border-line">
                    <td className="py-1.5 text-ink">{VIEW_META[r.v].label}</td>
                    <td className="py-1.5 text-right font-mono text-xs tabular-nums">{ratio(r.stepped, r.pages)}</td>
                    <td className="py-1.5 text-right font-mono text-xs tabular-nums">{ratio(r.live, r.controls)}</td>
                    <td className="py-1.5 text-right font-mono text-xs tabular-nums text-ink">{ratio(r.clean, r.audited)}</td>
                    <td className="py-1.5 text-right font-mono text-xs tabular-nums">{r.kb.toFixed(1)} kB</td>
                    <td className="py-1.5 pl-4 font-mono text-[13px]">{r.top.map(([id, n]) => `${id} (${n})`).join(', ') || 'none'}</td>
                  </tr>
                ))}
                <tr className="border-t border-line">
                  <td className="py-1.5 text-ink">3D space</td>
                  <td colSpan={5} className="py-1.5 text-xs text-ink-3">Not probed: a WebGL canvas is invisible to axe-core and to screen readers, so the view hides it and carries a text summary and live narration instead. three.js adds a lazy-loaded chunk to the lab, not to the pages.</td>
                </tr>
              </tbody>
            </table>
          )}
          <p className="mt-2 text-xs text-ink-3">Measured {VIEWS_TRACE.measuredAt || '–'} on the {VALID.length} scenes that validated in Experiment 1. Page size is the self-contained HTML document, uncompressed.</p>
        </Panel>
        <Panel className="overflow-x-auto p-4">
          <h3 className="font-semibold text-ink">What each view shows</h3>
          <table className="mt-2 w-full text-xs">
            <thead>
              <tr className="text-left text-ink-3">
                <th className="py-1 font-medium" />
                {ORDER.map((v) => <th key={v} className="py-1 text-center font-medium">{VIEW_META[v].label}</th>)}
              </tr>
            </thead>
            <tbody>
              {ENCODES.map((e) => (
                <tr key={e.field} className="border-t border-line">
                  <td className="py-1.5 pr-2 text-ink-2">{e.field}</td>
                  {ORDER.map((v) => <td key={v} className="py-1.5 text-center">{e.views.includes(v) ? <span className="text-ai" aria-label="yes">●</span> : <span className="text-ink-3" aria-label="no">·</span>}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
    </ExperimentSection>
  )
}
