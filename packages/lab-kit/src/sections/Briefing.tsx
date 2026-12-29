import { useState, type ReactNode } from 'react'
import type { Choice, Benchmark, Layer, Maturity, Track } from '../types'
import { Cite, Panel, Pill, SectionHeader, Segmented } from '../ui'

export const MATURITY_STYLE: Record<Maturity, { label: string; cls: string; hot: boolean }> = {
  frontier: { label: 'Frontier', cls: 'text-ai', hot: true },
  emerging: { label: 'Emerging', cls: 'text-ai', hot: true },
  converging: { label: 'Converging', cls: 'text-ink-3', hot: false },
  standardized: { label: 'Standardized', cls: 'text-ink-3', hot: false },
  commodity: { label: 'Commodity', cls: 'text-ink-3', hot: false },
}

/**
 * The generic "Briefing" section, rendered from a Track object: framing,
 * findings, stack layers, key choices, benchmarks, landscape, timeline, sources.
 * `children` slot in track-specific content after the benchmarks.
 */
export function Briefing({ track, id = 'briefing', children }: { track: Track; id?: string; children?: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-32">
      <SectionHeader kicker="Analysis" title={`Briefing: ${track.title}, ${monthYear(track.asOf)}`}>
        {track.framing}
      </SectionHeader>

      <Findings track={track} />

      <h3 className="mt-10 mb-3 text-lg font-semibold text-ink">The stack, layer by layer</h3>
      <LayerStack layers={track.layers} />

      <h3 className="mt-10 mb-3 text-lg font-semibold text-ink">Key choices</h3>
      <div className="grid gap-6 lg:grid-cols-2">
        {track.choices.map((a) => (
          <ChoiceTable key={a.title} axis={a} />
        ))}
      </div>

      {track.benchmarks.map((b) => (
        <div key={b.title} className="mt-10">
          <h3 className="mb-1 text-lg font-semibold text-ink">{b.title}</h3>
          <p className="mb-3 max-w-3xl text-sm text-ink-2">
            From <Cite href={b.sourceUrl}>{b.source}</Cite>
            {b.vendor && ' (vendor-published: read as directional)'}. {b.note}
          </p>
          <BenchmarkChart bench={b} />
        </div>
      ))}

      {children}

      <h3 className="mt-10 mb-3 text-lg font-semibold text-ink">Landscape</h3>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {track.players.map((p) => (
          <Panel key={p.name} className="p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <Cite href={p.url}>{p.name}</Cite>
              <Pill>{p.category}</Pill>
            </div>
            <div className="text-xs text-ink-3">{p.who}</div>
            <p className="mt-1 text-sm leading-relaxed text-ink-2">{p.note}</p>
          </Panel>
        ))}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h3 className="mb-3 text-lg font-semibold text-ink">Timeline</h3>
          <Timeline entries={track.timeline} />
        </div>
        <div>
          <h3 className="mb-3 text-lg font-semibold text-ink">Sources studied</h3>
          <ul className="space-y-2">
            {track.sources.map((s) => (
              <li key={s.id}>
                <Panel className="p-3">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <Cite href={s.url}>{s.title}</Cite>
                    <Pill>{s.kind}</Pill>
                  </div>
                  <div className="text-xs text-ink-3">{s.who}</div>
                  <p className="mt-1 text-sm leading-relaxed text-ink-2">{s.takeaway}</p>
                </Panel>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/** A track's findings as a ruled list (DESIGN.md: lists before cards; no "01, 02" labels on what is not a sequence). */
export function Findings({ track }: { track: Track }) {
  return (
    <ul className="max-w-6xl divide-y divide-line border-y border-line">
      {track.findings.map((f) => (
        <li key={f.title} className="grid gap-x-8 gap-y-1 py-4 md:grid-cols-[16rem_minmax(0,1fr)]">
          <h3 className="font-semibold leading-snug text-ink">{f.title}</h3>
          <p className="text-[16px] leading-relaxed text-ink-2">{f.body}</p>
        </li>
      ))}
    </ul>
  )
}

export function LayerStack({ layers }: { layers: Layer[] }) {
  return (
    <div className="grid gap-1.5" role="list" aria-label="Stack, top to bottom">
      {layers.map((l) => {
        const m = MATURITY_STYLE[l.maturity]
        return (
          <div
            key={l.name}
            role="listitem"
            className={`grid grid-cols-1 items-center gap-1 rounded-md border px-4 py-2.5 sm:grid-cols-[180px_1fr_auto] sm:gap-4 ${
              m.hot ? 'border-ai/40 bg-ai/8' : 'border-line bg-surface'
            }`}
          >
            <div className="font-semibold text-ink">{l.name}</div>
            <div className="text-sm text-ink-2">{l.eg}</div>
            <div className={`text-xs font-medium ${m.cls}`}>
              {m.label}
              {l.experiment ? ` (${l.experiment})` : ''}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function ChoiceTable({ axis }: { axis: Choice }) {
  return (
    <div>
      <h3 className="mb-3 text-lg font-semibold text-ink">{axis.title}</h3>
      <div className="space-y-2">
        {axis.items.map((r) => (
          <Panel key={r.key} className="p-4">
            <div className="font-semibold text-ink">{r.name}</div>
            <p className="mt-0.5 text-sm text-ink-2">{r.what}</p>
            <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-[90px_1fr]">
              <dt className="text-ink-3">Who</dt>
              <dd className="text-ink-2">{r.who}</dd>
              <dt className="text-ink-3">Strength</dt>
              <dd className="text-ink-2">{r.strengths}</dd>
              <dt className="text-ink-3">Cost</dt>
              <dd className="text-ink-2">{r.costs}</dd>
            </dl>
          </Panel>
        ))}
      </div>
    </div>
  )
}

export function Timeline({ entries }: { entries: { date: string; label: string; tag?: string; color?: string }[] }) {
  return (
    <ol className="relative space-y-3 border-l border-line pl-4">
      {entries.map((t) => (
        <li key={t.date + t.label} className="relative">
          <span
            className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-bg"
            style={{ background: t.color ?? 'var(--accent)' }}
          />
          <div className="font-mono text-xs text-ink-3">
            {t.date}
            {t.tag && <span className="ml-2 font-sans">{t.tag}</span>}
          </div>
          <div className="text-sm text-ink-2">{t.label}</div>
        </li>
      ))}
    </ol>
  )
}

/** Small-multiple horizontal bars per metric, with a table view and hover tooltips. */
export function BenchmarkChart({ bench }: { bench: Benchmark }) {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const fmt = (n: number, unit?: string) => (unit === '%' ? `${n}%` : n.toLocaleString())
  return (
    <Panel className="p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3 text-xs text-ink-2" aria-label="Legend">
          {bench.rows.map((r) => (
            <span key={r.label} className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ background: r.color ?? 'var(--accent)' }} />
              {r.label}
            </span>
          ))}
        </div>
        <Segmented<'chart' | 'table'>
          label={`${bench.title} view`}
          value={view}
          onChange={setView}
          options={[
            { value: 'chart', label: 'Chart' },
            { value: 'table', label: 'Table' },
          ]}
        />
      </div>
      {view === 'chart' ? (
        <div className="grid gap-6" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(240px, 1fr))` }}>
          {bench.metrics.map((m) => (
            <BarSet key={m.key} bench={bench} metric={m} fmt={fmt} />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-ink-3">
                <th className="py-1.5 pr-4 font-medium">Subject</th>
                {bench.metrics.map((m) => (
                  <th key={m.key} className="py-1.5 pr-4 font-medium">{m.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {bench.rows.map((r) => (
                <tr key={r.label} className="border-b border-line/60 last:border-0">
                  <td className="py-1.5 pr-4 text-ink">{r.label}</td>
                  {bench.metrics.map((m) => (
                    <td key={m.key} className="py-1.5 pr-4 font-mono tabular-nums text-ink-2">
                      {r.values[m.key] !== undefined ? fmt(r.values[m.key], m.unit) : '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  )
}

function BarSet({
  bench,
  metric,
  fmt,
}: {
  bench: Benchmark
  metric: Benchmark['metrics'][number]
  fmt: (n: number, unit?: string) => string
}) {
  const [hover, setHover] = useState<string | null>(null)
  const rows = bench.rows.filter((r) => r.values[metric.key] !== undefined)
  const max = metric.unit === '%' ? 100 : Math.max(...rows.map((r) => r.values[metric.key]))
  return (
    <figure>
      <figcaption className="mb-2">
        <div className="text-sm font-semibold text-ink">{metric.label}</div>
        <div className="text-xs text-ink-3">{metric.hint ?? (metric.better === 'higher' ? 'Higher is better' : 'Lower is better')}</div>
      </figcaption>
      <div className="space-y-2">
        {rows.map((r) => {
          const v = r.values[metric.key]
          const dim = hover && hover !== r.label
          return (
            <div
              key={r.label}
              className="relative grid grid-cols-[96px_1fr] items-center gap-2 py-0.5"
              onMouseEnter={() => setHover(r.label)}
              onMouseLeave={() => setHover(null)}
            >
              <span className="truncate text-xs text-ink-2" title={r.label}>{r.label}</span>
              <div className="flex items-center gap-2">
                <div className="h-3 flex-1 rounded-r-[4px] bg-surface-2">
                  <div
                    className="h-3 rounded-r-[4px] transition-opacity"
                    style={{ width: `${(v / max) * 100}%`, background: r.color ?? 'var(--accent)', opacity: dim ? 0.35 : 1 }}
                  />
                </div>
                <span className="w-16 text-right font-mono text-xs tabular-nums text-ink">{fmt(v, metric.unit)}</span>
              </div>
              {hover === r.label && (
                <div className="pointer-events-none absolute -top-8 left-24 z-10 rounded-md border border-line bg-surface px-2 py-1 text-xs whitespace-nowrap text-ink shadow-sm">
                  {r.label}: {fmt(v, metric.unit)} {metric.unit && metric.unit !== '%' ? metric.unit : ''}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </figure>
  )
}

function monthYear(iso: string) {
  const d = new Date(`${iso}T12:00:00`)
  return d.toLocaleString('en-US', { month: 'long', year: 'numeric' })
}
