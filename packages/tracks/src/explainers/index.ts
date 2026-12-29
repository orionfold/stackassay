import { agentHarnessesExplainer } from './agent-harnesses'
import { agentSimulationExplainer } from './agent-simulation'
import { agentsExplainer } from './agents-and-bots'
import { browserUseExplainer } from './browser-use'
import { designSystemsExplainer } from './design-systems'
import { explorablesExplainer } from './explorables'
import { voiceExplainer } from './full-duplex-voice'
import { generativeUiExplainer } from './generative-ui'
import { modelMigrationExplainer } from './model-migration'
import { softwareFactoriesExplainer } from './software-factories'
import { systemOneExplainer } from './system-one-models'
import type { Explainer } from './types'

export type { Explainer } from './types'
export { signalExplainer } from './signal'

/** Explainers keyed by track id. Every track in TRACKS has one (explainers.test.ts). */
export const EXPLAINERS: Record<string, Explainer> = Object.fromEntries(
  [generativeUiExplainer, browserUseExplainer, systemOneExplainer, agentHarnessesExplainer, voiceExplainer, agentsExplainer, designSystemsExplainer, explorablesExplainer, softwareFactoriesExplainer, agentSimulationExplainer, modelMigrationExplainer].map((e) => [e.trackId, e]),
)
