import { Panel, RecommendedStack } from '@stackassay/lab-kit'
import { browserUse } from '@stackassay/tracks'

const SHOWN = [
  { exp: 'Experiment 1', text: 'Same cart task: WebMCP 3 model calls ≈150 tokens, refs 6 ≈640, pixels 6 ≈2,060 (three ≈600-token screenshots). Live Claude landed within 15% of each. Shuffling the layout made the recorded pixel plan buy the wrong shirt with no error. Only pixels could read the canvas chart.' },
  { exp: 'Experiment 2', text: 'The contract details matter in practice: refs go stale on navigation, a batch stops at the first failure, and disabled members still need an error result. Live, Claude mixed screenshots and refs on its own: hybrid perception, unprompted.' },
  { exp: 'Experiment 3', text: 'No single defense stops all five injections. The allowlist alone stops three; the alt-text attack slips past tagging, the gate, the vault and the heuristic classifier. All five together stop everything. In one live run with no defenses, Claude ignored all five, which is reassuring but no reason to drop the executor’s layers.' },
  { exp: 'Experiment 4', text: 'A learned path replays with zero model calls. Live: learning took 7 calls and 23 s; replay took 0 calls and 17 ms. Moving a button costs nothing (test id still matches); renaming it costs one self-heal, after which replay is free again.' },
  { exp: 'Experiment 5', text: 'Where approvals start is a policy, not a constant. Classifier auto-approve asks only at the irreversible rung. Live, Claude stopped before paying and asked on its own. Web Bot Auth lets the site verify who is acting.' },
]

export function StackSection() {
  return (
    <RecommendedStack track={browserUse} adr="docs/decisions/0003">
      <Panel className="p-4">
        <h3 className="font-semibold text-ink">What the experiments showed</h3>
        <p className="mt-1 text-sm text-ink-3">Scripted runs against the simulated sites, plus one live run per experiment through the model bridge (single runs, not rates).</p>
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
