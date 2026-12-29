import { AppShell, useLiveAvailable } from '@stackassay/lab-kit'
import { Overview } from './sections/Overview'
import { StackSection } from './sections/Stack'
import { TalkerThinker } from './sections/TalkerThinker'
import { BargeIn } from './sections/BargeIn'
import { Consent } from './sections/Consent'
import { Latency } from './sections/Latency'
import { TurnEnd } from './sections/TurnEnd'

const NAV = [
  { id: 'briefing', label: 'Briefing' },
  { id: 'turn-end', label: 'Turn end' },
  { id: 'barge-in', label: 'Barge-in' },
  { id: 'talker-thinker', label: 'Talker' },
  { id: 'latency-budget', label: 'Latency' },
  { id: 'consent', label: 'Consent' },
  { id: 'stack', label: 'Recommended stack' },
]

export default function App() {
  const liveOk = useLiveAvailable()
  return (
    <AppShell brand="Voice" brandSub="lab" nav={NAV} liveOk={liveOk} footer="Track 5, research compiled 2026-11-16, verified and measured 2026-11-17">
      <Overview />
      <TurnEnd />
      <BargeIn />
      <TalkerThinker />
      <Latency />
      <Consent />
      <StackSection />
    </AppShell>
  )
}
