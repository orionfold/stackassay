import { Panel, useReaderRead } from '@stackassay/lab-kit'
import { RECORD_WORDS, recordReading, SIGNAL_ROUTES, type RecordReading, type Signal, type SignalClaim } from '@stackassay/tracks'
import { claimAnchor, claimRef } from './ReaderKeep'
import { CALL_ICONS, RECORD_ICONS } from './signal-icons'

/**
 * A read at a glance (ADR 0043, the reader's file): the four calls across, what the public record says down, and one
 * mark per claim where the two meet. A press goes to the claim. A dashed ring is a claim nobody can test; a filled
 * ring is one the reader kept or called. It replaces the four count tiles: the counts are the column heads. Each
 * claim's words sit beside its number in the cell (the founder, 2026-12-08: no popup to read them).
 */
export const CLAIM_MAP_COPY = {
  title: 'The read at a glance',
  lede: (n: number) => `${n === 1 ? 'One claim' : `${n} claims`}, by our call and by what the public record says. A press goes to the claim.`,
  record: 'The public record',
  none: 'No record',
  /** Beside a call's name in its column head. */
  count: (n: number) => (n === 0 ? 'no claims' : n === 1 ? '1 claim' : `${n} claims`),
  noneMeans: 'No source on either side yet.',
  dashed: 'A dashed ring is a claim nobody can test.',
  yours: 'A filled ring is one you kept or called.',
  /** After the claim's words, for a screen reader. */
  yoursSr: ', kept or called by you',
}
const C = CLAIM_MAP_COPY

type Row = RecordReading | 'none'
const ROWS: Row[] = ['for', 'against', 'split', 'thin', 'none']

/** Where each claim sits: its number on the read (the order the read lists it in), its call and its record's reading. Pure. */
export function claimMap(s: Signal): { n: number; claim: SignalClaim; row: Row }[] {
  const order = SIGNAL_ROUTES.flatMap((r) => s.claims.filter((c) => c.route === r.id))
  return order.map((claim, i) => ({ n: i + 1, claim, row: recordReading(s, claim) ?? 'none' }))
}

export function ClaimMap({ signal }: { signal: Signal }) {
  const { read } = useReaderRead()
  const marks = claimMap(signal)
  const rows = ROWS.filter((r) => r !== 'none' || marks.some((m) => m.row === 'none'))
  const mine = (c: SignalClaim) => {
    const ref = claimRef(signal.id, c.id)
    return Boolean(read.calls?.[ref] || read.kept?.[ref])
  }
  const anyMine = marks.some((m) => mine(m.claim))
  const anyDashed = marks.some((m) => m.claim.verdict === 'not-testable')
  return (
    <Panel className="p-4 sm:p-5">
      <h3 className="text-[17px] font-semibold text-ink">{C.title}</h3>
      <p className="mt-1 text-[14.5px] text-ink-2">{C.lede(marks.length)}</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[46rem] table-fixed border-separate border-spacing-0 text-[14.5px]">
          <thead>
            <tr>
              <th scope="col" className="w-24 p-2 text-left align-bottom font-normal text-ink-3">
                {C.record}
              </th>
              {SIGNAL_ROUTES.map((r) => {
                const Icon = CALL_ICONS[r.id]
                return (
                <th key={r.id} scope="col" className="p-2 text-left align-top">
                  <Icon aria-hidden="true" size={16} strokeWidth={1.75} className="mr-1.5 inline-block -translate-y-px text-ink-2" />
                  {marks.some((m) => m.claim.route === r.id) ? (
                    <a href={`#${r.id}`} className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
                      {r.label}
                    </a>
                  ) : (
                    <span className="font-semibold text-ink">{r.label}</span>
                  )}
                  <span className="ml-2 text-[13px] font-normal text-ink-3">{C.count(marks.filter((m) => m.claim.route === r.id).length)}</span>
                  <span className="mt-0.5 hidden text-[13.5px] leading-snug font-normal text-ink-2 lg:block">{r.means}</span>
                </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const RowIcon = RECORD_ICONS[row]
              return (
              <tr key={row}>
                <th scope="row" title={row === 'none' ? C.noneMeans : RECORD_WORDS[row].means} className="border-t border-line p-2 pt-3 text-left align-top font-normal text-ink-2">
                  <span className="inline-flex items-center gap-1.5">
                    <RowIcon aria-hidden="true" size={16} strokeWidth={1.75} className="shrink-0 text-ink-3" />
                    {row === 'none' ? C.none : RECORD_WORDS[row].label}
                  </span>
                </th>
                {SIGNAL_ROUTES.map((r) => (
                  <td key={r.id} className="h-12 border-t border-l border-line p-2 align-top">
                    <span className="grid gap-2">
                      {marks
                        .filter((m) => m.row === row && m.claim.route === r.id)
                        .map((m) => {
                          const on = mine(m.claim)
                          return (
                            <a key={m.claim.id} href={`#${claimAnchor(m.claim.id)}`} className="group grid grid-cols-[1.75rem_minmax(0,1fr)] items-start gap-2 text-[13.5px] leading-snug text-ink-2 hover:text-ink">
                              <span
                                aria-hidden="true"
                                className={`grid size-7 place-items-center rounded-full border-[1.5px] font-mono text-[12.5px] font-semibold transition group-hover:border-ink ${m.claim.verdict === 'not-testable' ? 'border-dashed' : ''} ${on ? 'border-accent bg-accent text-white' : 'border-ink-3 bg-surface text-ink-2 group-hover:text-ink'}`}
                              >
                                {m.n}
                              </span>
                              <span className="pt-1 underline decoration-line underline-offset-2 group-hover:decoration-ink">
                                {m.claim.text}
                                {on && <span className="sr-only">{C.yoursSr}</span>}
                              </span>
                            </a>
                          )
                        })}
                    </span>
                  </td>
                ))}
              </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      {(anyDashed || anyMine) && (
        <p className="mt-2 text-[13.5px] text-ink-3">
          {anyDashed && C.dashed} {anyMine && C.yours}
        </p>
      )}
    </Panel>
  )
}
