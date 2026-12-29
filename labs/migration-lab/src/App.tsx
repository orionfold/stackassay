import { AppShell, useLiveAvailable } from '@stackassay/lab-kit'
import { NamedSuccessor, OneRun, Planned, PromptPortSection, ShapeCost, StackArm } from './sections/Experiments'
import { Overview } from './sections/Overview'
import { StackSection } from './sections/Stack'
import { RunPlanSection } from './sections/RunPlan'
import { RequestBreaks, SwitchVendor } from './sections/Switch'

const NAV = [
  { id: 'briefing', label: 'Briefing' },
  { id: 'named-successor', label: 'Is the named successor safe?' },
  { id: 'one-run', label: 'One run or four?' },
  { id: 'shape-cost', label: 'What else moves?' },
  { id: 'prompt-port', label: 'Does a prompt port fix it?' },
  { id: 'cheap-signal', label: 'Which cheap signal predicts a loss?' },
  { id: 'stack-arm', label: 'Our Stack as an arm' },
  { id: 'request-breaks', label: 'Does the request still run?' },
  { id: 'switch-vendor', label: 'What does switching vendor cost?' },
  { id: 'run-plan', label: 'How few calls settle a switch?' },
  { id: 'stack', label: 'Recommended stack' },
]

export default function App() {
  const liveOk = useLiveAvailable()
  return (
    <AppShell brand="Model migration" brandSub="lab" nav={NAV} liveOk={liveOk} footer="Track 11, research compiled and measured 2026-11-29">
      <Overview />
      <NamedSuccessor />
      <OneRun />
      <ShapeCost />
      <PromptPortSection />
      <Planned id="cheap-signal" />
      <StackArm />
      <RequestBreaks />
      <SwitchVendor />
      <RunPlanSection />
      <StackSection />
    </AppShell>
  )
}
