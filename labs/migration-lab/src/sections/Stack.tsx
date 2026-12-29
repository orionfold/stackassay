import { Panel, RecommendedStack } from '@stackassay/lab-kit'
import { modelMigration } from '@stackassay/tracks'
import { day } from '../lib/analysis'
import { RECORDING } from '../traces'

export function StackSection() {
  return (
    <RecommendedStack track={modelMigration} adr="docs/decisions/0041">
      <Panel className="p-4 text-sm text-ink-3">
        Recorded {day(RECORDING.recordedOn)} through OpenRouter: {RECORDING.calls.toLocaleString('en-US')} calls for ${RECORDING.usd.toFixed(2)} by the provider’s records. The runner, the checks and the reports are the engine of the Model migration Stack ({RECORDING.engine.split('@')[1]}), a product Stack Assay is building for this job. Every raw answer is in <code>labs/migration-lab/records</code> and each pair’s report in <code>labs/migration-lab/reports</code>, so the grading can be repeated without it.
      </Panel>
    </RecommendedStack>
  )
}
