import { Panel } from '@stackassay/lab-kit'
import { ms } from '../lib/format'
import { median } from '../lib/turn-summary'
import { DUPLEX, TURN } from '../traces'

const GATE_MS = 200
const SILENCE_MS = 800

/**
 * The time to first words for three ways of building a cascaded turn, assembled from medians recorded in
 * Experiments 1 and 3. Speech start (text-to-speech) is not included: it is measured per turn in Live mode.
 */
export function Budget() {
  const st = median(TURN.records.map((r) => r.smartTurn.featureMs + r.smartTurn.modelMs))
  const whisper = median(TURN.records.map((r) => r.sttMs))
  const talkerReplies = DUPLEX.runs.filter((r) => r.arch === 'model-talker').map((r) => r.firstResponseMs).filter((x): x is number => x !== null)
  const reply = median(talkerReplies)
  if (st === null || whisper === null || reply === null) {
    return <Panel className="p-4 text-sm text-ink-3">The budget needs Experiments 1 and 3 recorded (<code>record:turn</code>, <code>record:duplex</code>).</Panel>
  }
  const rows = [
    {
      label: 'Silence timeout, batch transcript, model reply',
      parts: [
        { stage: `Silence timeout (${SILENCE_MS} ms)`, ms: SILENCE_MS, color: '#8a867e' },
        { stage: 'Whisper base.en on the finished clip', ms: whisper, color: '#0b63b6' },
        { stage: 'Haiku 5.5 short reply', ms: reply, color: '#0f9d8a' },
      ],
    },
    {
      label: 'Smart Turn, streaming transcript, model reply',
      parts: [
        { stage: `Silence gate (${GATE_MS} ms)`, ms: GATE_MS, color: '#8a867e' },
        { stage: 'Smart Turn v3.2', ms: st, color: '#b4651b' },
        { stage: 'Haiku 5.5 short reply', ms: reply, color: '#0f9d8a' },
      ],
    },
    {
      label: 'Smart Turn, then an instant acknowledgement',
      parts: [
        { stage: `Silence gate (${GATE_MS} ms)`, ms: GATE_MS, color: '#8a867e' },
        { stage: 'Smart Turn v3.2', ms: st, color: '#b4651b' },
      ],
    },
  ]
  const max = Math.max(...rows.map((r) => r.parts.reduce((a, p) => a + p.ms, 0)))
  const legend = [...new Map(rows.flatMap((r) => r.parts).map((p) => [p.stage, p.color])).entries()]
  return (
    <Panel className="p-4">
      <h3 className="font-semibold text-ink">Time from the user’s last word to the agent’s first word</h3>
      <p className="mt-1 text-xs text-ink-3">
        Medians: Smart Turn and Whisper from Experiment 1 ({TURN.records.length} clips, this machine’s CPU); Haiku’s reply is the talker’s first sentence in Experiment 3 ({talkerReplies.length} runs, through the bridge to OpenRouter). Streaming recognition is taken as ready when speech ends. Starting speech synthesis is not included.
      </p>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-ink-2" aria-label="Legend">
        {legend.map(([stage, color]) => (
          <span key={stage} className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: color }} />
            {stage}
          </span>
        ))}
      </div>
      <div className="mt-3 space-y-3">
        {rows.map((r) => {
          const total = r.parts.reduce((a, p) => a + p.ms, 0)
          let x = 0
          return (
            <div key={r.label}>
              <div className="flex justify-between text-sm">
                <span className="text-ink-2">{r.label}</span>
                <span className="font-mono tabular-nums text-ink">{ms(total)}</span>
              </div>
              <div className="relative mt-1 h-4 w-full rounded bg-surface-2" role="img" aria-label={`${r.label}: ${ms(total)}`}>
                {r.parts.map((p) => {
                  const left = x
                  x += p.ms
                  return (
                    <span
                      key={p.stage}
                      title={`${p.stage}: ${ms(p.ms)}`}
                      className="absolute top-0 h-full border-r-2 border-surface first:rounded-l last:rounded-r"
                      style={{ left: `${(left / max) * 100}%`, width: `${(p.ms / max) * 100}%`, background: p.color }}
                    />
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </Panel>
  )
}
