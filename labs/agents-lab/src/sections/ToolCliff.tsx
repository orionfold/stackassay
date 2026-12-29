import { Cite, ExperimentSection, Panel } from '@stackassay/lab-kit'
import { agentsAndBots } from '@stackassay/tracks'
import { C, kTok, ms, pct, usd } from '../lib/format'
import { toolCell, type ToolCell } from '../lib/summary'
import { SIZES } from '../tools/toolsets'
import { REQUESTS } from '../tools/requests'
import { TOOLS } from '../traces'

const exp = agentsAndBots.experiments.find((e) => e.id === 'tool-cliff')!
const MODE = { all: { label: 'All tools in the request', color: C.gray }, search: { label: 'Tool search (5 loaded on demand)', color: C.blue } } as const

/** Small multiples: one panel per metric, one line per mode, sizes on a shared x axis. */
function Lines({ title, cells, value, format, max, min = 0, axisNote }: { title: string; cells: ToolCell[]; value: (c: ToolCell) => number; format: (v: number) => string; max: number; min?: number; axisNote?: string }) {
  const W = 300, H = 120, P = 30
  const x = (i: number) => P + (i * (W - P * 2)) / (SIZES.length - 1)
  const y = (v: number) => H - 20 - ((v - min) / (max - min || 1)) * (H - 36)
  // End labels: nudge apart when the two lines finish close together.
  const ends = (['all', 'search'] as const).map((m) => {
    const c = cells.find((k) => k.mode === m && k.size === SIZES[SIZES.length - 1])
    return c && c.runs ? y(value(c)) : null
  })
  const close = ends[0] !== null && ends[1] !== null && Math.abs(ends[0] - ends[1]) < 12
  const nudge = (m: 'all' | 'search') => (close ? ((m === 'all') === (ends[0]! <= ends[1]!) ? -6 : 6) : 0)
  return (
    <div>
      <div className="text-xs font-medium text-ink-2">
        {title}
        {axisNote && <span className="ml-1 font-normal text-ink-3">({axisNote})</span>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 w-full" role="img" aria-label={title}>
        <line x1={P} x2={W - P} y1={H - 20} y2={H - 20} stroke="var(--line)" />
        {SIZES.map((s, i) => (
          <text key={s} x={x(i)} y={H - 6} textAnchor="middle" fontSize="12" fill="var(--ink-3)">
            {s} tools
          </text>
        ))}
        {(['all', 'search'] as const).map((m) => {
          const pts = SIZES.map((s, i) => {
            const c = cells.find((k) => k.mode === m && k.size === s)
            return c && c.runs ? { x: x(i), y: y(value(c)), v: value(c) } : null
          }).filter((p): p is { x: number; y: number; v: number } => p !== null)
          return (
            <g key={m}>
              <polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={MODE[m].color} strokeWidth="2" />
              {pts.map((p, i) => (
                <g key={i}>
                  <circle cx={p.x} cy={p.y} r="4" fill={MODE[m].color} stroke="var(--surface)" strokeWidth="2">
                    <title>{`${MODE[m].label}, ${SIZES[i]} tools: ${format(p.v)}`}</title>
                  </circle>
                </g>
              ))}
              {pts.length > 0 && (
                <text x={pts[pts.length - 1].x + 6} y={pts[pts.length - 1].y + 3 + nudge(m)} fontSize="12" fill="var(--ink-2)">
                  {format(pts[pts.length - 1].v)}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function ToolCliff() {
  const runs = TOOLS.runs
  const cells = (['all', 'search'] as const).flatMap((m) => SIZES.map((s) => toolCell(runs, m, s)))
  const maxTok = Math.max(1, ...cells.map((c) => c.meanInputTokens))
  const maxMs = Math.max(1, ...cells.map((c) => c.medianMs ?? 0))
  const misses = runs.filter((r) => !r.correct && !r.error)
  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          Claim under test (Anthropic, vendor): tool choice degrades past roughly 30–50 tool definitions; tool search with deferred loading avoids it. {REQUESTS.length} hand-labelled requests, each with one right tool, against a catalog of 120 personal-assistant tools. Every request always sees its 9 same-domain neighbours (send a text vs a chat message vs an email), so growing the catalog only adds distractors from other domains. Haiku 5.5 with native tool calling through OpenRouter. In search mode the model first calls <code>find_tools</code>; a local search (<Cite href="https://github.com/lucaong/minisearch">MiniSearch</Cite>) returns the 5 best matches from the same set.
        </>
      }
    >
      {!runs.length ? (
        <Panel className="p-4 text-sm text-ink-3">Not recorded yet. Run <code>pnpm --filter agents-lab record:tools</code>.</Panel>
      ) : (
        <>
          <Panel className="p-4">
            <div className="flex flex-wrap gap-3 text-xs text-ink-2" aria-label="Legend">
              {(['all', 'search'] as const).map((m) => (
                <span key={m} className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm" style={{ background: MODE[m].color }} />
                  {MODE[m].label}
                </span>
              ))}
            </div>
            <div className="mt-3 grid gap-4 md:grid-cols-3">
              <Lines title="Right tool chosen" axisNote="axis 80–100%" cells={cells} value={(c) => c.accuracy} format={(v) => pct(v, 1)} min={0.8} max={1} />
              <Lines title="Input tokens per request" cells={cells} value={(c) => c.meanInputTokens} format={kTok} max={maxTok} />
              <Lines title="Model time per request (median)" cells={cells} value={(c) => c.medianMs ?? 0} format={ms} max={maxMs} />
            </div>
          </Panel>
          <Panel className="mt-4 overflow-x-auto p-4">
            <table className="w-full min-w-[44rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Mode</th>
                  <th className="py-1 text-right font-medium">Tools</th>
                  <th className="py-1 text-right font-medium">Runs</th>
                  <th className="py-1 text-right font-medium">Right tool</th>
                  <th className="py-1 text-right font-medium">Required args</th>
                  <th className="py-1 text-right font-medium">Found by search</th>
                  <th className="py-1 text-right font-medium">Input tokens</th>
                  <th className="py-1 text-right font-medium">Time p50</th>
                  <th className="py-1 text-right font-medium">Spend</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs tabular-nums text-ink-2">
                {cells.map((c) => (
                  <tr key={`${c.mode}${c.size}`} className="border-t border-line">
                    <td className="py-1 font-sans text-ink">{MODE[c.mode].label}</td>
                    <td className="text-right">{c.size}</td>
                    <td className="text-right">{c.runs}</td>
                    <td className="text-right text-ink">{pct(c.accuracy, 1)}</td>
                    <td className="text-right">{pct(c.argsOk, 1)}</td>
                    <td className="text-right">{c.retrieval === null ? '–' : pct(c.retrieval, 1)}</td>
                    <td className="text-right">{kTok(c.meanInputTokens)}</td>
                    <td className="text-right">{ms(c.medianMs)}</td>
                    <td className="text-right">{usd(c.costUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          {misses.length > 0 && (
            <Panel className="mt-4 p-4">
              <h3 className="font-semibold text-ink">Every wrong choice ({misses.length})</h3>
              <ul tabIndex={0} className="mt-2 max-h-72 space-y-1 overflow-auto font-mono text-[13px] text-ink-2">
                {misses.map((r, i) => (
                  <li key={i}>
                    {r.request}, {r.size} tools, {r.mode}: wanted <b className="text-ink">{r.target}</b>, chose <b className="text-warn">{r.chosen ?? 'nothing'}</b>
                    {r.mode === 'search' && `, searched “${r.searchQuery}”${r.retrieved ? '' : ' (not found by search)'}`}
                    <span className="font-sans text-ink-3"> — “{REQUESTS.find((q) => q.id === r.request)?.text}”</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </>
      )}
    </ExperimentSection>
  )
}
