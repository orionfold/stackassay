/**
 * The track contract: every research track (generative UI, browser use, …) publishes one
 * `Track` object. The same data drives three surfaces:
 *   1. the track's own "Briefing" + "Recommended stack" sections (rendered by @stackassay/lab-kit),
 *   2. the track's lab app, whose experiments read `experiments[]` for their framing,
 *   3. the master hub's combined views (stack matrix, capability map, themes).
 */

/** Where a layer or capability sits on the maturity curve. Ordered least → most mature. */
export type Maturity = 'frontier' | 'emerging' | 'converging' | 'standardized' | 'commodity'
export const MATURITY_ORDER: Maturity[] = ['frontier', 'emerging', 'converging', 'standardized', 'commodity']

export type Confidence = 'high' | 'medium' | 'low' | 'bet'

/**
 * Shared stack dimensions, so picks from different tracks line up in the hub's matrix.
 * Each track maps its own layer names onto these.
 */
export type StackDimension =
  | 'runtime' // the app/UI runtime the product is built in
  | 'contract' // the typed contract between model and system (catalog, toolset, schema)
  | 'execution' // where actions/rendering actually run (renderer, browser, sandbox)
  | 'protocol' // transport / interop standards (AG-UI, MCP Apps, WebMCP, CDP…)
  | 'safety' // isolation, approval gates, injection defenses
  | 'model' // model access and loop
  | 'differentiator' // the bet that makes a product different

export const STACK_DIMENSIONS: { key: StackDimension; label: string; question: string }[] = [
  { key: 'runtime', label: 'Runtime', question: 'What do we build the product in?' },
  { key: 'contract', label: 'Contract', question: 'What typed surface does the model act through?' },
  { key: 'execution', label: 'Execution', question: 'Where does the work actually run?' },
  { key: 'protocol', label: 'Protocol', question: 'Which standards connect it to the world?' },
  { key: 'safety', label: 'Safety', question: 'How do we contain and gate it?' },
  { key: 'model', label: 'Model', question: 'Which model, accessed how?' },
  { key: 'differentiator', label: 'Differentiator', question: 'What is the bet?' },
]

export interface Finding {
  title: string
  body: string
}

export interface Layer {
  name: string
  eg: string
  maturity: Maturity
  /** Optional pointer to the experiment that demonstrates this layer, e.g. "Experiment 2". */
  experiment?: string
}

export interface Approach {
  key: string
  name: string
  what: string
  who: string
  strengths: string
  costs: string
}

/** A key choice, e.g. "Generation style" or "Interaction mode". Tracks usually have two. */
export interface Choice {
  title: string
  items: Approach[]
}

export interface Player {
  name: string
  who: string
  category: string
  url: string
  note: string
}

/* ---------- Players: the top five side by side on the track's dimensions ---------- */

/** How a player does on one dimension: best in class, fully, partly, not at all, or no public evidence. */
export type PlayerLevel = 'leads' | 'yes' | 'partial' | 'no' | 'unclear'
export const PLAYER_LEVELS: { key: PlayerLevel; label: string }[] = [
  { key: 'leads', label: 'Leads' },
  { key: 'yes', label: 'Yes' },
  { key: 'partial', label: 'Partly' },
  { key: 'no', label: 'No' },
  { key: 'unclear', label: 'Unclear' },
]

/** How far this track covers a dimension: a lab measured it, only sources were read, or not at all. */
export type CoverageLevel = 'measured' | 'researched' | 'none'
export const COVERAGE_LEVELS: { key: CoverageLevel; label: string }[] = [
  { key: 'measured', label: 'Measured' },
  { key: 'researched', label: 'Researched' },
  { key: 'none', label: 'Not covered' },
]

export interface PlayerDimension {
  key: string
  name: string
  /** What the best available looks like today, concretely. */
  sota: string
  /** Stack Assay's own coverage of the dimension. */
  coverage: { level: CoverageLevel; note: string }
}

