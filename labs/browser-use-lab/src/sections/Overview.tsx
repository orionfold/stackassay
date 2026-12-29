import { Briefing } from '@stackassay/lab-kit'
import { browserUse } from '@stackassay/tracks'

export function Overview() {
  return <Briefing track={browserUse} />
}
