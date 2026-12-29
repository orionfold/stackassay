import { accuracy } from '../decision/metrics'
import { itemById } from '../decision/metrics'
import { pct } from '../lib/format'
import type { RunSummary } from '../lib/summary'

/** Per-question accuracy bars, then every miss with the model's answer, gold and stated p. */
export function DecisionList({ summary, questions, total }: { summary: RunSummary; questions: string[]; total: number }) {
  const misses = summary.decisions.filter((d) => !d.correct)
  return (
    <div className="space-y-3 text-sm">
      <div className="text-xs text-ink-3">
        {summary.scored.length}/{total} items answered{summary.invalid ? `, ${summary.invalid} invalid replies (counted as wrong)` : ''}
      </div>
      <ul className="space-y-1.5">
        {questions.map((q) => {
          const ds = summary.decisions.filter((d) => d.question === q)
          const a = accuracy(ds)
          return (
            <li key={q} className="grid grid-cols-[9rem_1fr_3rem] items-center gap-2">
              <span className="truncate font-mono text-xs text-ink-2">{q}</span>
              <span className="h-2 overflow-hidden rounded-full bg-surface-2">
                <span className="block h-full rounded-full bg-ink-2" style={{ width: ds.length ? pct(a) : 0 }} />
              </span>
              <span className="text-right font-mono text-xs tabular-nums text-ink">{ds.length ? pct(a) : '–'}</span>
            </li>
          )
        })}
      </ul>
      {misses.length > 0 && (
        <div>
          <div className="text-xs font-medium text-ink-2">Misses ({misses.length})</div>
          <ul tabIndex={0} className="mt-1 max-h-48 space-y-1 overflow-auto">
            {misses.map((d) => {
              const item = itemById[d.itemId]
              return (
                <li key={d.itemId + d.question} className="rounded bg-surface-2 px-2 py-1 text-xs">
                  <span className="font-mono text-ink-3">{d.itemId}</span> <span className="text-ink-2">{item.action}</span>
                  <div className="font-mono text-[13px] text-ink-2">
                    {d.question}: said <b className="text-warn">{String(d.value)}</b> (p {d.p.toFixed(2)}), label <b>{String(d.gold)}</b>
                    {item.hard && <span className="ml-1 text-ink-3">· edge case</span>}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
