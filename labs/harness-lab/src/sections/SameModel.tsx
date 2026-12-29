import { ExperimentSection, Panel, Segmented } from '@stackassay/lab-kit'
import { useState } from 'react'
import { agentHarnesses } from '@stackassay/tracks'
import { setOf, TASKS_META, type TaskSet } from '../lib/tasks-meta'
import { ARM, armOrder, pct, secs } from '../lib/format'
import { passGrid, summarizeHarness } from '../lib/summary'
import { DotStrip } from '../lib/charts'
import { MODEL, STACK_RUNS, TASK_RUNS } from '../traces'

const exp = agentHarnesses.experiments.find((e) => e.id === 'same-model')!

export const SET_OPTIONS: { value: TaskSet; label: string }[] = [
  { value: 'starter', label: 'Starter tasks (8)' },
  { value: 'hard', label: 'Harder tasks (6)' },
]

export function SameModel() {
  const [set, setSet] = useState<TaskSet>('starter')
  const runs = [...TASK_RUNS, ...STACK_RUNS].filter((r) => setOf(r.task) === set)
  const order = armOrder(runs)
  const grid = passGrid(runs)
  const sums = order.map((h) => summarizeHarness(h, runs))
  const runsPerCell = Math.max(0, ...Object.values(grid).flatMap((row) => Object.values(row).map((c) => c.runs)))

  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          Four harnesses run the same coding tasks on the same model (<code>{MODEL}</code>), {runsPerCell || 3} times each. Every run is a fresh, locked-down container; the only way out is a gateway to OpenRouter. A hidden check grades the result in a separate offline container, so a pass means the files work, not that the harness said so. Each harness runs unattended in its own default way, with the same 40-turn cap. Every harness solved every starter task, so a harder set was added: tracing bugs across files, a precise spec, a performance bound, and extending existing code without breaking its tests.
          {STACK_RUNS.length > 0 && (
            <> On the harder set, <strong>Our Stack</strong> is Stack Assay’s own product, the agent harnesses Stack: its default (Claude Code on the same model) run by its own <code>harness assay</code> command, with its own sandbox, grader and meter. It is shown so you can check it, not ranked against the harnesses.</>
          )}
        </>
      }
    >
      <div className="mb-4">
        <Segmented<TaskSet> label="Task set" value={set} onChange={setSet} options={SET_OPTIONS} />
      </div>
      {!runs.length ? (
        <Panel className="p-4 text-sm text-ink-3">
          No recorded runs for this set yet. Run <code>pnpm --filter harness-lab record{set === 'hard' ? ' -- --set hard' : ''}</code>.
        </Panel>
      ) : (
        <>
          <div className={`grid gap-3 sm:grid-cols-2 ${order.length > 4 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}>
            {sums.map((s) => {
              const h = ARM[s.harness as keyof typeof ARM]
              return (
                <Panel key={s.harness} className="p-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: h.color }} />
                    <span className="font-semibold text-ink">{h.label}</span>
                    <span className="font-mono text-[13px] text-ink-3">{h.version}</span>
                  </div>
                  <div className="mt-1 text-[13px] text-ink-3">{h.maker}</div>
                  <div className="mt-3 font-mono text-2xl tabular-nums text-ink">{s.runs ? pct(s.passRate) : '–'}</div>
                  <div className="text-xs text-ink-3">
                    {s.passes}/{s.runs} runs solved, median {secs(s.medianWallMs)}
                  </div>
                </Panel>
              )
            })}
          </div>

          <Panel className="mt-4 overflow-x-auto p-4">
            <h3 className="font-semibold text-ink">Solved runs per task</h3>
            <table className="mt-2 w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Task</th>
                  {order.map((h) => (
                    <th key={h} className="py-1 text-center font-medium">
                      {ARM[h].label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TASKS_META.filter((t) => t.set === set).map((t) => (
                  <tr key={t.id} className="border-t border-line">
                    <td className="py-1.5">
                      <div className="text-ink">{t.title}</div>
                      <div className="font-mono text-[13px] text-ink-3">{t.id}</div>
                    </td>
                    {order.map((h) => {
                      const c = grid[t.id]?.[h]
                      const all = c && c.passes === c.runs
                      return (
                        <td key={h} className={`text-center font-mono tabular-nums ${!c ? 'text-ink-3' : all ? 'text-ink' : 'font-semibold text-warn'}`}>
                          {c ? `${c.passes}/${c.runs}` : '–'}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>

          <Panel className="mt-4 p-4">
            <DotStrip
              title="Wall time per run (container start to exit)"
              unit="s"
              format={(v) => `${(v / 1000).toFixed(0)} s`}
              series={order.map((h) => ({
                label: ARM[h].label,
                color: ARM[h].color,
                points: runs.filter((r) => r.harness === h).map((r) => ({ value: r.wallMs, note: `${r.task} run ${r.run}${r.pass ? '' : ' (failed)'}` })),
                median: summarizeHarness(h, runs).medianWallMs,
              }))}
            />
          </Panel>
        </>
      )}
    </ExperimentSection>
  )
}
