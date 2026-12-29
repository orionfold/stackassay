import { asIsByArea, INFORM_AREAS, needCoverage, type InformArea, type RepoScan, type ToBePick } from '@stackassay/inform'
import { sceneCollisions, type Scene } from '@stackassay/scenes'
import type { InformResult } from './view'

/**
 * The TO-BE stack as a stepped scene (ADR 0013 grammar), built in code from a checked Inform result: no model writes
 * any part of it, so it can only show what the cards below it say. One tile per area with picks, lit by what the scan
 * found; one step for what is there now, one per business stage that adds or changes something, and a recap.
 */

/** Where each area sits on the floor (6 × 4 grid) and the glyph that stands for it. The common areas take a
 *  checkerboard of cells (no two share an edge, so tiles and their badges keep a tile's width apart); the rarer ones
 *  (growth, accounts and billing, quality) fill the cells between. */
const PLACE: Record<InformArea | 'user', { c: number; r: number; kind: Scene['entities'][number]['kind'] }> = {
  design: { c: 0, r: 0, kind: 'client' },
  growth: { c: 0, r: 1, kind: 'browser' },
  user: { c: 0, r: 2, kind: 'user' },
  commerce: { c: 0, r: 3, kind: 'service' },
  hosting: { c: 1, r: 1, kind: 'cdn' },
  data: { c: 1, r: 3, kind: 'database' },
  protocol: { c: 2, r: 0, kind: 'balancer' },
  runtime: { c: 2, r: 2, kind: 'server' },
  contract: { c: 3, r: 1, kind: 'page' },
  quality: { c: 3, r: 3, kind: 'judge' },
  model: { c: 4, r: 0, kind: 'model' },
  execution: { c: 4, r: 2, kind: 'sandbox' },
  differentiator: { c: 5, r: 1, kind: 'worker' },
  safety: { c: 5, r: 3, kind: 'gate' },
}

/** How the parts connect: a request comes in through hosting, the runtime calls out to the rest. */
const LINKS: [InformArea | 'user', InformArea][] = [
  ['user', 'hosting'],
  ['user', 'growth'],
  ['hosting', 'design'],
  ['design', 'runtime'],
  ['hosting', 'runtime'],
  ['runtime', 'protocol'],
  ['runtime', 'contract'],
  ['contract', 'model'],
  ['runtime', 'data'],
  ['runtime', 'commerce'],
  ['runtime', 'execution'],
  ['execution', 'safety'],
  ['quality', 'execution'],
  ['model', 'differentiator'],
]

const MAX_ENTITIES = 12
/** The grammar allows 10 steps: one for now, one for the recap, the rest for stages. */
const MAX_STAGE_STEPS = 8
const BADGE = 28
const VERB: Record<ToBePick['change'], string> = { keep: 'Keep', add: 'Add', change: 'Change' }
const clean = (s: string) => s.replace(/\s+/g, ' ').trim()
/** Cut at a word boundary where one is close, so a badge reads "Container per run…", not "Container per ru…". */
const cut = (s: string, n: number) => {
  const t = clean(s)
  if (t.length <= n) return t
  const head = t.slice(0, n - 1)
  const space = head.lastIndexOf(' ')
  return `${(space > n * 0.6 ? head.slice(0, space) : head).replace(/[\s,;:(–-]+$/, '')}…`
}
/** "Add: X", unless the option already says what it does ("Keep current stack"). */
const action = (p: ToBePick) => {
  const name = clean(p.recommended || p.toBe)
  return name.toLowerCase().startsWith(VERB[p.change].toLowerCase()) ? name : `${VERB[p.change]}: ${name}`
}
/** A tile's badge for one or more picks: the first pick's action, its aside in brackets dropped, then "+N". */
const badgeFor = (ps: ToBePick[]) => {
  const more = ps.length > 1 ? ` +${ps.length - 1}` : ''
  const lead = ps.find((p) => p.change !== 'keep') ?? ps[0]
  const short = action(lead).replace(/\s*\([^)]*\)?/g, '').trim() || action(lead)
  return cut(short, BADGE - more.length) + more
}
/** "Lead: a; b; c." within n characters; what does not fit is counted ("and 3 more below"), never cut mid-item. */
const listBody = (lead: string, items: string[], n: number) => {
  const tail = (k: number) => (k ? `; and ${k} more in the cards below.` : '.')
  const out: string[] = []
  for (const [i, it] of items.entries()) {
    const next = lead + [...out, it].join('; ')
    if (next.length + tail(items.length - i - 1).length > n) break
    out.push(it)
  }
  if (!out.length) return cut(`${lead}${items.length} picks, listed in the cards below.`, n)
  return lead + out.join('; ') + tail(items.length - out.length)
}
const label = (a: InformArea) => INFORM_AREAS.find((x) => x.key === a)?.label ?? a

