import { Briefing } from '@stackassay/lab-kit'
import { softwareFactories } from '@stackassay/tracks'

export function Overview() {
  return <Briefing track={softwareFactories} />
}
