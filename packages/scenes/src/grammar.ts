/**
 * The scene grammar: a small, closed vocabulary for stepped system-design explainers. The model writes a Scene as
 * JSON; the lab's own renderer (render.ts) draws it. Modelled on the pattern seen in designed-to-scale (entities,
 * links, flows and a metrics bar per step, with a narrative chapter on each step), written from scratch here.
 */
import { z } from 'zod'

/** System-design kinds (Experiments 1–2 were recorded with these), then AI-stack kinds added for the hub's explainers. */
export const ENTITY_KINDS = ['user', 'client', 'balancer', 'server', 'service', 'cache', 'database', 'replica', 'queue', 'worker', 'cdn', 'origin', 'store', 'limiter', 'breaker',
  'model', 'agent', 'tool', 'sandbox', 'browser', 'gate', 'page', 'judge'] as const
export const CHAPTERS = ['setup', 'problem', 'technique', 'solution', 'tradeoff', 'recap'] as const
export const FLOW_KINDS = ['request', 'response', 'write', 'fail'] as const
export const STATUSES = ['up', 'down', 'busy', 'open', 'closed', 'half-open'] as const

export const GRID = { cols: 6, rows: 4 }
const id = z.string().regex(/^[a-z][a-z0-9-]{0,23}$/, 'lowercase id, letters, digits and dashes')

export const EntitySchema = z.object({
  id,
  kind: z.enum(ENTITY_KINDS),
  label: z.string().min(1).max(24),
  col: z.number().int().min(0).max(GRID.cols - 1),
  row: z.number().int().min(0).max(GRID.rows - 1),
})

export const LinkSchema = z.object({ from: id, to: id, label: z.string().max(24).optional() })

export const MetricSchema = z.object({ key: id, label: z.string().min(1).max(28), unit: z.string().max(8).optional() })

export const EntityStateSchema = z.object({
  status: z.enum(STATUSES).optional(),
  /** A short tag drawn on the entity, e.g. "session: Alice" or "hit". */
  badge: z.string().max(28).optional(),
  /** 0–1 fill level, drawn as a bar: queue depth, tokens left, cache warmth. */
  fill: z.number().min(0).max(1).optional(),
})

export const FlowSchema = z.object({
  /** Entity ids in order; each consecutive pair must be linked (either direction). */
  path: z.array(id).min(2).max(6),
  kind: z.enum(FLOW_KINDS),
  label: z.string().max(24).optional(),
})

export const StepSchema = z.object({
  title: z.string().min(1).max(60),
  chapter: z.enum(CHAPTERS),
  body: z.string().min(1).max(420),
  state: z.record(id, EntityStateSchema).optional(),
  flows: z.array(FlowSchema).max(6).default([]),
  metrics: z.record(id, z.union([z.string().max(16), z.number()])).optional(),
})

export const SceneSchema = z.object({
  title: z.string().min(1).max(60),
  summary: z.string().min(1).max(200),
  entities: z.array(EntitySchema).min(2).max(12),
  links: z.array(LinkSchema).max(20),
  metrics: z.array(MetricSchema).max(4).default([]),
  steps: z.array(StepSchema).min(3).max(10),
})

export type Scene = z.infer<typeof SceneSchema>
export type SceneEntity = z.infer<typeof EntitySchema>
export type SceneStep = z.infer<typeof StepSchema>
export type SceneFlow = z.infer<typeof FlowSchema>

/** The grammar as the model sees it: JSON Schema generated from the zod source, never hand-written. */
export const SCENE_JSON_SCHEMA = z.toJSONSchema(SceneSchema, { io: 'input' })
