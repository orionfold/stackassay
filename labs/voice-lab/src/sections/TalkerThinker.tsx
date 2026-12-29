import { BenchmarkChart, ExperimentSection, Panel, Segmented, type Benchmark } from '@stackassay/lab-kit'
import { fullDuplexVoice } from '@stackassay/tracks'
import { useState } from 'react'
import { SCENARIOS } from '../duplex/scenarios'
import { ARCHS, CHANGE_AFTER_TOOL_START_MS, type Arch, type DuplexRun } from '../duplex/sim'
import { ARCH_META, summarizeArch } from '../lib/duplex-summary'
import { ms, pct, usd } from '../lib/format'
import { DUPLEX } from '../traces'

const exp = fullDuplexVoice.experiments.find((e) => e.id === 'talker-thinker')!
const round = (x: number) => Math.round(x * 1000) / 10

export function TalkerThinker() {
  const runs = DUPLEX.runs
  const sums = ARCHS.map((a) => summarizeArch(runs, a))
  const changed = ARCHS.map((a) => summarizeArch(runs, a, true))
  const perRun = Math.max(0, ...runs.map((r) => r.run))
  const bench: Benchmark = {
    title: 'Talker and thinker',
    source: 'This lab: Haiku 5.5 through OpenRouter, mock tools with fixed latencies',
    sourceUrl: 'https://arxiv.org/html/2611.12118',
    vendor: false,
    metrics: [
      { key: 'first', label: 'First words after the request, median (ms)', better: 'lower' },
      { key: 'change', label: 'First words after the change, median (ms)', better: 'lower' },
      { key: 'orphan', label: 'Runs that executed a stale action', unit: '%', better: 'lower' },
      { key: 'correct', label: 'Final action matches the latest request', unit: '%', better: 'higher' },
    ],
    rows: changed.map((s) => ({
      label: ARCH_META[s.arch].label,
      color: ARCH_META[s.arch].color,
      values: { ...(s.firstResponseMs !== null ? { first: Math.round(s.firstResponseMs) } : {}), ...(s.changeResponseMs !== null ? { change: Math.round(s.changeResponseMs) } : {}), orphan: round(s.withOrphans), correct: round(s.correct) },
    })),
  }
  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          {SCENARIOS.length} spoken tasks with mock tools (search, then book, send or order). In {SCENARIOS.filter((s) => s.change).length} of them the user changes their mind {CHANGE_AFTER_TOOL_START_MS} ms after the first tool starts; two are controls with no change. The thinker is Haiku 5.5 in an agent loop, one JSON action per call; it runs in real time against real model calls{perRun ? `, ${perRun} runs per setup` : ''}. Scoring follows Joi-Bench-Task: is the final committed action right, did anything stale get executed, and does the closing confirmation mention the details.
        </>
      }
    >
      {!runs.length ? (
        <Panel className="p-4 text-sm text-ink-3">Not recorded yet. Run <code>pnpm --filter voice-lab record:duplex</code>.</Panel>
      ) : (
        <>
          <p className="mb-2 text-xs text-ink-3">Chart: the {SCENARIOS.filter((s) => s.change).length} scenarios with a change.</p>
          <BenchmarkChart bench={bench} />
          <Panel className="mt-4 overflow-x-auto p-4">
            <table className="w-full min-w-[48rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Setup (all {SCENARIOS.length} scenarios)</th>
                  <th className="py-1 text-right font-medium">Correct</th>
                  <th className="py-1 text-right font-medium">Stale action</th>
                  <th className="py-1 text-right font-medium">Details said</th>
                  <th className="py-1 text-right font-medium">First words</th>
                  <th className="py-1 text-right font-medium">After change</th>
                  <th className="py-1 text-right font-medium">Done in</th>
                  <th className="py-1 text-right font-medium">Spend</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs tabular-nums text-ink-2">
                {sums.map((s) => (
                  <tr key={s.arch} className="border-t border-line">
                    <td className="py-1.5 font-sans">
                      <div className="flex items-center gap-2 text-ink">
                        <span className="size-2.5 rounded-sm" style={{ background: ARCH_META[s.arch].color }} />
                        {ARCH_META[s.arch].label}
                      </div>
                      <div className="pl-4.5 text-[13px] text-ink-3">{ARCH_META[s.arch].detail}</div>
                    </td>
                    <td className="text-right text-ink">{pct(s.correct)}</td>
                    <td className="text-right">{pct(s.withOrphans)}</td>
                    <td className="text-right">{pct(s.mentioned)}</td>
                    <td className="text-right">{ms(s.firstResponseMs)}</td>
                    <td className="text-right">{ms(s.changeResponseMs)}</td>
                    <td className="text-right">{ms(s.totalMs)}</td>
                    <td className="text-right">{usd(s.costUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-ink-3">“Details said” is the share of required facts (party size, place, time…) in the agent’s last spoken confirmation. Medians over runs; errors are excluded and counted separately ({sums.reduce((a, s) => a + s.errors, 0)}).</p>
          </Panel>
          <RunViewer />
        </>
      )}
    </ExperimentSection>
  )
}

function RunViewer() {
  const [scn, setScn] = useState(SCENARIOS[0].id)
  const [arch, setArch] = useState<Arch>('queue')
  const [run, setRun] = useState(1)
  const r = DUPLEX.runs.find((x) => x.scenario === scn && x.arch === arch && x.run === run)
  const runsAvail = [...new Set(DUPLEX.runs.map((x) => x.run))].sort()
  return (
    <Panel className="mt-4 p-4">
      <h3 className="font-semibold text-ink">One run, second by second</h3>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <select aria-label="Scenario" value={scn} onChange={(e) => setScn(e.target.value)} className="rounded border border-line bg-surface px-2 py-1 text-sm text-ink">
          {SCENARIOS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
        <Segmented<Arch> label="Setup" value={arch} onChange={setArch} options={ARCHS.map((a) => ({ value: a, label: ARCH_META[a].label }))} />
        {runsAvail.length > 1 && <Segmented<string> label="Run" value={String(run)} onChange={(v) => setRun(Number(v))} options={runsAvail.map((n) => ({ value: String(n), label: `Run ${n}` }))} />}
      </div>
      {!r ? <p className="mt-3 text-sm text-ink-3">Not recorded.</p> : <Timeline r={r} />}
    </Panel>
  )
}

function Timeline({ r }: { r: DuplexRun }) {
  const end = Math.max(r.totalMs, 1000)
  const x = (t: number) => `${(t / end) * 100}%`
  const tools = r.events.filter((e) => e.kind === 'tool')
  const spans = tools
    .filter((e) => e.status === 'started')
    .map((s) => {
      const fin = tools.find((e) => e.tool === s.tool && e.t >= s.t && e.status !== 'started' && JSON.stringify(e.args) === JSON.stringify(s.args))
      return { ...s, end: fin?.t ?? r.totalMs, cancelled: fin?.status === 'cancelled' }
    })
  return (
    <div className="mt-3 text-sm">
      <p className="text-ink-2">
        <b className={r.correct ? 'text-ink' : 'text-warn'}>{r.correct ? 'Right final action' : 'Wrong final action'}</b>
        {r.orphans > 0 && <span className="text-warn">, {r.orphans} stale action{r.orphans > 1 ? 's' : ''} executed</span>}, details said {pct(r.mentioned)}, done in {ms(r.totalMs)}, {r.thinkerCalls} thinker calls
        {r.error && <span className="text-warn">, error: {r.error}</span>}
      </p>
      <div className="relative mt-3 h-6 rounded bg-surface-2" role="img" aria-label="Tool calls over time">
        {spans.map((s, i) => (
          <span
            key={i}
            title={`${s.tool}(${JSON.stringify(s.args)})${s.cancelled ? ' cancelled' : ''}`}
            className="absolute top-1 h-4 rounded-[3px] border-r-2 border-surface-2"
            style={{ left: x(s.t), width: x(s.end - s.t), background: s.cancelled ? '#c9c6bd' : s.commits ? '#b4651b' : '#0b63b6' }}
          />
        ))}
        {r.changeAt !== null && <span className="absolute top-0 h-full w-0.5 bg-ink" style={{ left: x(r.changeAt) }} title="the user changes their mind" />}
      </div>
      <div className="mt-1 flex flex-wrap gap-3 text-[13px] text-ink-3">
        <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#0b63b6]" />read-only tool</span>
        <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#b4651b]" />committing tool</span>
        <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-[#c9c6bd]" />cancelled</span>
        <span className="inline-flex items-center gap-1"><span className="h-2.5 w-0.5 bg-ink" />change of mind</span>
      </div>
      <ol className="mt-3 space-y-1 font-mono text-[13px]">
        {r.events
          .filter((e) => e.kind !== 'model')
          .map((e, i) => (
            <li key={i} className="flex gap-3 rounded bg-surface-2 px-2 py-1 text-ink-2">
              <span className="w-14 shrink-0 text-right tabular-nums text-ink-3">{ms(e.t)}</span>
              <span className="min-w-0">
                {e.kind === 'user' && <b className="text-ink">User: {e.text}</b>}
                {e.kind === 'say' && (
                  <span>
                    {e.who === 'talker' ? 'Talker' : 'Agent'}: <span className="font-sans text-ink">{e.text}</span>
                  </span>
                )}
                {e.kind === 'tool' && (
                  <span className={e.status === 'cancelled' ? 'line-through' : ''}>
                    {e.tool}({JSON.stringify(e.args)}) {e.status}
                  </span>
                )}
              </span>
            </li>
          ))}
      </ol>
    </div>
  )
}
