import { BenchmarkChart, ExperimentSection, Panel, Segmented, type Benchmark } from '@stackassay/lab-kit'
import { fullDuplexVoice } from '@stackassay/tracks'
import { useState } from 'react'
import { decide, summarizeBarge, type BargeClassifier } from '../lib/barge-summary'
import { ms, pct, usd } from '../lib/format'
import { median } from '../lib/turn-summary'
import { BARGE } from '../traces'

const exp = fullDuplexVoice.experiments.find((e) => e.id === 'barge-in')!

const CLASSIFIERS: { id: BargeClassifier; label: string; detail: string; color: string }[] = [
  { id: 'rule', label: 'Phrase list', detail: 'stop unless every word is a known backchannel', color: '#8a867e' },
  { id: 'haiku', label: 'Haiku 5.5', detail: 'chat API, same question', color: '#0f9d8a' },
  { id: 'jev', label: 'Jev 1.14', detail: 'Decisions API', color: '#6f7d1c' },
  { id: 'luna', label: 'Luna Decisions', detail: 'Decisions API', color: '#c2255c' },
]
const round = (x: number) => Math.round(x * 1000) / 10

export function BargeIn() {
  const records = BARGE.records
  const sums = CLASSIFIERS.map((c) => ({ ...c, s: summarizeBarge(records, c.id) }))
  const bench: Benchmark = {
    title: 'Backchannel or interruption',
    source: 'This lab: 60 hand-labelled utterances, synthesised with macOS voices and transcribed by Whisper',
    sourceUrl: 'https://github.com/pipecat-ai/smart-turn',
    vendor: false,
    metrics: [
      { key: 'missed', label: 'Interruptions talked over', unit: '%', better: 'lower' },
      { key: 'false', label: 'Backchannels that stop the agent', unit: '%', better: 'lower' },
      { key: 'ms', label: 'Time to decide, median (ms)', better: 'lower' },
    ],
    rows: sums.map(({ label, color, s }) => ({ label, color, values: { missed: round(s.missedInterrupts), false: round(s.falseStops), ms: Math.round(s.medianMs ?? 0) } })),
  }
  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          {records.length || 60} short things a user says while the agent is talking, half backchannels (“mm-hm”, “no, go on”) and half real interruptions (“wait, which one?”, a bare “no” after “I’ll book the 9 am flight”). Each was synthesised with one of eight macOS voices and transcribed by Whisper base.en, so recognition errors are real. Each classifier sees the agent’s sentence in progress and the transcript. The labels and the phrase list were both written by the author, which flatters the phrase list.
        </>
      }
    >
      {!records.length ? (
        <Panel className="p-4 text-sm text-ink-3">Not recorded yet. Run <code>pnpm --filter voice-lab record:barge</code>.</Panel>
      ) : (
        <>
          <BenchmarkChart bench={bench} />
          <Panel className="mt-4 overflow-x-auto p-4">
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Classifier</th>
                  <th className="py-1 text-right font-medium">Accuracy</th>
                  <th className="py-1 text-right font-medium">Talks over</th>
                  <th className="py-1 text-right font-medium">Stops needlessly</th>
                  <th className="py-1 text-right font-medium">Decide p50</th>
                  <th className="py-1 text-right font-medium">Spend</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs tabular-nums text-ink-2">
                {sums.map(({ id, label, detail, color, s }) => (
                  <tr key={id} className="border-t border-line">
                    <td className="py-1.5 font-sans">
                      <div className="flex items-center gap-2 text-ink">
                        <span className="size-2.5 rounded-sm" style={{ background: color }} />
                        {label}
                      </div>
                      <div className="pl-4.5 text-[13px] text-ink-3">{detail}</div>
                    </td>
                    <td className="text-right text-ink">{pct(s.accuracy, 1)}</td>
                    <td className="text-right">{pct(s.missedInterrupts, 1)}</td>
                    <td className="text-right">{pct(s.falseStops, 1)}</td>
                    <td className="text-right">{id === 'rule' ? '≈0 ms' : ms(s.medianMs)}</td>
                    <td className="text-right">{id === 'rule' ? '$0' : usd(s.costUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-ink-3">
              Add speech recognition to every row: Whisper took {ms(median(records.map((r) => r.sttMs)))} per utterance here (median); a streaming recogniser has partial text sooner. Judge times are round trips through the model bridge to OpenRouter.
            </p>
          </Panel>
          <Items />
        </>
      )}
    </ExperimentSection>
  )
}

function Items() {
  const [show, setShow] = useState<'errors' | 'all'>('errors')
  const rows = BARGE.records.filter((r) => show === 'all' || CLASSIFIERS.some((c) => decide(r, c.id) !== (r.label === 'interrupt')))
  return (
    <Panel className="mt-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold text-ink">Utterances</h3>
        <Segmented
          label="Show"
          value={show}
          onChange={setShow}
          options={[
            { value: 'errors', label: 'Any classifier wrong' },
            { value: 'all', label: 'All' },
          ]}
        />
      </div>
      <ul tabIndex={0} className="mt-3 max-h-96 space-y-1.5 overflow-auto text-sm">
        {rows.map((r) => (
          <li key={r.id} className="rounded bg-surface-2 px-3 py-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="text-ink">
                said “{r.user}” → heard “{r.transcript || '(nothing)'}”
              </span>
              <span className="font-mono text-[13px] text-ink-3">
                {r.label === 'interrupt' ? 'interruption' : 'backchannel'}, {r.voice}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap gap-x-4 font-mono text-[13px]">
              {CLASSIFIERS.map((c) => {
                const d = decide(r, c.id)
                const right = d === (r.label === 'interrupt')
                return (
                  <span key={c.id} className={right ? 'text-ink-3' : 'font-semibold text-warn'}>
                    {c.label}: {d === null ? 'failed' : d ? 'stop' : 'keep talking'}
                    {c.id !== 'rule' && r.judges[c.id].p !== null && ` (${r.judges[c.id].p!.toFixed(2)})`}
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
