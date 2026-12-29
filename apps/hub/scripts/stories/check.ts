/**
 * The guards every story passes (ADR 0034): numbers come from refs, and the text is not a copy of its track or Stack.
 */
import { EXPLAINERS, STACKS, TRACKS } from '@stackassay/tracks'
import { parseFrontMatter, type Compiled } from './compile'

/**
 * Measured quantities written by hand: money, percentages, ratios and durations. They must come from {{num}} so they
 * follow the lab. Code, link targets and the directives themselves are left out.
 */
const MEASURED = /(\$\s?\d+(?:[.,]\d+)*|\d[\d.,]*\s?(¢|%|×|ms\b|s\b|sec(ond)?s?\b|min(ute)?s?\b|x\b))/g

export function strayNumbers(src: string): string[] {
  const { body } = parseFrontMatter(src)
  const prose = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/\{\{num [^}]+\}\}/g, ' ')
    .replace(/\]\([^)]*\)/g, ']')
    .replace(/^:::.*$/gm, ' ')
  return [...prose.matchAll(MEASURED)].map((m) => m[0])
}

const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9¢%.$ ]+/g, ' ').split(/\s+/).filter(Boolean)

export function shingles(text: string, n = 8): Set<string> {
  const w = words(text)
  const out = new Set<string>()
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(' '))
  return out
}

/** Every string inside a value, for the overlap check. */
function strings(v: unknown): string[] {
  if (typeof v === 'string') return [v]
  if (Array.isArray(v)) return v.flatMap(strings)
  if (v && typeof v === 'object') return Object.values(v).flatMap(strings)
  return []
}

/** The share of a story's 8-word shingles that also appear in its tracks' and Stacks' copy (data and explainers). */
export function overlap(story: Compiled): number {
  const copy = [
    ...story.meta.tracks.flatMap((t) => [...strings(TRACKS.find((x) => x.id === t)), ...strings(EXPLAINERS[t]?.scene)]),
    ...story.meta.stacks.flatMap((s) => strings(STACKS.find((x) => x.id === s))),
  ].join('\n')
  const theirs = shingles(copy)
  const mine = shingles(story.text)
  if (!mine.size) return 0
  let shared = 0
  for (const s of mine) if (theirs.has(s)) shared++
  return shared / mine.size
}

/** Above this share a story repeats its track or Stack page instead of adding to it. */
export const MAX_OVERLAP = 0.15

/**
 * The format a "Track to Stack" story meets (ADR 0034, 2026-11-22 addendum): long enough to carry the track's evidence
 * and the product, the whole explainer walked through in several views, and a part about the Stack that carries real
 * weight (its own share of the prose, and the Stack's data blocks).
 */
export const TRACK_TO_STACK = {
  kind: 'Track to Stack',
  minWords: 6000,
  minViews: 3,
  /** Share of the prose in the part(s) that place `:::stack` blocks. */
  minProductShare: 0.25,
  stackParts: ['explainer', 'flow', 'defaults', 'measured', 'start'],
} as const

/**
 * The format a "Lab to Platform" story meets: the same length and product weight as a Track to Stack story, with Assay
 * Platform in place of one Stack. Platform has no explainer of its own, so the story shows every screen of its tour
 * (src/platform-data.ts) and, for the lab evidence it re-runs, at least one explainer frame from each track it names,
 * in at least 3 views across them.
 */
export const LAB_TO_PLATFORM = {
  kind: 'Lab to Platform',
  minWords: 6000,
  minViews: 3,
  minProductShare: 0.25,
  platformParts: ['explainer', 'includes', 'compare', 'sends', 'start'],
} as const
