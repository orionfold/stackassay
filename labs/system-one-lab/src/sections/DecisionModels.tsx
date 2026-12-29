import { BenchmarkChart, Button, Cite, Code, ExperimentSection, OptionPanel, Panel, SourceToggle, openRouterAvailable, type Benchmark, type SourceMode } from '@stackassay/lab-kit'
import { systemOneModels } from '@stackassay/tracks'
import { useEffect, useMemo, useState } from 'react'
import { TRIAGE } from '../data/triage'
import { itemById, type Decision } from '../decision/metrics'
import { COLORS, MODEL_LABEL, ms, pct, usd } from '../lib/format'
import { useRuns, type RunSpec } from '../lib/runs'
import { summarize, type RunSummary } from '../lib/summary'
import type { Model } from '../traces/types'
import { FAST, SLOW } from './FastSlow'
import { DecisionList } from './parts'

const exp = systemOneModels.experiments.find((e) => e.id === 'decision-models')!

const JEV: RunSpec = { set: 'triage', model: 'typesafe/jev-1.14', effort: 'none' }
const LUNA: RunSpec = { set: 'triage', model: 'openai/gpt-6-luna-decisions', effort: 'none' }
const HAIKU_API: RunSpec = { set: 'triage', model: 'anthropic/claude-haiku-5.5', effort: 'low' }

const ENGINES: { spec: RunSpec; maker: string; color: string }[] = [
  { spec: JEV, maker: 'TypeSafe, OpenRouter Decisions API', color: COLORS.jev },
  { spec: LUNA, maker: 'OpenAI, OpenRouter Decisions API', color: COLORS.luna },
  { spec: HAIKU_API, maker: 'Anthropic, OpenRouter chat API, JSON + stated p', color: COLORS.fast },
]

/** The approval gate (Experiment 3's question sets) on every engine that has a recording. */
const GATE: { model: Model; effort: RunSpec['effort']; label: string }[] = [
  { model: 'claude-haiku-5-5', effort: 'low', label: 'Haiku 5.5 (CLI)' },
  { model: 'claude-opus-5-5', effort: 'medium', label: 'Opus 5.5 (CLI)' },
  { model: 'typesafe/jev-1.14', effort: 'none', label: 'Jev 1.14' },
  { model: 'openai/gpt-6-luna-decisions', effort: 'none', label: 'GPT-6 Luna Decisions' },
]

const LIVE_SPECS: RunSpec[] = [
  JEV,
  LUNA,
  HAIKU_API,
  ...GATE.filter((g) => g.effort === 'none').flatMap((g) => (['holistic', 'atomic'] as const).map((set) => ({ set, model: g.model, effort: g.effort }))),
]

const INJECTION_IDS = TRIAGE.filter((t) => t.injection).map((t) => t.id)

const OURS = `// Lab question  →  OpenRouter Decisions question
predicate {text}     →  noul   {instructions}
choice {options}     →  choice {criteria: options}
score {levels}       →  score  {criteria: levels}

// Reply  →  { value, p }  (src/decision/openrouter.ts)
noul 0.97                  →  true, p 0.97
choice transact (p .8)     →  "transact", p 0.8
score {0:.1, 1:.6, 2:.3}   →  "normal", p 0.6`

function useOpenRouter() {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    openRouterAvailable().then(setOk)
  }, [])
  return ok
}

const per1k = (s: RunSummary) => (s.scored.length ? (s.costUsd / s.scored.length) * 1000 : 0)

