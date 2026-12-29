import { BRIDGE, bridgeStandingWord, type BridgeRowLite, type BridgeStep } from '@stackassay/tracks'
import { useState, type ReactNode } from 'react'

/**
 * The heatmap of What AI can do, row by row: one component, three uses. On the page it draws every row against the
 * five claims; on a brief it draws the same grid with the brief's rows at full strength; and `DemandHeatmap` draws
 * fields against rows, shaded by how many briefs in a field need the row.
 *
 * The shade of a cell is how well it is sourced, in four steps on one blue ramp from the mark (no source yet, placed by us, one
 * publisher, two or more). It never says how capable a model is. Each cell is a button that carries its words to
 * the line under the grid on hover, focus and tap, and the table under the heatmap holds the same data, so nothing
 * is told by colour alone. An empty cell stays empty.
 */

/**
 * One blue ramp, light to dark, drawn from the mark's top plate (`BRAND_PLATES[0]`, which is the darkest step): the
 * same hue at three evenly falling lightnesses. Step 0 is the bare surface with a hairline.
 */
export const STEP_FILL: Record<BridgeStep, string> = { 0: '#ffffff', 1: '#bfdafc', 2: '#619be0', 3: '#0b63b6' }
/** A cell's fill on the ramp, for any swatch that stands for a cell. */
export const heatCellStyle = (step: BridgeStep) => ({ background: STEP_FILL[step], boxShadow: step === 0 ? 'inset 0 0 0 1px var(--color-line)' : undefined })
const CELL = 'block h-7 w-full rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

/** The legend: the four steps with their words. Always shown with a grid. */
export function HeatLegend({ words, label = 'How well a cell is sourced' }: { words?: [string, string, string, string]; label?: string }) {
  const w = words ?? ['No source yet', 'Placed by us', 'One publisher', 'Two or more publishers']
  return (
    <ul aria-label={label} className="flex flex-wrap gap-x-5 gap-y-1.5 text-[14px] text-ink-2">
      {([0, 1, 2, 3] as BridgeStep[]).map((s) => (
        <li key={s} className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="inline-block size-3.5 rounded-[2px]" style={heatCellStyle(s)} />
          {w[s]}
        </li>
      ))}
    </ul>
  )
}

export interface PickedCell { row: string; claim: number }

/**
 * Rows by the five claims. `lit` marks a brief's rows: they keep full strength and the rest recede. `context` says the
 * lit rows are reached through the brief's parts, not matched by its task: they are drawn lighter and labelled so.
 */
