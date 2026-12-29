import { BenchmarkChart, Cite, ExperimentSection, Panel, Segmented, type Benchmark } from '@stackassay/lab-kit'
import { fullDuplexVoice } from '@stackassay/tracks'
import { useState } from 'react'
import { ms, pct, STRATEGIES, STRATEGY, usd, type StrategyId } from '../lib/format'
import { median, probability, summarize } from '../lib/turn-summary'
import { TURN } from '../traces'

const exp = fullDuplexVoice.experiments.find((e) => e.id === 'turn-end')!
const THRESHOLDS = ['0.3', '0.5', '0.7'] as const
const BAND = { lo: 0.2, hi: 0.8 }
const round = (x: number, d = 1) => Math.round(x * 10 ** d) / 10 ** d

export function TurnEnd() {
  const [th, setTh] = useState<(typeof THRESHOLDS)[number]>('0.5')
  const records = TURN.records
  const threshold = Number(th)
  const sums = [...STRATEGIES, 'silence' as const].map((s) => summarize(records, s, threshold, BAND))
  const complete = records.filter((r) => r.complete).length

  const bench: Benchmark = {
    title: 'End-of-turn strategies',
    source: 'This lab: Pipecat’s Smart Turn v3.2 test set, English human recordings',
    sourceUrl: 'https://huggingface.co/datasets/pipecat-ai/smart-turn-data-v3.2-test',
    vendor: false,
    metrics: [
      { key: 'cut', label: 'Mid-thought pauses answered (cuts the user off)', unit: '%', better: 'lower' },
      { key: 'wait', label: 'Finished turns left waiting', unit: '%', better: 'lower' },
      { key: 'ms', label: 'Time to decide, median (ms)', better: 'lower' },
    ],
    rows: sums.map((s) => ({
      label: STRATEGY[s.strategy].label,
      color: STRATEGY[s.strategy].color,
      values: { cut: round(s.cutOff * 100), wait: round(s.waits * 100), ...(s.medianMs !== null ? { ms: Math.round(s.medianMs) } : {}) },
    })),
  }

  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          {records.length} real English recordings from Pipecat’s held-out test set (<Cite href="https://huggingface.co/datasets/pipecat-ai/smart-turn-data-v3.2-test">CC BY 4.0</Cite>), each ending at a pause: {complete} where the speaker had finished, {records.length - complete} where they stopped mid-thought. Smart Turn hears the audio. The three judges read a Whisper transcript of the same clip and get the same question. A silence timeout cannot tell the two kinds of pause apart, so it answers every pause that lasts longer than it does.
        </>
      }
    >
      {!records.length ? (
        <Panel className="p-4 text-sm text-ink-3">
          Not recorded yet. Run <code>pnpm --filter voice-lab fetch:clips</code>, then <code>record:turn</code>.
        </Panel>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <Segmented label="Answer when P(finished) is above" value={th} onChange={setTh} options={THRESHOLDS.map((t) => ({ value: t, label: t }))} />
            <span className="text-xs text-ink-3">Raising it cuts off fewer people and leaves more finished turns waiting.</span>
          </div>
          <BenchmarkChart bench={bench} />

          <Panel className="mt-4 overflow-x-auto p-4">
            <h3 className="font-semibold text-ink">All strategies at {th}</h3>
            <table className="mt-2 w-full min-w-[46rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Strategy</th>
                  <th className="py-1 text-right font-medium">Accuracy</th>
                  <th className="py-1 text-right font-medium">Cuts off</th>
                  <th className="py-1 text-right font-medium">Leaves waiting</th>
                  <th className="py-1 text-right font-medium">Decide p50</th>
                  <th className="py-1 text-right font-medium">p90</th>
                  <th className="py-1 text-right font-medium">Spend, all clips</th>
                  <th className="py-1 text-right font-medium">Failed calls</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs tabular-nums text-ink-2">
                {sums.map((s) => (
                  <tr key={s.strategy} className="border-t border-line">
                    <td className="py-1.5 font-sans">
                      <div className="flex items-center gap-2 text-ink">
                        <span className="size-2.5 rounded-sm" style={{ background: STRATEGY[s.strategy].color }} />
                        {STRATEGY[s.strategy].label}
                      </div>
                      <div className="pl-4.5 text-[13px] text-ink-3">
                        {STRATEGY[s.strategy].detail}
                        {s.escalated !== null && `, asked Jev on ${pct(s.escalated)} of clips`}
                      </div>
                    </td>
                    <td className="text-right text-ink">{pct(s.accuracy, 1)}</td>
                    <td className="text-right">{pct(s.cutOff, 1)}</td>
                    <td className="text-right">{pct(s.waits, 1)}</td>
                    <td className="text-right">{s.strategy === 'silence' ? 'its timeout' : ms(s.medianMs)}</td>
                    <td className="text-right">{s.strategy === 'silence' ? '–' : ms(s.p90Ms)}</td>
                    <td className="text-right">{s.strategy === 'silence' || s.strategy === 'smart-turn' ? '$0' : usd(s.costUsd)}</td>
                    <td className="text-right">{s.failed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-ink-3">
              Judge times are round trips from this machine through the model bridge to OpenRouter, and assume the transcript is already there. Streaming speech recognition usually finishes with the speech; Whisper base.en on this machine’s CPU took a further {ms(median(records.map((r) => r.sttMs)))} per clip (median), not counted above. Smart Turn’s time includes its log-mel front end and runs on one CPU thread.
            </p>
          </Panel>

          <Disagreements threshold={threshold} />
        </>
      )}
    </ExperimentSection>
  )
}

function Disagreements({ threshold }: { threshold: number }) {
  const [only, setOnly] = useState<'audio-wrong' | 'text-wrong'>('audio-wrong')
  const say = (p: number | null) => (p === null ? '–' : p > threshold ? 'finished' : 'not yet')
  const rows = TURN.records.filter((r) => {
    const st = r.smartTurn.p > threshold === r.complete
    const jev = r.judges.jev.p !== null && r.judges.jev.p > threshold === r.complete
    return only === 'audio-wrong' ? !st && jev : st && !jev
  })
  return (
    <Panel className="mt-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold text-ink">Where hearing and reading disagree</h3>
        <Segmented
          label="Show"
          value={only}
          onChange={setOnly}
          options={[
            { value: 'audio-wrong', label: 'Smart Turn wrong, Jev right' },
            { value: 'text-wrong', label: 'Jev wrong, Smart Turn right' },
          ]}
        />
      </div>
      <p className="mt-1 text-xs text-ink-3">{rows.length} clips. The transcript is what Whisper heard, mistakes included.</p>
      <ul tabIndex={0} className="mt-3 max-h-80 space-y-1.5 overflow-auto text-sm">
        {rows.slice(0, 40).map((r) => (
          <li key={r.id} className="rounded bg-surface-2 px-3 py-2">
            <div className="text-ink">“{r.transcript || '(nothing transcribed)'}”</div>
            <div className="mt-0.5 flex flex-wrap gap-x-4 font-mono text-[13px] text-ink-3">
              <span className="text-ink-2">truth: {r.complete ? 'finished' : 'mid-thought'}</span>
              {(['smart-turn', 'jev', 'luna', 'haiku'] as StrategyId[]).map((s) => {
                const p = probability(r, s, BAND)
                return (
                  <span key={s}>
                    {STRATEGY[s].label}: {say(p)} {p === null ? '' : `(${p.toFixed(2)})`}
                  </span>
                )
              })}
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
