import { BenchmarkChart, Cite, ExperimentSection, Panel, type Benchmark } from '@stackassay/lab-kit'
import { agentsAndBots } from '@stackassay/tracks'
import { C, kTok, ms, pct, round1, usd } from '../lib/format'
import { foldByTask, summarizeFold } from '../lib/summary'
import { FOLD } from '../traces'

const exp = agentsAndBots.experiments.find((e) => e.id === 'fold-or-split')!
const ARM = { app: { label: 'Router + six subagents', color: C.gray }, single_loop: { label: 'One folded loop', color: C.teal } } as const

export function FoldOrSplit() {
  const arms = FOLD.arms.filter((a) => !a.only)
  const sums = arms.map(summarizeFold)
  const byTask = foldByTask(arms)
  const bench: Benchmark = {
    title: 'Fold or split',
    source: 'This lab: Anthropic’s single-agent-loop-kit support desk, run in a locked-down sandbox',
    sourceUrl: 'https://github.com/anthropics/single-agent-loop-kit',
    vendor: false,
    metrics: [
      { key: 'pass', label: 'Tasks completed', unit: '%', better: 'higher' },
      { key: 'lat', label: 'Median time per task (s)', better: 'lower' },
      { key: 'calls', label: 'Model calls per task', better: 'lower' },
      { key: 'cost', label: 'Cost per task (¢)', better: 'lower' },
    ],
    rows: sums.map((s) => ({ label: ARM[s.arm].label, color: ARM[s.arm].color, values: { pass: round1(s.passRate), lat: Math.round((s.medianLatencyS ?? 0) * 10) / 10, calls: Math.round(s.meanCalls * 10) / 10, cost: Math.round(s.costPerTask * 100 * 1000) / 1000 } })),
  }
  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          The claim under test comes from Anthropic’s <Cite href="https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop">article</Cite> (vendor): one loop with skills beats specialist subagents. Its own kit ships a support desk two ways, a router in front of six subagents and the same desk folded into one loop, with 19 graded tasks (answer text, actions taken, forbidden actions). Both ran unmodified, at kit commit <code>{FOLD.kitCommit.slice(0, 7) || '–'}</code>, on Haiku 5.5 through OpenRouter, inside the harness lab’s sandbox. Costs come from OpenRouter’s generation records.
        </>
      }
    >
      {!arms.length ? (
        <Panel className="p-4 text-sm text-ink-3">Not recorded yet. Run <code>pnpm --filter agents-lab record:fold</code>.</Panel>
      ) : (
        <>
          <BenchmarkChart bench={bench} />
          <Panel className="mt-4 overflow-x-auto p-4">
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Design</th>
                  <th className="py-1 text-right font-medium">Completed</th>
                  <th className="py-1 text-right font-medium">Median time</th>
                  <th className="py-1 text-right font-medium">Calls / task</th>
                  <th className="py-1 text-right font-medium">Input tokens / task</th>
                  <th className="py-1 text-right font-medium">Cost / task</th>
                  <th className="py-1 text-right font-medium">Harness errors</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs tabular-nums text-ink-2">
                {sums.map((s) => (
                  <tr key={s.arm} className="border-t border-line">
                    <td className="py-1.5 font-sans text-ink">{ARM[s.arm].label}</td>
                    <td className="text-right text-ink">
                      {pct(s.passRate)} <span className="text-ink-3">({Math.round(s.passRate * s.tasks)}/{s.tasks})</span>
                    </td>
                    <td className="text-right">{ms((s.medianLatencyS ?? 0) * 1000)}</td>
                    <td className="text-right">{s.meanCalls.toFixed(1)}</td>
                    <td className="text-right">{kTok(s.meanInTokens)}</td>
                    <td className="text-right">{usd(s.costPerTask)}</td>
                    <td className="text-right">{s.harnessErrors}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          <Panel className="mt-4 overflow-x-auto p-4">
            <h3 className="font-semibold text-ink">Task by task</h3>
            <p className="mt-0.5 text-xs text-ink-3">The article’s advice: compare per task, not only in aggregate, and repeat runs, because some regressions are intermittent.</p>
            <table className="mt-2 w-full min-w-[30rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Task</th>
                  <th className="py-1 font-medium">Kind</th>
                  <th className="py-1 text-center font-medium">{ARM.app.label}</th>
                  <th className="py-1 text-center font-medium">{ARM.single_loop.label}</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs tabular-nums">
                {byTask.map((t) => {
                  const a = t.pass.app
                  const b = t.pass.single_loop
                  const cell = (x?: { passes: number; runs: number }) => (x ? <span className={x.passes === x.runs ? 'text-ink-2' : 'font-semibold text-warn'}>{x.passes}/{x.runs}</span> : '–')
                  return (
                    <tr key={t.task} className="border-t border-line">
                      <td className="py-1 text-ink">{t.task}</td>
                      <td className="font-sans text-ink-3">{t.tags.join(', ')}</td>
                      <td className="text-center">{cell(a)}</td>
                      <td className="text-center">{cell(b)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Panel>
        </>
      )}
    </ExperimentSection>
  )
}
