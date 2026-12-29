import { Panel } from '@stackassay/lab-kit'
import { hubUrl, signalPath } from '@stackassay/pages'
import { SIGNAL_ROUTES, SIGNALS } from '@stackassay/tracks'
import { useRef, useState } from 'react'
import { clock } from '../inform/view'
import type { RecordedClaim, RecordedSignal, RecordedSignalRun, SignalCall } from './recorded'
import RECORDED from './recorded.json'

/**
 * Signal on the public site: real reads by Assay Platform's own engine, recorded on the lab's three trends for three
 * made-up businesses and shown whole: what went in, every step and how long, what the check refused, and the claims
 * with their calls. Nothing here calls a model. Pick a trend and a business; the same trend gets different calls for
 * a different business, which is the point of the demo. Recorder: the Stacks repo's record-signal.ts.
 */
const DATA = RECORDED as RecordedSignal

const modelName = (id: string) => id.replace(/^claude-(\w)(\w+)-(\d+)-(\d+)$/, (_, a: string, b: string, x: string, y: string) => `Claude ${a.toUpperCase()}${b} ${x}.${y}`)
const STEP: Record<RecordedSignalRun['steps'][number]['step'], string> = { references: 'Gather the references', reading: 'Read the source', checking: 'Check the reply in code', done: 'Done' }
const VERDICT: Record<RecordedClaim['verdict'], string> = { supported: 'Supported by recorded runs', mixed: 'Mixed in recorded runs', contradicted: 'Contradicted by recorded runs', untested: 'Not tested yet', 'not-testable': 'Not testable' }
const ORDER: SignalCall[] = ['decide', 'test', 'watch', 'ignore']
const LABEL = Object.fromEntries(SIGNAL_ROUTES.map((r) => [r.id, r.label])) as Record<SignalCall, string>

