/**
 * Signal's explainer and explorables, shared by the site and Assay Platform:
 *   SignalExplainer  how a read works, as a stepped scene in five views (packages/tracks/src/explainers/signal.ts)
 *   CallSorter       three questions that put a claim in one of the four calls
 *   TrialNoise       the lab's recorded repeat trials (agent simulation, Experiment 5): pick two trials of the same
 *                    agent and see how far apart identical runs land, beside a one-point leaderboard gap
 * Every number comes from a recorded run. Nothing here calls a model.
 */
import { Panel, Segmented } from '@stackassay/lab-kit'
import { CallIcon } from './signal-icons'
import { SIGNAL_ROUTES, SIGNALS, signalExplainer, type SignalRoute } from '@stackassay/tracks'
import { useState } from 'react'
import { hubUrl } from './links'
import { ScenePanel } from './ScenePanel'
import NOISE from './trial-noise.gen.json'

const H2 = 'font-display text-[1.75rem] leading-tight font-medium text-ink'

export function SignalExplainer() {
  const e = signalExplainer
  return (
    <section id="how" aria-labelledby="how-h" className="mt-12 scroll-mt-32">
      <h2 id="how-h" className={H2}>
        How a read works
      </h2>
      <p className="mt-1 mb-4 max-w-3xl text-[16px] text-ink-2">Step through one recorded read, from the post and the references to a reply the check refused and the calls. Switch how the same story is drawn.</p>
      <ScenePanel
        scene={e.scene}
        frameTitle={`Explainer: ${e.scene.title}`}
        footer={
          <details className="p-4 text-sm">
            <summary className="cursor-pointer text-ink-2 hover:text-ink">Where these numbers come from ({e.sources.length})</summary>
            <ul className="mt-2 space-y-1.5 text-xs text-ink-2">
              {e.sources.map((s) => (
                <li key={s.claim} className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
                  <span className="sm:flex-1">{s.claim}</span>
                  <code className="shrink-0 text-ink-3">{s.from}</code>
                </li>
              ))}
            </ul>
          </details>
        }
      />
    </section>
  )
}

type Answer = 'yes' | 'no'
const YES_NO: { value: Answer; label: string }[] = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'No' },
]

/** The call three answers lead to; null while a question that matters is still open. Pure. */
export function callFor(changes: Answer | null, settled: Answer | null, canTest: Answer | null): SignalRoute | null {
  if (changes === 'no') return 'ignore'
  if (changes === null) return null
  if (settled === 'yes') return 'decide'
  if (settled === null) return null
  if (canTest === null) return null
  return canTest === 'yes' ? 'test' : 'watch'
}

export function CallSorter() {
  const [changes, setChanges] = useState<Answer | null>(null)
  const [settled, setSettled] = useState<Answer | null>(null)
  const [canTest, setCanTest] = useState<Answer | null>(null)
  const call = callFor(changes, settled, canTest)
  const route = SIGNAL_ROUTES.find((r) => r.id === call)
  const example = call ? SIGNALS.flatMap((s) => s.claims.map((c) => ({ c, s }))).find((x) => x.c.route === call) : null
  const Q = ({ n, text, value, set, show }: { n: number; text: string; value: Answer | null; set: (a: Answer) => void; show: boolean }) =>
    show ? (
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3 first:border-t-0">
        <p className="text-[16px] text-ink">
          <span className="mr-2 font-mono text-[14px] text-ink-3">{n}</span>
          {text}
        </p>
        <Segmented value={(value ?? '') as Answer} options={YES_NO} onChange={set} label={text} />
      </div>
    ) : null
  return (
    <Panel className="mt-6 max-w-3xl p-5">
      <h3 className="text-[17px] font-semibold text-ink">Make the call on a claim of your own</h3>
      <p className="mt-1 text-[15px] text-ink-2">Think of one claim from your feed this week, and answer up to three questions about it.</p>
      <div className="mt-3">
        <Q n={1} text="If it were true, would it change what you build or buy?" value={changes} set={(a) => (setChanges(a), setSettled(null), setCanTest(null))} show />
        <Q n={2} text="Has a recorded run already settled it?" value={settled} set={(a) => (setSettled(a), setCanTest(null))} show={changes === 'yes'} />
        <Q n={3} text="Could you settle it on your own tasks this week?" value={canTest} set={setCanTest} show={changes === 'yes' && settled === 'no'} />
      </div>
      <div aria-live="polite" className="mt-3 border-t border-line pt-4">
        {route ? (
          <>
            <p className="text-[15px] text-ink-3">The call</p>
            <p className="flex items-center gap-2.5 font-display text-[1.6rem] font-medium text-ink">
              <CallIcon call={route.id} size={22} />
              {route.label}
            </p>
            <p className="mt-1 text-[16px] text-ink-2">{route.means}</p>
            {example && (
              <p className="mt-3 text-[15px] text-ink-2">
                From the lab’s reads, a claim with this call:{' '}
                <a href={hubUrl(`signal/${example.s.id}/#${call}`)} className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
                  {example.c.text}
                </a>
              </p>
            )}
            <button type="button" onClick={() => (setChanges(null), setSettled(null), setCanTest(null))} className="mt-3 text-[15px] text-ink-2 underline underline-offset-2 hover:text-ink">
              Try another claim
            </button>
          </>
        ) : (
          <p className="text-[15px] text-ink-3">Answer the question above and the call shows here.</p>
        )}
      </div>
    </Panel>
  )
}

