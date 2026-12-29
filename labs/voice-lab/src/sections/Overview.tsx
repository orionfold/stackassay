import { Briefing } from '@stackassay/lab-kit'
import { fullDuplexVoice } from '@stackassay/tracks'

export function Overview() {
  return <Briefing track={fullDuplexVoice} />
}
