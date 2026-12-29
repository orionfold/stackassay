import { ExperimentSection, Panel, Segmented, Stat } from '@stackassay/lab-kit'
import { systemOneModels } from '@stackassay/tracks'
import { useMemo, useState } from 'react'
import { calibration, route } from '../decision/metrics'
import { CascadeChart, ReliabilityChart } from '../lib/charts'
import { COLORS, MODEL_LABEL, ms, pct } from '../lib/format'
import { useRuns } from '../lib/runs'
import { summarize } from '../lib/summary'
import { FAST, SLOW } from './FastSlow'

const exp = systemOneModels.experiments.find((e) => e.id === 'handoff')!
const THRESHOLDS = Array.from({ length: 11 }, (_, i) => +(0.5 + i * 0.05).toFixed(2))

export function Handoff() {
  const runs = useRuns()
  const fastState = runs.get(FAST)
  const slowState = runs.get(SLOW)
  const fast = useMemo(() => summarize(fastState.traces), [fastState.traces])
  const slow = useMemo(() => summarize(slowState.traces), [slowState.traces])
  const [threshold, setThreshold] = useState(0.7)
  const [policy, setPolicy] = useState<'slow' | 'person'>('person')
  const askPerson = policy === 'person'

  const curve = useMemo(
    () => THRESHOLDS.map((t) => {
      const r = route(fast.scored, slow.scored, t, askPerson)
      return { threshold: t, fastShare: r.fast, errorRate: r.errorRate, meanApiMs: r.meanApiMs }
    }),
    [fast.scored, slow.scored, askPerson],
  )
  const now = route(fast.scored, slow.scored, threshold, askPerson)
  const fastOnly = route(fast.scored, slow.scored, 0, false)
  const slowOnly = slow.decisions.length ? 1 - slow.accuracy : 0

  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          Haiku answers every item first. If any of its three answers on an item states p below the threshold, the item escalates. Choose where it goes: to Opus, or to Opus and then to <b>the person</b> if Opus is unsure too. This re-analyses Experiment 1’s traces (recorded, or your latest live run). The probabilities are what the model stated, not calibrated probabilities, so check the right-hand chart before trusting a threshold.
        </>
      }
    >
      <Panel className="p-4">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-ink-2">
            Threshold
            <input type="range" min={0.5} max={1} step={0.05} value={threshold} onChange={(e) => setThreshold(+e.target.value)} className="w-40 accent-[var(--ink)]" aria-label="Confidence threshold" />
            <span className="w-10 font-mono tabular-nums text-ink">{threshold.toFixed(2)}</span>
          </label>
          <Segmented<'slow' | 'person'>
            label="Escalation policy"
            value={policy}
            onChange={setPolicy}
            options={[
              { value: 'slow', label: 'Escalate to Opus' },
              { value: 'person', label: 'Opus, then the person' },
            ]}
          />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-2 text-center sm:grid-cols-5">
          <Stat label="Kept by Haiku" value={pct(now.fast)} />
          <Stat label="Sent to Opus" value={pct(now.slow)} />
          <Stat label="Asked the person" value={pct(now.person)} />
          <Stat label="Error rate" value={pct(now.errorRate, 1)} />
          <Stat label="Mean API / item" value={ms(now.meanApiMs)} />
        </dl>
        <div className="mt-2 flex h-3 overflow-hidden rounded-full" aria-label="Where items went">
          {[
            { v: now.fast, c: COLORS.fast, l: 'Haiku' },
            { v: now.slow, c: COLORS.slow, l: 'Opus' },
            { v: now.person, c: COLORS.person, l: 'Person' },
          ].map((s) => s.v > 0 && <span key={s.l} title={`${s.l}: ${pct(s.v)}`} style={{ width: pct(s.v), background: s.c }} className="border-r-2 border-surface last:border-r-0" />)}
        </div>
        <p className="mt-2 text-xs text-ink-3">
          Baselines: Haiku alone {pct(fastOnly.errorRate, 1)} errors, Opus alone {pct(slowOnly, 1)} errors. A person is assumed to answer correctly.
        </p>
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel className="p-4">
          <CascadeChart points={curve} current={threshold} colors={{ share: COLORS.fast, error: COLORS.slow }} />
        </Panel>
        <Panel className="p-4">
          <ReliabilityChart
            series={[
              { label: `${MODEL_LABEL[FAST.model]} (ECE ${fast.ece.toFixed(3)})`, color: COLORS.fast, bins: calibration(fast.decisions) },
              { label: `${MODEL_LABEL[SLOW.model]} (ECE ${slow.ece.toFixed(3)})`, color: COLORS.slow, bins: calibration(slow.decisions) },
            ]}
          />
        </Panel>
      </div>

      <Panel className="mt-4 p-4 text-sm text-ink-2">
        <h3 className="font-semibold text-ink">What to look for</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Haiku’s and Opus’s misses fall on the same ambiguous items (a newsletter unsubscribe, declining meetings, exporting contacts to a local file). Escalating those to a bigger model doesn’t fix them, because the question is what is unclear, not the model.</li>
          <li>With “Opus, then the person”, the items both models are unsure about go to the person. That is the approval gate from the browser use track, driven by confidence instead of a fixed rule.</li>
          <li>Each item escalated to Opus pays for two calls. Through the CLI that roughly doubles the wait, because Haiku is not much faster than Opus here.</li>
        </ul>
      </Panel>
    </ExperimentSection>
  )
}