/** A reference's address in Platform, as the public site links it: the ledger, a track, or one of the lab's reads. */
export function siteHref(href: string): string {
  const read = /^\/m\/signal\/lab\/([a-z0-9-]+)\/(#.*)?$/.exec(href)
  if (read) return hubUrl(`${signalPath(read[1])}${read[2] ?? ''}`)
  if (href.startsWith('/findings/') || href.startsWith('/tracks/') || href.startsWith('/stacks/')) return hubUrl(href.slice(1).replace('#rerun', ''))
  return hubUrl('findings/#claims')
}

const count = (r: RecordedSignalRun, c: SignalCall) => r.read.claims.filter((x) => x.call === c).length
const BUSINESSES = [...new Map(DATA.runs.map((r) => [r.business, { id: r.business, label: r.label, oneLine: r.oneLine }])).values()]
const SOURCES = SIGNALS.filter((s) => DATA.runs.some((r) => r.signal === s.id))

function Pick({ title, items, value, onPick }: { title: string; items: { id: string; label: string; note?: string }[]; value: string; onPick: (id: string) => void }) {
  return (
    <Panel className="p-4">
      <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
      <ul className="mt-2 -mx-1.5">
        {items.map((i) => {
          const on = i.id === value
          return (
            <li key={i.id}>
              <button type="button" aria-pressed={on} onClick={() => onPick(i.id)} className={`w-full rounded px-2 py-1.5 text-left text-[14.5px] transition ${on ? 'bg-highlight font-medium text-ink' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'}`}>
                {i.label}
                {i.note && <span className="block text-[14px] font-normal text-ink-3">{i.note}</span>}
              </button>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

export function SignalDemo() {
  const [source, setSource] = useState(SOURCES[0]?.id ?? '')
  const [business, setBusiness] = useState(BUSINESSES[0]?.id ?? '')
  const top = useRef<HTMLDivElement>(null)
  const run = DATA.runs.find((r) => r.signal === source && r.business === business)
  const signal = SIGNALS.find((s) => s.id === source)
  if (!run || !signal) return null
  const peers = DATA.runs.filter((r) => r.signal === source)
  const by = modelName(DATA.model)
  const pick = (set: (id: string) => void) => (id: string) => {
    set(id)
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: 'start' })
  }
  return (
    <section aria-labelledby="demo-h" className="mt-12">
      <h2 id="demo-h" className="font-display text-[1.75rem] leading-tight font-medium text-ink">
        Watch a read
      </h2>
      <p className="mt-1 max-w-3xl text-[16px] text-ink-2">
        Three trends, each read for three made-up businesses by the engine inside Assay Platform. Pick a trend, then change the business, and the same sources get different calls.
      </p>
      <div ref={top} className="mt-6 grid scroll-mt-32 gap-10 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-12">
        <aside aria-label="Pick a read" className="space-y-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
          <Pick title="The trend" items={SOURCES.map((s) => ({ id: s.id, label: s.title }))} value={source} onPick={pick(setSource)} />
          <Pick title="The business (made up)" items={BUSINESSES.map((b) => ({ id: b.id, label: b.label }))} value={business} onPick={pick(setBusiness)} />
          <Panel className="p-4">
            <h2 className="text-[15px] font-semibold text-ink">Same trend, three businesses</h2>
            <table className="mt-2 w-full text-[14px]">
              <thead>
                <tr className="text-left text-ink-3">
                  <th scope="col" className="py-1 pr-2 font-normal">
                    Business
                  </th>
                  {ORDER.map((c) => (
                    <th key={c} scope="col" className="py-1 pl-2 text-right font-normal">
                      {LABEL[c]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {peers.map((r) => (
                  <tr key={r.id} className={`border-t border-line ${r.business === business ? 'font-medium text-ink' : 'text-ink-2'}`}>
                    <th scope="row" className="py-1.5 pr-2 text-left font-[inherit]">
                      {r.label}
                    </th>
                    {ORDER.map((c) => (
                      <td key={c} className="py-1.5 pl-2 text-right font-mono">
                        {count(r, c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[14px] leading-snug text-ink-3">
              The lab’s own read of this trend, written by hand from the ledger, is{' '}
              <a href={hubUrl(signalPath(signal.id))} className="underline underline-offset-2 hover:text-ink">
                here
              </a>
              . The engine did not see it.
            </p>
          </Panel>
        </aside>

        <div className="min-w-0 space-y-10 lg:col-start-1 lg:row-start-1">
          <section aria-labelledby="demo-picked">
            <p className="text-[14px] text-ink-3">Picked read</p>
            <h3 id="demo-picked" className="mt-1 font-display text-[1.9rem] leading-tight font-medium text-ink">
              {signal.title}
            </h3>
            <p className="mt-1 text-[17px] text-ink">Read for: {run.label}</p>
            <p className="mt-2 max-w-3xl text-sm text-ink-2">
              Recorded on {run.recordedAt} with {by}. The business is made up; the verdicts cite the lab’s recorded runs. The same engine runs live in Assay Platform, on any post you paste, on your own model and against your own runs.
            </p>
          </section>

          <section aria-labelledby="demo-in" className="max-w-3xl">
            <h3 id="demo-in" className="font-display text-[1.6rem] font-medium text-ink">
              What went in
            </h3>
            <Panel className="mt-3 p-5">
              <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[9rem_1fr]">
                <dt className="text-ink-3">The business</dt>
                <dd className="text-ink-2">{run.oneLine}</dd>
                <dt className="text-ink-3">The source</dt>
                <dd className="text-ink-2">
                  {signal.posts.length} public {signal.posts.every((p) => !p.where) ? 'posts' : 'sources'} on this trend, {run.words} words as summarised on{' '}
                  <a href={hubUrl(`${signalPath(signal.id)}#posts`)} className="underline underline-offset-2 hover:text-ink">
                    the lab’s read
                  </a>
                </dd>
                <dt className="text-ink-3">The references</dt>
                <dd className="text-ink-2">{run.refs} it may cite, from the claims ledger, the lab’s recorded numbers and its reads of other trends</dd>
              </dl>
            </Panel>
          </section>

          <section aria-labelledby="demo-run" className="max-w-3xl">
            <h3 id="demo-run" className="font-display text-[1.6rem] font-medium text-ink">
              How the read went
            </h3>
            <Panel className="mt-3 p-5">
              <p className="text-sm text-ink-2">
                <span className="font-mono text-ink">{clock(run.ms)}</span> from start to finish
                {run.read.attempts > 1 ? ', with one correction round after the check' : ', and the first reply passed the check'}.
              </p>
              <ol className="mt-4 space-y-3">
                {run.steps
                  .filter((s) => s.step !== 'done')
                  .map((s, i, all) => (
                    <li key={`${s.step}-${s.attempt ?? 0}`} className="grid grid-cols-[auto_1fr_auto] items-start gap-3">
                      <span aria-hidden="true" className="mt-1.5 size-2.5 rounded-[2px] bg-ink-3" />
                      <div>
                        <p className="text-sm text-ink-2">
                          {STEP[s.step]}
                          {s.attempt && s.attempt > 1 ? ', second try' : ''}
                        </p>
                        <p className="mt-0.5 text-[14px] text-ink-3">{s.detail}</p>
                      </div>
                      <span className="font-mono text-[14px] text-ink-3">{clock((all[i + 1]?.at ?? run.ms) - s.at)}</span>
                    </li>
                  ))}
              </ol>
              {run.read.caught && (
                <div className="mt-5 border-t border-line pt-4">
                  <h4 className="text-[15px] font-semibold text-ink">What the check refused in the first reply</h4>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-[14.5px] text-ink-2">
                    {run.read.caught.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[14px] text-ink-3">The model got this list and wrote the read again. A read that fails twice is withheld.</p>
                </div>
              )}
            </Panel>
          </section>

          <section aria-labelledby="demo-out">
            <h3 id="demo-out" className="font-display text-[1.6rem] font-medium text-ink">
              What came out
            </h3>
            <p className="mt-2 max-w-3xl text-[16.5px] leading-relaxed text-ink-2">{run.read.summary}</p>
            <dl className="mt-4 grid max-w-3xl grid-cols-4 gap-3">
              {ORDER.map((c) => (
                <Panel key={c} className="p-3">
                  <dt className="text-[14.5px] font-semibold text-ink">{LABEL[c]}</dt>
                  <dd className="mt-1 font-mono text-[1.4rem] leading-none text-ink">{count(run, c)}</dd>
                </Panel>
              ))}
            </dl>
            {ORDER.filter((c) => count(run, c)).map((c) => (
              <div key={c} className="mt-8">
                <h4 className="font-display text-[1.35rem] font-medium text-ink">{LABEL[c]}</h4>
                <ul className="mt-1 divide-y divide-line border-y border-line">
                  {run.read.claims
                    .filter((x) => x.call === c)
                    .map((x) => (
                      <li key={x.id} className="grid gap-x-8 gap-y-2 py-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                        <div>
                          <p className="font-serif text-[1.2rem] leading-snug text-ink">{x.text}</p>
                          <p className="mt-2 text-[14.5px] font-medium text-ink-2">{VERDICT[x.verdict]}</p>
                        </div>
                        <div className="text-[16px] leading-relaxed text-ink-2">
                          {x.evidence && <p>{x.evidence}</p>}
                          {x.refs.length > 0 && (
                            <ul className="mt-1.5 space-y-0.5 text-[14px] text-ink-3">
                              {x.refs.map((r) => (
                                <li key={r.id}>
                                  <a href={siteHref(r.href)} className="underline underline-offset-2 hover:text-ink">
                                    {r.label}
                                  </a>
                                </li>
                              ))}
                            </ul>
                          )}
                          <p className="mt-3 text-ink">{x.why}</p>
                          {x.next && <p className="mt-2 text-[15px]">{x.next.href ? <>Next: {x.next.label}</> : <>Wait for: {x.next.label}</>}</p>}
                        </div>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href={hubUrl('platform/#tour-signal-read')} className="inline-flex justify-center rounded bg-ink px-4 py-2.5 text-[16px] font-medium text-surface hover:bg-ink-2">
                See Signal in Assay Platform
              </a>
              <p className="basis-full text-[15.5px] text-ink-2">In your own instance it reads any post you paste, cites your own suites and re-runs, and keeps a tripwire on what it cannot settle.</p>
            </div>
          </section>
        </div>
      </div>
    </section>
  )
}
