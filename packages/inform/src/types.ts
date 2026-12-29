import type { Confidence, StackDimension } from '@stackassay/lab-kit'

/**
 * Inform: the input is a project (today this repository; later a GitHub repo or a website), the output
 * is an AS-IS reading of its business model and tech, the gaps per business stage, and a TO-BE stack whose picks
 * cite the tracks' measured evidence.
 */

/** Product areas a business needs beyond the seven agent-stack dimensions the tracks measure. */
export type ProductArea = 'design' | 'hosting' | 'data' | 'commerce' | 'growth' | 'quality'
export type InformArea = StackDimension | ProductArea

export const INFORM_AREAS: { key: InformArea; label: string; question: string; kind: 'agent' | 'product' }[] = [
  { key: 'runtime', label: 'Runtime', question: 'What is the product built in?', kind: 'agent' },
  { key: 'contract', label: 'Contract', question: 'What typed surface holds it together?', kind: 'agent' },
  { key: 'execution', label: 'Execution', question: 'Where does the work run?', kind: 'agent' },
  { key: 'protocol', label: 'Protocol', question: 'Which standards connect it to the world?', kind: 'agent' },
  { key: 'safety', label: 'Safety', question: 'How is it contained and trusted?', kind: 'agent' },
  { key: 'model', label: 'Model', question: 'Which models, accessed how?', kind: 'agent' },
  { key: 'differentiator', label: 'Differentiator', question: 'What is the bet?', kind: 'agent' },
  { key: 'design', label: 'Design system', question: 'What do people see, and what keeps it on-brand and accessible?', kind: 'product' },
  { key: 'hosting', label: 'Hosting', question: 'Where do people reach it?', kind: 'product' },
  { key: 'data', label: 'Data', question: 'Where do records and results live?', kind: 'product' },
  { key: 'commerce', label: 'Accounts and billing', question: 'Who signs in, and how do they pay?', kind: 'product' },
  { key: 'growth', label: 'Growth', question: 'How do people find it and come back?', kind: 'product' },
  { key: 'quality', label: 'Quality', question: 'What keeps it working as it changes?', kind: 'product' },
]

/** One piece of technology the scanner detected, with the files that show it. */
export interface Signal {
  id: string
  area: InformArea
  label: string
  /** Up to six example paths. */
  evidence: string[]
  /** How many files matched in all. */
  count: number
}

export interface ScannedPackage {
  name: string
  path: string
  kind: 'root' | 'app' | 'lab' | 'package' | 'other'
  dependencies: number
}

/** What the scanner read from a repository. Paths are relative to the repository root. */
export interface RepoScan {
  /**
   * `repo` is a local git checkout; Assay Platform also scans a plain folder, a GitHub repo or a website. `idea` is a
   * product with nothing built yet: an empty scan, so the plan starts from the business model alone.
   */
  source: { kind: 'repo' | 'folder' | 'github' | 'website' | 'idea'; name: string }
  scannedAt: string
  files: number
  packages: ScannedPackage[]
  facts: {
    tsFiles: number
    tsLines: number
    testFiles: number
    dockerfiles: string[]
    ciConfigs: string[]
    deployConfigs: string[]
    hasRemote: boolean
    adrs: number
  }
  signals: Signal[]
}

/** A capability one business stage needs. `detect` lists signal ids; any one present means the need is met. */
export interface Need {
  id: string
  area: InformArea
  text: string
  detect: string[]
}

export interface BusinessStage {
  id: string
  label: string
  when: string
  offer: string
  price: string
  needs: Need[]
}

/** The business-model input. For this repo it is read from the hub's Business model section. */
export interface BusinessProfile {
  name: string
  oneLine: string
  model: string
  stageNow: string
  revenueNow: string
  costNow: string
  buyers: string[]
  constraints: string[]
  stages: BusinessStage[]
  source: string
}

export type EvidenceRef =
  | { kind: 'track'; track: string; dimension: StackDimension }
  | { kind: 'adr'; id: string; note: string }
  | { kind: 'note'; text: string }

export interface StackOption {
  name: string
  tradeoff: string
}

/** One TO-BE pick: a proposal with options, never a decision (decisions become ADRs). */
export interface ToBePick {
  id: string
  area: InformArea
  /** The business stage by which it is needed. */
  stage: string
  change: 'keep' | 'add' | 'change'
  asIs: string
  toBe: string
  options: StackOption[]
  /** Must equal one option's name. */
  recommended: string
  why: string
  evidence: EvidenceRef[]
  confidence: Confidence
  /** Need ids this pick covers. */
  covers: string[]
  /** Set once the founder decides: the chosen option (must equal one option's name) and the ADR that records it. */
  adopted?: { option: string; adr: string }
  /** Set once the pick is in place in the scanned project (adopted is a decision; applied is shipped): what shows it. */
  applied?: { note: string }
}

export interface Insight {
  title: string
  body: string
}
