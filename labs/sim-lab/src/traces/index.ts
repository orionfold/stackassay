import type { Recording, StackArm } from './types'
import type { PublicAgent } from '../lib/analysis'

const files = import.meta.glob<{ default: unknown }>('./*.json', { eager: true })

/** The recorded τ²-bench runs (scripts/record-grid.ts). Empty until recorded. */
export const RECORDING: Recording = (files['./recording.json']?.default as Recording | undefined) ?? { tau2: '2.0.0', image: '', domain: 'retail', taskIds: [], models: {}, cells: [] }

/** τ²-bench's own published retail runs (scripts/import-public.ts): four trials each, GPT-4.1 as the user. */
export const PUBLIC: { source: string; tasks: string[]; agents: PublicAgent[] } = (files['./public.json']?.default as { source: string; tasks: string[]; agents: PublicAgent[] } | undefined) ?? { source: '', tasks: [], agents: [] }

/** The agent simulation Stack run as an arm on the same 40 tasks (scripts/import-stack-runs.ts). null until imported. */
export const STACK_ARM: StackArm | null = (files['./stack-arm.json']?.default as StackArm | undefined) ?? null

const trialFiles = import.meta.glob<{ default: PublicAgent }>('./trials/*.json', { eager: true })

/** This lab's repeat trials (record:grid --plan trials): four trials of each agent with the Claude Code plan as the
 *  simulated user. Only cells that hold all four trials are shown. */
export const TRIALS: PublicAgent[] = Object.keys(trialFiles)
  .sort()
  .map((f) => trialFiles[f].default)
  .filter((c) => new Set(c.runs.map((r) => r.trial)).size >= 4)
