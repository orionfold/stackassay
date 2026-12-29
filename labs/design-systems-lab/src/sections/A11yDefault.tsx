import { Cite, Code, ExperimentSection, Panel, Segmented } from '@stackassay/lab-kit'
import { designSystems } from '@stackassay/tracks'
import { useCallback, useMemo, useState } from 'react'
import { BRIEFS } from '../lib/briefs'
import { C, kTok, mean, pct } from '../lib/format'
import { SystemFrame } from '../lib/frames'
import { RawAuditFrame } from '../lib/rawframe'
import { A11Y } from '../traces'
import type { A11yArm, A11yModel, A11yRun } from '../traces/types'
import type { Audit } from '../systems/types'

const exp = designSystems.experiments.find((e) => e.id === 'a11y-default')!
const RUNS = A11Y.runs.filter((r) => !r.error)
const runKey = (r: Pick<A11yRun, 'brief' | 'arm' | 'model' | 'run'>) => `${r.brief}|${r.arm}|${r.model}|${r.run}`
const ARM = { raw: { label: 'Raw HTML', color: C.orange }, catalog: { label: 'Spec over the catalog (Primer)', color: C.blue } } as const
const MODEL = { haiku: 'Haiku 5.5', sonnet: 'Sonnet 5.5' } as const

