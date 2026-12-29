import { Panel, RecommendedStack } from '@stackassay/lab-kit'
import { fullDuplexVoice } from '@stackassay/tracks'

const SHOWN = [
  { exp: 'Experiment 1', text: '538 real English recordings (Pipecat’s held-out test set). Smart Turn v3.2: 95.9% right, 5.4% of mid-thought pauses answered, ≈0.1 s on a CPU, free. Jev, Luna and Haiku on a Whisper transcript: 83–84%, cutting people off 27–33% of the time, in 0.17–0.9 s. Asking Jev only when Smart Turn was unsure (5% of clips) changed nothing measurable.' },
  { exp: 'Experiment 2', text: '60 labelled utterances spoken over the agent, synthesised and transcribed. A phrase list never talked over an interruption but stopped for 43% of backchannels. Haiku 95% (≈1.1 s), Luna 93% (≈0.34 s, 3 failed calls), Jev 92% (≈0.18 s). Whisper misheard many short words, which caused most model errors.' },
  { exp: 'Experiment 3', text: '8 spoken tasks × 4 setups × 3 runs with Haiku 5.5 and mock tools. When a change of mind waited for the agent’s turn, 15 of 18 runs executed a stale action before fixing it. Cancelling removed all of them. With no talker the user heard nothing for 6.5–7.7 s; a canned line answers at once, a Haiku talker in ≈0.7 s.' },
  { exp: 'Experiment 4', text: 'Last word to first word, from the medians: silence timeout + batch transcript + reply ≈ 2 s; Smart Turn + streaming transcript + reply ≈ 1 s; Smart Turn + instant acknowledgement ≈ 0.3 s. Live mode times each stage in the tab; speech start is measured there.' },
  { exp: 'Experiment 5', text: 'Scripted consent gate: disclosure, consent to use someone’s voice, the called party’s consent for AI-voice calls, and a spoken read-back before acting. Not legal advice.' },
]

export function StackSection() {
  return (
    <RecommendedStack track={fullDuplexVoice} adr="docs/decisions/0007">
      <Panel className="p-4">
        <h3 className="font-semibold text-ink">What the experiments showed</h3>
        <p className="mt-1 text-sm text-ink-3">Recorded 2026-11-17 on this machine’s CPU and through the model bridge to OpenRouter. Model spend for the track ≈ $0.10.</p>
        <ul className="mt-3 space-y-2 text-sm">
          {SHOWN.map((s) => (
            <li key={s.exp} className="flex gap-3">
              <span className="w-12 shrink-0 font-mono text-xs text-ink-3">{s.exp}</span>
              <span className="text-ink-2">{s.text}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </RecommendedStack>
  )
}