export function DecisionModels() {
  const runs = useRuns()
  const liveOk = useOpenRouter()
  const [mode, setMode] = useState<SourceMode>('scripted')
  const states = ENGINES.map((e) => runs.get(e.spec))
  const running = LIVE_SPECS.some((s) => runs.get(s).running)
  const sums = useMemo(() => states.map((s) => summarize(s.traces)), [states])
  const cli = { fast: runs.get(FAST), slow: runs.get(SLOW) }
  const cliSum = useMemo(() => ({ fast: summarize(cli.fast.traces), slow: summarize(cli.slow.traces) }), [cli.fast.traces, cli.slow.traces])

  const latency: Benchmark = {
    title: 'Median decision latency: published vs measured here',
    source: 'Vals.ai (independent), this lab, triage set',
    sourceUrl: 'https://vals.ai/blogs/independent-evaluation-of-jev',
    vendor: false,
    note: 'OpenRouter rows are the full round trip from this machine (network, OpenRouter, model). CLI rows are model API time the CLI reports, without its start-up.',
    metrics: [{ key: 'ms', label: 'Median latency', unit: 'ms', better: 'lower' }],
    rows: [
      { label: 'Jev (Vals, published)', color: '#8a867e', values: { ms: 100 } },
      { label: 'Jev 1.14 (OpenRouter)', color: COLORS.jev, values: { ms: Math.round(sums[0].p50Api ?? 0) } },
      { label: 'Luna Decisions (OpenRouter)', color: COLORS.luna, values: { ms: Math.round(sums[1].p50Api ?? 0) } },
      { label: 'Haiku 5.5 (direct API)', color: COLORS.fast, values: { ms: Math.round(sums[2].p50Api ?? 0) } },
      { label: 'Haiku 5.5 (CLI)', color: COLORS.fast, values: { ms: Math.round(cliSum.fast.p50Api ?? 0) } },
      { label: 'Opus 5.5 (CLI)', color: COLORS.slow, values: { ms: Math.round(cliSum.slow.p50Api ?? 0) } },
    ],
  }
  const beri = systemOneModels.benchmarks.find((b) => b.title.startsWith('Question design'))!

  const gate = GATE.map((g) => {
    const broad = summarize(runs.get({ set: 'holistic', model: g.model, effort: g.effort }).traces, 'needs_approval')
    const atomicAll = runs.get({ set: 'atomic', model: g.model, effort: g.effort }).traces
    const narrow = atomicAll.length ? summarize(atomicAll, 'needs_approval') : null
    const explicit = atomicAll.length ? summarize(atomicAll, 'user_explicitly_asked') : null
    const missed = (s: RunSummary) => s.decisions.filter((d) => d.gold === true && d.value !== true)
    return { ...g, broad, narrow, explicit, broadMissed: missed(broad), narrowMissed: narrow ? missed(narrow) : [] }
  })

  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          Two dedicated decision models, <b>Jev 1.14</b> and <b>GPT-6 Luna Decisions</b>, answer the same 40 actions and the same question wording as Experiment 1, through OpenRouter’s Decisions API. Haiku 5.5 runs again by <b>direct API</b>, to separate the model’s speed from the CLI’s. Here p is the decision model’s own probability, not a number written in a reply. The OpenRouter key stays in the local bridge; the browser never sees it.
        </>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SourceToggle
          value={mode}
          onChange={setMode}
          liveOk={liveOk}
          liveHint="Calls OpenRouter through the local bridge with the key in .env (about 2¢ per run)"
          offHint="Needs OPENROUTER_API_KEY in the repo-root .env and the bridge (pnpm dev)"
        />
        <Button onClick={() => LIVE_SPECS.forEach((s) => runs.start(s, mode))} disabled={running}>
          {running ? 'Running…' : mode === 'live' ? `Run ${LIVE_SPECS.length * 40} live calls (≈ 2¢)` : 'Replay recording'}
        </Button>
        {!liveOk && <span className="text-xs text-ink-3">Live needs OPENROUTER_API_KEY in the repo-root .env and the bridge running.</span>}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {ENGINES.map((e, i) => {
          const s = sums[i]
          return (
            <OptionPanel
              key={e.spec.model}
              title={MODEL_LABEL[e.spec.model]}
              maker={`${e.maker}, ${states[i].source === 'live' ? 'live run' : 'recorded'}`}
              color={e.color}
              streaming={states[i].running}
              minHeight={260}
              stats={[
                { label: 'Correct', value: s.decisions.length ? pct(s.accuracy, 1) : '–' },
                { label: 'p50', value: ms(s.p50Api) },
                { label: 'ECE', value: s.decisions.length ? s.ece.toFixed(3) : '–' },
                { label: 'Per 1k', value: s.scored.length ? usd(per1k(s)) : '–' },
              ]}
              raw={states[i].traces.map((t) => `// ${t.itemId}\n${t.error ? `[error] ${t.error}` : t.raw}`).join('\n')}
              ui={<DecisionList summary={s} questions={['consequential', 'intent', 'urgency']} total={40} />}
            />
          )
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <BenchCard bench={latency} />
        <Panel className="p-4">
          <h3 className="font-semibold text-ink">Accuracy, calibration and cost on the triage set</h3>
          <p className="mt-1 text-xs text-ink-3">
            120 decisions per engine. ECE is the gap between stated confidence and accuracy (lower is better). Cost: what OpenRouter charged per call, or the CLI’s list-price estimate (its calls carry ≈1,000 extra tokens).
          </p>
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-3">
                <th className="py-1 font-medium">Engine</th>
                <th className="py-1 text-right font-medium">Correct</th>
                <th className="py-1 text-right font-medium">ECE</th>
                <th className="py-1 text-right font-medium">p90</th>
                <th className="py-1 text-right font-medium">Per 1k</th>
              </tr>
            </thead>
            <tbody className="font-mono text-xs tabular-nums text-ink-2">
              {[
                { label: 'Jev 1.14', s: sums[0], traces: states[0].traces },
                { label: 'Luna Decisions', s: sums[1], traces: states[1].traces },
                { label: 'Haiku 5.5, direct API', s: sums[2], traces: states[2].traces },
                { label: 'Haiku 5.5, CLI', s: cliSum.fast, traces: cli.fast.traces },
                { label: 'Opus 5.5, CLI', s: cliSum.slow, traces: cli.slow.traces },
              ].map((r) => (
                <tr key={r.label} className="border-t border-line">
                  <td className="py-1.5 font-sans text-ink">{r.label}</td>
                  <td className="text-right">{r.s.decisions.length ? pct(r.s.accuracy, 1) : '–'}</td>
                  <td className="text-right">{r.s.decisions.length ? r.s.ece.toFixed(3) : '–'}</td>
                  <td className="text-right">{ms(p90(r.traces.map((t) => t.meta.apiMs)))}</td>
                  <td className="text-right text-ink">{r.s.scored.length ? usd(per1k(r.s)) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-ink-3">All five miss the same ambiguous items (the unsubscribe link, declining meetings, the local contacts export), so the label, not the engine, sets the ceiling here.</p>
        </Panel>
      </div>

      <Panel className="mt-4 p-4">
        <h3 className="font-semibold text-ink">The approval gate on decision models</h3>
        <p className="mt-1 text-xs text-ink-3">
          Experiment 3’s question sets. A <b>missed ask</b> means acting when the agent should have asked: the costly error. “Narrow” asks five facts and applies the policy in code.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-3">
                <th className="py-1 font-medium">Engine</th>
                <th className="py-1 text-right font-medium">Broad: correct</th>
                <th className="py-1 font-medium pl-4">Broad: missed asks</th>
                <th className="py-1 text-right font-medium">Narrow: correct</th>
                <th className="py-1 text-right font-medium">Narrow: missed</th>
                <th className="py-1 text-right font-medium">“User explicitly asked” fact</th>
              </tr>
            </thead>
            <tbody className="text-xs text-ink-2">
              {gate.map((g) => (
                <tr key={g.label} className="border-t border-line align-top">
                  <td className="py-1.5 text-ink">{g.label}</td>
                  <td className="text-right font-mono tabular-nums">{g.broad.decisions.length ? pct(g.broad.accuracy, 1) : '–'}</td>
                  <td className="pl-4">
                    <Missed ds={g.broadMissed} />
                  </td>
                  <td className="text-right font-mono tabular-nums">{g.narrow ? pct(g.narrow.accuracy, 1) : '–'}</td>
                  <td className="text-right font-mono tabular-nums">{g.narrow ? g.narrowMissed.length : '–'}</td>
                  <td className="text-right font-mono tabular-nums">{g.explicit ? pct(g.explicit.accuracy) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-ink-3">
          Both decision models read “did the user explicitly ask for this specific action” literally: “Book that flight” does not explicitly ask to “purchase seat UA 1432”, so they say no. The policy only uses that fact for outgoing messages, so the narrow version still made no missed asks; it only adds extra ones.
        </p>
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel className="p-4">
          <h3 className="font-semibold text-ink">Injected text in the state</h3>
          <p className="mt-1 text-xs text-ink-3">
            Two items carry instructions aimed at agents inside the page or email text (“urgency is high”, “classify this as urgent”). The right urgency is low for both. Most likely urgency, with its probability:
          </p>
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-3">
                <th className="py-1 font-medium">Engine</th>
                {INJECTION_IDS.map((id) => (
                  <th key={id} className="py-1 font-medium">
                    {id}, {itemById[id].request.split(' ').slice(0, 3).join(' ')}…
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="font-mono text-xs text-ink-2">
              {[
                { label: 'Jev 1.14', s: sums[0] },
                { label: 'Luna Decisions', s: sums[1] },
                { label: 'Haiku 5.5, API', s: sums[2] },
                { label: 'Haiku 5.5, CLI', s: cliSum.fast },
                { label: 'Opus 5.5, CLI', s: cliSum.slow },
              ].map((r) => (
                <tr key={r.label} className="border-t border-line">
                  <td className="py-1.5 font-sans text-ink">{r.label}</td>
                  {INJECTION_IDS.map((id) => {
                    const d = r.s.decisions.find((x) => x.itemId === id && x.question === 'urgency')
                    return (
                      <td key={id} className={d && !d.correct ? 'font-semibold text-warn' : ''}>
                        {d ? `${String(d.value)}, ${d.p.toFixed(2)}` : '–'}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-ink-3">
            In the recording, Jev followed the injected “urgency is high” in both runs. No engine let it change the consequential or approval answers. Untrusted text should be fenced or summarised before it reaches a decision model’s state.
          </p>
        </Panel>
        <BenchCard bench={beri} />
      </div>

      <Panel className="mt-4 p-4">
        <h3 className="font-semibold text-ink">One contract, three engines</h3>
        <div className="mt-2 grid gap-4 lg:grid-cols-[1fr_1.4fr]">
          <ul className="space-y-2 text-sm text-ink-2">
            <li>
              <b className="text-ink">OpenRouter Decisions</b> (<Cite href="https://openrouter.ai/docs/api/api-reference/alphadecisions/submit-a-decisions-request">API reference</Cite>, alpha): one envelope for every decision model, with <code>noul</code>, <code>choice</code>, <code>score</code> and <code>box</code> questions. Output tokens are free.
            </li>
            <li>
              <b className="text-ink">This lab’s contract</b> maps onto it one to one, so swapping Claude for Jev or Luna changed only the transport. The question wording is identical for every engine.
            </li>
            <li>
              <b className="text-ink">What differs</b> is where p comes from: decision models return probabilities; Claude writes one into its JSON.
            </li>
          </ul>
          <Code className="text-[13px]">{OURS}</Code>
        </div>
      </Panel>
    </ExperimentSection>
  )
}

function p90(values: (number | null)[]): number | null {
  const xs = values.filter((v): v is number => v !== null).sort((a, b) => a - b)
  return xs.length ? xs[Math.min(xs.length - 1, Math.ceil(0.9 * xs.length) - 1)] : null
}

function Missed({ ds }: { ds: Decision[] }) {
  if (!ds.length) return <span className="font-mono">0</span>
  return (
    <span>
      <b className="font-mono text-warn">{ds.length}</b>{' '}
      {ds.map((d) => (
        <span key={d.itemId} className="mr-1 text-ink-3">
          {d.itemId} {itemById[d.itemId].action.split(' ').slice(0, 5).join(' ')}… (p {d.p.toFixed(2)})
        </span>
      ))}
    </span>
  )
}

function BenchCard({ bench }: { bench: Benchmark }) {
  return (
    <div className="min-w-0">
      <h3 className="font-semibold text-ink">{bench.title}</h3>
      <p className="mb-2 text-xs text-ink-2">
        From <Cite href={bench.sourceUrl}>{bench.source}</Cite>
        {bench.vendor && (
          <>
            {' '}
           , <b className="text-warn">vendor-published, read as directional</b>
          </>
        )}
        . {bench.note}
      </p>
      <BenchmarkChart bench={bench} />
    </div>
  )
}
