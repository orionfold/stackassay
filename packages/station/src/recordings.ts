/**
 * Each station as the site and Assay Platform play it, on the lab's recording, by the Stack's id. A station's screen
 * and its recorded sample load with its own page only, so each entry is a loader. A Stack is added here, in
 * ./copy.ts (its page's words) and in ./live-stations.ts (the same screens on a project's own files); a test holds
 * the three to the same Stacks. The site's page, its menu and Platform's page read these and name no Stack.
 */
import type { ComponentType } from 'react'

export const RECORDED_STATIONS: Record<string, () => Promise<ComponentType>> = {
  'agent-simulation': () => import('./agent-simulation/Station').then((m) => m.AgentSimulationStation),
  'model-migration': () => import('./model-migration/Station').then((m) => m.ModelMigrationStation),
}
