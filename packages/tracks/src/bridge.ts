import data from './bridge.gen.json'
import type { BridgeClaimId, BridgeStanding, BridgeStep } from './bridge-lite'

/**
 * The whole of What AI can do, row by row: every citation with its source and the date its fact describes, the
 * sources read, the technologies built around a model with the rows they are tied to, and what the lab publishes
 * and ships on each row. Kept out of the package's index on purpose, so only the page that shows it carries it.
 */
export interface BridgeCite { source: string; says: string; asOf: string; label?: string; join?: 'stated' | 'ours' }
export interface BridgeOffering { name: string; type: string; path: string }
export interface BridgeRow {
  id: string
  name: string
  means: string
  physical: boolean
  completion: number
  quality: number | null
  cells: { claim: BridgeClaimId; standing: BridgeStanding; step: BridgeStep; cites: BridgeCite[] }[]
  publish: BridgeOffering[]
  ship: BridgeOffering[]
}
export interface BridgeSource { id: string; title: string; publisher: string; url: string; published: string; read: string; depth: 'full' | 'part' }
export interface BridgeTech { id: string; name: string; means: string; rows: string[]; briefs: number; packaged: 'both' | 'code' | 'content' | 'none'; publish: string[]; ship: string[] }
export interface BridgeFull {
  asOf: string
  claims: { id: BridgeClaimId; name: string; side: string; says: string; sourcedBy: string }[]
  sources: BridgeSource[]
  rows: BridgeRow[]
  techs: BridgeTech[]
  common: string[]
}

export const BRIDGE_FULL = data as unknown as BridgeFull
export const bridgeSource = (id: string): BridgeSource | undefined => BRIDGE_FULL.sources.find((s) => s.id === id)