export function A11yDefault() {
  const runs = RUNS
  const [audits, setAudits] = useState<Record<string, Audit>>({})
  const rawJobs = useMemo(() => runs.filter((r) => r.arm === 'raw' && r.html).map((r) => ({ key: runKey(r), html: r.html! })), [runs])
  const specJobs = useMemo(() => runs.filter((r) => r.arm === 'catalog' && r.spec).map((r) => ({ key: runKey(r), spec: r.spec })), [runs])
  const [brief, setBrief] = useState(BRIEFS[0].id)
  const [model, setModel] = useState<A11yModel>('haiku')
  const [runNo, setRunNo] = useState(1)
  const [view, setView] = useState<'ui' | 'raw'>('ui')
  const onRaw = useCallback((key: string, a: Audit) => setAudits((p) => ({ ...p, [key]: a })), [])
  const onSpec = useCallback((_s: string, key: string, a: Audit) => setAudits((p) => ({ ...p, [key]: a })), [])

  const models = [...new Set(runs.map((r) => r.model))] as A11yModel[]
  const cells = models.flatMap((mo) =>
    (['raw', 'catalog'] as A11yArm[]).map((arm) => {
      const rs = A11Y.runs.filter((r) => r.model === mo && r.arm === arm)
      const usable = rs.filter((r) => !r.error && (arm === 'raw' ? r.html : r.spec))
      const as = usable.map((r) => audits[runKey(r)]).filter((a): a is Audit => !!a && a.valid)
      const rules = new Map<string, number>()
      for (const a of as) for (const v of a.violations) rules.set(v.id, (rules.get(v.id) ?? 0) + 1)
      return {
        model: mo,
        arm,
        runs: rs.length,
        unusable: rs.length - usable.length,
        audited: as.length,
        clean: as.filter((a) => a.violations.length === 0).length,
        rules: mean(as.map((a) => a.violations.length)),
        nodes: mean(as.map((a) => a.violations.reduce((n, v) => n + v.nodes, 0))),
        top: [...rules.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
        outTokens: mean(usable.map((r) => r.outputTokens)),
      }
    }),
  )
  const keyOf = (arm: A11yArm) => runKey({ brief, arm, model, run: runNo })
  const pickRaw = runs.find((r) => runKey(r) === keyOf('raw'))
  const pickSpec = runs.find((r) => runKey(r) === keyOf('catalog'))
  const total = rawJobs.length + specJobs.length

  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          The eight UI briefs from Experiment 1, with no mention of accessibility. In one arm the model writes a complete HTML page (open-ended generative UI). In the other it emits a json-render spec over this lab’s catalog, rendered with the Primer adapter from Experiment 2 (declarative generative UI). Haiku 5.5 through OpenRouter and Sonnet 5.5 through the Claude Code CLI, 2 runs each. <Cite href="https://github.com/dequelabs/axe-core">axe-core</Cite> audits every page live in your browser against WCAG 2.2 A and AA: raw pages in a sandboxed iframe with a strict CSP, specs on the Primer page. Context: Microsoft’s A11y LLM Eval (vendor-adjacent) found 12% of model pages pass with no accessibility prompting.
        </>
      }
    >
      {!runs.length ? (
        <Panel className="p-4 text-sm text-ink-3">Not recorded yet. Run <code>pnpm --filter design-systems-lab record:a11y</code>.</Panel>
      ) : (
        <>
          <Panel className="overflow-x-auto p-4">
            <div className="flex items-baseline justify-between">
              <h3 className="font-semibold text-ink">WCAG violations by arm</h3>
              <span className="text-xs text-ink-3">Audited {Object.keys(audits).length} of {total} pages</span>
            </div>
            <table className="mt-2 w-full min-w-[48rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Model</th>
                  <th className="py-1 font-medium">Arm</th>
                  <th className="py-1 text-right font-medium">Pages</th>
                  <th className="py-1 text-right font-medium">Pass (no violations)</th>
                  <th className="py-1 text-right font-medium">Rules failed / page</th>
                  <th className="py-1 text-right font-medium">Elements / page</th>
                  <th className="py-1 text-right font-medium">Output tokens</th>
                  <th className="py-1 pl-4 font-medium">Most common failures (pages)</th>
                </tr>
              </thead>
              <tbody className="align-top text-ink-2">
                {cells.map((c) => (
                  <tr key={c.model + c.arm} className="border-t border-line">
                    <td className="py-1.5 text-ink">{MODEL[c.model]}</td>
                    <td className="py-1.5">
                      <span className="mr-1.5 inline-block size-2.5 rounded-sm align-middle" style={{ background: ARM[c.arm].color }} />
                      {ARM[c.arm].label}
                    </td>
                    <td className="py-1.5 text-right font-mono text-xs tabular-nums">{c.audited}{c.unusable ? ` (+${c.unusable} unusable)` : ''}</td>
                    <td className="py-1.5 text-right font-mono text-xs tabular-nums text-ink">{c.audited ? `${pct(c.clean / c.audited)} (${c.clean})` : '…'}</td>
                    <td className="py-1.5 text-right font-mono text-xs tabular-nums">{c.audited ? c.rules.toFixed(2) : '…'}</td>
                    <td className="py-1.5 text-right font-mono text-xs tabular-nums">{c.audited ? c.nodes.toFixed(1) : '…'}</td>
                    <td className="py-1.5 text-right font-mono text-xs tabular-nums">{kTok(c.outTokens)}</td>
                    <td className="py-1.5 pl-4 font-mono text-[13px]">{c.top.map(([id, n]) => `${id} (${n})`).join(', ') || (c.audited ? 'none' : '')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-ink-3">Unusable: no HTML block, or a spec that did not compile or validate against the catalog. Automated checks find only part of WCAG.</p>
          </Panel>

          <Panel className="mt-4 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Segmented label="Brief" value={brief} onChange={setBrief} options={BRIEFS.map((b) => ({ value: b.id, label: b.title }))} />
              <Segmented label="Model" value={model} onChange={setModel} options={models.map((m) => ({ value: m, label: MODEL[m] }))} />
              <Segmented label="Run" value={String(runNo)} onChange={(v) => setRunNo(Number(v))} options={[{ value: '1', label: 'Run 1' }, { value: '2', label: 'Run 2' }]} />
              <Segmented label="View" value={view} onChange={setView} options={[{ value: 'ui', label: 'UI' }, { value: 'raw', label: 'Raw' }]} />
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {(['raw', 'catalog'] as A11yArm[]).map((arm) => {
                const a = audits[keyOf(arm)]
                const pick = arm === 'raw' ? pickRaw : pickSpec
                return (
                  <div key={arm}>
                    <div className="mb-1 flex items-baseline justify-between text-sm">
                      <span className="font-semibold text-ink">{ARM[arm].label}</span>
                      <span className={`text-xs ${a?.violations.length ? 'text-warn' : 'text-ink-3'}`}>{a ? (a.violations.length ? a.violations.map((v) => `${v.id} ×${v.nodes}`).join(', ') : 'no WCAG violations') : pick ? 'auditing…' : 'no usable output'}</span>
                    </div>
                    <div className={view === 'ui' ? '' : 'hidden'}>
                      {arm === 'raw' ? (
                        <RawAuditFrame jobs={rawJobs} display={pickRaw ? keyOf('raw') : null} onAudit={onRaw} title="Model-written HTML" height={440} />
                      ) : (
                        <SystemFrame system="primer" jobs={specJobs} display={keyOf('catalog')} onAudit={onSpec} title="Model spec rendered with Primer" height={440} />
                      )}
                    </div>
                    {view === 'raw' && <Code className="max-h-[27.5rem]">{pick?.text ?? ''}</Code>}
                  </div>
                )
              })}
            </div>
          </Panel>
        </>
      )}
    </ExperimentSection>
  )
}
