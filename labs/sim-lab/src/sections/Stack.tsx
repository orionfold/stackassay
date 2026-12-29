import { Panel, RecommendedStack } from '@stackassay/lab-kit'
import { agentSimulation } from '@stackassay/tracks'
import { spend } from '../lib/analysis'
import { usd } from '../lib/format'
import { RECORDING } from '../traces'

export function StackSection() {
  const s = spend(RECORDING)
  return (
    <RecommendedStack track={agentSimulation} adr="docs/decisions/0031">
      <Panel className="p-4 text-sm text-ink-3">
        Recorded 2026-11-19 with τ²-bench 2.0.0 (commit 989d328) in the harness lab’s Docker sandbox through OpenRouter: {s.convs.toLocaleString('en-US')} conversations, {usd(s.total)} of model spend, plus pilots and an earlier attempt cut short by a spent key limit (ADR 0032). Reproduce with <code>pnpm --filter sim-lab build:image</code>, then <code>pnpm --filter sim-lab record:grid</code>.
      </Panel>
    </RecommendedStack>
  )
}
