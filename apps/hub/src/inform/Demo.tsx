import { Panel, TrackMarker } from '@stackassay/lab-kit'
import { STEP_LABEL } from '@stackassay/inform'
import { STACKS, TRACKS } from '@stackassay/tracks'
import { useRef, useState } from 'react'
import { hubUrl, trackUrl } from '@stackassay/pages'
import { PRESETS, type Preset } from './presets'
import type { Recorded } from './recorded'
import RECORDED from './recorded.json'
import { clock, Result, ScanSummary } from './view'

const DATA = RECORDED as Recorded

const modelName = (id: string) => id.replace(/^claude-(\w)(\w+)-(\d+)-(\d+)$/, (_, a: string, b: string, x: string, y: string) => `Claude ${a.toUpperCase()}${b} ${x}.${y}`)

const FIELD_LABEL: [keyof Recorded['runs'][number]['business'], string][] = [
  ['oneLine', 'What it does'],
  ['model', 'How it makes money'],
  ['buyers', 'Who buys it'],
  ['stageNow', 'Where it is now'],
  ['next', 'What is planned next'],
  ['revenueNow', 'Revenue now'],
  ['costNow', 'Running costs now'],
  ['constraints', 'Constraints'],
]

/** The example's tracks and Stacks, its summary and what to look for (presets.ts), joined to the recorded run by id. */
const presetFor = (id: string): Preset | undefined => PRESETS.find((p) => p.id === id)

/**
 * Inform on the public site (ADR 0029): real runs of the same engine, recorded on worked examples and shown
 * whole: the inputs, every step the run took and how long, and the checked recommendation. Nothing here calls a model.
 * The examples and the picked one's summary sit in a right-hand panel (founder, 2026-11-23); the run fills the left.
 */
export function InformDemo() {
  const [id, setId] = useState(DATA.runs[0]?.id)
  const top = useRef<HTMLDivElement>(null)
  const run = DATA.runs.find((r) => r.id === id) ?? DATA.runs[0]
  if (!run) return null
  const by = modelName(DATA.model)
  const preset = presetFor(run.id)
  const pick = (next: string) => {
    setId(next)
    // The panel is sticky, so a pick made far down the page brings the new example's start into view.
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: 'start' })
  }
  return (
    <div ref={top} className="mt-8 grid scroll-mt-32 gap-10 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-12">
      <aside aria-label="Examples" className="space-y-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
        <Panel className="p-4">
          <h2 className="text-[15px] font-semibold text-ink">
            Examples <span className="font-normal text-ink-3">({DATA.runs.length} made-up businesses)</span>
          </h2>
          <ul className="mt-2 -mx-1.5">
            {DATA.runs.map((r) => {
              const on = r.id === run.id
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => pick(r.id)}
                    className={`flex w-full items-center gap-2 rounded px-2 py-1 text-left text-[14.5px] transition ${on ? 'bg-highlight font-medium text-ink' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'}`}
                  >
                    <span className="flex shrink-0 gap-0.5" aria-hidden="true">
                      {(presetFor(r.id)?.tracks ?? []).map((t) => (
                        <TrackMarker key={t} color={TRACKS.find((x) => x.id === t)?.accent ?? 'var(--line)'} size={7} />
                      ))}
                    </span>
                    {r.label}
                  </button>
                </li>
              )
            })}
          </ul>
        </Panel>
        {preset && <AboutExample preset={preset} />}
      </aside>

      <div className="min-w-0 space-y-10 lg:col-start-1 lg:row-start-1">
        <section aria-labelledby="demo-picked">
          <p className="text-[14px] text-ink-3">Picked example</p>
          <h2 id="demo-picked" className="mt-1 font-display text-[1.9rem] leading-tight font-medium text-ink">
            {run.label}
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-ink-2">
            Recorded on {run.recordedAt ?? DATA.recordedAt} with {by}. The products are made up; the stack picks come from the tracks. The same engine runs live, on your own project and your own model, in the self-hosted version.
          </p>
        </section>
      <section aria-labelledby="demo-inputs" className="max-w-3xl">
        <h2 id="demo-inputs" className="font-display text-[1.6rem] font-medium text-ink">
          What went in
        </h2>
        <Panel className="mt-3 p-5">
          <h3 className="font-semibold text-ink">{run.business.name}</h3>
          <dl className="mt-3 grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[11rem_1fr]">
            {FIELD_LABEL.filter(([k]) => run.business[k].trim()).map(([k, label]) => (
              <div key={k} className="contents">
                <dt className="text-ink-3">{label}</dt>
                <dd className="whitespace-pre-line text-ink-2">{run.business[k]}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <ScanSummary scan={run.scan} />
      </section>

      <section aria-labelledby="demo-run" className="max-w-3xl">
        <h2 id="demo-run" className="font-display text-[1.6rem] font-medium text-ink">
          How the run went
        </h2>
        <Panel className="mt-3 p-5">
          <p className="text-sm text-ink-2">
            <span className="font-mono text-ink">{clock(run.ms)}</span> from start to finish
            {run.result.attempts > 1 ? ', with one correction round after the checks' : ''}.
          </p>
          <ol className="mt-4 space-y-3">
            {run.steps.map((s, i) => (
              <li key={`${s.step}-${s.attempt}`} className="grid grid-cols-[auto_1fr_auto] items-start gap-3">
                <span aria-hidden="true" className="mt-1.5 size-2.5 rounded-[2px] bg-ink-3" />
                <div>
                  <p className="text-sm text-ink-2">{STEP_LABEL[s.step]}</p>
                  <p className="mt-0.5 text-[14px] text-ink-3">{s.detail}</p>
                </div>
                <span className="font-mono text-[14px] text-ink-3">{clock((run.steps[i + 1]?.at ?? run.ms) - s.at)}</span>
              </li>
            ))}
          </ol>
        </Panel>
      </section>

      <section aria-labelledby="demo-result">
        <h2 id="demo-result" className="font-display text-[1.6rem] font-medium text-ink">
          What came out
        </h2>
        <Result result={run.result} scan={run.scan} by={by} took={run.ms} />
      </section>
      </div>
    </div>
  )
}

/** The picked example in a few lines: who it is, what to look for, and the tracks and Stacks it draws on. */
function AboutExample({ preset }: { preset: Preset }) {
  const tracks = preset.tracks.map((t) => TRACKS.find((x) => x.id === t)).filter((t) => t !== undefined)
  const stacks = preset.stacks.map((s) => STACKS.find((x) => x.id === s)).filter((s) => s !== undefined)
  return (
    <Panel className="p-4">
      <h2 className="text-[15px] font-semibold text-ink">About this example</h2>
      <p className="mt-1.5 text-[14.5px] leading-snug text-ink-2">{preset.summary}</p>
      <h3 className="mt-3 text-[14px] font-medium text-ink">What to expect</h3>
      <p className="mt-1 text-[14.5px] leading-snug text-ink-2">{preset.expect}</p>
      <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[14px]">
        {tracks.map((t) => (
          <a key={t.id} href={trackUrl(t)} className="inline-flex items-center gap-1.5 text-ink-2 hover:text-ink hover:underline">
            <TrackMarker color={t.accent} size={8} />
            {t.title}
          </a>
        ))}
        {stacks.map((st) => (
          <a key={st.id} href={hubUrl(`stacks/${st.id}/`)} className="font-medium text-ink-2 hover:text-ink hover:underline">
            {st.name} Stack
          </a>
        ))}
      </p>
    </Panel>
  )
}