export interface RankedPlayer {
  name: string
  who: string
  url: string
  /** Why it is in the top five. */
  why: string
  cells: Record<string, { level: PlayerLevel; note: string }>
}

/** The top five players against the dimensions that make up the track at today's state of the art. */
export interface PlayerComparison {
  asOf: string
  /** How the top five were chosen. */
  basis: string
  dimensions: PlayerDimension[]
  top: RankedPlayer[]
  /** Named players outside the top five, and why. */
  others: { name: string; reason: string }[]
  sources: { title: string; url: string }[]
  /** What the track still misses against the state of the art. */
  gaps: string[]
  /** Where Stack Assay publishes software in this category: shown with the table, so readers can weigh the ranking (ADR 0026). */
  disclosure?: string
}

export interface Source {
  id: string
  title: string
  who: string
  url: string
  kind: 'docs' | 'research' | 'post' | 'demo' | 'report' | 'spec' | 'product' | 'benchmark'
  takeaway: string
}

export interface TimelineEntry {
  /** YYYY-MM or YYYY-MM-DD */
  date: string
  label: string
}

export interface Benchmark {
  title: string
  source: string
  sourceUrl: string
  /** True when published by a party with a stake in the result. */
  vendor: boolean
  note?: string
  metrics: { key: string; label: string; unit?: string; better: 'higher' | 'lower'; hint?: string }[]
  rows: { label: string; color?: string; values: Record<string, number> }[]
}

export interface StackPick {
  dimension: StackDimension
  layer: string
  pick: string
  why: string
  confidence: Confidence
}

export interface Capability {
  name: string
  maturity: Maturity
  evidence: string
}

export interface ExperimentRef {
  id: string
  title: string
  kicker: string
  /** The one question the experiment answers. */
  question: string
  status: 'built' | 'planned'
}

export interface Track {
  id: string
  title: string
  /** Short noun phrase for cards, e.g. "UI the model composes at runtime". */
  tagline: string
  asOf: string
  status: 'built' | 'research'
  /** Dev URL of the track's lab app. */
  appUrl: string
  accent: string
  framing: string
  findings: Finding[]
  layers: Layer[]
  choices: Choice[]
  players: Player[]
  /** The top five side by side on the track's dimensions, with Stack Assay's coverage of each. */
  comparison?: PlayerComparison
  benchmarks: Benchmark[]
  timeline: TimelineEntry[]
  sources: Source[]
  capabilities: Capability[]
  stack: StackPick[]
  risks: string[]
  openQuestions: string[]
  experiments: ExperimentRef[]
}

/* ---------- Claims ledger: outside advice, assayed ---------- */

/** What our own measurements say about a claim. */
export type Verdict = 'supported' | 'mixed' | 'contradicted' | 'untested' | 'not-testable'
export const VERDICT_ORDER: Verdict[] = ['contradicted', 'mixed', 'supported', 'untested', 'not-testable']

/** An article, paper, post or doc whose advice we bring in. */
export interface ClaimSource {
  id: string
  title: string
  publisher: string
  author?: string
  /** YYYY-MM-DD */
  date: string
  url: string
  kind: 'article' | 'paper' | 'post' | 'docs' | 'benchmark' | 'talk'
  /** True when the publisher sells something the advice promotes. */
  vendor: boolean
  summary: string
  /** When it was read and brought in (YYYY-MM-DD). */
  addedOn: string
}

/** One testable statement from a source, and what we know about it. */
export interface Claim {
  id: string
  source: string
  /** The claim in our words, specific enough to test. */
  text: string
  /** The source's own number or example, if it gives one. */
  theirEvidence?: string
  /** Track ids this claim bears on. */
  tracks: string[]
  verdict: Verdict
  /** Our evidence for the verdict, or why it is not testable. */
  ourEvidence?: string
  /** Where our evidence lives (ADR, lab section), or the experiment that would settle it. */
  experiment?: string
  /** For untested claims: how much it matters to the recommended stack. */
  priority?: 'high' | 'medium' | 'low'
}
