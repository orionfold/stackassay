import { describe, expect, it } from 'vitest'
import { badgeStrays, checkScene, ENTITY_KINDS, estimateEmbedHeight, KIND_FILL, REFERENCE_SCENE, renderScene, sceneCollisions, structureProblems, viewBox, VIEWS, type Scene } from './index'

describe('@stackassay/scenes', () => {
  it('every entity kind has a fill colour', () => {
    expect(ENTITY_KINDS.filter((k) => !KIND_FILL[k])).toEqual([])
  })

  it('draws an AI-stack scene in every view', () => {
    const s: Scene = {
      ...REFERENCE_SCENE,
      entities: [
        { id: 'u', kind: 'user', label: 'User', col: 0, row: 0 },
        { id: 'a', kind: 'agent', label: 'Agent', col: 1, row: 0 },
        { id: 'm', kind: 'model', label: 'Model', col: 2, row: 0 },
        { id: 't', kind: 'tool', label: 'Tool', col: 2, row: 1 },
      ],
      links: [{ from: 'u', to: 'a' }, { from: 'a', to: 'm' }, { from: 'a', to: 't' }],
      metrics: [],
      steps: [0, 1, 2].map((i) => ({ title: `Step ${i}`, chapter: 'setup' as const, body: 'b', flows: [{ path: ['u', 'a', i ? 't' : 'm'], kind: 'request' as const }] })),
    }
    expect(checkScene(JSON.stringify(s)).schema).toEqual([])
    expect(structureProblems(s)).toEqual([])
    // The charts view draws state, not kinds, so only the diagram views carry the kind colour.
    for (const v of VIEWS) expect(renderScene(s, v)).toContain('<svg id="dg"')
    for (const v of ['iso', 'flat', 'sequence'] as const) expect(renderScene(s, v)).toContain(KIND_FILL.agent)
  })

  it('puts every step\'s narration in one stacked panel so the step player keeps one height', () => {
    const html = renderScene(REFERENCE_SCENE, 'iso', { embed: true })
    const panels = html.match(/data-say="\d+"/g) ?? []
    expect(panels).toHaveLength(REFERENCE_SCENE.steps.length)
    for (const st of REFERENCE_SCENE.steps) expect(html).toContain(st.title.replace(/&/g, '&amp;'))
  })

  it('stacks several views in one document with unique ids, and estimates a frame height that errs tall', () => {
    const html = renderScene(REFERENCE_SCENE, 'flat', { embed: true, views: [...VIEWS] })
    expect(html.match(/class="v[ "][^>]*data-v=/g)).toHaveLength(VIEWS.length)
    expect(html).toContain('class="v on" data-v="flat"')
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
    expect(ids.length).toBe(new Set(ids).size)
    for (const w of [360, 700, 1200]) expect(estimateEmbedHeight(REFERENCE_SCENE, [...VIEWS], w)).toBeGreaterThan(300)
  })

  // Twelve parts on a crowded floor, every part badged with a long note in one step.
  const crowded: Scene = {
    ...REFERENCE_SCENE,
    entities: Array.from({ length: 12 }, (_, k) => ({ id: `e${k}`, kind: (['server', 'database', 'model', 'gate'] as const)[k % 4], label: `Part number ${k}`, col: k % 6, row: Math.floor(k / 6) * 2 + (k % 2) })),
    links: Array.from({ length: 11 }, (_, k) => ({ from: `e${k}`, to: `e${k + 1}` })),
    metrics: [],
    steps: [0, 1, 2].map((i) => ({ title: `A long step title number ${i} that wraps`, chapter: 'setup' as const, body: 'b', flows: [], state: Object.fromEntries(Array.from({ length: 12 }, (_, k) => [`e${k}`, { badge: i ? 'Short' : 'A badge of 24 characters' }])) })),
  }

  it('moves badges off labels, glyphs and each other, and keeps them inside the view', () => {
    const html = renderScene(crowded, 'iso')
    expect(html).toContain('const BADGES=')
    for (const v of ['iso', 'flat'] as const) {
      // This floor is fuller than any scene should be (12 tiles, side by side): a couple of the 36 badges find no free
      // spot. Scenes built in code (Inform) shorten those; hand-written explainers are checked to have none.
      expect(sceneCollisions(crowded, v).length).toBeLessThanOrEqual(2)
    }
  })

  // One part boxed in on all four iso diagonals (the agent-harnesses floor), with a long badge on it and one above it.
  const hemmed: Scene = {
    ...REFERENCE_SCENE,
    entities: [
      { id: 'mid', kind: 'agent', label: 'Ori Code', col: 2, row: 1 },
      { id: 'up', kind: 'agent', label: 'Claude Code', col: 2, row: 0 },
      { id: 'left', kind: 'sandbox', label: 'Container per run', col: 1, row: 1 },
      { id: 'right', kind: 'gate', label: 'Egress gateway', col: 3, row: 1 },
      { id: 'down', kind: 'agent', label: 'mini-swe-agent', col: 2, row: 2 },
    ],
    links: [{ from: 'left', to: 'mid' }, { from: 'mid', to: 'right' }],
    metrics: [],
    steps: [{ title: 'Pick', chapter: 'setup', body: 'b', flows: [], state: { up: { badge: 'default' }, mid: { badge: 'open-source alt' }, right: { badge: 'holds the key' } } }],
  }

  it('keeps a hemmed-in badge by its own part, not on a neighbour', () => {
    for (const v of ['iso', 'flat'] as const) {
      expect(badgeStrays(hemmed, v)).toEqual([])
      expect(sceneCollisions(hemmed, v)).toEqual([])
    }
  })

  it('keeps the sequence view about 1100 units wide so its text is not shrunk, and never caps its height', () => {
    expect(viewBox(crowded, 'sequence').w).toBeLessThan(1250)
    const html = renderScene(crowded, 'iso', { embed: true, views: ['sequence'] })
    expect(html).toContain('svg.sequence{max-height:none}')
    const b = viewBox(crowded, 'sequence')
    expect(estimateEmbedHeight(crowded, ['sequence'], 1100)).toBeGreaterThan((1100 * b.h) / b.w)
  })
})
