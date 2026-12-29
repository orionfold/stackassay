/**
 * Each station on a project's own files, drawn inside a host that passes its calls on (Assay Platform), by the
 * Stack's id: the screen's loader, and the Stack's command as typed (`<bin> station` is the same station on its own
 * port). The page a Stack's own command serves is built from ../host/<stack>/ (vite.host.config.ts). Kept apart from
 * ./recordings.ts so the public site, which plays recordings only, carries no live screen.
 */
import type { ComponentType } from 'react'

export interface LiveStation {
  /** The live station as a host embeds it: every call goes to `apiBase`. */
  screen: () => Promise<ComponentType<{ apiBase: string }>>
  /** The Stack's command, as typed. */
  bin: string
}

export const LIVE_STATIONS: Record<string, LiveStation> = {
  'agent-simulation': { screen: () => import('./agent-simulation/live').then((m) => m.EmbeddedLiveStation), bin: 'sim' },
  'model-migration': { screen: () => import('./model-migration/live').then((m) => m.EmbeddedLiveStation), bin: 'swap' },
}
