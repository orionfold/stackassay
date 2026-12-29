import { CONFIDENCE_TONE, Panel, Pill } from '@stackassay/lab-kit'
import { asIsByArea, INFORM_AREAS, needCoverage, resolveEvidence, type BusinessProfile, type InformArea, type Insight, type RepoScan, type ToBePick } from '@stackassay/inform'
import type { Progress } from '@stackassay/inform'
import { TRACKS } from '@stackassay/tracks'
import { useEffect, useMemo, useState } from 'react'
import { ScenePanel } from '@stackassay/pages'
import { stackScene } from './diagram'

/**
 * Inform's views, shared by the live Platform page and the public site's recorded demo (ADR 0029): the scan
 * by area, the run's progress, and the checked recommendation.
 */
export interface InformResult {
  profile: BusinessProfile
  picks: ToBePick[]
  insights: Insight[]
  problems: string[]
  attempts: number
}

export const areaLabel = (a: InformArea) => INFORM_AREAS.find((x) => x.key === a)?.label ?? a
const CHANGE: Record<ToBePick['change'], { label: string; tone: 'neutral' | 'ai' | 'you' }> = { keep: { label: 'Keep', tone: 'neutral' }, add: { label: 'Add', tone: 'ai' }, change: { label: 'Change', tone: 'you' } }

/** Add a progress event: a new step starts a new row; the same step only updates its detail. */
export function addStep(prev: SeenStep[], p: Progress): SeenStep[] {
  const key = `${p.step}-${p.attempt}`
  const last = prev[prev.length - 1]
  if (last?.key === key) return [...prev.slice(0, -1), { ...last, detail: p.detail }]
  return [...prev, { key, step: p.step, detail: p.detail, at: Date.now() }]
}

export interface SeenStep {
  key: string
  step: Progress['step']
  detail: string
  /** When the browser first heard of this step. */
  at: number
}

export const clock = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/**
 * The run as it happens: every step the server has reported, the one it is on now with what it is doing (live counts
 * while the model writes), and the steps still to come. Times are measured in the browser.
 */
export function RunProgress({ steps, labelOf, upcoming: planned, running, failed, hint }: { steps: SeenStep[]; labelOf: (id: Progress['step']) => string; upcoming: Progress['step'][]; running: boolean; failed: boolean; hint?: string }) {
  const [now, setNow] = useState(Date.now())
  const [start] = useState(Date.now())
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [running])
  const seen = new Set(steps.map((s) => s.step))
  const upcoming = planned.filter((id) => !seen.has(id))
  const current = steps[steps.length - 1]
  return (
    <Panel className="mt-4 max-w-3xl p-5">
      <p className="text-sm text-ink-2">
        {running ? 'Working on it' : 'Stopped'}: <span className="font-mono text-ink">{clock(now - start)}</span> elapsed.{running && hint && ` ${hint}`}
      </p>
      <p className="sr-only" aria-live="polite">
        {current && running ? labelOf(current.step) : ''}
      </p>
      <ol className="mt-4 space-y-3">
        {steps.map((s, i) => {
          const active = i === steps.length - 1
          const state = active ? (failed ? 'failed' : running ? 'active' : 'done') : 'done'
          const ends = active ? now : steps[i + 1].at
          return (
            <li key={s.key} className="grid grid-cols-[auto_1fr_auto] items-start gap-3">
              <span aria-hidden="true" className={`mt-1.5 size-2.5 rounded-[2px] ${state === 'active' ? 'bg-accent motion-safe:animate-pulse' : state === 'failed' ? 'bg-warn' : 'bg-ink-3'}`} />
              <div>
                <p className={`text-sm ${state === 'active' ? 'font-semibold text-ink' : 'text-ink-2'}`}>
                  {labelOf(s.step)}
                  <span className="sr-only">{state === 'active' ? ', in progress' : state === 'failed' ? ', stopped' : ', done'}</span>
                </p>
                <p className="mt-0.5 text-[14px] text-ink-3">{s.detail}</p>
              </div>
              <span className="font-mono text-[14px] text-ink-3">{state === 'failed' ? 'Stopped' : clock(ends - s.at)}</span>
            </li>
          )
        })}
        {running &&
          upcoming.map((id) => (
            <li key={id} className="grid grid-cols-[auto_1fr_auto] items-start gap-3">
              <span aria-hidden="true" className="mt-1.5 size-2.5 rounded-[2px] border border-ink-3" />
              <p className="text-sm text-ink-3">
                {labelOf(id)}
                <span className="sr-only">, not started</span>
              </p>
              <span />
            </li>
          ))}
      </ol>
    </Panel>
  )
}

