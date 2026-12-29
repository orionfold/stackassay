import { Briefing } from '@stackassay/lab-kit'
import { modelMigration } from '@stackassay/tracks'

export function Overview() {
  return <Briefing track={modelMigration} />
}
