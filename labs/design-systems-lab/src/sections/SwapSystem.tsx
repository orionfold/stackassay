import { Cite, ExperimentSection, Panel, Segmented } from '@stackassay/lab-kit'
import { designSystems } from '@stackassay/tracks'
import { useCallback, useMemo, useState } from 'react'
import { COMPONENTS } from '../catalog/catalog'
import { SCREENS } from '../catalog/specs'
import { kb } from '../lib/format'
import { SystemFrame } from '../lib/frames'
import { A11Y, BUNDLES } from '../traces'
import { SYSTEMS } from '../systems/meta'
import { SYSTEM_IDS, type Audit, type SystemId } from '../systems/types'

const exp = designSystems.experiments.find((e) => e.id === 'swap-system')!
/** Specs the models wrote in Experiment 3, so the systems are also tested on output nobody hand-checked. */
const MODEL_SPECS = A11Y.runs.filter((r) => r.arm === 'catalog' && r.spec && !r.error).map((r) => ({ key: `${r.brief}|${r.model}|${r.run}`, title: `${r.brief}, ${r.model}, run ${r.run}`, spec: r.spec }))
const REF_SPECS = SCREENS.map((s) => ({ key: s.id, title: s.title, spec: s.spec as unknown }))
const HOW = { native: { label: 'native', cls: 'bg-ai/15 text-ink' }, composed: { label: 'composed', cls: 'bg-surface-2 text-ink-2' }, fallback: { label: 'HTML', cls: 'bg-warn/15 text-ink-2' } } as const

