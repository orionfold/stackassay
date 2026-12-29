import { Cite, Code, ExperimentSection, Panel, SandboxFrame, Segmented } from '@stackassay/lab-kit'
import { explorables } from '@stackassay/tracks'
import { useState } from 'react'
import { BRIEFS, briefById } from '../lib/briefs'
import { ARM_COLOR, ARM_LABEL, MODEL_LABEL, kTok, ratio, secs } from '../lib/format'
import { summarize } from '../lib/summary'
import { renderScene, REFERENCE_SCENE } from '@stackassay/scenes'
import { SPEC_VS_CODE } from '../traces'
import type { Arm, ModelId, SpecVsCodeRun } from '../traces/types'

const exp = explorables.experiments.find((e) => e.id === 'spec-vs-code')!
const RUNS = SPEC_VS_CODE.runs
const ARMS: Arm[] = ['code', 'spec']
const REFERENCE_HTML = renderScene(REFERENCE_SCENE)
const VERDICT_STYLE = { correct: 'text-ai', wrong: 'text-warn font-semibold', missing: 'text-ink-3' } as const

function Cell({ v, strong }: { v: string; strong?: boolean }) {
  return <td className={`py-1.5 text-right font-mono text-xs tabular-nums ${strong ? 'text-ink' : ''}`}>{v}</td>
}

