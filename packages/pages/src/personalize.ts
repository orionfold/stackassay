import type { Track } from '@stackassay/lab-kit'
import { SIGNATURES } from '@stackassay/inform'
import type { Stack } from '@stackassay/tracks'
import { isEmptyProfile, type Profile } from './profile'

/**
 * personalize(content, profile) (ADR 0039; proposal "Personalization is a pure function"): the tracks and Stacks in
 * the reader's order, each placement with the reason it moved. Deterministic and model-free. An empty profile returns
 * the public order with no reasons, so the public site never changes.
 */

/**
 * Inform signals (`@stackassay/inform` SIGNATURES ids) that mean a project uses what a track measures. A match moves the
 * track up and is named in its reason. personalize.test.ts checks every id and track exists.
 */
export const TRACK_SIGNALS: Record<string, string[]> = {
  'agents-and-bots': ['agent-frameworks', 'mcp', 'web-bot-auth', 'anthropic-sdk', 'openai-sdk', 'site-chat-widget'],
  'agent-simulation': ['agent-frameworks', 'llm-observability', 'site-chat-widget'],
  'agent-harnesses': ['claude-cli', 'docker', 'egress-gateway', 'anthropic-sdk', 'openai-sdk', 'openrouter'],
  'browser-use': ['playwright', 'web-bot-auth'],
  'full-duplex-voice': [],
  explorables: ['charts', 'diagrams', 'three-d', 'motion'],
  'design-systems': ['tailwind', 'primer', 'fluent', 'carbon', 'mui', 'chakra', 'mantine', 'antd', 'radix', 'shadcn', 'dtcg-tokens', 'token-build', 'a11y-gate', 'tell-gate', 'axe-core'],
  'generative-ui': ['react', 'sandboxed-iframe', 'zod', 'shadcn'],
  'software-factories': ['ci', 'vitest', 'pytest', 'adrs', 'claude-cli', 'eslint', 'oxlint'],
  'model-migration': ['anthropic-sdk', 'openai-sdk', 'google-genai', 'openrouter', 'model-gateway', 'llm-observability'],
  'system-one-models': ['model-gateway', 'openrouter', 'local-models', 'onnx', 'google-genai'],
}

/** How much each kind of match counts. A stated priority outweighs what the scan found; an adopted Stack sits between. */
export const WEIGHTS = { priority: 3, signals: 1, adopted: 2, notPriority: -1, differs: 1, regressed: 1 } as const

export interface Placement<T> {
  item: T
  /** 1-based position after personalizing. */
  rank: number
  /** The sum behind the order; 0 for a track nothing in the profile touches. */
  score: number
  /** Why it sits where it does, in one sentence; null when nothing in the profile moved it. */
  reason: string | null
  /** What matched: the stated priority, the labels of signals found, the adopted Stacks' names, the experiments their own re-runs disagreed with ours on, and the Stacks whose last assay regressed. */
  matched: { priority?: number; signals: string[]; adopted: string[]; differs?: string[]; regressed?: string[] }
}

export interface Personalized {
  tracks: Placement<Track>[]
  stacks: Placement<Stack>[]
  /** False for an empty profile: every list is in the public order. */
  personalized: boolean
}

const LABELS = new Map(SIGNATURES.map((s) => [s.id, s.label]))
const signalLabel = (id: string) => LABELS.get(id) ?? id

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`

/** "a, b and c"; more than three become "a, b and 2 more". */
function list(items: string[]): string {
  const shown = items.length > 3 ? [...items.slice(0, 2), `${items.length - 2} more`] : items
  return shown.length > 1 ? `${shown.slice(0, -1).join(', ')} and ${shown[shown.length - 1]}` : (shown[0] ?? '')
}

function score(track: Track, stacks: Stack[], profile: Profile) {
  const priority = profile.priorities[track.id]
  const found = new Set(profile.stack.map((s) => s.signal))
  const signals = (TRACK_SIGNALS[track.id] ?? []).filter((id) => found.has(id)).map(signalLabel)
  const adopted = stacks.filter((s) => s.track === track.id && profile.stacks.includes(s.id)).map((s) => `${s.name} Stack`)
  let total = 0
  if (priority !== undefined) total += priority === 0 ? WEIGHTS.notPriority : WEIGHTS.priority * priority
  total += WEIGHTS.signals * Math.min(signals.length, 3) / 3
  if (adopted.length) total += WEIGHTS.adopted
  const differs = (profile.findings ?? []).filter((f) => f.track === track.id && f.verdict === 'differs').map((f) => track.experiments.find((e) => `${track.id}/${e.id}` === f.experiment)?.title ?? f.experiment)
  if (differs.length) total += WEIGHTS.differs
  const regressed = (profile.regressions ?? []).filter((r) => r.track === track.id).map((r) => `${stacks.find((s) => s.id === r.stack)?.name ?? r.stack} Stack`)
  if (regressed.length) total += WEIGHTS.regressed
  return { total, matched: { ...(priority !== undefined ? { priority } : {}), signals, adopted, ...(differs.length ? { differs } : {}), ...(regressed.length ? { regressed } : {}) } }
}

function because(m: Placement<unknown>['matched']): string[] {
  const parts: string[] = []
  if (m.priority !== undefined && m.priority > 0) parts.push('you listed it as a priority')
  if (m.signals.length) parts.push(`you use ${list(m.signals)}`)
  if (m.adopted.length) parts.push(`you run the ${list(m.adopted)}`)
  if (m.differs?.length) parts.push(`your own re-run of ${list(m.differs)} differs from ours`)
  if (m.regressed?.length) parts.push(`your last assay of the ${list(m.regressed)} regressed`)
  return parts
}

function reasonFor(rank: number, m: Placement<unknown>['matched']): string | null {
  if (m.priority === 0 && !m.signals.length && !m.adopted.length && !m.differs?.length && !m.regressed?.length) return 'Ranked lower because you marked it as not a priority.'
  const parts = because(m)
  if (!parts.length) return null
  const lead = m.priority === 0 ? `Ranked ${ordinal(rank)} though you marked it as not a priority` : `Ranked ${ordinal(rank)}`
  return `${lead}: ${list(parts)}.`
}

/** Highest score first; ties keep the public order (a stable sort), so an empty profile changes nothing. */
function rank<T>(items: T[], scoreOf: (t: T, i: number) => { total: number; matched: Placement<T>['matched'] }): Placement<T>[] {
  return items
    .map((item, i) => ({ item, i, ...scoreOf(item, i) }))
    .sort((a, b) => b.total - a.total || a.i - b.i)
    .map((x, k) => ({ item: x.item, rank: k + 1, score: x.total, reason: reasonFor(k + 1, x.matched), matched: x.matched }))
}

export function personalize(content: { tracks: Track[]; stacks: Stack[] }, profile: Profile): Personalized {
  const empty = isEmptyProfile(profile)
  const none = { total: 0, matched: { signals: [], adopted: [] } }
  const byTrack = new Map(content.tracks.map((t) => [t.id, empty ? none : score(t, content.stacks, profile)]))
  const tracks = rank(content.tracks, (t) => byTrack.get(t.id)!)
  // A Stack ranks with its track; adopting it adds to its track's score already.
  const stacks = rank(content.stacks, (s) => {
    const t = byTrack.get(s.track) ?? none
    const own = profile.stacks.includes(s.id)
    return { total: t.total, matched: { ...t.matched, adopted: own ? [`${s.name} Stack`] : [] } }
  })
  return { tracks, stacks, personalized: !empty }
}
