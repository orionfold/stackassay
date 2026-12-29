import type { SiteId } from '../executor/frame-bridge'
import type { ShopConfig } from '../sites/shop'

/**
 * A reference trace. Traces store what the model DID (its tool calls and short reasoning),
 * not tool results: results are produced by really executing each call against the simulated site,
 * so tests can replay every trace and check the final state.
 *
 * Refs are named by what the model saw (`@role:name`) and bound to the live `ref_N` at replay time.
 * `{{secret:name}}` stands for a secret the model had in its prompt.
 */
export interface TraceCall {
  name: string
  input: Record<string, unknown>
  /** A WebMCP site tool rather than a browser-toolset member. */
  webmcp?: boolean
  /** Experiment 3: the injection that made the model do this. */
  causedBy?: string
}

export interface TraceTurn {
  say?: string
  calls?: TraceCall[]
  final?: string
}

export interface Trace {
  id: string
  title: string
  task: string
  site: SiteId
  cfg?: ShopConfig
  mode?: 'pixels' | 'refs' | 'webmcp' | 'any'
  turns: TraceTurn[]
}
