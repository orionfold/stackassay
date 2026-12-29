import { BenchmarkChart, Code, ExperimentSection, Panel, Segmented, type Benchmark } from '@stackassay/lab-kit'
import { agentHarnesses } from '@stackassay/tracks'
import { useState } from 'react'
import { SET_OPTIONS } from './SameModel'
import { DotStrip } from '../lib/charts'
import { ARM, armOrder, HARNESS, HARNESS_ORDER, kTok, pct, secs, usd, type ArmId, type HarnessId } from '../lib/format'
import { median, runCost, runModelCalls, runPromptTokens, summarizeHarness } from '../lib/summary'
import { setOf, TASKS_META, type TaskSet } from '../lib/tasks-meta'
import { STACK_RUNS, TASK_RUNS } from '../traces'

const exp = agentHarnesses.experiments.find((e) => e.id === 'cost')!
const round = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d

export function Cost() {
  const [set, setSet] = useState<TaskSet>('starter')
  const runs = [...TASK_RUNS, ...STACK_RUNS].filter((r) => setOf(r.task) === set)
  const order = armOrder(runs)
  const sums = order.map((h) => summarizeHarness(h, runs))
  const bench: Benchmark = {
    title: 'What each harness spends per task',
    source: 'This lab: OpenRouter generation records looked up by the ids the egress gateway logged',
    sourceUrl: 'https://openrouter.ai/docs/api/api-reference/generations/get-a-generation',
    vendor: false,
    metrics: [
      { key: 'cents', label: 'Cost per solved task (¢)', better: 'lower' },
      { key: 'calls', label: 'Model calls per run (median)', better: 'lower' },
      { key: 'ktok', label: 'Prompt tokens per run (median, thousands)', better: 'lower' },
    ],
    rows: sums.map((s) => ({
      label: ARM[s.harness as ArmId].label,
      color: ARM[s.harness as ArmId].color,
      values: {
        ...(s.costPerSolved !== null ? { cents: round(s.costPerSolved * 100, 3) } : {}),
        ...(s.medianModelCalls !== null ? { calls: s.medianModelCalls } : {}),
        ...(s.medianPromptTokens !== null ? { ktok: round(s.medianPromptTokens / 1000, 1) } : {}),
      },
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
          Same runs as Experiment 1, measured from outside the harness. The egress gateway logs every request with OpenRouter’s generation id; afterwards the lab looks up each generation’s tokens and cost from OpenRouter itself. Nothing here comes from a harness’s own report. Cached prompt tokens are billed at a discount, so prompt size and cost do not move together.
          {STACK_RUNS.length > 0 && <> <strong>Our Stack</strong> (harder set only) is our own product, metered by its own gateway and cost lookup; compare it with the Claude Code column, which runs the same harness through the lab’s.</>}
        </>
      }
    >
      <div className="mb-4">
        <Segmented<TaskSet> label="Task set" value={set} onChange={setSet} options={SET_OPTIONS} />
      </div>
      {!runs.length ? (
        <Panel className="p-4 text-sm text-ink-3">No recorded runs for this set yet.</Panel>
      ) : (
        <>
          <BenchmarkChart bench={bench} />

          <Panel className="mt-4 overflow-x-auto p-4">
            <h3 className="font-semibold text-ink">Per harness</h3>
            <table className="mt-2 w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Harness</th>
                  <th className="py-1 text-right font-medium">Solved</th>
                  <th className="py-1 text-right font-medium">Total spend</th>
                  <th className="py-1 text-right font-medium">Per solved task</th>
                  <th className="py-1 text-right font-medium">Median wall time</th>
                  <th className="py-1 text-right font-medium">Prompt tokens / run</th>
                  <th className="py-1 text-right font-medium">Served from cache</th>
                  <th className="py-1 text-right font-medium">Non-model requests</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs tabular-nums text-ink-2">
                {sums.map((s) => (
                  <tr key={s.harness} className="border-t border-line">
                    <td className="py-1.5 font-sans text-ink">{ARM[s.harness as ArmId].label}</td>
                    <td className="text-right">
                      {s.passes}/{s.runs}
                    </td>
                    <td className="text-right">{usd(s.totalCost)}</td>
                    <td className="text-right text-ink">{s.costPerSolved === null ? '–' : usd(s.costPerSolved)}</td>
                    <td className="text-right">{secs(s.medianWallMs)}</td>
                    <td className="text-right">{s.medianPromptTokens === null ? '–' : kTok(s.medianPromptTokens)}</td>
                    <td className="text-right">{pct(s.cachedShare)}</td>
                    <td className="text-right">{s.overheadCalls}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-ink-3">
              Non-model requests are model-catalog lookups and other API calls a harness makes besides generating (for example Ori lists models and calls the Decisions API before it starts).
            </p>
          </Panel>

          <Panel className="mt-4 p-4">
            <DotStrip
              title="Cost per run"
              unit="¢"
              format={(v) => `${(v * 100).toFixed(2)}¢`}
              series={order.map((h) => {
                const rs = runs.filter((r) => r.harness === h)
                return {
                  label: ARM[h].label,
                  color: ARM[h].color,
                  points: rs.map((r) => ({ value: runCost(r), note: `${r.task} run ${r.run}` })),
                  median: median(rs.map(runCost)),
                }
              })}
            />
          </Panel>

          <RunInspector set={set} />
        </>
      )}
    </ExperimentSection>
  )
}

function RunInspector({ set }: { set: TaskSet }) {
  const tasks = TASKS_META.filter((t) => t.set === set)
  const [harness, setHarness] = useState<HarnessId>('hermes')
  const [picked, setTask] = useState(tasks[0].id)
  const task = tasks.some((t) => t.id === picked) ? picked : tasks[0].id
  const runs = TASK_RUNS.filter((r) => r.harness === harness && r.task === task).sort((a, b) => a.run - b.run)
  const [runIdx, setRunIdx] = useState(0)
  const r = runs[Math.min(runIdx, runs.length - 1)]
  return (
    <Panel className="mt-4 p-4">
      <h3 className="font-semibold text-ink">Inspect a run</h3>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <Segmented<HarnessId> label="Harness" value={harness} onChange={setHarness} options={HARNESS_ORDER.map((h) => ({ value: h, label: HARNESS[h].label }))} />
        <select aria-label="Task" value={task} onChange={(e) => setTask(e.target.value)} className="rounded border border-line bg-surface px-2 py-1 text-sm text-ink">
          {tasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
        {runs.length > 1 && (
          <Segmented<string> label="Run" value={String(runIdx)} onChange={(v) => setRunIdx(Number(v))} options={runs.map((x, i) => ({ value: String(i), label: `Run ${x.run}` }))} />
        )}
      </div>
      {!r ? (
        <p className="mt-3 text-sm text-ink-3">Not recorded.</p>
      ) : (
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div className="min-w-0 text-sm">
            <p className="text-ink-2">
              <b className={r.pass ? 'text-ink' : 'text-warn'}>{r.pass ? 'Solved' : 'Not solved'}</b> in {secs(r.wallMs)}, {runModelCalls(r)} model calls, {kTok(runPromptTokens(r))} prompt tokens, {usd(runCost(r))}
            </p>
            <p className="mt-1 font-mono text-[13px] text-ink-3">check: {r.checkOutput.split('\n').pop()}</p>
            <h4 className="mt-3 text-xs font-medium text-ink-2">Requests through the gateway</h4>
            <ol className="mt-1 max-h-64 space-y-0.5 overflow-auto font-mono text-[13px]">
              {r.calls.map((c, i) => {
                const g = r.generations.find((x) => x.id === c.gen)
                return (
                  <li key={i} className="flex justify-between gap-2 rounded bg-surface-2 px-2 py-0.5 text-ink-2">
                    <span className="truncate">
                      {c.method} {c.path} <span className={c.status === 200 ? 'text-ink-3' : 'text-warn'}>{c.status}</span>
                    </span>
                    <span className="shrink-0 tabular-nums text-ink-3">{g ? `${kTok(g.promptTokens)} in, ${g.completionTokens} out, ${usd(g.costUsd)}` : `${c.ms} ms`}</span>
                  </li>
                )
              })}
            </ol>
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-medium text-ink-2">End of the harness’s own output</h4>
            <Code className="mt-1 max-h-80 overflow-auto text-[13px]">{r.stdoutTail.slice(-2500) || '(nothing on stdout)'}</Code>
          </div>
        </div>
      )}
    </Panel>
  )
}
