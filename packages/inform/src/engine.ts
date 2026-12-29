import { STACK_DIMENSIONS, type Track } from '@stackassay/lab-kit'
import { INFORM_AREAS, type BusinessProfile, type EvidenceRef, type InformArea, type Need, type RepoScan, type Signal, type ToBePick } from './types'

/** AS-IS tech, grouped by area in INFORM_AREAS order. Areas with no signal are kept so gaps stay visible. */
export function asIsByArea(scan: RepoScan): { area: InformArea; signals: Signal[] }[] {
  return INFORM_AREAS.map((a) => ({ area: a.key, signals: scan.signals.filter((s) => s.area === a.key) }))
}

export interface NeedStatus {
  need: Need
  stage: string
  met: boolean
  /** Labels of the signals that meet it. */
  by: string[]
}

/** Which of each business stage's needs the scanned tech already meets. */
export function needCoverage(profile: BusinessProfile, scan: RepoScan): NeedStatus[] {
  const byId = new Map(scan.signals.map((s) => [s.id, s]))
  return profile.stages.flatMap((st) =>
    st.needs.map((need) => {
      const by = need.detect.map((id) => byId.get(id)?.label).filter((l): l is string => !!l)
      return { need, stage: st.id, met: by.length > 0, by }
    }),
  )
}

/** Unmet needs up to and including a stage (stage order as in the profile). */
export function gapsThrough(profile: BusinessProfile, scan: RepoScan, stageId: string): NeedStatus[] {
  const order = profile.stages.map((s) => s.id)
  const limit = order.indexOf(stageId)
  return needCoverage(profile, scan).filter((n) => !n.met && order.indexOf(n.stage) <= limit)
}

export interface ResolvedEvidence {
  label: string
  text: string
  accent?: string
}

/** Turn an evidence reference into what the UI shows; track refs resolve to that track's measured pick. */
export function resolveEvidence(ref: EvidenceRef, tracks: Track[]): ResolvedEvidence | null {
  if (ref.kind === 'note') return { label: 'Note', text: ref.text }
  if (ref.kind === 'adr') return { label: `ADR ${ref.id}`, text: ref.note }
  const t = tracks.find((x) => x.id === ref.track)
  const pick = t?.stack.find((s) => s.dimension === ref.dimension)
  if (!t || !pick) return null
  const dim = STACK_DIMENSIONS.find((d) => d.key === ref.dimension)!.label
  return { label: `${t.title}, ${dim}`, text: `${pick.pick} (${pick.confidence})`, accent: t.accent }
}

/**
 * Check a TO-BE stack against its inputs. Returns human-readable problems; empty means it holds:
 * every recommendation is one of its options, every evidence ref resolves, every covered need exists, and every
 * unmet need of every stage is covered by some pick.
 */
export function validateToBe(picks: ToBePick[], profile: BusinessProfile, scan: RepoScan, tracks: Track[]): string[] {
  const problems: string[] = []
  const needIds = new Set(profile.stages.flatMap((s) => s.needs.map((n) => n.id)))
  const stageIds = new Set(profile.stages.map((s) => s.id))
  const ids = new Set<string>()
  for (const p of picks) {
    if (ids.has(p.id)) problems.push(`${p.id}: duplicate id`)
    ids.add(p.id)
    if (!stageIds.has(p.stage)) problems.push(`${p.id}: unknown stage ${p.stage}`)
    if (p.options.length < 2 && p.change !== 'keep') problems.push(`${p.id}: needs at least two options`)
    if (!p.options.some((o) => o.name === p.recommended)) problems.push(`${p.id}: recommended "${p.recommended}" is not an option`)
    if (p.adopted && !p.options.some((o) => o.name === p.adopted?.option)) problems.push(`${p.id}: adopted "${p.adopted.option}" is not an option`)
    if (p.adopted && !/^\d{4}$/.test(p.adopted.adr)) problems.push(`${p.id}: adopted ADR "${p.adopted.adr}" is not a four-digit id`)
    if (!p.evidence.length) problems.push(`${p.id}: no evidence`)
    for (const e of p.evidence) if (!resolveEvidence(e, tracks)) problems.push(`${p.id}: evidence does not resolve: ${JSON.stringify(e)}`)
    for (const c of p.covers) if (!needIds.has(c)) problems.push(`${p.id}: covers unknown need ${c}`)
  }
  const covered = new Set(picks.flatMap((p) => p.covers))
  for (const n of needCoverage(profile, scan)) if (!n.met && !covered.has(n.need.id)) problems.push(`need ${n.need.id} (${n.stage}) is unmet and no pick covers it`)
  return problems
}
