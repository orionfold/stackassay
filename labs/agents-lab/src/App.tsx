import { AppShell, useLiveAvailable } from '@stackassay/lab-kit'
import { Loyalty, SpeakFirst, WhenToAsk } from './sections/Decisions'
import { FoldOrSplit } from './sections/FoldOrSplit'
import { Overview } from './sections/Overview'
import { StackSection } from './sections/Stack'
import { ToolCliff } from './sections/ToolCliff'

const NAV = [
  { id: 'briefing', label: 'Briefing' },
  { id: 'fold-or-split', label: 'Fold or split' },
  { id: 'tool-cliff', label: 'Tool count' },
  { id: 'approval-policy', label: 'When to ask' },
  { id: 'loyalty', label: 'Whose agent' },
  { id: 'speak-first', label: 'Speak first' },
  { id: 'stack', label: 'Recommended stack' },
]

export default function App() {
  const liveOk = useLiveAvailable()
  return (
    <AppShell brand="Agents" brandSub="lab" nav={NAV} liveOk={liveOk} footer="Track 6, research compiled 2026-11-16, verified and measured 2026-11-17">
      <Overview />
      <FoldOrSplit />
      <ToolCliff />
      <WhenToAsk />
      <Loyalty />
      <SpeakFirst />
      <StackSection />
    </AppShell>
  )
}
