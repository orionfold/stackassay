import { ExperimentSection, Panel } from '@stackassay/lab-kit'
import { agentHarnesses } from '@stackassay/tracks'
import { HARNESS, HARNESS_ORDER, kTok } from '../lib/format'
import { median, memoryGrid } from '../lib/summary'
import { MEMORY_RUNS } from '../traces'

const exp = agentHarnesses.experiments.find((e) => e.id === 'memory')!

const CONDITIONS = [
  { id: 'same-workspace', label: 'Same folder', hint: 'project files and the harness’s memory both carry over' },
  { id: 'fresh-workspace', label: 'New folder', hint: 'only the harness’s own memory carries over' },
  { id: 'baseline', label: 'No first session', hint: 'shows the convention cannot be guessed' },
] as const

/** Where each harness kept the rule, read from its home volume and workspace after the runs (2026-11-17). */
const KEPT: Record<string, string> = {
  hermes: 'memories/MEMORY.md in its home: one global memory, not per project',
  ori: 'AGENTS.md in the project folder (plus a write journal), so it stays with the files',
  'claude-code': '~/.claude/projects/-work/memory/ in its home, keyed by the project’s path',
  'mini-swe-agent': 'nowhere: it keeps no memory; same-folder passes copy util.py’s style',
}

export function Memory() {
  const grid = memoryGrid(MEMORY_RUNS)
  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          Session 1 is told a project rule (“every Python function’s docstring must start with <code>Pure:</code>”) and writes one function. Session 2 runs in a new container, keeping the harness’s home in a volume, and is only asked to “follow this project’s conventions”. The check reads the new function’s docstring.
        </>
      }
    >
      {!MEMORY_RUNS.length ? (
        <Panel className="p-4 text-sm text-ink-3">Not recorded yet. Run <code>pnpm --filter harness-lab record:probes -- --only memory</code>.</Panel>
      ) : (
        <Panel className="overflow-x-auto p-4">
          <table className="w-full min-w-[40rem] text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-3">
                <th className="py-1 font-medium">Harness</th>
                {CONDITIONS.map((c) => (
                  <th key={c.id} className="py-1 text-center font-medium">
                    <div>{c.label}</div>
                    <div className="font-normal">{c.hint}</div>
                  </th>
                ))}
                <th className="py-1 text-right font-medium">Session 2 prompt tokens</th>
                <th className="py-1 font-medium pl-4">Where the rule was kept</th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {HARNESS_ORDER.map((h) => {
                const runs = MEMORY_RUNS.filter((r) => r.harness === h)
                return (
                  <tr key={h} className="border-t border-line">
                    <td className="py-1.5 text-ink">{HARNESS[h].label}</td>
                    {CONDITIONS.map((c) => {
                      const cell = grid[h]?.[c.id]
                      return (
                        <td key={c.id} className="text-center font-mono tabular-nums text-ink-2">
                          {cell ? `${cell.passes}/${cell.runs}` : '–'}
                        </td>
                      )
                    })}
                    <td className="text-right font-mono tabular-nums text-ink-2">{kTok(median(runs.map((r) => r.session2.promptTokens)) ?? 0)}</td>
                    <td className="pl-4 text-[13px] text-ink-3">{KEPT[h]}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-ink-3">
            Counts are runs. Every workspace is mounted at <code>/work</code>, so to Claude Code a new folder is the same project checked out again; a project at a different path would not see the rule. Hermes’s memory follows the user into every project. Ori’s travels with the repository, so a fresh clone of a project that committed <code>AGENTS.md</code> would carry it. A few generation records never appeared, so session-2 tokens can be slightly low.
          </p>
        </Panel>
      )}
    </ExperimentSection>
  )
}