export function stackScene(result: InformResult, scan: RepoScan): Scene {
  const { profile, picks } = result
  const order = profile.stages.map((s) => s.id)
  const stageOf = (p: ToBePick) => (order.includes(p.stage) ? p.stage : order[order.length - 1])

  // Areas with picks, in the areas' own order; the customer tile only if there is room for it.
  const areas = INFORM_AREAS.map((a) => a.key).filter((k) => picks.some((p) => p.area === k)).slice(0, MAX_ENTITIES)
  const ids: (InformArea | 'user')[] = areas.length < MAX_ENTITIES ? ['user', ...areas] : areas
  const has = new Set<string>(ids)

  const links = LINKS.filter(([a, b]) => has.has(a) && has.has(b)).map(([from, to]) => ({ from, to }))
  // A tile left with no link joins the runtime (or the first area), so every part is on the map.
  const linked = (id: string) => links.some((l) => l.from === id || l.to === id)
  // With no runtime, the best-connected tile is the hub, so stray tiles join the middle of the map, not a corner.
  const degree = (id: string) => links.filter((l) => l.from === id || l.to === id).length
  const hubId = has.has('runtime') ? 'runtime' : [...areas].sort((a, b) => degree(b) - degree(a))[0]
  for (const id of ids) if (id !== hubId && !linked(id) && hubId) links.push({ from: hubId, to: id as InformArea })
  const partner = (id: string) => links.find((l) => l.to === id)?.from ?? links.find((l) => l.from === id)?.to

  const present = new Map(asIsByArea(scan).filter((r) => r.signals.length).map((r) => [r.area, r.signals]))
  const coverage = needCoverage(profile, scan)
  const coveredBy = (upTo: number) => {
    const done = new Set(picks.filter((p) => order.indexOf(stageOf(p)) <= upTo).flatMap((p) => p.covers))
    return coverage.filter((n) => n.met || done.has(n.need.id)).length
  }
  const needs = coverage.length
  const shown = (p: ToBePick) => has.has(p.area)

  const steps: Scene['steps'] = []
  const nowState: NonNullable<Scene['steps'][number]['state']> = {}
  for (const a of areas) {
    const sig = present.get(a)
    if (sig) nowState[a] = { status: 'up', badge: cut(sig.map((s) => s.label).join(', '), BADGE) }
  }
  const metNow = coverage.filter((n) => n.met).length
  const stageNow = profile.stages.find((s) => s.id === profile.stageNow)
  steps.push({
    title: 'What you have now',
    chapter: 'setup',
    body: cut(`${profile.name} today${stageNow ? `, at ${stageNow.label}` : ''}: the scan found something in ${areas.filter((a) => present.has(a)).length} of the ${areas.length} areas this stack touches, and ${metNow} of ${needs} needs are met. Tiles with a label already have something in place.`, 420),
    state: nowState,
    flows: [],
    metrics: { met: `${metNow} of ${needs}`, changes: 0 },
  })

  // Stages with picks, one step each; past the grammar's step limit the later stages share the last step, so no
  // pick drops out of the walk-through.
  const withPicks = profile.stages.map((st, i) => ({ st, i })).filter(({ st }) => picks.some((p) => stageOf(p) === st.id && shown(p)))
  const groups = withPicks.length <= MAX_STAGE_STEPS ? withPicks.map((g) => [g]) : [...withPicks.slice(0, MAX_STAGE_STEPS - 1).map((g) => [g]), withPicks.slice(MAX_STAGE_STEPS - 1)]
  let changes = 0
  for (const group of groups) {
    const ids = new Set(group.map((g) => g.st.id))
    const first = group[0]
    const last = group[group.length - 1]
    const mine = picks.filter((p) => ids.has(stageOf(p)) && shown(p))
    const moving = mine.filter((p) => p.change !== 'keep')
    changes += moving.length
    const state: NonNullable<Scene['steps'][number]['state']> = {}
    for (const p of picks.filter((p) => shown(p) && order.indexOf(stageOf(p)) < first.i)) state[p.area] = { status: 'up' }
    const byArea = new Map<InformArea, ToBePick[]>()
    for (const p of mine) byArea.set(p.area, [...(byArea.get(p.area) ?? []), p])
    for (const [a, ps] of byArea) state[a] = { status: ps.every((p) => p.change === 'keep') ? 'up' : 'busy', badge: badgeFor(ps) }
    const flows = [...byArea]
      .filter(([, ps]) => ps.some((p) => p.change !== 'keep'))
      .map(([a]) => ({ a, from: partner(a) }))
      .filter((x): x is { a: InformArea; from: InformArea | 'user' } => !!x.from)
      .slice(0, 6)
      .map(({ a, from }) => ({ path: [from, a], kind: 'write' as const }))
    const when = group.length === 1 ? first.st.when.replace(/\.$/, '') : `${first.st.label} to ${last.st.label}`
    steps.push({
      title: cut(group.length === 1 ? `By ${first.st.label}` : `From ${first.st.label} on`, 60),
      chapter: 'technique',
      body: listBody(`${when}: `, mine.map((p) => `${action(p)} (${label(p.area)})`), 420),
      state,
      flows,
      metrics: { met: `${coveredBy(last.i)} of ${needs}`, changes },
    })
  }
  if (steps.length < 2) {
    // A result with no stage-matched picks still gets three steps: now, (nothing to add), and the recap.
    steps.push({ title: 'Nothing to change by stage', chapter: 'technique', body: 'No pick in this result is tied to a business stage.', flows: [] })
  }

  const recap: NonNullable<Scene['steps'][number]['state']> = {}
  for (const p of picks.filter(shown)) recap[p.area] = { status: 'up' }
  const hidden = picks.length - picks.filter(shown).length
  steps.push({
    title: 'The TO-BE stack',
    chapter: 'recap',
    body: cut(
      `${picks.length} picks, ${changes} of them adds or changes, cover ${coveredBy(order.length - 1)} of ${needs} needs. Each pick below lists its options, why it is recommended and the track evidence it cites.${hidden ? ` ${hidden} more sit in areas not drawn here.` : ''}${result.problems.length ? ` ${result.problems.length} check${result.problems.length === 1 ? '' : 's'} still fail.` : ''} These are proposals: you decide.`,
      420,
    ),
    state: recap,
    flows: [],
    metrics: { met: `${coveredBy(order.length - 1)} of ${needs}`, changes },
  })

  return fitBadges({
    title: cut(`${profile.name}: from now to the TO-BE stack`, 60),
    summary: cut(`The stack by area, what the scan found, and what each business stage adds, drawn from the picks below.`, 200),
    entities: ids.map((id) => ({ id, kind: PLACE[id].kind, label: id === 'user' ? 'Customer' : cut(label(id), 24), col: PLACE[id].c, row: PLACE[id].r })),
    links,
    metrics: [
      { key: 'met', label: 'Needs met' },
      { key: 'changes', label: 'Adds and changes' },
    ],
    steps,
  })
}

/**
 * The renderer moves a badge to a free spot when there is one. On a crowded floor there may be none, so shorten the
 * badges that still cover something (28 → 18 → 11 characters, keeping any "+N") until both drawn views are clear.
 */
function fitBadges(scene: Scene): Scene {
  for (const n of [18, 11, 6]) {
    const hits = [...sceneCollisions(scene, 'iso'), ...sceneCollisions(scene, 'flat')]
    if (!hits.length) break
    for (const h of hits) {
      const st = scene.steps[h.step].state?.[h.a]
      if (!st?.badge) continue
      const m = st.badge.match(/^(.*?)( \+\d+)?$/)!
      const more = m[2] ?? ''
      if (m[1].length + more.length > n) st.badge = cut(m[1].replace(/…$/, ''), Math.max(4, n - more.length)) + more
    }
  }
  return scene
}
