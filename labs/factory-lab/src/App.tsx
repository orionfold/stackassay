import { AppShell, useLiveAvailable } from '@stackassay/lab-kit'
import { GreenVsCorrect, ModelPerStage, PipelineOrSingle, ReviewAgents, SpecQuality, StackArm } from './sections/Experiments'
import { ContradictingTests, MemoryAcrossTickets } from './sections/LaneA'
import { Overview } from './sections/Overview'
import { StackSection } from './sections/Stack'

const NAV = [
  { id: 'briefing', label: 'Briefing' },
  { id: 'pipeline-or-single', label: 'Pipeline or one agent' },
  { id: 'model-per-stage', label: 'Model per stage' },
  { id: 'review-agents', label: 'Review agents' },
  { id: 'green-vs-correct', label: 'Green vs correct' },
  { id: 'spec-quality', label: 'Spec quality' },
  { id: 'stack-arm', label: 'Our Stack as an arm' },
  { id: 'memory-across-tickets', label: 'Memory' },
  { id: 'contradicting-tests', label: 'Contradicting tests' },
  { id: 'stack', label: 'Recommended stack' },
]

export default function App() {
  const liveOk = useLiveAvailable()
  return (
    <AppShell brand="Software factories" brandSub="lab" nav={NAV} liveOk={liveOk} footer="Track 9, research compiled and measured 2026-11-18">
      <Overview />
      <PipelineOrSingle />
      <ModelPerStage />
      <ReviewAgents />
      <GreenVsCorrect />
      <SpecQuality />
      <StackArm />
      <MemoryAcrossTickets />
      <ContradictingTests />
      <StackSection />
    </AppShell>
  )
}
