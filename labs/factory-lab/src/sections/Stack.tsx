import { Panel, RecommendedStack } from '@stackassay/lab-kit'
import { softwareFactories } from '@stackassay/tracks'

const SHOWN = [
  { exp: 'Experiment 1', text: 'Six ticket-style tasks, normal tickets, Haiku 5.5, 3 runs each. One agent: 18/18, 0.47¢ and a median 27 s per run. Planner, builder and reviewer pipeline: 18/18, 1.78¢ and 99 s. Planning was the largest cost; reviewers asked for changes in 2 of 18 runs, both already passing.' },
  { exp: 'Experiment 2', text: 'Same tasks, one run per task for Sonnet arms. All passed. Cost per pass: one Haiku agent 0.47¢, one Sonnet agent 5.38¢, Haiku plans and reviews with Sonnet building (Warp’s pattern) 8.73¢, Sonnet plans and reviews with Haiku building 10.26¢.' },
  { exp: 'Experiment 3', text: '18 planted bugs and 6 clean changes, diff-only review, 3 runs. Haiku 5.5 and Sonnet 5.5 each flagged 54/54 bugged diffs and 7/18 clean ones. 0.07¢ against 1.18¢ per review.' },
  { exp: 'Experiment 4', text: 'All 90 runs ended with the agent’s own tests green; 2 failed the hidden check (thin tickets on the config task, booleans yes/no/on/off missed, with tests that agreed).' },
  { exp: 'Experiment 5', text: 'One Haiku agent, 3 runs per task and ticket. Thin 16/18, normal 18/18, detailed 18/18, at 0.47–0.51¢ a run.' },
]

export function StackSection() {
  return (
    <RecommendedStack track={softwareFactories} adr="docs/decisions/0025">
      <Panel className="p-4">
        <h3 className="font-semibold text-ink">What the experiments showed</h3>
        <p className="mt-1 text-sm text-ink-3">Recorded 2026-11-18: Claude Code 2.1.326 in the harness lab’s Docker sandbox through OpenRouter, review calls straight to OpenRouter. Model spend for the recorded runs ≈ $3.21, including a pilot and re-recorded reviews.</p>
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
