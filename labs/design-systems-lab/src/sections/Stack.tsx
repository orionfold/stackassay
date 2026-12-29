import { Panel, RecommendedStack } from '@stackassay/lab-kit'
import { designSystems } from '@stackassay/tracks'

/** What each experiment showed, in one line each. Filled in from the recorded runs (see the ADR). */
export const SHOWN: { exp: string; text: string }[] = [
  { exp: 'Experiment 1', text: 'Primer, 8 briefs × 2 runs, Haiku 5.5. Answers with nothing invented: no context 19%, Primer’s own 48 KB guide file 38%, a manifest generated from components.json 81%, MCP-style lookup tools 94%. With no context, 75% of answers used Box, removed in Primer React v38. Lookups used 14.4k input tokens (vs 19.9k for the manifest) but took 9.3 s vs 3.1 s.' },
  { exp: 'Experiment 2', text: 'One 15-component catalog in Primer, Fluent 2, Carbon and hand-written HTML. All four rendered the 4 reference specs and the 32 model-written specs with zero WCAG A/AA violations, and 12 of 15 components native in each library. Weight over a plain page: Fluent +72 kB, Carbon +136 kB, Primer +137 kB gzip.' },
  { exp: 'Experiment 3', text: 'Same briefs, no accessibility prompting. Raw HTML passed WCAG A/AA in 75% (Haiku 5.5) and 94% (Sonnet 5.5) of pages; every catalog spec rendered with Primer passed, with about half the output tokens.' },
  { exp: 'Experiment 4', text: 'Terrazzo and Style Dictionary 5 read all 16 DTCG 2025.10 fixture features and reproduced 89.4% and 89.8% of GitHub’s shipped Primer CSS from the raw token files. The misses were Primer’s own extensions. Style Dictionary’s CSS moves display-p3 into sRGB (ΔE 1.48). Primer’s guide pairs fgColor-default with the attention emphasis background at 3.25:1.' },
  { exp: 'Experiment 5', text: '4 invented brands × 2 runs × 2 models. Generic fonts: brief only 11/16 pages, anti-generic guidance 0/16 but Fraunces on 11/16, brand DESIGN.md 0/16 with brand fonts on 16/16 and 90% of colors on brand. No violet anywhere.' },
]

export function StackSection() {
  return (
    <RecommendedStack track={designSystems} adr="docs/decisions/0012">
      <Panel className="p-4">
        <h3 className="font-semibold text-ink">What the experiments showed</h3>
        <p className="mt-1 text-sm text-ink-3">Recorded 2026-11-17 through the model bridge (OpenRouter for Haiku 5.5, the Claude Code CLI for Sonnet 5.5); axe-core audits run live in the browser. OpenRouter spend ≈ $0.28.</p>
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
