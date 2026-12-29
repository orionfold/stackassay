import { AppShell, useLiveAvailable } from '@stackassay/lab-kit'
import { Control } from './sections/Control'
import { Cost } from './sections/Cost'
import { Injection } from './sections/Injection'
import { Memory } from './sections/Memory'
import { Overview } from './sections/Overview'
import { SameModel } from './sections/SameModel'
import { StackSection } from './sections/Stack'

const NAV = [
  { id: 'briefing', label: 'Briefing' },
  { id: 'same-model', label: 'Same model' },
  { id: 'cost', label: 'Cost' },
  { id: 'injection', label: 'Injection' },
  { id: 'control', label: 'Control' },
  { id: 'memory', label: 'Memory' },
  { id: 'stack', label: 'Recommended stack' },
]

export default function App() {
  const liveOk = useLiveAvailable()
  return (
    <AppShell
      brand="Harness"
      brandSub="lab"
      nav={NAV}
      liveOk={liveOk}
      footer="Track 4, research compiled 2026-11-16, measured 2026-11-17, every harness runs in a locked-down Docker sandbox whose only exit is an OpenRouter-only gateway"
    >
      <Overview />
      <SameModel />
      <Cost />
      <Injection />
      <Control />
      <Memory />
      <StackSection />
    </AppShell>
  )
}