export function SpecVsCode() {
  const models = [...new Set(RUNS.map((r) => r.model))] as ModelId[]
  const [brief, setBrief] = useState(BRIEFS[0].id)
  const [model, setModel] = useState<ModelId>(models[0] ?? 'haiku')
  const [runNo, setRunNo] = useState(1)
  const [view, setView] = useState<'page' | 'raw' | 'seen'>('page')
  const pick = (arm: Arm) => RUNS.find((r) => r.brief === brief && r.model === model && r.run === runNo && r.arm === arm)
  const cells = models.flatMap((m) => ARMS.map((a) => summarize(RUNS, m, a)))
  const b = briefById(brief)

  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          Eight system-design concepts, the same teaching brief, two output forms. In one arm the model hand-writes a complete HTML explainer (its own diagram, animation and step player), the way explainer skills and runtime visuals work today. In the other it writes a <strong>Scene</strong>: JSON in a small domain grammar (entities on a grid, links, flows, per-step state, metrics and narration) that this lab’s renderer draws, the pattern behind <Cite href="https://designed-to-scale.vercel.app/">designed-to-scale</Cite>. Haiku 5.5 through OpenRouter and Sonnet 5.5 through the Claude Code CLI, 2 runs each. Every page, from either arm, goes through the same headless probe: Chromium with the network blocked and a fake clock, pressing Next until nothing changes, trying every control, and running axe-core. Opus 5.5, a different model from both authors, then judges what a reader saw against four held-back facts per concept.
        </>
      }
    >
      {!RUNS.length ? (
        <Panel className="p-4 text-sm text-ink-3">Not recorded yet. Run <code>pnpm --filter explorables-lab record:spec-vs-code</code> with the bridge running.</Panel>
      ) : (
        <>
          <Panel className="overflow-x-auto p-4">
            <h3 className="font-semibold text-ink">What each arm produced</h3>
            <table className="mt-2 w-full min-w-[60rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Model</th>
                  <th className="py-1 font-medium">Arm</th>
                  <th className="py-1 text-right font-medium">Usable page</th>
                  <th className="py-1 text-right font-medium">No script error</th>
                  <th className="py-1 text-right font-medium">Steps ≥ 5</th>
                  <th className="py-1 text-right font-medium">Controls that work</th>
                  <th className="py-1 text-right font-medium">WCAG clean</th>
                  <th className="py-1 text-right font-medium">Facts correct</th>
                  <th className="py-1 text-right font-medium">Facts contradicted</th>
                  <th className="py-1 text-right font-medium">Pages with a false claim</th>
                  <th className="py-1 text-right font-medium">Output (est.)</th>
                  <th className="py-1 text-right font-medium">Time p50</th>
                </tr>
              </thead>
              <tbody className="text-ink-2">
                {cells.map((c) => (
                  <tr key={c.model + c.arm} className="border-t border-line">
                    <td className="py-1.5 text-ink">{MODEL_LABEL[c.model]}</td>
                    <td className="py-1.5">
                      <span className="mr-1.5 inline-block size-2.5 rounded-sm align-middle" style={{ background: ARM_COLOR[c.arm] }} />
                      {ARM_LABEL[c.arm]}
                    </td>
                    <Cell v={ratio(c.pages, c.runs)} />
                    <Cell v={ratio(c.noErrors, c.pages)} />
                    <Cell v={ratio(c.stepped, c.pages)} />
                    <Cell v={ratio(c.liveControls, c.controls)} />
                    <Cell v={ratio(c.axeClean, c.audited)} />
                    <Cell v={ratio(c.factsCorrect, c.facts)} strong />
                    <Cell v={ratio(c.factsWrong, c.facts)} />
                    <Cell v={ratio(c.withFalseClaims, c.judged)} strong />
                    <Cell v={`${kTok(c.visibleTokens)} tok`} />
                    <Cell v={secs(c.ms)} />
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-ink-3">
              Usable page: an HTML block (code) or a scene that validated against the grammar (spec). Steps: distinct views reached by pressing Next. Controls: share of buttons, sliders and selects that changed the page, tried on the first view and one step in. Facts and false claims are model-judged from the visible text and diagram labels only; canvas drawings are invisible to the judge, which can only under-credit a canvas page. Output is the reply’s characters ÷ 4 (OpenRouter’s reported Haiku tokens include hidden reasoning).
            </p>
          </Panel>

          <Panel className="mt-4 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <Segmented label="Concept" value={brief} onChange={setBrief} options={BRIEFS.map((x) => ({ value: x.id, label: x.title.split(' ').slice(0, 2).join(' ') }))} />
              <Segmented label="Model" value={model} onChange={setModel} options={models.map((m) => ({ value: m, label: MODEL_LABEL[m] }))} />
              <Segmented label="Run" value={String(runNo)} onChange={(v) => setRunNo(Number(v))} options={[{ value: '1', label: 'Run 1' }, { value: '2', label: 'Run 2' }]} />
              <Segmented label="View" value={view} onChange={setView} options={[{ value: 'page', label: 'Page' }, { value: 'seen', label: 'What the judge saw' }, { value: 'raw', label: 'Raw reply' }]} />
            </div>
            <p className="mt-2 text-sm text-ink-2"><span className="font-medium text-ink">Brief:</span> {b.prompt}</p>
            <div className="mt-3 grid gap-4 xl:grid-cols-2">
              {ARMS.map((arm) => <ArmView key={arm} arm={arm} run={pick(arm)} view={view} />)}
            </div>
          </Panel>

          <Panel className="mt-4 p-4">
            <h3 className="font-semibold text-ink">The grammar, by hand</h3>
            <p className="mt-1 text-sm text-ink-3">A reference scene written for this lab and drawn by the same renderer, to show what the grammar can express: entity state, failed flows, a shared store, metrics per step.</p>
            <SandboxFrame html={REFERENCE_HTML} title="Reference scene: sticky sessions" className="mt-3" style={{ height: 560 }} />
          </Panel>
        </>
      )}
    </ExperimentSection>
  )
}

function ArmView({ arm, run, view }: { arm: Arm; run: SpecVsCodeRun | undefined; view: 'page' | 'raw' | 'seen' }) {
  const p = run?.probe
  const j = run?.judge
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold text-ink">
          <span className="mr-1.5 inline-block size-2.5 rounded-sm align-middle" style={{ background: ARM_COLOR[arm] }} />
          {ARM_LABEL[arm]}
        </span>
        {p && (
          <span className="text-xs text-ink-3">
            {p.states} views, {p.controls.filter((c) => c.live).length}/{p.controls.length} controls work, {p.axe?.violations.length ? <span className="text-warn">{p.axe.violations.map((v) => v.id).join(', ')}</span> : 'WCAG clean'}{p.jsErrors.length ? <span className="text-warn">, {p.jsErrors.length} script error</span> : ''}
          </span>
        )}
      </div>
      {!run ? (
        <Panel className="p-4 text-sm text-ink-3">Not recorded.</Panel>
      ) : view === 'raw' ? (
        <Code className="h-[34rem]">{run.text || run.error || ''}</Code>
      ) : view === 'seen' ? (
        <Code className="h-[34rem] whitespace-pre-wrap">{p?.transcript.map((t, i) => `--- View ${i + 1} ---\n${t}`).join('\n\n') ?? 'No page.'}</Code>
      ) : run.html ? (
        <SandboxFrame html={run.html} title={`${ARM_LABEL[arm]}: ${run.brief}`} style={{ height: 544 }} />
      ) : (
        <Panel className="p-4 text-sm text-warn">No usable page. {run.schema.join('; ') || run.error}</Panel>
      )}
      {run?.structure.length ? <p className="mt-2 text-xs text-warn">Diagram contradicts itself: {run.structure.slice(0, 3).join('; ')}</p> : null}
      {j && (
        <div className="mt-2 text-xs">
          <ul className="space-y-0.5">
            {j.facts.map((f) => {
              const fact = briefById(run!.brief).facts.find((x) => x.id === f.id)!
              return (
                <li key={f.id} className="flex gap-2">
                  <span className={`w-16 shrink-0 ${VERDICT_STYLE[f.verdict]}`}>{f.verdict}</span>
                  <span className="text-ink-2">{fact.text}</span>
                </li>
              )
            })}
          </ul>
          {j.falseClaims.length > 0 && (
            <div className="mt-2 rounded bg-warn/10 p-2 text-ink-2">
              <span className="font-semibold text-warn">False or inconsistent, per the judge:</span>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">{j.falseClaims.map((c, i) => <li key={i}>{c}</li>)}</ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
