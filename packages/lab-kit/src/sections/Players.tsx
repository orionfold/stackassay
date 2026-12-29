import type { CoverageLevel, PlayerComparison, PlayerLevel } from '../types'
import { COVERAGE_LEVELS, PLAYER_LEVELS } from '../types'
import { Cite } from '../ui'

/** Status is a word in a colour with a small square marker (DESIGN.md); the marker's fill carries the level too. */
const LEVEL_STYLE: Record<PlayerLevel, { text: string; mark: string }> = {
  leads: { text: 'font-semibold text-ai', mark: 'bg-ai' },
  yes: { text: 'text-ink', mark: 'bg-ink-2' },
  partial: { text: 'text-ink-2', mark: 'border border-ink-2' },
  no: { text: 'text-ink-3', mark: 'bg-line' },
  unclear: { text: 'text-ink-3', mark: 'border border-dashed border-ink-3' },
}
const COVERAGE_STYLE: Record<CoverageLevel, { text: string; mark: string }> = {
  measured: { text: 'font-semibold text-ai', mark: 'bg-ai' },
  researched: { text: 'text-you', mark: 'bg-you' },
  none: { text: 'text-warn', mark: 'border border-warn' },
}
const levelLabel = (l: PlayerLevel) => PLAYER_LEVELS.find((x) => x.key === l)!.label
const coverageLabel = (l: CoverageLevel) => COVERAGE_LEVELS.find((x) => x.key === l)!.label

function Status({ label, style }: { label: string; style: { text: string; mark: string } }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-[14px] ${style.text}`}>
      <span className={`size-2 shrink-0 rounded-[1px] ${style.mark}`} aria-hidden />
      {label}
    </span>
  )
}

/**
 * The top five players side by side (columns) on the dimensions that make up the track at today's state of the art
 * (rows), with Stack Assay's own coverage of each dimension in the last column. Then who is not in the top five and
 * why, what the track still misses, and the sources behind the cells.
 */
export function Players({ comparison: c }: { comparison: PlayerComparison }) {
  const covered = c.dimensions.filter((d) => d.coverage.level !== 'none').length
  const measured = c.dimensions.filter((d) => d.coverage.level === 'measured').length
  return (
    <div>
      <p className="max-w-3xl text-[16px] leading-relaxed text-ink-2">
        {c.basis}
        {c.basis.includes(c.asOf) ? '' : ` As of ${c.asOf}.`} This track measured {measured} of the {c.dimensions.length} dimensions and covers{' '}
        {covered}.
      </p>
      {c.disclosure && (
        <p className="mt-3 max-w-3xl rounded-md border border-line bg-surface px-4 py-3 text-[15px] leading-relaxed text-ink">
          <span className="font-semibold">Disclosure. </span>
          {c.disclosure}
        </p>
      )}

      {/* The table scrolls inside its own box on narrow screens, so the page never scrolls sideways. */}
      <div className="mt-4 overflow-x-auto rounded-md border border-line bg-surface" tabIndex={0} role="region" aria-label="Top five players by dimension">
        <table className="w-full min-w-[1080px] border-collapse text-left text-[14px]">
          <thead>
            <tr className="border-b border-line align-bottom">
              <th scope="col" className="w-[210px] p-3 text-[13px] font-medium text-ink-3">
                Dimension
              </th>
              {c.top.map((p) => (
                <th key={p.name} scope="col" className="p-3 font-normal">
                  <Cite href={p.url}>
                    <span className="font-semibold">{p.name}</span>
                  </Cite>
                  <div className="text-[13px] text-ink-3">{p.who}</div>
                </th>
              ))}
              <th scope="col" className="w-[190px] bg-highlight p-3 font-semibold text-ink">
                Stack Assay coverage
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line align-top">
              <th scope="row" className="p-3 text-[13px] font-medium text-ink-3">
                Why top five
              </th>
              {c.top.map((p) => (
                <td key={p.name} className="p-3 text-[13.5px] leading-snug text-ink-2">
                  {p.why}
                </td>
              ))}
              <td className="bg-highlight p-3 text-[13.5px] leading-snug text-ink-2">
                What this track measured in its lab, only read about, or does not cover yet.
              </td>
            </tr>
            {c.dimensions.map((d) => (
              <tr key={d.key} className="border-b border-line/70 align-top last:border-0">
                <th scope="row" className="p-3 font-normal">
                  <div className="font-semibold text-ink">{d.name}</div>
                  <div className="mt-0.5 text-[13px] leading-snug text-ink-3">{d.sota}</div>
                </th>
                {c.top.map((p) => {
                  const cell = p.cells[d.key]
                  return (
                    <td key={p.name} className="p-3">
                      <Status label={levelLabel(cell.level)} style={LEVEL_STYLE[cell.level]} />
                      <div className="mt-0.5 leading-snug text-ink-2">{cell.note}</div>
                    </td>
                  )
                })}
                <td className="bg-highlight p-3">
                  <Status label={coverageLabel(d.coverage.level)} style={COVERAGE_STYLE[d.coverage.level]} />
                  <div className="mt-0.5 leading-snug text-ink-2">{d.coverage.note}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <div>
          <h3 className="mb-2 text-lg font-semibold text-ink">Not in the top five</h3>
          <ul className="divide-y divide-line border-y border-line text-[15px]">
            {c.others.map((o) => (
              <li key={o.name} className="grid gap-x-4 py-2 sm:grid-cols-[10rem_minmax(0,1fr)]">
                <span className="font-medium text-ink">{o.name}</span>
                <span className="text-ink-2">{o.reason}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-2 text-lg font-semibold text-ink">What this track still misses</h3>
          <ul className="list-disc space-y-1.5 pl-5 text-[15px] text-ink-2">
            {c.gaps.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
          <h3 className="mt-6 mb-2 text-[16px] font-semibold text-ink">Sources for the table</h3>
          {/* Line height and gaps keep each link a 24 px target with room around it (WCAG 2.2 target size). */}
          <ul className="space-y-2 text-[15px] leading-6">
            {c.sources.map((s) => (
              <li key={s.url}>
                <Cite href={s.url}>{s.title}</Cite>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
