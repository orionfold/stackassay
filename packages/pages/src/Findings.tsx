import { Briefings, Capabilities, CombinedStack, CombinedTimeline } from './sections'
import { ClaimsLedger } from './ClaimsLedger'

export const FINDINGS_NAV = [
  { id: 'briefings', label: 'Across tracks' },
  { id: 'stack', label: 'Combined stack' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'claims', label: 'Claims' },
]

/** Findings across tracks, after the page title: briefings, combined stack, capabilities, timeline, claims ledger. */
export function FindingsBody() {
  return (
    <>
      <Briefings />
      <CombinedStack />
      <Capabilities />
      <CombinedTimeline />
      <ClaimsLedger />
    </>
  )
}
