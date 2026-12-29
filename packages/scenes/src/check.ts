import { SceneSchema, type Scene } from './grammar'

export interface SceneCheck {
  /** The parsed scene, when it validated against the grammar. */
  scene: Scene | null
  /** Schema errors (the scene did not validate). */
  schema: string[]
  /** Structural problems in a valid scene: the diagram contradicts itself. */
  structure: string[]
}

/** The JSON object from a reply: a ```json block, else the outermost braces. */
export function extractJson(text: string): string | null {
  const fenced = text.match(/```(?:json)?[^\n]*\n([\s\S]*?)```/i)
  if (fenced) return fenced[1].trim()
  const a = text.indexOf('{')
  const b = text.lastIndexOf('}')
  return a >= 0 && b > a ? text.slice(a, b + 1) : null
}

/**
 * Validate a reply against the grammar, then check what the schema cannot: references resolve, flows travel along
 * links, nothing is routed through an entity that is down (unless the flow is a failure), and metric keys are
 * declared. These are the diagram's internal truths; whether it matches the real concept is judged separately.
 */
export function checkScene(text: string): SceneCheck {
  const raw = extractJson(text)
  if (!raw) return { scene: null, schema: ['no JSON object in the reply'], structure: [] }
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch (e) {
    return { scene: null, schema: [`JSON does not parse: ${(e as Error).message.slice(0, 120)}`], structure: [] }
  }
  const parsed = SceneSchema.safeParse(json)
  if (!parsed.success) return { scene: null, schema: parsed.error.issues.slice(0, 8).map((i) => `${i.path.join('.')}: ${i.message}`), structure: [] }
  return { scene: parsed.data, schema: [], structure: structureProblems(parsed.data) }
}

export function structureProblems(s: Scene): string[] {
  const out: string[] = []
  const ids = new Set<string>()
  const cells = new Set<string>()
  for (const e of s.entities) {
    if (ids.has(e.id)) out.push(`duplicate entity id ${e.id}`)
    ids.add(e.id)
    const cell = `${e.col},${e.row}`
    if (cells.has(cell)) out.push(`two entities share grid cell ${cell}`)
    cells.add(cell)
  }
  const linked = new Set<string>()
  for (const l of s.links) {
    for (const end of [l.from, l.to]) if (!ids.has(end)) out.push(`link references unknown entity ${end}`)
    linked.add(`${l.from}>${l.to}`)
    linked.add(`${l.to}>${l.from}`)
  }
  const metricKeys = new Set(s.metrics.map((m) => m.key))
  s.steps.forEach((st, i) => {
    const n = i + 1
    const down = new Set(Object.entries(st.state ?? {}).filter(([, v]) => v.status === 'down').map(([k]) => k))
    for (const k of Object.keys(st.state ?? {})) if (!ids.has(k)) out.push(`step ${n}: state for unknown entity ${k}`)
    for (const f of st.flows) {
      for (const p of f.path) if (!ids.has(p)) out.push(`step ${n}: flow through unknown entity ${p}`)
      for (let j = 1; j < f.path.length; j++) if (!linked.has(`${f.path[j - 1]}>${f.path[j]}`)) out.push(`step ${n}: flow ${f.path[j - 1]}→${f.path[j]} has no link`)
      if (f.kind !== 'fail') for (const p of f.path) if (down.has(p)) out.push(`step ${n}: ${f.kind} routed through ${p}, which is down`)
    }
    for (const k of Object.keys(st.metrics ?? {})) if (!metricKeys.has(k)) out.push(`step ${n}: undeclared metric ${k}`)
  })
  return [...new Set(out)]
}
