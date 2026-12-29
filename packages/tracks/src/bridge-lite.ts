import data from './bridge-lite.gen.json'

/**
 * What AI can do, row by row: the capabilities a model has by itself, each with five claims (the work needs it, how
 * well a model does it, where it stops, what is built around a model to answer that, and by how much the result
 * changed), and where each claim stands by its sources. This is the light slice every page may carry: standings and
 * counts, no citation. The citations and sources are in `bridge.ts`, which only the page at /what-ai-can-do/ loads.
 * Both files are data written from the lab's own record; never edited by hand.
 */
export type BridgeStanding = 'two' | 'one' | 'placed' | 'empty'
/** How well a cell is sourced, in four steps: 0 no source yet, 1 placed by us, 2 one publisher, 3 two or more. A figure older than a year is not kept. */
export type BridgeStep = 0 | 1 | 2 | 3
export type BridgeClaimId = 'needed' | 'level' | 'limit' | 'answer' | 'lift'

export interface BridgeCellLite { standing: BridgeStanding; step: BridgeStep; cites: number }
export interface BridgeRowLite { id: string; name: string; means: string; physical: boolean; cells: BridgeCellLite[] }
export interface BridgeBrief {
  /** The rows two readers both picked from the brief's own words, each with the words. Absent until the brief is read that way; empty where the two readers shared no row. */
  byTask?: { row: string; words: string }[]
  /** Row id to the parts of the brief that reach it. Context, never a match. */
  viaParts: Record<string, string[]>
}
/** One thing the lab publishes or ships for a part, with its page on the site. */
export interface BridgePartLine { name: string; type: 'track' | 'story' | 'signal' | 'stack' | 'station' | 'platform'; path: string }
export interface BridgeLite {
  asOf: string
  claims: { id: BridgeClaimId; name: string; says: string }[]
  standings: { id: BridgeStanding; word: string; step: BridgeStep }[]
  totals: { rows: number; completion: number; quality: number; cites: number; sources: number; briefs: number; matched: number }
  rows: BridgeRowLite[]
  /** Part id to what the lab publishes to decide with and ships to deliver with. A part with neither is absent. */
  parts: Record<string, { publish: BridgePartLine[]; ship: BridgePartLine[] }>
  briefs: Record<string, BridgeBrief>
  demand: { fields: string[]; counts: Record<string, Record<string, number>>; briefsIn: Record<string, number> }
}

export const BRIDGE = data as BridgeLite
/** The rows the lab's software reaches: the two physical rows are shown on the page and left out of every count. */
export const BRIDGE_ROWS = BRIDGE.rows.filter((r) => !r.physical)
export const BRIDGE_PATH = 'what-ai-can-do/'
export const bridgeStandingWord = (s: BridgeStanding): string => BRIDGE.standings.find((x) => x.id === s)?.word ?? s

/** A brief's rows: matched by its own task where two readers agreed, else reached through its parts, as context. `read` says two readers have read it by its task, whether or not they shared a row. */
export function briefBridge(slug: string): { matched: boolean; read: boolean; rows: string[]; words: Record<string, string> } {
  const b = BRIDGE.briefs[slug]
  if (b?.byTask?.length) return { matched: true, read: true, rows: b.byTask.map((x) => x.row), words: Object.fromEntries(b.byTask.map((x) => [x.row, x.words])) }
  return { matched: false, read: !!b?.byTask, rows: BRIDGE_ROWS.filter((r) => b?.viaParts[r.id]).map((r) => r.id), words: {} }
}

/** What the lab publishes and ships for a part of a brief's machine; both empty when there is nothing yet. */
export const bridgePart = (id: string): { publish: BridgePartLine[]; ship: BridgePartLine[] } => BRIDGE.parts[id] ?? { publish: [], ship: [] }

/** Cells with two or more publishers behind them, of all cells on the rows in scope. */
export const bridgeTwoPublishers = (): { two: number; of: number } => {
  const cells = BRIDGE_ROWS.flatMap((r) => r.cells)
  return { two: cells.filter((c) => c.standing === 'two').length, of: cells.length }
}
