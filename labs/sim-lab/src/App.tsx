import { AppShell, useLiveAvailable } from '@stackassay/lab-kit'
import { KnownBetter, NoiseAndCost, SameFamily, StackArm, TersePersona, WinnerFlip } from './sections/Experiments'
import { Overview } from './sections/Overview'
import { StackSection } from './sections/Stack'

const NAV = [
  { id: 'briefing', label: 'Briefing' },
  { id: 'winner-flip', label: 'Does the winner flip?' },
  { id: 'same-family', label: 'Same-vendor simulators' },
  { id: 'terse-user', label: 'A terse user' },
  { id: 'known-better', label: 'A known-better agent' },
  { id: 'noise-cost', label: 'Noise and cost' },
  { id: 'stack-arm', label: 'Our Stack as an arm' },
  { id: 'stack', label: 'Recommended stack' },
]

export default function App() {
  const liveOk = useLiveAvailable()
  return (
    <AppShell brand="Agent simulation" brandSub="lab" nav={NAV} liveOk={liveOk} footer="Track 10, research compiled and measured 2026-11-19">
      <Overview />
      <WinnerFlip />
      <SameFamily />
      <TersePersona />
      <KnownBetter />
      <NoiseAndCost />
      <StackArm />
      <StackSection />
    </AppShell>
  )
}
