import { AppShell, useLiveAvailable } from '@stackassay/lab-kit'
import { Delegation } from './sections/Delegation'
import { Injection } from './sections/Injection'
import { Loop } from './sections/Loop'
import { Overview } from './sections/Overview'
import { Perception } from './sections/Perception'
import { Replay } from './sections/Replay'
import { StackSection } from './sections/Stack'

const NAV = [
  { id: 'briefing', label: 'Briefing' },
  { id: 'perception', label: 'Perception' },
  { id: 'loop', label: 'Agent loop' },
  { id: 'injection', label: 'Injection' },
  { id: 'replay', label: 'Replay' },
  { id: 'delegation', label: 'Delegation' },
  { id: 'stack', label: 'Recommended stack' },
]

export default function App() {
  const liveOk = useLiveAvailable()
  return (
    <AppShell
      brand="Browser use"
      brandSub="lab"
      nav={NAV}
      liveOk={liveOk}
      footer="Track 2, research compiled 2026-11-16, executor mirrors browser_toolset_20260801, simulated sites in sandboxed frames, scripted traces are scripted references, executed for real, Web Bot Auth via Cloudflare's web-bot-auth"
    >
      <Overview />
      <Perception liveOk={liveOk} />
      <Loop liveOk={liveOk} />
      <Injection liveOk={liveOk} />
      <Replay liveOk={liveOk} />
      <Delegation liveOk={liveOk} />
      <StackSection />
    </AppShell>
  )
}
