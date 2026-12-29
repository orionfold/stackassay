import { Panel } from '@stackassay/lab-kit'
import { BadgeCheck, CircleDollarSign, Scale, Timer, type LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { Named, shortName } from './shell'
import type { Outcome, Reading, Standing, Trade } from './state'

/**
 * Quality, time and cost: a result as the three things a decision rests on, for two set-ups side by side, with the
 * trade between them in a sentence and each corner read against the bar of the repo's outcome file when it has one.
 * The same in every Stack's station, since the kit computes it the same way for every Stack. Every figure is the
 * Stack's own, from its state document; this part formats and never computes.
 */

/** Dollars at the size of the figure: a call costs a fraction of a cent, a ticket costs dollars. Pure. */
export function usd(n: number | null): string {
  if (n === null) return 'not priced'
  if (n === 0) return '$0'
  if (n >= 100) return `$${Math.round(n).toLocaleString('en-US')}`
  if (n >= 1) return `$${n.toFixed(2)}`
  if (n >= 0.01) return `${(n * 100).toFixed(1)}¢`
  return `${(n * 100).toFixed(3)}¢`
}

/** A length of time at the size of the figure. Pure. */
export function time(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)} ms`
  if (ms < 60_000) return `${(ms / 1000).toFixed(ms < 10_000 ? 2 : 1)} s`
  if (ms < 3_600_000) return `${(ms / 60_000).toFixed(1)} min`
  return `${(ms / 3_600_000).toFixed(1)} h`
}

/** Quality in the unit's own count. A small job is never given as a share. Pure. */
export const quality = (r: Reading, unit: string): string => (r.quality.cases ? `${r.quality.doneRight} of ${r.quality.cases} ${unit}s` : 'nothing judged')

const STANDING_TONE: Record<Standing['word'], string> = { meets: 'text-ai', misses: 'text-warn', 'not settled': 'text-ink-2', 'no bar': 'text-ink-3' }
const STANDING_WORD: Record<Standing['word'], string> = { meets: 'Meets your bar', misses: 'Misses your bar', 'not settled': 'Not settled against your bar', 'no bar': 'No bar on file' }

function Corner({ icon: Icon, title, note, a, b, names, ids, against, more }: { icon: LucideIcon; title: string; note: string; a: string; b: string; names: { a: string; b: string }; ids?: { a: string; b: string }; against?: Standing; more?: string }) {
  return (
    <Panel className="flex flex-col px-5 py-4" data-corner={title.toLowerCase()}>
      <h4 className="flex items-center gap-2 text-[16px] font-semibold text-ink">
        <Icon aria-hidden="true" size={16} strokeWidth={1.75} className="shrink-0 text-ink-3" />
        {title}
      </h4>
      <p className="mt-0.5 text-[13.5px] text-ink-3">{note}</p>
      <dl className="mt-3 space-y-2">
        <div>
          <dt className="text-[13.5px] text-ink-2">
            <Named side="next" name={names.b} id={ids?.b} />
          </dt>
          <dd className="font-mono text-[19px] text-ink">{b}</dd>
        </div>
        <div>
          <dt className="text-[13.5px] text-ink-2">
            <Named side="now" name={names.a} id={ids?.a} />
          </dt>
          <dd className="font-mono text-[15.5px] text-ink-2">{a}</dd>
        </div>
      </dl>
      {more && <p className="mt-2 text-[13.5px] leading-snug text-ink-3">{more}</p>}
      {against && (
        <p className="mt-auto pt-3 text-[14.5px] leading-snug" data-standing={against.word}>
          <span className={`font-semibold ${STANDING_TONE[against.word]}`}>{STANDING_WORD[against.word]}.</span> {against.word !== 'no bar' && <span className="text-ink-2">{against.says}</span>}
        </p>
      )}
    </Panel>
  )
}

/** Where the corners stand to a verdict, said wherever they are drawn. */
const BESIDE = (unit: string) => `Beside the verdict, and no part of it. The verdict is on the ${unit}s lost. This is the whole set.`

/** Which bar the corners are read against, and the way to where it is set. Without `onBar` the page is a recording. */
function BarLine({ outcome, onBar, none }: { outcome: Outcome | null; onBar?: () => void; none: string }) {
  return (
    <p className="mt-3 max-w-3xl text-[14.5px] leading-snug text-ink-2">
      {outcome ? <>Read against your bar for “{outcome.outcome}”. </> : <>{none} </>}
      {onBar && (
        <button type="button" onClick={onBar} className="text-accent underline underline-offset-2 hover:text-ink">
          {outcome ? 'Change the bar' : 'Say what you are trying to get done'}
        </button>
      )}
    </p>
  )
}

export function Triangle({
  a,
  b,
  trade,
  names,
  unit,
  outcome,
  onBar,
  ids,
  lead,
}: {
  /** Each side's whole id, shown on hover where the name on the page is a short one. */
  ids?: { a: string; b: string }
  /** The answer these corners sit beside (a verdict), as the row's first and widest cell. With one, the row leads and the heading and the sentence follow it. */
  lead?: ReactNode
  /** What runs today. */
  a: Reading
  /** What it is set against: the candidate. Its reading is the one held to the bar. */
  b: Reading
  trade: Trade
  names: { a: string; b: string }
  /** One unit of the work, in a word: call, conversation, ticket. */
  unit: string
  /** The repo's outcome file, or null when it has none. */
  outcome: Outcome | null
  /** Opens where the bar is set. Without one the page is a recording. */
  onBar?: () => void
}) {
  const id = useId()
  const repeat = (r: Reading) => (r.cost.firstUsd !== null && r.cost.repeatUsd !== null && Math.abs(r.cost.repeatUsd / r.cost.firstUsd - 1) > 0.1 ? `${usd(r.cost.firstUsd)} the first time, ${usd(r.cost.repeatUsd)} repeated` : null)
  const repeats = [repeat(b) && `${shortName(names.b)}: ${repeat(b)}`, repeat(a) && `${shortName(names.a)}: ${repeat(a)}`].filter(Boolean).join('. ')
  return (
    <section aria-labelledby={id} data-triangle>
      {lead ? (
        <h3 id={id} className="sr-only">
          The answer, with quality, time and cost
        </h3>
      ) : (
        <>
          <div className="mb-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h3 id={id} className="flex items-center gap-2 text-[18px] font-semibold text-ink">
              <Scale aria-hidden="true" size={17} strokeWidth={1.75} className="shrink-0 text-ink-3" />
              Quality, time and cost
            </h3>
            <span className="text-[14.5px] text-ink-2">{BESIDE(unit)}</span>
          </div>
          <p className="max-w-3xl text-[17.5px] leading-relaxed text-ink" data-trade>
            {trade.says}
          </p>
        </>
      )}
      <div className={lead ? 'grid gap-4 @3xl:grid-cols-2 @6xl:grid-cols-[minmax(0,1.25fr)_repeat(3,minmax(0,1fr))]' : 'mt-4 grid gap-4 md:grid-cols-3'}>
        {lead}
        <Corner icon={BadgeCheck} title="Quality" note={`${unit}s done right on every trial`} a={quality(a, unit)} b={quality(b, unit)} names={names} ids={ids} against={outcome ? b.against.quality : undefined} />
        <Corner
          icon={Timer}
          title="Time"
          note={`one ${unit}, at the median`}
          a={a.latency.units ? time(a.latency.medianMs) : 'nothing timed'}
          b={b.latency.units ? time(b.latency.medianMs) : 'nothing timed'}
          names={names} ids={ids}
          against={outcome ? b.against.latency : undefined}
          more={b.latency.units ? `The slowest tenth: ${time(b.latency.slowestTenthMs)} on ${shortName(names.b)}, ${time(a.latency.slowestTenthMs)} on ${shortName(names.a)}.` : undefined}
        />
        <Corner icon={CircleDollarSign} title="Cost" note={`one ${unit} done right`} a={usd(a.cost.perUnitDoneRightUsd)} b={usd(b.cost.perUnitDoneRightUsd)} names={names} ids={ids} against={outcome ? b.against.cost : undefined} more={repeats ? `${repeats}.` : undefined} />
      </div>
      {lead && (
        <p className="mt-3 max-w-4xl text-[15.5px] leading-relaxed text-ink" data-trade>
          {trade.says} <span className="text-ink-2">{BESIDE(unit)}</span>
        </p>
      )}
      <BarLine outcome={outcome} onBar={onBar} none="No outcome is on file, so the two are set against each other and against no bar." />
    </section>
  )
}

/** One set-up's row of the table: each corner as the Stack words it, and what stands behind a figure where that needs saying. */
export interface CornersRow {
  name: string
  /** Under the name: what this row's figures leave out, if anything. */
  note?: string
  quality: string
  time: string
  timeMore?: string
  cost: string
  costMore?: string
  /** The row's reading against the bar. Drawn only when an outcome is on file. */
  against: Reading['against']
}

const TH = 'py-1.5 pr-4 text-left align-bottom text-[13.5px] font-semibold text-ink-3'
const TD = 'py-2.5 pr-4 align-top'

function Cell({ figure, more, against, corner }: { figure: string; more?: string; against?: Standing; corner: string }) {
  return (
    <td className={TD} data-corner={corner}>
      <span className="font-mono text-[15.5px] text-ink">{figure}</span>
      {more && <span className="mt-0.5 block text-[13.5px] leading-snug text-ink-3">{more}</span>}
      {against && against.word !== 'no bar' && (
        <span className="mt-1 block text-[13.5px] leading-snug" data-standing={against.word}>
          <span className={`font-semibold ${STANDING_TONE[against.word]}`}>{STANDING_WORD[against.word]}.</span> <span className="text-ink-2">{against.says}</span>
        </span>
      )}
    </td>
  )
}

/**
 * Quality, time and cost for more than two set-ups: a row each, and under the table the trade between them in the
 * Stack's own sentences. The two-up tiles above are for a pair; a grid of agents or harnesses reads as rows. Every
 * figure and sentence is the Stack's own. This part formats and never computes.
 */
export function CornersTable({
  rows,
  trades,
  cols,
  aside,
  empty,
  outcome,
  onBar,
}: {
  rows: CornersRow[]
  /** The trade sentences, as the Stack wrote them. */
  trades: string[]
  /** The first column's name, and under each corner's name what one figure in it is. */
  cols: { name: string; quality: string; time: string; cost: string }
  /** Beside the heading: what the figures are beside, in a sentence. */
  aside: string
  /** Under the table: why a corner is empty in every row, when one is. */
  empty?: ReactNode
  outcome: Outcome | null
  onBar?: () => void
}) {
  const id = useId()
  if (!rows.length) return null
  const head = (title: string, note: string, Icon: LucideIcon) => (
    <th scope="col" className={TH}>
      <span className="flex items-center gap-1.5 text-[14.5px] text-ink">
        <Icon aria-hidden="true" size={15} strokeWidth={1.75} className="shrink-0 text-ink-3" />
        {title}
      </span>
      <span className="block font-normal">{note}</span>
    </th>
  )
  return (
    <section aria-labelledby={id} data-triangle="rows">
      <div className="mb-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <h3 id={id} className="flex items-center gap-2 text-[18px] font-semibold text-ink">
          <Scale aria-hidden="true" size={17} strokeWidth={1.75} className="shrink-0 text-ink-3" />
          Quality, time and cost
        </h3>
        <span className="text-[14.5px] text-ink-2">{aside}</span>
      </div>
      <Panel className="px-5 py-3">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-[15.5px]">
            <thead>
              <tr>
                <th scope="col" className={TH}>
                  {cols.name}
                </th>
                {head('Quality', cols.quality, BadgeCheck)}
                {head('Time', cols.time, Timer)}
                {head('Cost', cols.cost, CircleDollarSign)}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-t border-line">
                  <th scope="row" className={`${TD} text-left font-semibold text-ink`}>
                    {r.name}
                    {r.note && <span className="mt-0.5 block text-[13.5px] font-normal leading-snug text-ink-3">{r.note}</span>}
                  </th>
                  <Cell corner="quality" figure={r.quality} against={outcome ? r.against.quality : undefined} />
                  <Cell corner="time" figure={r.time} more={r.timeMore} against={outcome ? r.against.latency : undefined} />
                  <Cell corner="cost" figure={r.cost} more={r.costMore} against={outcome ? r.against.cost : undefined} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      {trades.map((t) => (
        <p key={t} className="mt-3 max-w-3xl text-[16.5px] leading-relaxed text-ink" data-trade>
          {t}
        </p>
      ))}
      {empty && <p className="mt-3 max-w-3xl text-[14.5px] leading-snug text-ink-2">{empty}</p>}
      <BarLine outcome={outcome} onBar={onBar} none="No outcome is on file, so the rows are set against each other and against no bar." />
    </section>
  )
}
