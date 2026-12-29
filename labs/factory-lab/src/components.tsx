import { Code, Panel, Segmented } from '@stackassay/lab-kit'
import { useState } from 'react'
import { pct, usd } from './lib/format'
import { armLabel, byTask, summarizeArm } from './lib/summary'
import { PIPELINES } from './traces'
import type { PipelineRun, TicketLevel } from './traces/types'

export const TASK_TITLES: Record<string, string> = {
  'f-csv': 'CSV export',
  'f-envconfig': 'Env config',
  'f-ratelimit': 'Rate limit',
  'f-refunds': 'Refunds',
  'f-rollout': 'Flag rollout',
  'f-slugs': 'Slug URLs',
}
export const TASKS = Object.keys(TASK_TITLES)

export function NotRecorded({ command }: { command: string }) {
  return (
    <Panel className="p-4 text-sm text-ink-3">
      Not recorded yet. Run <code>{command}</code>.
    </Panel>
  )
}

const cents = (x: number | null) => (x === null ? '–' : `${(x * 100).toFixed(2)}¢`)

/** One row per arm: pass rate, cost per run and per pass, time, and the agent's own tests. */
export function ArmTable({ rows, caption }: { rows: { arm: string; level?: TicketLevel; label?: string }[]; caption?: string }) {
  const sums = rows.map((r) => ({ ...summarizeArm(PIPELINES, r.arm, r.level ?? 'normal'), label: r.label ?? armLabel(r.arm) })).filter((s) => s.runs)
  return (
    <Panel className="overflow-x-auto p-4">
      {caption && <p className="mb-2 text-xs text-ink-3">{caption}</p>}
      <table className="w-full min-w-[44rem] text-sm">
        <thead>
          <tr className="text-left text-xs text-ink-3">
            <th className="py-1 font-medium">Arm</th>
            <th className="py-1 text-right font-medium">Passed hidden check</th>
            <th className="py-1 text-right font-medium">Cost per run</th>
            <th className="py-1 text-right font-medium">Cost per pass</th>
            <th className="py-1 text-right font-medium">Median time</th>
            <th className="py-1 text-right font-medium">Own tests green</th>
          </tr>
        </thead>
        <tbody className="font-mono text-xs tabular-nums text-ink-2">
          {sums.map((s) => (
            <tr key={s.arm + s.level} className="border-t border-line">
              <td className="py-1.5 font-sans text-ink">{s.label}</td>
              <td className="text-right text-ink">
                {pct(s.passRate)} <span className="text-ink-3">({s.passes}/{s.runs})</span>
              </td>
              <td className="text-right">{cents(s.costPerRun)}</td>
              <td className="text-right">{cents(s.costPerPass)}</td>
              <td className="text-right">{s.medianWallS.toFixed(0)} s</td>
              <td className="text-right">
                {s.green}/{s.runs}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  )
}

/** Passes per task for each arm, so a gap can be traced to the tasks that made it. */
export function TaskGrid({ rows }: { rows: { arm: string; level?: TicketLevel; label?: string }[] }) {
  const grids = rows.map((r) => ({ ...r, grid: byTask(PIPELINES, r.arm, r.level ?? 'normal') })).filter((r) => Object.keys(r.grid).length)
  return (
    <Panel className="overflow-x-auto p-4">
      <h3 className="font-semibold text-ink">Task by task</h3>
      <p className="mt-0.5 text-xs text-ink-3">Passing runs out of recorded runs, per task.</p>
      <table className="mt-2 w-full min-w-[40rem] text-sm">
        <thead>
          <tr className="text-left text-xs text-ink-3">
            <th className="py-1 font-medium">Arm</th>
            {TASKS.map((t) => (
              <th key={t} className="py-1 text-right font-medium">
                {TASK_TITLES[t]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="font-mono text-xs tabular-nums text-ink-2">
          {grids.map((r) => (
            <tr key={r.arm + (r.level ?? '')} className="border-t border-line">
              <td className="py-1.5 font-sans text-ink">{r.label ?? armLabel(r.arm)}</td>
              {TASKS.map((t) => {
                const c = r.grid[t]
                return (
                  <td key={t} className={`text-right ${c && c.passes < c.runs ? 'text-warn' : ''}`}>
                    {c ? `${c.passes}/${c.runs}` : '–'}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  )
}

/** Pick one recorded run and see every stage, what each role wrote, the final diff and the hidden check. */
export function RunInspector({ runs, title = 'Inspect a run' }: { runs: PipelineRun[]; title?: string }) {
  const [i, setI] = useState(0)
  const [tab, setTab] = useState<'diff' | 'spec' | 'review' | 'check'>('diff')
  if (!runs.length) return null
  const r = runs[Math.min(i, runs.length - 1)]
  const tabs = [
    { value: 'diff' as const, label: 'Final diff' },
    ...(r.spec ? [{ value: 'spec' as const, label: 'SPEC.md' }] : []),
    ...(r.review ? [{ value: 'review' as const, label: 'REVIEW.md' }] : []),
    { value: 'check' as const, label: 'Hidden check' },
  ]
  const shown = tabs.some((t) => t.value === tab) ? tab : 'diff'
  const text = shown === 'spec' ? r.spec : shown === 'review' ? r.review : shown === 'check' ? r.checkOutput || '(no output)' : r.diff || '(no change)'
  return (
    <Panel className="p-4">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="font-semibold text-ink">{title}</h3>
        <label className="ml-auto flex items-center gap-2 text-xs text-ink-3">
          Run
          <select className="rounded border border-line bg-surface px-2 py-1 text-sm text-ink" value={i} onChange={(e) => setI(Number(e.target.value))}>
            {runs.map((x, k) => (
              <option key={k} value={k}>
                {TASK_TITLES[x.task] ?? x.task}, {armLabel(x.arm)}, {x.level} ticket, #{x.run}: {x.pass ? 'pass' : 'fail'}
              </option>
            ))}
          </select>
        </label>
      </div>
      <table className="mt-3 w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-ink-3">
            <th className="py-1 font-medium">Stage</th>
            <th className="py-1 font-medium">Model</th>
            <th className="py-1 text-right font-medium">Model calls</th>
            <th className="py-1 text-right font-medium">Time</th>
            <th className="py-1 text-right font-medium">Cost</th>
          </tr>
        </thead>
        <tbody className="font-mono text-xs tabular-nums text-ink-2">
          {r.stages.map((s, k) => (
            <tr key={k} className="border-t border-line">
              <td className="py-1.5 font-sans text-ink">{s.role === 'single' ? 'One agent' : s.role.charAt(0).toUpperCase() + s.role.slice(1)}</td>
              <td>{s.model.replace('anthropic/', '')}</td>
              <td className="text-right">{s.calls}</td>
              <td className="text-right">{(s.wallMs / 1000).toFixed(0)} s</td>
              <td className="text-right">{usd(s.costUsd)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-ink-3">
        Hidden check: <strong className={r.pass ? 'text-ai' : 'text-warn'}>{r.pass ? 'passed' : 'failed'}</strong>. Own tests: {r.ownTests.ok ? `green (${r.ownTests.ran} tests)` : `red (${r.ownTests.ran} ran)`}
        {r.verdict ? `. Reviewer: ${r.verdict.toLowerCase()}` : ''}.
      </p>
      <div className="mt-3">
        <Segmented label="Show" value={shown} onChange={setTab} options={tabs} />
        <Code className="mt-2 max-h-96">{text}</Code>
      </div>
    </Panel>
  )
}
