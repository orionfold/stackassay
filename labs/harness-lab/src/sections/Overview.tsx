import { Briefing } from '@stackassay/lab-kit'
import { agentHarnesses } from '@stackassay/tracks'

export function Overview() {
  return <Briefing track={agentHarnesses} />
}
