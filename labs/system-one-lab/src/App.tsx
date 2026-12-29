import { AppShell, useLiveAvailable } from '@stackassay/lab-kit'
import { RunsProvider } from './lib/runs'
import { DecisionModels } from './sections/DecisionModels'
import { Decompose } from './sections/Decompose'
import { FastSlow } from './sections/FastSlow'
import { Handoff } from './sections/Handoff'
import { Overview } from './sections/Overview'
import { StackSection } from './sections/Stack'
import { UiLoop } from './sections/UiLoop'

const NAV = [
  { id: 'briefing', label: 'Briefing' },
  { id: 'fast-slow', label: 'Fast vs slow' },
  { id: 'handoff', label: 'Hand-off' },
  { id: 'decompose', label: 'Narrow questions' },
  { id: 'decision-models', label: 'Decision models' },
  { id: 'ui-loop', label: 'UI loop' },
  { id: 'stack', label: 'Recommended stack' },
]

export default function App() {
  const liveOk = useLiveAvailable()
  return (
    <RunsProvider>
      <AppShell
        brand="System One"
        brandSub="lab"
        nav={NAV}
        liveOk={liveOk}
        footer="Track 3, research compiled 2026-11-16, Claude imitates a typed decision model (JSON + stated probability, validated with zod), 40 hand-labelled agent actions, Claude latency is model API time reported by the claude CLI; OpenRouter latency (Experiment 4) is the round trip"
      >
        <Overview />
        <FastSlow liveOk={liveOk} />
        <Handoff />
        <Decompose liveOk={liveOk} />
        <DecisionModels />
        <UiLoop />
        <StackSection />
      </AppShell>
    </RunsProvider>
  )
}
