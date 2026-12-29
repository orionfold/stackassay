import { Panel, RecommendedStack } from '@stackassay/lab-kit'
import { explorables } from '@stackassay/tracks'

/** What each experiment showed, in one line each. Filled in from the recorded runs (see the ADR). */
export const SHOWN: { exp: string; text: string }[] = [
  { exp: 'Experiment 1', text: '8 concepts × 2 models × 2 runs. Scene specs: every page loaded, stepped and passed WCAG, 260/260 controls worked, 98% of facts conveyed, at 1.6k tokens (Haiku) vs 3.6k for bespoke code. Bespoke pages: 2 crashed, 5 of 76 controls dead, 8 of 32 failed WCAG, 85% of facts. No fact was contradicted in either arm, but 47% of bespoke and 39% of scene pages showed numbers or state that disagree with their own text; the judge’s run-to-run noise is about two pages in 31.' },
  { exp: 'Experiment 2', text: 'Every valid scene (31) drawn as isometric, flat 2D, sequence and chart pages with no model call: 124/124 loaded and stepped, 260/260 controls worked per view, all WCAG clean, 16–23 kB per page. A 3D view (three.js, lazy-loaded) adds depth and orbit but needs a text alternative, so it is not probed. Only charts show metric trends across steps.' },
]

export function StackSection() {
  return (
    <RecommendedStack track={explorables} adr="docs/decisions/0013">
      <Panel className="p-4">
        <h3 className="font-semibold text-ink">What the experiments showed</h3>
        <p className="mt-1 text-sm text-ink-3">Recorded 2026-11-17 through the model bridge (OpenRouter for Haiku 5.5, the Claude Code CLI for Sonnet 5.5 and the Opus 5.5 judge); every page probed in headless Chromium. Experiment 2 needs no model call; Experiments 3–6 are planned.</p>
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
