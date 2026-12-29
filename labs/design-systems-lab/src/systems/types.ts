import type { ComponentName } from '../catalog/catalog'

/** How a system implements one catalog component. */
export type Coverage = 'native' | 'composed' | 'fallback'

export interface SystemMeta {
  id: SystemId
  name: string
  owner: string
  license: string
  pkg: string
  /** What each catalog component maps to, and how. */
  coverage: Record<ComponentName, { how: Coverage; with: string }>
}

export type SystemId = 'primer' | 'fluent' | 'carbon' | 'baseline'
export const SYSTEM_IDS: SystemId[] = ['primer', 'fluent', 'carbon', 'baseline']

/** Messages between the lab page and a system page (same origin). */
export type ToSystem = { type: 'render'; key: string; spec: unknown }
export type FromSystem =
  | { type: 'ready'; system: SystemId }
  | { type: 'audited'; system: SystemId; key: string; audit: Audit }

export interface AuditViolation { id: string; impact: string | null; help: string; nodes: number; targets: string[] }
export interface Audit {
  valid: boolean
  issues: string[]
  violations: AuditViolation[]
  /** Distinct rules checked that passed. */
  passes: number
  incomplete: number
  ms: number
}