const pct = (n: number, of: number) => Math.round((n / of) * 100)
const passed = (row: string) => [...row].filter((c) => c === '1').length

/** Two trials of one agent: each trial's passes, the gap in points, and the tasks that flipped. Pure. */
export function compareTrials(a: string, b: string): { a: number; b: number; gap: number; flipped: number } {
  const of = a.length
  return { a: passed(a), b: passed(b), gap: Math.abs(pct(passed(a), of) - pct(passed(b), of)), flipped: [...a].filter((c, i) => c !== b[i]).length }
}

export function TrialNoise() {
  const [agent, setAgent] = useState(NOISE.agents[0].id)
  const [a, setA] = useState(0)
  const [b, setB] = useState(1)
  const data = NOISE.agents.find((x) => x.id === agent) ?? NOISE.agents[0]
  const of = NOISE.tasks
  const cmp = compareTrials(data.trials[a], data.trials[b])
  const trialOptions = data.trials.map((_, i) => ({ value: String(i), label: `Trial ${i + 1}` }))
  return (
    <section id="noise" aria-labelledby="noise-h" className="mt-12 scroll-mt-32">
      <h2 id="noise-h" className={H2}>
        One point, or noise?
      </h2>
      <p className="mt-1 max-w-3xl text-[16px] text-ink-2">
        Our lab ran each of three agents four times on the same {of} tasks with the same simulated user and nothing changed between trials. Pick an agent and two of its trials, and see how far apart identical runs land.
      </p>
      <Panel className="mt-4 max-w-4xl p-5">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Segmented value={agent} options={NOISE.agents.map((x) => ({ value: x.id, label: x.label }))} onChange={(v) => setAgent(v)} label="Agent" />
          <span className="flex items-center gap-2 text-[14.5px] text-ink-2">
            Compare
            <Segmented value={String(a)} options={trialOptions} onChange={(v) => setA(Number(v))} label="First trial" />
          </span>
          <span className="flex items-center gap-2 text-[14.5px] text-ink-2">
            with
            <Segmented value={String(b)} options={trialOptions} onChange={(v) => setB(Number(v))} label="Second trial" />
          </span>
        </div>
        <dl className="mt-5 grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-[14.5px] text-ink-2">Trial {a + 1}</dt>
            <dd className="font-mono text-[1.5rem] text-ink">
              {cmp.a} of {of}
            </dd>
          </div>
          <div>
            <dt className="text-[14.5px] text-ink-2">Trial {b + 1}</dt>
            <dd className="font-mono text-[1.5rem] text-ink">
              {cmp.b} of {of}
            </dd>
          </div>
          <div>
            <dt className="text-[14.5px] text-ink-2">Apart, same agent, nothing changed</dt>
            <dd className="font-mono text-[1.5rem] text-ink">{a === b ? 'the same trial' : `${cmp.gap} point${cmp.gap === 1 ? '' : 's'}`}</dd>
          </div>
        </dl>
        <div className="mt-5" role="img" aria-label={`${of} tasks: ${cmp.flipped} passed in one of the two trials and failed in the other`}>
          <div className="grid grid-cols-[repeat(20,minmax(0,1fr))] gap-1">
            {[...data.trials[a]].map((c, i) => {
              const other = data.trials[b][i]
              const kind = c !== other ? 'flip' : c === '1' ? 'pass' : 'fail'
              return <span key={i} className={`h-4 rounded-[2px] ${kind === 'flip' ? 'bg-warn' : kind === 'pass' ? 'bg-ai/70' : 'bg-line'}`} />
            })}
          </div>
        </div>
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14.5px] text-ink-2">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-3 rounded-[2px] bg-warn" />
            {cmp.flipped} of {of} tasks passed in one trial and failed in the other
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-3 rounded-[2px] bg-ai/70" />
            passed both
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-3 rounded-[2px] bg-line" />
            failed both
          </span>
        </p>
        <p className="mt-4 border-t border-line pt-4 text-[16px] text-ink">
          The lead that started this read is 1 point, on a different benchmark that runs each task three times and publishes no margin of error. Whether one point there is real is exactly what a repeat on your own tasks would tell you.
        </p>
        <p className="mt-2 text-[14px] text-ink-3">
          Recorded {NOISE.recordedAt}: τ²-bench’s {of} retail tasks, four trials per agent.{' '}
          <a href={hubUrl('tracks/agent-simulation/')} className="underline underline-offset-2 hover:text-ink">
            The experiment and every run
          </a>
        </p>
      </Panel>
    </section>
  )
}
