import { AppShell, useLiveAvailable } from '@stackassay/lab-kit'
import { Arena } from './sections/Arena'
import { Behaviors } from './sections/Behaviors'
import { IntraTurn } from './sections/IntraTurn'
import { Overview } from './sections/Overview'
import { Spectrum } from './sections/Spectrum'
import { StackSection } from './sections/Stack'

const NAV = [
  { id: 'briefing', label: 'Briefing' },
  { id: 'arena', label: 'Format Arena' },
  { id: 'spectrum', label: 'Spectrum' },
  { id: 'intra-turn', label: 'Intra-turn' },
  { id: 'behaviors', label: 'Agent-operable UI' },
  { id: 'stack', label: 'Recommended stack' },
]

export default function App() {
  const liveOk = useLiveAvailable()
  return (
    <AppShell
      brand="Generative UI"
      brandSub="lab"
      nav={NAV}
      liveOk={liveOk}
      footer="Track 1, research spike compiled 2026-11-16, every renderer is the real library: @openuidev/react-lang, @json-render/react, @a2ui/react, @ui-sdk/react"
    >
      <Overview />
      <Arena liveOk={liveOk} />
      <Spectrum liveOk={liveOk} />
      <IntraTurn liveOk={liveOk} />
      <Behaviors />
      <StackSection />
    </AppShell>
  )
}
