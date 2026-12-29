/**
 * Small SVG charts. Thin marks, recessive axes, text in ink tokens, a legend for 2+ series, hover tooltips.
 * Each chart has a table view toggle via <ChartFrame>.
 */
import { useState, type ReactNode } from 'react'
import type { CalibrationBin, CascadePoint } from '../decision/metrics'
import { ms, pct } from './format'

function ChartFrame({ title, legend, table, children }: { title: string; legend?: { label: string; color: string; dash?: boolean }[]; table: ReactNode; children: ReactNode }) {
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
              <svg width="16" height="8" aria-hidden>
                <line x1="0" y1="4" x2="16" y2="4" stroke={l.color} strokeWidth="2" strokeDasharray={l.dash ? '3 2' : undefined} />
              </svg>
              {l.label}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2">{view === 'chart' ? children : <div className="max-h-64 overflow-auto text-xs">{table}</div>}</div>
    </figure>
  )
}

function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <table className="w-full border-collapse font-mono tabular-nums">
      <thead>
        <tr>{head.map((h) => <th key={h} className="border-b border-line px-1.5 py-1 text-left font-medium text-ink-3">{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>{r.map((c, j) => <td key={j} className="border-b border-line/60 px-1.5 py-0.5 text-ink-2">{c}</td>)}</tr>
        ))}
      </tbody>
    </table>
  )
}

const W = 520
const AXIS = 'var(--ink-3)'
const GRID = 'var(--line)'

/** One row of dots per series: each dot is one call's model API time. A tick marks the median. */
export function LatencyDots({ series, title, width = 1100 }: { title: string; width?: number; series: { label: string; color: string; values: number[]; median: number | null }[] }) {
  const W = width
  const [hover, setHover] = useState<{ x: number; y: number; text: string } | null>(null)
  const max = Math.max(1000, ...series.flatMap((s) => s.values)) * 1.05
  const H = 34 * series.length + 34
  const L = 92
  const x = (v: number) => L + (v / max) * (W - L - 40)
  const ticks = Array.from({ length: 6 }, (_, i) => Math.round(((max / 5) * i) / 100) * 100)
  return (
    <ChartFrame
      title={title}
      legend={series.map((s) => ({ label: s.label, color: s.color }))}
      table={<Table head={['series', 'n', 'median', 'min', 'max']} rows={series.map((s) => [s.label, s.values.length, ms(s.median), ms(Math.min(...s.values)), ms(Math.max(...s.values))])} />}
    >
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={title} onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={6} y2={H - 22} stroke={GRID} />
              <text x={x(t)} y={H - 8} textAnchor="middle" fontSize="12" fill={AXIS}>{ms(t)}</text>
            </g>
          ))}
          {series.map((s, i) => {
            const cy = 24 + i * 34
            return (
              <g key={s.label}>
                <text x={0} y={cy + 4} fontSize="12.5" fill="var(--ink-2)">{s.label}</text>
                {s.values.map((v, j) => (
                  <circle key={j} cx={x(v)} cy={cy + ((j % 5) - 2) * 2.5} r={4} fill={s.color} fillOpacity={0.55} stroke="var(--surface)" strokeWidth={1}
                    onMouseEnter={() => setHover({ x: x(v), y: cy, text: `${s.label}: ${ms(v)}` })} />
                ))}
                {s.median !== null && (
                  <g>
                    <line x1={x(s.median)} x2={x(s.median)} y1={cy - 12} y2={cy + 12} stroke="var(--ink)" strokeWidth={2} />
                    <text x={x(s.median)} y={cy - 15} textAnchor="middle" fontSize="12" fill="var(--ink)">p50 {ms(s.median)}</text>
                  </g>
                )}
              </g>
            )
          })}
        </svg>
        {hover && <Tip x={hover.x / W} y={hover.y / H}>{hover.text}</Tip>}
      </div>
    </ChartFrame>
  )
}

function Tip({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md border border-line bg-surface px-2 py-1 font-mono text-[13px] text-ink shadow-sm"
      style={{ left: `${x * 100}%`, top: `calc(${y * 100}% - 8px)` }}>
      {children}
    </div>
  )
}

