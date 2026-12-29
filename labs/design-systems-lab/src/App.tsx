import { AppShell, useLiveAvailable } from '@stackassay/lab-kit'
import { A11yDefault } from './sections/A11yDefault'
import { ContextArena } from './sections/ContextArena'
import { Overview } from './sections/Overview'
import { Slop } from './sections/Slop'
import { StackSection } from './sections/Stack'
import { SwapSystem } from './sections/SwapSystem'
import { TellAudit } from './sections/TellAudit'
import { Tokens } from './sections/Tokens'

const NAV = [
  { id: 'briefing', label: 'Briefing' },
  { id: 'context-arena', label: 'Context arena' },
  { id: 'swap-system', label: 'Same spec' },
  { id: 'a11y-default', label: 'Accessible?' },
  { id: 'token-pipeline', label: 'Tokens' },
  { id: 'slop-meter', label: 'Slop meter' },
  { id: 'tell-audit', label: 'Tell audit' },
  { id: 'stack', label: 'Recommended stack' },
]

export default function App() {
  const liveOk = useLiveAvailable()
  return (
    <AppShell brand="Design systems" brandSub="lab" nav={NAV} liveOk={liveOk} footer="Track 7, researched and measured 2026-11-17; Experiment 6 on 2026-11-18">
      <Overview />
      <ContextArena />
      <SwapSystem />
      <A11yDefault />
      <Tokens />
      <Slop />
      <TellAudit />
      <StackSection />
    </AppShell>
  )
}
