import { Briefing } from '@stackassay/lab-kit'
import { agentSimulation } from '@stackassay/tracks'

export function Overview() {
  return <Briefing track={agentSimulation} />
}
