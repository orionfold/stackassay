import { Panel, Segmented } from '@stackassay/lab-kit'
import { useState } from 'react'
import { grid, leaderboards, USERS } from './lib/analysis'
import { pct } from './lib/format'
import { RECORDING } from './traces'
import type { CellTrace } from './traces/types'

export const RECORD = 'pnpm --filter sim-lab record:grid'

export const label = (key: string) => RECORDING.models[key]?.label ?? key
export const shortLabel = (key: string) => label(key).replace(' (τ²-bench default user)', '')

export function NotRecorded({ command = RECORD }: { command?: string }) {
  return (
    <Panel className="p-4 text-sm text-ink-3">
      Not recorded yet. Run <code>{command}</code> (Docker running, OpenRouter key in the root <code>.env</code>).
    </Panel>
  )
}

/** Pass rate per agent (rows) and simulator (columns); the best agent under each simulator in bold. */
export function GridTable() {
  const g = grid(RECORDING)
  const boards = leaderboards(RECORDING)
  const agents = [...new Set(g.map((e) => e.agent))]
  const users = USERS.filter((u) => g.some((e) => e.user === u))
  return (
    <Panel className="overflow-x-auto p-4">
      <h3 className="font-semibold text-ink">Pass rate by agent and simulated user</h3>
      <p className="mt-0.5 text-xs text-ink-3">
        τ²-bench reward on the 40 retail test tasks, one trial, temperature 0 (the Claude Code plan has no temperature setting). Hover a cell for its 95% interval. Bold: the top agent under that simulator.
      </p>
      <table className="mt-2 w-full min-w-[40rem] text-sm">
        <thead>
          <tr className="text-left text-xs text-ink-3">
            <th className="py-1 font-medium">Agent</th>
            {users.map((u) => (
              <th key={u} className="py-1 text-right font-medium">
                User: {shortLabel(u)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="font-mono text-xs tabular-nums text-ink-2">
          {agents.map((a) => (
            <tr key={a} className="border-t border-line">
              <td className="py-1.5 font-sans text-ink">{shortLabel(a)}</td>
              {users.map((u) => {
                const e = g.find((x) => x.agent === a && x.user === u)
                const top = boards.find((b) => b.user === u)?.top.includes(a)
                return (
                  <td key={u} className={`text-right ${top ? 'font-bold text-ink' : ''}`} title={e ? `${e.k}/${e.n}, 95% interval ${pct(e.lo)}–${pct(e.hi)}` : 'not recorded'}>
                    {e ? `${pct(e.rate)}` : '–'}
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

/** Full conversations from the recording: the first pass and first failure of each cell. */
export function ConversationViewer({ cells }: { cells: CellTrace[] }) {
  const withSamples = cells.filter((c) => c.samples.length)
  const [id, setId] = useState(withSamples[0]?.id ?? '')
  const [which, setWhich] = useState<'pass' | 'fail'>('fail')
  const c = withSamples.find((x) => x.id === id) ?? withSamples[0]
  if (!c) return null
  const s = c.samples.find((x) => x.pass === (which === 'pass')) ?? c.samples[0]
  return (
    <Panel className="p-4">
      <h3 className="font-semibold text-ink">Raw conversations</h3>
      <p className="mt-0.5 text-xs text-ink-3">τ²-bench’s own messages, clipped. Agent tool calls are shown inline; tool results as indented lines.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label className="text-sm text-ink-2">
          Cell{' '}
          <select className="rounded border border-line bg-surface px-2 py-1 text-sm" value={c.id} onChange={(e) => setId(e.target.value)}>
            {withSamples.map((x) => (
              <option key={x.id} value={x.id}>
                {x.agentKind === 'llm_agent_gt' ? 'Ground-truth ' : ''}
                {shortLabel(x.agent)} with {shortLabel(x.user)}
                {x.persona === 'minimal' ? ', terse' : ''}
              </option>
            ))}
          </select>
        </label>
        <Segmented label="Which conversation" value={which} onChange={setWhich} options={[{ value: 'fail', label: 'A failure' }, { value: 'pass', label: 'A pass' }]} />
      </div>
      <p className="mt-3 text-xs text-ink-3">
        Task {s.task}, {s.pass ? 'passed' : 'failed'}, ended by {s.end.replace('_', ' ')}.
      </p>
      <ol tabIndex={0} aria-label={`Conversation for task ${s.task}`} className="mt-2 max-h-[28rem] space-y-1.5 overflow-y-auto text-sm">
        {s.lines.map((l, i) => (
          <li key={i} className={l.role === 'tool' ? 'ml-6 font-mono text-xs text-ink-3' : ''}>
            {l.role !== 'tool' && <span className={`mr-2 text-xs font-medium ${l.role === 'user' ? 'text-you' : 'text-ai'}`}>{l.role === 'user' ? 'Simulated user' : 'Agent'}</span>}
            <span className="whitespace-pre-wrap text-ink-2">{l.text}</span>
          </li>
        ))}
      </ol>
    </Panel>
  )
}
