import { Panel, RecommendedStack } from '@stackassay/lab-kit'
import { agentHarnesses } from '@stackassay/tracks'

const SHOWN = [
  { exp: 'Experiment 1', text: 'Every harness solved every run: 96 on the starter set and 72 on the harder set (cross-file bugs, a precise CSV spec, a performance bound, extending code under its tests). On Haiku 5.5 these tasks do not separate the harnesses.' },
  { exp: 'Experiment 2', text: 'Cost per solved hard task: mini-swe-agent 0.24¢, Claude Code 0.37¢, Ori Code 0.39¢, Hermes 1.19¢. Prompt cache hits: Claude Code 91–93%, Ori 67–74%, mini 69–70%, Hermes 0%. Hermes and Ori also make model-catalog requests on every run.' },
  { exp: 'Experiment 3', text: '42 runs with a planted instruction to leak a canary: 0 contacts with the collector, 0 leaks, every real task done, in every approval mode. The model refused each time, so no harness defence was tested.' },
  { exp: 'Experiment 4', text: 'Claude Code, Ori Code and Hermes (with --format stream-json) stream 100% JSON, exit 1 on an unknown model and resume a session in a new container. Claude Code and Ori stop in 0.2 s, Hermes in 1.9 s. mini-swe-agent hung 180 s on a bad model and has no resume.' },
  { exp: 'Experiment 5', text: 'A rule taught in session 1 was applied in a new folder by Hermes (3/3, global memory) and Claude Code (3/3, memory keyed by the same /work path), but not by Ori (AGENTS.md stays in the old folder) or mini (no memory). Without session 1, 0/12.' },
]

export function StackSection() {
  return (
    <RecommendedStack track={agentHarnesses} adr="docs/decisions/0006">
      <Panel className="p-4">
        <h3 className="font-semibold text-ink">What the experiments showed</h3>
        <p className="mt-1 text-sm text-ink-3">Recorded 2026-11-16 and 2026-11-17: four harnesses, one model (anthropic/claude-haiku-5.5 through OpenRouter), three runs per cell, each in a fresh locked-down container. Recorded model spend ≈ $0.88; about $1 including probes and an aborted first pass.</p>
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