export function ScanSummary({ scan }: { scan: RepoScan }) {
  if (scan.source.kind === 'idea') return <p className="mt-4 text-sm text-ink-2">Nothing built yet, so there is nothing to scan. The plan starts from the business model and every pick is an add.</p>
  const areas = asIsByArea(scan)
  return (
    <div className="mt-4">
      <p className="text-sm text-ink-2">
        Read {scan.files.toLocaleString()} files from {scan.source.name} and found {scan.signals.length} technologies.
        {scan.signals.length === 0 && ' Nothing recognisable yet; the recommendation will start from the business model.'}
      </p>
      <table className="mt-3 w-full text-left text-sm">
        <caption className="sr-only">What the scan found, by area</caption>
        <thead>
          <tr className="border-b border-line text-ink-3">
            <th scope="col" className="py-2 pr-4 font-medium">
              Area
            </th>
            <th scope="col" className="py-2 font-medium">
              Found now
            </th>
          </tr>
        </thead>
        <tbody>
          {areas.map((a) => (
            <tr key={a.area} className="border-b border-line align-top">
              <th scope="row" className="py-2 pr-4 font-medium text-ink">
                {areaLabel(a.area)}
              </th>
              <td className="py-2 text-ink-2">{a.signals.length ? a.signals.map((s) => s.label).join(', ') : <span className="text-ink-3">Nothing found</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** The checked recommendation. `by` names the model that drafted it; `took` is how long it ran, in milliseconds. */
export function Result({ result, scan, by, took }: { result: InformResult; scan: RepoScan; by: string; took: number }) {
  const coverage = needCoverage(result.profile, scan)
  const stageLabel = (id: string) => result.profile.stages.find((s) => s.id === id)?.label ?? id
  const scene = useMemo(() => stackScene(result, scan), [result, scan])
  return (
    <div className="mt-6 space-y-8">
      <p className="max-w-3xl text-sm text-ink-2">
        Drafted by {by} in <span className="font-mono">{clock(took)}</span>
        {result.attempts > 1 ? ', corrected once after the checks' : ''}.{' '}
        {result.problems.length ? `${result.problems.length} check${result.problems.length === 1 ? '' : 's'} still fail; see the end of this page.` : 'Every pick cites a measured track result and every gap is covered.'} These are proposals, and you decide.
      </p>

      {result.insights.length > 0 && (
        <div className="grid max-w-6xl gap-3 md:grid-cols-2">
          {result.insights.map((i) => (
            <Panel key={i.title} className="p-4">
              <h3 className="font-semibold text-ink">{i.title}</h3>
              <p className="mt-1 text-sm text-ink-2">{i.body}</p>
            </Panel>
          ))}
        </div>
      )}

      <div>
        <h3 className="font-display text-[1.3rem] font-medium text-ink">What each stage needs</h3>
        <div className="mt-3 space-y-4">
          {result.profile.stages.map((s) => (
            <Panel key={s.id} className="p-4">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <h4 className="font-semibold text-ink">{s.label}</h4>
                <span className="text-sm text-ink-3">{s.when}</span>
                {s.id === result.profile.stageNow && <Pill tone="you">You are here</Pill>}
              </div>
              <p className="mt-1 text-sm text-ink-2">
                {s.offer.trim().replace(/\.?$/, '.')} Price: {s.price.trim().replace(/\.$/, '')}.
              </p>
              <ul className="mt-3 space-y-1.5 text-sm">
                {coverage
                  .filter((n) => n.stage === s.id)
                  .map((n) => (
                    <li key={n.need.id} className="flex gap-3">
                      <span className={`w-14 shrink-0 font-medium ${n.met ? 'text-ai' : 'text-warn'}`}>{n.met ? 'Met' : 'Gap'}</span>
                      <span className="text-ink-2">
                        {n.need.text}
                        {n.met && <span className="text-ink-3"> (by {n.by.join(', ')})</span>}
                      </span>
                    </li>
                  ))}
              </ul>
            </Panel>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-display text-[1.3rem] font-medium text-ink">TO-BE stack</h3>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">Step through what the scan found, then what each business stage adds. The diagram is drawn from the picks below, so it says nothing they do not.</p>
        <div className="mt-3">
          <ScenePanel scene={scene} frameTitle={`TO-BE stack diagram for ${result.profile.name}`} />
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {result.picks.map((p) => (
            <Panel key={p.id} className="p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="font-semibold text-ink">{areaLabel(p.area)}</h4>
                <Pill tone={CHANGE[p.change]?.tone ?? 'neutral'}>{CHANGE[p.change]?.label ?? p.change}</Pill>
                <Pill tone={CONFIDENCE_TONE[p.confidence] ?? 'neutral'}>{p.confidence}</Pill>
                <span className="ml-auto text-[14px] text-ink-3">{stageLabel(p.stage)}</span>
              </div>
              <dl className="mt-2 grid grid-cols-[4.5rem_1fr] gap-x-3 gap-y-1 text-sm">
                <dt className="text-ink-3">Now</dt>
                <dd className="text-ink-2">{p.asIs}</dd>
                <dt className="text-ink-3">To be</dt>
                <dd className="font-medium text-ink">{p.toBe}</dd>
              </dl>
              {p.options.length > 0 && (
                <ul className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
                  {p.options.map((o) => (
                    <li key={o.name}>
                      <span className={o.name === p.recommended ? 'font-semibold text-ink' : 'text-ink-2'}>{o.name}</span>
                      {o.name === p.recommended && <span className="text-ai"> (recommended)</span>}
                      <span className="block text-ink-3">{o.tradeoff}</span>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 text-sm text-ink-2">{p.why}</p>
              <ul className="mt-2 space-y-1 text-[14px]">
                {p.evidence.map((e, i) => {
                  const r = resolveEvidence(e, TRACKS)
                  return r ? (
                    <li key={i} className="flex gap-2 text-ink-3">
                      {r.accent && <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: r.accent }} aria-hidden />}
                      <span>
                        <span className="block text-ink-2">{r.label}</span>
                        <span className="block">{r.text}</span>
                      </span>
                    </li>
                  ) : null
                })}
              </ul>
            </Panel>
          ))}
        </div>
      </div>

      {result.problems.length > 0 && (
        <div className="max-w-3xl">
          <h3 className="font-display text-[1.3rem] font-medium text-ink">Checks that still fail</h3>
          <p className="mt-1 text-sm text-ink-2">The model's draft was checked against the track data and your scan. Treat the picks these name with care, or run it again.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-warn">
            {result.problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
