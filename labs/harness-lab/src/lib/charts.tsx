/**
 * Small SVG charts following the dataviz rules: thin marks, recessive axes, text in ink tokens, a legend for 2+
 * series, hover tooltips, and a table view for every chart.
 */
import { useState, type ReactNode } from 'react'

export function ChartFrame({ title, legend, table, children }: { title: string; legend?: { label: string; color: string }[]; table: ReactNode; children: ReactNode }) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  return (
    <figure className="min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <figcaption className="text-sm font-semibold text-ink">{title}</figcaption>
        <button onClick={() => setView(view === 'chart' ? 'table' : 'chart')} className="text-[13px] text-ink-3 underline underline-offset-2 hover:text-ink">
          {view === 'chart' ? 'Table view' : 'Chart view'}
        </button>
      </div>
      {legend && legend.length > 1 && (
        <ul className="mt-1 flex flex-wrap gap-3 text-[13px] text-ink-2">
          {legend.map((l) => (
            <li key={l.label} className="flex items-center gap-1.5">
              <svg width="10" height="10" aria-hidden>
                <circle cx="5" cy="5" r="4" fill={l.color} />
              </svg>
              {l.label}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2">{view === 'chart' ? children : <div tabIndex={0} className="max-h-72 overflow-auto text-xs">{table}</div>}</div>
    </figure>
  )
}

export function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <table className="w-full border-collapse font-mono tabular-nums">
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h} className="border-b border-line px-1.5 py-1 text-left font-medium text-ink-3">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) => (
              <td key={j} className="border-b border-line/60 px-1.5 py-0.5 text-ink-2">
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/**
 * One row per series; each dot is one run, a tick marks the median. Good for 20–30 runs per harness, where a
 * bar of the mean would hide the spread.
 */
export function DotStrip({
  title,
  series,
  format,
  unit,
}: {
  title: string
  unit: string
  format: (v: number) => string
  series: { label: string; color: string; points: { value: number; note: string }[]; median: number | null }[]
}) {
  const [hover, setHover] = useState<{ x: number; y: number; text: string } | null>(null)
  const W = 1000
  const L = 120
  const R = 24
  const rowH = 30
  const H = rowH * series.length + 34
  const max = Math.max(1e-9, ...series.flatMap((s) => s.points.map((p) => p.value))) * 1.08
  const x = (v: number) => L + (v / max) * (W - L - R)
  const ticks = Array.from({ length: 5 }, (_, i) => (max / 4) * i)
  return (
    <ChartFrame
      title={title}
      legend={series.map((s) => ({ label: s.label, color: s.color }))}
      table={
        <DataTable
          head={['harness', 'runs', `median (${unit})`, 'min', 'max']}
          rows={series.map((s) => {
            const v = s.points.map((p) => p.value)
            return [s.label, v.length, s.median === null ? '–' : format(s.median), v.length ? format(Math.min(...v)) : '–', v.length ? format(Math.max(...v)) : '–']
          })}
        />
      }
    >
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={title} onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={4} y2={H - 22} stroke="var(--line)" />
              <text x={x(t)} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--ink-3)">
                {format(t)}
              </text>
            </g>
          ))}
          {series.map((s, i) => {
            const cy = 18 + i * rowH
            return (
              <g key={s.label}>
                <text x={L - 8} y={cy + 3} textAnchor="end" fontSize="12.5" fill="var(--ink-2)">
                  {s.label}
                </text>
                {s.points.map((p, j) => (
                  <circle
                    key={j}
                    cx={x(p.value)}
                    cy={cy}
                    r={4.5}
                    fill={s.color}
                    fillOpacity={0.55}
                    stroke="var(--surface)"
                    strokeWidth={1.5}
                    onMouseEnter={() => setHover({ x: x(p.value), y: cy, text: `${s.label}, ${format(p.value)}, ${p.note}` })}
                  />
                ))}
                {s.median !== null && <line x1={x(s.median)} x2={x(s.median)} y1={cy - 10} y2={cy + 10} stroke="var(--ink)" strokeWidth={2} />}
              </g>
            )
          })}
        </svg>
        {hover && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md bg-ink px-2 py-1 text-[13px] whitespace-nowrap text-surface"
            style={{ left: `${(hover.x / W) * 100}%`, top: `${(hover.y / H) * 100}%` }}
          >
            {hover.text}
          </div>
        )}
      </div>
      <p className="mt-1 text-[13px] text-ink-3">Each dot is one run; the dark tick is the median.</p>
    </ChartFrame>
  )
}