export function BridgeHeatmap({ rows, lit, context, picked, onPick, rowHref, detail, compact }: {
  rows: BridgeRowLite[]
  lit?: string[]
  context?: boolean
  picked?: PickedCell | null
  onPick?: (c: PickedCell | null) => void
  /** Where a row's name links to; none draws plain text. */
  rowHref?: (id: string) => string
  /** What to say of a cell beyond its standing (the page passes the citations). */
  detail?: (row: BridgeRowLite, claim: number) => ReactNode
  compact?: boolean
}) {
  const [hover, setHover] = useState<PickedCell | null>(null)
  const at = hover ?? picked ?? null
  const atRow = at ? rows.find((r) => r.id === at.row) : undefined
  const strength = (id: string) => (!lit ? '' : lit.includes(id) ? (context ? 'opacity-60' : '') : 'opacity-25')
  // On a phone the names take less room, so the five claim names fit over their columns.
  const cols = compact ? 'grid-cols-[minmax(6.25rem,7.25rem)_repeat(5,minmax(1.75rem,1fr))] sm:grid-cols-[minmax(7.5rem,11rem)_repeat(5,minmax(1.75rem,1fr))]' : 'grid-cols-[minmax(6.25rem,7.25rem)_repeat(5,minmax(2.25rem,1fr))] sm:grid-cols-[minmax(8.5rem,15rem)_repeat(5,minmax(2.25rem,1fr))]'
  return (
    <div>
      <div role="table" aria-label="Capabilities by claim, shaded by how well each is sourced" className={`grid max-w-[46rem] ${cols} items-center gap-x-0.5 gap-y-0.5`} onMouseLeave={() => setHover(null)}>
        <div role="row" className="contents">
          <span role="columnheader" className="sr-only">Capability</span>
          <span aria-hidden="true" />
          {BRIDGE.claims.map((c) => (
            <span key={c.id} role="columnheader" title={c.says} className="pb-1 text-center text-[10.5px] font-medium text-ink-2 sm:text-[13px]">{c.name}</span>
          ))}
        </div>
        {rows.map((r) => (
          <div key={r.id} role="row" className="contents">
            <span role="rowheader" className={`pr-2 text-[13.5px] leading-tight sm:pr-3 sm:text-[14.5px] ${!lit ? 'text-ink-2' : lit.includes(r.id) ? 'font-semibold text-ink' : 'text-ink-3'}`}>
              {rowHref ? <a href={rowHref(r.id)} className="underline decoration-line underline-offset-4 hover:decoration-ink">{r.name}</a> : r.name}
            </span>
            {r.cells.map((c, k) => {
              const here = { row: r.id, claim: k }
              const on = picked?.row === r.id && picked.claim === k
              return (
                <span key={k} role="cell" className={strength(r.id)}>
                  <button
                    type="button"
                    aria-pressed={onPick ? on : undefined}
                    aria-label={`${r.name}, ${BRIDGE.claims[k].name}: ${bridgeStandingWord(c.standing)}${c.cites ? `, ${c.cites} ${c.cites === 1 ? 'citation' : 'citations'}` : ''}`}
                    className={`${CELL} ${on ? 'outline-2 outline-offset-2 outline-accent' : ''}`}
                    style={heatCellStyle(c.step)}
                    onMouseEnter={() => setHover(here)}
                    onFocus={() => setHover(here)}
                    onBlur={() => setHover(null)}
                    onClick={() => onPick?.(on ? null : here)}
                  />
                </span>
              )
            })}
          </div>
        ))}
      </div>
      <p aria-live="polite" className="mt-3 min-h-[3.2em] text-[15px] leading-snug text-ink-2">
        {at && atRow ? (
          <>
            <span className="font-semibold text-ink">{atRow.name}, {BRIDGE.claims[at.claim].name.toLowerCase()}.</span> {BRIDGE.claims[at.claim].says} {bridgeStandingWord(atRow.cells[at.claim].standing)}
            {atRow.cells[at.claim].cites ? `, ${atRow.cells[at.claim].cites} ${atRow.cells[at.claim].cites === 1 ? 'citation' : 'citations'}` : ''}.{detail ? <> {detail(atRow, at.claim)}</> : null}
          </>
        ) : (
          <span className="text-ink-3">Point at a cell, or move to it with the Tab key, to read what it says and where it stands.</span>
        )}
      </p>
    </div>
  )
}

/** The step a count falls in, against the largest count on the map: none, then thirds. */
export const demandStep = (n: number, max: number): BridgeStep => (n === 0 || max === 0 ? 0 : n / max <= 1 / 3 ? 1 : n / max <= 2 / 3 ? 2 : 3)

/** Fields by rows: how many briefs in a field need a capability through a part of their own. The count is in the cell. */
export function DemandHeatmap({ rows, fields, counts, briefsIn, fieldName }: {
  rows: BridgeRowLite[]
  fields: string[]
  counts: Record<string, Record<string, number>>
  briefsIn: Record<string, number>
  fieldName: (id: string) => string
}) {
  const max = Math.max(0, ...fields.flatMap((f) => rows.map((r) => counts[f]?.[r.id] ?? 0)))
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[60rem] table-fixed border-separate border-spacing-0.5 text-[13.5px]">
        <caption className="sr-only">Briefs in each field whose work needs each capability</caption>
        <thead>
          <tr>
            <th scope="col" className="w-[15rem] pb-1 text-left font-medium text-ink-2">Field (briefs)</th>
            {rows.map((r) => (
              <th key={r.id} scope="col" className="pb-1 align-bottom text-[13px] leading-tight font-medium text-ink-2">{r.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {fields.map((f) => (
            <tr key={f}>
              <th scope="row" className="pr-3 text-left font-normal text-ink">
                {fieldName(f)} <span className="font-mono text-ink-3">({briefsIn[f]})</span>
              </th>
              {rows.map((r) => {
                const n = counts[f]?.[r.id] ?? 0
                const step = demandStep(n, max)
                return (
                  <td key={r.id} title={`${fieldName(f)}, ${r.name}: ${n} of ${briefsIn[f]} briefs`} className={`h-7 rounded-[2px] text-center font-mono ${step === 3 ? 'text-white' : 'text-ink'}`} style={heatCellStyle(step)}>
                    {n || <span className="sr-only">0</span>}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
