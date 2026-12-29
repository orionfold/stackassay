import { STACK_DIMENSIONS } from '@stackassay/lab-kit'
import { TRACKS } from '@stackassay/tracks'
import { validateToBe } from './engine'
import { SIGNATURES } from './signatures'
import { INFORM_AREAS, type BusinessProfile, type BusinessStage, type Insight, type RepoScan, type ToBePick } from './types'

/**
 * Inform for a customer (ADR 0028, 0029): the input a customer gives (their business model), the shape of a
 * recommendation, and the code checks every model draft must pass (validateToBe plus the rules below). The prompts and
 * the model calls are in Assay Platform; these are public because the public demo's recorded examples are re-checked
 * with them. Browser-safe.
 */
export interface BusinessInput {
  name: string
  oneLine: string
  model: string
  buyers: string
  stageNow: string
  next: string
  revenueNow: string
  costNow: string
  constraints: string
}

export interface Recommendation {
  profile: BusinessProfile
  picks: ToBePick[]
  insights: Insight[]
  /** Problems still left after the correction round; empty means every check passed. */
  problems: string[]
  attempts: number
}

const FIELDS: (keyof BusinessInput)[] = ['name', 'oneLine', 'model', 'buyers', 'stageNow', 'next', 'revenueNow', 'costNow', 'constraints']
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export function parseBusiness(body: unknown): { ok: true; business: BusinessInput } | { ok: false; error: string } {
  if (!isObj(body) || !isObj(body.business)) return { ok: false, error: 'expected { business, scan }' }
  const b = body.business
  const out = {} as BusinessInput
  for (const f of FIELDS) {
    const v = b[f]
    if (v !== undefined && typeof v !== 'string') return { ok: false, error: `${f} must be text` }
    out[f] = ((v as string | undefined) ?? '').trim().slice(0, 2000)
  }
  if (!out.name || !out.oneLine || !out.model) return { ok: false, error: 'name, what it does and how it makes money are required' }
  return { ok: true, business: out }
}

export function parseScan(body: unknown): RepoScan | null {
  if (!isObj(body) || !isObj(body.scan)) return null
  const s = body.scan as unknown as RepoScan
  return Array.isArray(s.signals) && isObj(s.facts) && isObj(s.source) ? s : null
}

const AREA_KEYS = INFORM_AREAS.map((a) => a.key)
const SIGNAL_IDS = SIGNATURES.map((s) => s.id)

/** The JSON object in a model reply: code fences and any prose around the outermost braces are dropped. */
export function extractJson(text: string): unknown {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('The model did not return JSON')
  return JSON.parse(text.slice(start, end + 1))
}

export interface Draft {
  stageNow: string
  stages: BusinessStage[]
  picks: ToBePick[]
  insights: Insight[]
}

/** Check a draft. Returns the profile it implies and every problem found (empty means it holds). */
export function check(raw: unknown, b: BusinessInput, scan: RepoScan): { draft: Draft | null; profile: BusinessProfile | null; problems: string[] } {
  if (!isObj(raw) || !Array.isArray(raw.stages) || !Array.isArray(raw.picks)) return { draft: null, profile: null, problems: ['the reply needs stages and picks arrays'] }
  const draft: Draft = {
    stageNow: String(raw.stageNow ?? ''),
    stages: (raw.stages as BusinessStage[]).map((s) => ({ ...s, needs: Array.isArray(s.needs) ? s.needs.map((n) => ({ ...n, detect: Array.isArray(n.detect) ? n.detect : [] })) : [] })),
    picks: (raw.picks as ToBePick[]).map((p) => ({ ...p, options: Array.isArray(p.options) ? p.options : [], evidence: Array.isArray(p.evidence) ? p.evidence : [], covers: Array.isArray(p.covers) ? p.covers : [] })),
    insights: Array.isArray(raw.insights) ? (raw.insights as Insight[]).filter((i) => isObj(i) && typeof i.title === 'string') : [],
  }
  const profile: BusinessProfile = {
    name: b.name,
    oneLine: b.oneLine,
    model: b.model,
    stageNow: draft.stageNow,
    revenueNow: b.revenueNow,
    costNow: b.costNow,
    buyers: b.buyers.split('\n').map((x) => x.trim()).filter(Boolean),
    constraints: b.constraints.split('\n').map((x) => x.trim()).filter(Boolean),
    stages: draft.stages,
    source: 'Business model form',
  }
  const problems: string[] = []
  const dims = new Set<string>(STACK_DIMENSIONS.map((d) => d.key))
  if (draft.stages.length < 1 || draft.stages.length > 5) problems.push('use 2 to 4 stages')
  if (!draft.stages.some((s) => s.id === draft.stageNow)) problems.push(`stageNow "${draft.stageNow}" is not a stage id`)
  const needIds = new Set<string>()
  for (const s of draft.stages)
    for (const n of s.needs) {
      if (needIds.has(n.id)) problems.push(`need ${n.id}: duplicate id`)
      needIds.add(n.id)
      if (!AREA_KEYS.includes(n.area)) problems.push(`need ${n.id}: unknown area ${n.area}`)
      for (const d of n.detect) if (!SIGNAL_IDS.includes(d)) problems.push(`need ${n.id}: unknown signal id ${d}`)
    }
  for (const p of draft.picks) {
    if (!AREA_KEYS.includes(p.area)) problems.push(`${p.id}: unknown area ${p.area}`)
    if (!['keep', 'add', 'change'].includes(p.change)) problems.push(`${p.id}: change must be keep, add or change`)
    if (!['high', 'medium', 'low'].includes(p.confidence)) problems.push(`${p.id}: confidence must be high, medium or low`)
    for (const e of p.evidence) if (e.kind === 'track' && !dims.has(e.dimension)) problems.push(`${p.id}: unknown dimension ${e.dimension}`)
    if (p.change !== 'keep' && !p.evidence.some((e) => e.kind === 'track')) problems.push(`${p.id}: cite at least one track`)
    if (scan.source.kind === 'idea' && p.change !== 'add') problems.push(`${p.id}: nothing is built yet, so every pick is "add"`)
  }
  problems.push(...validateToBe(draft.picks, profile, scan, TRACKS))
  return { draft, profile, problems }
}


/**
 * A product with nothing built yet, as a scan with nothing in it (ADR 0029). Inform then plans from the
 * business model alone and every pick is an add: what Ask the lab used to do, with Inform's checks. Browser-safe.
 */
export function ideaScan(name: string, scannedAt = new Date().toISOString().slice(0, 10)): RepoScan {
  return {
    source: { kind: 'idea', name: name.trim() || 'your idea' },
    scannedAt,
    files: 0,
    packages: [],
    facts: { tsFiles: 0, tsLines: 0, testFiles: 0, dockerfiles: [], ciConfigs: [], deployConfigs: [], hasRemote: false, adrs: 0 },
    signals: [],
  }
}
