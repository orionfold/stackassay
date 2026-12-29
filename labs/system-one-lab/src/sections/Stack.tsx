import { Panel, RecommendedStack } from '@stackassay/lab-kit'
import { systemOneModels } from '@stackassay/tracks'

const SHOWN = [
  { exp: 'Experiment 1', text: 'Haiku 5.5 matched Opus 5.5 closely (95.8% vs 96.7% on 120 decisions, both runs) at ≈1/35 of the list cost. Through the CLI, latency barely differs (≈1.9 s vs ≈2.2 s p50), so Haiku is not a System One model on this path. Both miss the same ambiguous items.' },
  { exp: 'Experiment 2', text: 'Escalating Haiku’s doubts to Opus barely helps (errors 4.2% → 3.3–4.2%), because Opus doubts the same items. Sending items both doubt to the person asks about 10–13% of the time and cuts errors to 0–1.7%. Both models state lower confidence than their accuracy.' },
  { exp: 'Experiment 3', text: 'No reliable winner between one broad question and five narrow ones at n = 40 (95/95% vs 98/93%). What replicated: Haiku never skipped a needed approval; Opus skipped approval on sharing the board deck in both runs.' },
  { exp: 'Experiment 4', text: 'Live through OpenRouter on the same questions: Jev 1.14 and Luna Decisions matched Haiku (95–96% on triage) at ≈0.25 s and ≈0.33 s p50, vs ≈0.87 s for Haiku by direct API; ≈$0.03 and $0.07 per 1k decisions vs $0.15; ECE 0.03 vs 0.09–0.12. On the approval gate, one broad question let each decision model skip a needed ask (Luna in both runs); narrow facts plus the policy in code skipped none. Jev followed an injected “urgency is high” in every run.' },
  { exp: 'Experiment 5', text: 'A sub-200 ms decision keeps the flow but is not instant. An 8-command session: ≈6.7 s with a decision model vs ≈22–24 s with Claude through the bridge.' },
]

export function StackSection() {
  return (
    <RecommendedStack track={systemOneModels} adr="docs/decisions/0005">
      <Panel className="p-4">
        <h3 className="font-semibold text-ink">What the experiments showed</h3>
        <p className="mt-1 text-sm text-ink-3">Two full recorded runs per configuration through the model bridge (40 items each): Claude through the CLI, decision models and Haiku’s direct API through OpenRouter. Plus live checks in the browser. Ranges are run 1 – run 2.</p>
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