export function SwapSystem() {
  const [set, setSet] = useState<'reference' | 'model'>('reference')
  const specs = set === 'reference' || !MODEL_SPECS.length ? REF_SPECS : MODEL_SPECS
  const [screen, setScreen] = useState(SCREENS[0].id)
  const shown = specs.some((s) => s.key === screen) ? screen : specs[0].key
  const [audits, setAudits] = useState<Record<string, Audit>>({})
  const jobs = useMemo(() => specs.map((s) => ({ key: s.key, spec: s.spec })), [specs])
  const onAudit = useCallback((system: SystemId, key: string, a: Audit) => setAudits((p) => ({ ...p, [`${system}|${key}`]: a })), [])

  const base = BUNDLES.systems.find((b) => b.system === 'baseline')
  const total = (b: { jsGzip: number; cssGzip: number }) => b.jsGzip + b.cssGzip
  const rows = SYSTEM_IDS.map((id) => {
    const list = specs.map((s) => audits[`${id}|${s.key}`]).filter(Boolean)
    const rules = new Map<string, { help: string; impact: string | null; nodes: number; screens: number }>()
    for (const a of list) for (const v of a.violations) {
      const r = rules.get(v.id) ?? { help: v.help, impact: v.impact, nodes: 0, screens: 0 }
      r.nodes += v.nodes
      r.screens++
      rules.set(v.id, r)
    }
    const cov = Object.values(SYSTEMS[id].coverage)
    return {
      id,
      done: list.length,
      violations: list.reduce((n, a) => n + a.violations.length, 0),
      nodes: list.reduce((n, a) => n + a.violations.reduce((k, v) => k + v.nodes, 0), 0),
      clean: list.filter((a) => a.violations.length === 0).length,
      incomplete: list.reduce((n, a) => n + a.incomplete, 0),
      rules: [...rules.entries()],
      native: cov.filter((c) => c.how === 'native').length,
      bundle: BUNDLES.systems.find((b) => b.system === id),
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
          One neutral catalog of 15 components (<Cite href="https://github.com/vercel-labs/json-render">json-render</Cite>, as in the generative UI track), implemented four times: with Primer, Fluent 2, Carbon, and careful hand-written HTML. The same specs go to each: four reference screens written by hand, and the 32 specs the models wrote in Experiment 3. Every system runs on its own page so its global CSS stays separate, and{' '}
          <Cite href="https://github.com/dequelabs/axe-core">axe-core</Cite> 4.14 audits the rendered page there against WCAG 2.2 A and AA rules. Audits run live in your browser each time this section loads; nothing here is replayed.
        </>
      }
    >
      <Panel className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {MODEL_SPECS.length > 0 && <Segmented label="Specs" value={set} onChange={setSet} options={[{ value: 'reference', label: `Reference (${REF_SPECS.length})` }, { value: 'model', label: `Written by models (${MODEL_SPECS.length})` }]} />}
            {set === 'reference' ? (
              <Segmented label="Screen" value={shown} onChange={setScreen} options={REF_SPECS.map((s) => ({ value: s.key, label: s.title }))} />
            ) : (
              <select aria-label="Model-written spec" value={shown} onChange={(e) => setScreen(e.target.value)} className="rounded border border-line bg-surface px-2 py-1 text-sm">
                {MODEL_SPECS.map((s) => <option key={s.key} value={s.key}>{s.title}</option>)}
              </select>
            )}
          </div>
          <span className="text-xs text-ink-3">
            Audited {specs.filter((s) => SYSTEM_IDS.every((id) => audits[`${id}|${s.key}`])).length} of {specs.length} specs in all four systems
          </span>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {SYSTEM_IDS.map((id) => {
            const a = audits[`${id}|${shown}`]
            return (
              <div key={id}>
                <div className="mb-1 flex items-baseline justify-between text-sm">
                  <span className="font-semibold text-ink">
                    {SYSTEMS[id].name} <span className="font-normal text-ink-3">· {SYSTEMS[id].pkg}</span>
                  </span>
                  <span className={`text-xs ${a && a.violations.length ? 'text-warn' : 'text-ink-3'}`}>{a ? `${a.violations.length} WCAG rule${a.violations.length === 1 ? '' : 's'} failed` : 'auditing…'}</span>
                </div>
                <SystemFrame key={set} system={id} jobs={jobs} display={shown} onAudit={onAudit} title={`${SYSTEMS[id].name} rendering`} height={400} />
              </div>
            )
          })}
        </div>
      </Panel>

      <Panel className="mt-4 overflow-x-auto p-4">
        <h3 className="font-semibold text-ink">{set === 'reference' ? `Across the ${REF_SPECS.length} reference screens` : `Across the ${MODEL_SPECS.length} specs Haiku 5.5 and Sonnet 5.5 wrote in Experiment 3`}</h3>
        <table className="mt-2 w-full min-w-[46rem] text-sm">
          <thead>
            <tr className="text-left text-xs text-ink-3">
              <th className="py-1 font-medium">System</th>
              <th className="py-1 text-right font-medium">Specs with no violations</th>
              <th className="py-1 text-right font-medium">Rules failed</th>
              <th className="py-1 text-right font-medium">Elements affected</th>
              <th className="py-1 text-right font-medium" title="Rules axe could not decide automatically (e.g. contrast over an image)">Needs review</th>
              <th className="py-1 text-right font-medium">Native components</th>
              <th className="py-1 text-right font-medium">Added by the system (gzip)</th>
              <th className="py-1 pl-4 font-medium">Failed rules</th>
            </tr>
          </thead>
          <tbody className="align-top text-ink-2">
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="py-1.5 font-medium text-ink">{SYSTEMS[r.id].name}</td>
                <td className="py-1.5 text-right font-mono text-xs tabular-nums">{r.done ? `${r.clean} / ${r.done}` : '…'}</td>
                <td className="py-1.5 text-right font-mono text-xs tabular-nums">{r.done ? r.violations : '…'}</td>
                <td className="py-1.5 text-right font-mono text-xs tabular-nums">{r.done ? r.nodes : '…'}</td>
                <td className="py-1.5 text-right font-mono text-xs tabular-nums">{r.done ? r.incomplete : '…'}</td>
                <td className="py-1.5 text-right font-mono text-xs tabular-nums">{r.native} / {COMPONENTS.length}</td>
                <td className="py-1.5 text-right font-mono text-xs tabular-nums">{r.bundle && base ? (r.id === 'baseline' ? `0 (page ${kb(total(base))})` : `+${kb(total(r.bundle) - total(base))}`) : '–'}</td>
                <td className="py-1.5 pl-4 text-xs">
                  {r.rules.length ? r.rules.map(([id, v]) => (
                    <div key={id}>
                      <code>{id}</code> ({v.impact}, {v.nodes} el. on {v.screens} screen{v.screens === 1 ? '' : 's'}): {v.help}
                    </div>
                  )) : r.done ? 'none' : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-ink-3">
          Bundle sizes come from a production build of each system page ({BUNDLES.builtAt ? `measured ${BUNDLES.builtAt}` : 'run pnpm --filter design-systems-lab measure:bundles'}): JS and CSS the system page loads minus the No system page (which already carries React, json-render, zod and axe-core), gzip level 9. Automated audits find only part of WCAG; a clean result is necessary, not sufficient.
        </p>
      </Panel>

      <Panel className="mt-4 overflow-x-auto p-4">
        <h3 className="font-semibold text-ink">How each system implements the catalog</h3>
        <p className="mt-1 text-xs text-ink-3">Native: one of the system’s own components. Composed: several system components or its tokens. HTML: no matching component, so plain elements styled with the system’s tokens (or Tailwind for “No system”).</p>
        <table className="mt-2 w-full min-w-[46rem] text-xs">
          <thead>
            <tr className="text-left text-ink-3">
              <th className="py-1 font-medium">Catalog</th>
              {SYSTEM_IDS.map((id) => <th key={id} className="py-1 font-medium">{SYSTEMS[id].name}</th>)}
            </tr>
          </thead>
          <tbody>
            {COMPONENTS.map((c) => (
              <tr key={c} className="border-t border-line">
                <td className="py-1 font-mono text-ink">{c}</td>
                {SYSTEM_IDS.map((id) => {
                  const v = SYSTEMS[id].coverage[c]
                  return (
                    <td key={id} className="py-1 pr-2 text-ink-2">
                      <span className={`mr-1 rounded px-1 py-0.5 text-[13px] ${HOW[v.how].cls}`}>{HOW[v.how].label}</span>
                      {v.with}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </ExperimentSection>
  )
}