/** Share kept by the fast model and error rate, across thresholds. Both are percentages: one axis. */
export function CascadeChart({ points, current, colors }: { points: CascadePoint[]; current: number; colors: { share: string; error: string } }) {
  const [hi, setHi] = useState<number | null>(null)
  const H = 220
  const L = 40, R = 12, T = 10, B = 30
  const t0 = points[0]?.threshold ?? 0.5
  const t1 = points[points.length - 1]?.threshold ?? 1
  const x = (t: number) => L + ((t - t0) / (t1 - t0 || 1)) * (W - L - R)
  const y = (v: number) => T + (1 - v) * (H - T - B)
  const path = (k: 'fastShare' | 'errorRate') => points.map((p, i) => `${i ? 'L' : 'M'}${x(p.threshold).toFixed(1)},${y(p[k]).toFixed(1)}`).join('')
  const p = hi !== null ? points[hi] : null
  return (
    <ChartFrame
      title="Cascade: what the threshold buys"
      legend={[{ label: 'Decisions kept by the fast model', color: colors.share }, { label: 'Error rate after the cascade', color: colors.error, dash: true }]}
      table={<Table head={['threshold', 'kept by fast', 'error rate', 'mean API time / item']} rows={points.map((q) => [q.threshold.toFixed(2), pct(q.fastShare), pct(q.errorRate, 1), ms(q.meanApiMs)])} />}
    >
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Cascade chart"
          onMouseMove={(e) => {
            const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
            const tx = t0 + (((e.clientX - r.left) / r.width) * W - L) / (W - L - R) * (t1 - t0)
            let best = 0
            points.forEach((q, i) => { if (Math.abs(q.threshold - tx) < Math.abs(points[best].threshold - tx)) best = i })
            setHi(best)
          }}
          onMouseLeave={() => setHi(null)}>
          {[0, 0.25, 0.5, 0.75, 1].map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={GRID} />
              <text x={L - 6} y={y(v) + 3} textAnchor="end" fontSize="12" fill={AXIS}>{pct(v)}</text>
            </g>
          ))}
          {points.filter((_, i) => i % 2 === 0).map((q) => (
            <text key={q.threshold} x={x(q.threshold)} y={H - 12} textAnchor="middle" fontSize="12" fill={AXIS}>{q.threshold.toFixed(2)}</text>
          ))}
          <text x={W - R} y={H - 1} textAnchor="end" fontSize="12" fill={AXIS}>confidence threshold →</text>
          <line x1={x(current)} x2={x(current)} y1={T} y2={H - B} stroke="var(--ink-2)" strokeDasharray="2 3" />
          <path d={path('fastShare')} fill="none" stroke={colors.share} strokeWidth={2} />
          <path d={path('errorRate')} fill="none" stroke={colors.error} strokeWidth={2} strokeDasharray="5 3" />
          {p && (
            <g>
              <line x1={x(p.threshold)} x2={x(p.threshold)} y1={T} y2={H - B} stroke="var(--ink-3)" />
              <circle cx={x(p.threshold)} cy={y(p.fastShare)} r={4} fill={colors.share} stroke="var(--surface)" strokeWidth={2} />
              <circle cx={x(p.threshold)} cy={y(p.errorRate)} r={4} fill={colors.error} stroke="var(--surface)" strokeWidth={2} />
            </g>
          )}
        </svg>
        {p && (
          <Tip x={x(p.threshold) / W} y={0.12}>
            ≥ {p.threshold.toFixed(2)}: kept {pct(p.fastShare)}, error {pct(p.errorRate, 1)}, {ms(p.meanApiMs)}/item
          </Tip>
        )}
      </div>
    </ChartFrame>
  )
}

/** Reliability diagram: accuracy per stated-confidence bin against the diagonal of perfect calibration. */
export function ReliabilityChart({ series }: { series: { label: string; color: string; bins: CalibrationBin[] }[] }) {
  const [hover, setHover] = useState<{ x: number; y: number; text: string } | null>(null)
  const H = 220
  const L = 40, R = 12, T = 10, B = 30
  const x = (v: number) => L + v * (W - L - R)
  const y = (v: number) => T + (1 - v) * (H - T - B)
  return (
    <ChartFrame
      title="Stated confidence vs actual accuracy"
      legend={[...series.map((s) => ({ label: s.label, color: s.color })), { label: 'Perfect calibration', color: 'var(--ink-3)', dash: true }]}
      table={<Table head={['series', 'bin', 'n', 'mean p', 'accuracy']} rows={series.flatMap((s) => s.bins.filter((b) => b.n).map((b) => [s.label, `${b.lo.toFixed(2)}–${b.hi.toFixed(2)}`, b.n, b.meanP.toFixed(2), pct(b.accuracy)]))} />}
    >
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Reliability diagram" onMouseLeave={() => setHover(null)}>
          {[0, 0.25, 0.5, 0.75, 1].map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={GRID} />
              <text x={L - 6} y={y(v) + 3} textAnchor="end" fontSize="12" fill={AXIS}>{pct(v)}</text>
              <text x={x(v)} y={H - 12} textAnchor="middle" fontSize="12" fill={AXIS}>{v.toFixed(2)}</text>
            </g>
          ))}
          <text x={W - R} y={H - 1} textAnchor="end" fontSize="12" fill={AXIS}>stated p →</text>
          <line x1={x(0)} y1={y(0)} x2={x(1)} y2={y(1)} stroke="var(--ink-3)" strokeDasharray="3 3" />
          {series.map((s) =>
            s.bins.filter((b) => b.n).map((b) => (
              <circle key={`${s.label}${b.lo}`} cx={x(b.meanP)} cy={y(b.accuracy)} r={Math.max(4, Math.min(11, 3 + Math.sqrt(b.n) * 1.2))} fill={s.color} fillOpacity={0.7} stroke="var(--surface)" strokeWidth={2}
                onMouseEnter={() => setHover({ x: x(b.meanP), y: y(b.accuracy), text: `${s.label}: said ${b.meanP.toFixed(2)}, right ${pct(b.accuracy)} (n=${b.n})` })} />
            )),
          )}
        </svg>
        {hover && <Tip x={hover.x / W} y={hover.y / H}>{hover.text}</Tip>}
      </div>
    </ChartFrame>
  )
}
