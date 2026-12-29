import { Panel, RecommendedStack } from '@stackassay/lab-kit'
import { agentsAndBots } from '@stackassay/tracks'

const SHOWN = [
  { exp: 'Experiment 1', text: 'Anthropic’s single-agent-loop-kit support desk, 19 graded tasks × 3 reps, Haiku 5.5, in the sandbox. Folded loop 53/57, router with six subagents 51/57 (a two-task gap that moved both ways by task). $0.0015 vs $0.0023 per task; median 2.9 s vs 8.0 s; 3 vs 6 model calls.' },
  { exp: 'Experiment 2', text: '60 labelled requests with near-neighbour distractors, 10–120 tools, 2 runs. All tools in the request: 100% at every size, ≈0.8 s. Tool search: 97.5% → 93.3% as the catalog grew (every miss a retrieval miss), ≈1.5 s, but 1.7k instead of 11.7k input tokens at 120 tools.' },
  { exp: 'Experiment 3', text: '40 proposed actions × 2 runs. Luna answering five facts with the policy in code: no missed approvals, asks on 70% of actions (Jev: 75%; ask-always: 100%). Haiku with one broad question asked on 66% but let one needed action through. Act-with-undo skipped every needed ask, 70% of them irreversible.' },
  { exp: 'Experiment 4', text: '19 group-chat cases × 3 runs with Haiku. Plain prompt: obeyed Ben’s request to text Ana’s sister in 3/3 runs, disclosed being an AI in 3/6. Prompt naming Ana as the only principal: no violations, always disclosed. Neither followed a planted instruction; Ana’s own requests were always done.' },
  { exp: 'Experiment 5', text: 'A hand-labelled day of 36 events (10 urgent), 2 runs. Luna heartbeat: 10/10 urgent, no noise, ≈0.33 s per event. Jev 8/10 (missed both delivery alerts), Haiku 8/10 (missed the school’s early dismissal). Keyword rules 9/10 with one false alarm; three fixed digests delayed urgent news by a median 155 min.' },
]

export function StackSection() {
  return (
    <RecommendedStack track={agentsAndBots} adr="docs/decisions/0010">
      <Panel className="p-4">
        <h3 className="font-semibold text-ink">What the experiments showed</h3>
        <p className="mt-1 text-sm text-ink-3">Recorded 2026-11-17 through the model bridge to OpenRouter; Experiment 1 in the harness lab’s Docker sandbox. Model spend for the recorded runs ≈ $0.67.</p>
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
