import { AppShell, useLiveAvailable } from '@stackassay/lab-kit'
import { ManyViews } from './sections/ManyViews'
import { Overview } from './sections/Overview'
import { SpecVsCode } from './sections/SpecVsCode'
import { StackSection } from './sections/Stack'

const NAV = [
  { id: 'briefing', label: 'Briefing' },
  { id: 'spec-vs-code', label: 'Spec or code?' },
  { id: 'many-views', label: 'Many views' },
  { id: 'stack', label: 'Recommended stack' },
]

export default function App() {
  const liveOk = useLiveAvailable()
  return (
    <AppShell brand="Explorables" brandSub="lab" nav={NAV} liveOk={liveOk} footer="Track 8, researched and measured 2026-11-17">
      <Overview />
      <SpecVsCode />
      <ManyViews />
      <StackSection />
    </AppShell>
  )
}
