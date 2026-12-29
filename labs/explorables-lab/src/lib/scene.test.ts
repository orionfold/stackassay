import { describe, expect, it } from 'vitest'
import { checkScene, extractJson, structureProblems, SceneSchema, REFERENCE_SCENE, VIEWS, renderScene } from '@stackassay/scenes'
import { parseJudgement } from './prompts'
import { BRIEFS } from './briefs'

const wrap = (o: unknown) => '```json\n' + JSON.stringify(o) + '\n```'

describe('scene grammar', () => {
  it('accepts the reference scene with no structural problems', () => {
    expect(SceneSchema.safeParse(REFERENCE_SCENE).success).toBe(true)
    expect(structureProblems(REFERENCE_SCENE)).toEqual([])
  })

  it('reports schema errors for an invalid scene', () => {
    const c = checkScene(wrap({ ...REFERENCE_SCENE, entities: [{ id: 'X', kind: 'robot', label: '', col: 9, row: 0 }] }))
    expect(c.scene).toBeNull()
    expect(c.schema.length).toBeGreaterThan(0)
  })

  it('finds what the schema cannot: missing links, flows through a down server, unknown ids', () => {
    const bad = structuredClone(REFERENCE_SCENE)
    bad.steps[0].flows = [{ path: ['alice', 'a'], kind: 'request' }]
    bad.steps[3].flows = [{ path: ['alice', 'lb', 'a'], kind: 'request' }]
    bad.steps[1].state = { ghost: { status: 'down' } }
    bad.steps[2].metrics = { latency: 5 }
    const p = structureProblems(bad)
    expect(p).toEqual(expect.arrayContaining([
      'step 1: flow alice→a has no link',
      'step 4: request routed through a, which is down',
      'step 2: state for unknown entity ghost',
      'step 3: undeclared metric latency',
    ]))
  })

  it('extracts JSON from a fenced block or bare braces', () => {
    expect(extractJson('x ```json\n{"a":1}\n``` y')).toBe('{"a":1}')
    expect(extractJson('here {"a":1} ok')).toBe('{"a":1}')
    expect(extractJson('none')).toBeNull()
  })

  it('renders a self-contained page with no external resources and escaped text', () => {
    const s = structuredClone(REFERENCE_SCENE)
    s.title = 'A </script><b>x'
    const html = renderScene(s)
    expect(html).not.toMatch(/<(script|link|img)[^>]+(src|href)=/i)
    expect(html).not.toContain('</script><b>')
    expect(html).toContain('A &lt;/script&gt;&lt;b&gt;x')
  })
})

describe('views', () => {
  it('every view renders a self-contained page with the step player', () => {
    for (const v of VIEWS) {
      const html = renderScene(REFERENCE_SCENE, v)
      expect(html, v).not.toMatch(/<(script|link|img)[^>]+(src|href)=/i)
      expect(html, v).toContain('id="next"')
      expect(html, v).toContain(`class="${v}"`)
    }
  })
  it('the isometric view draws one outlined glyph and one upright label per entity, depth-sorted back to front', () => {
    const html = renderScene(REFERENCE_SCENE, 'iso')
    expect(html.match(/<g class="ent" data-id=/g)).toHaveLength(REFERENCE_SCENE.entities.length)
    expect(html.match(/<g class="lab" data-id=/g)).toHaveLength(REFERENCE_SCENE.entities.length)
    // Labels sit in a layer after every glyph, so no glyph can cover a label.
    expect(html.indexOf('class="labels"')).toBeGreaterThan(html.lastIndexOf('<g class="ent"'))
    const order = [...html.matchAll(/class="ent" data-id="([^"]+)"/g)].map((m) => m[1])
    const depth = (id: string) => { const e = REFERENCE_SCENE.entities.find((x) => x.id === id)!; return e.col + e.row }
    expect(order.map(depth)).toEqual(order.map(depth).sort((a, b) => a - b))
  })
  it('sequence and chart views mark every step so the player can highlight it', () => {
    for (const v of ['sequence', 'chart'] as const) {
      const html = renderScene(REFERENCE_SCENE, v)
      for (let i = 0; i < REFERENCE_SCENE.steps.length; i++) expect(html, `${v} step ${i}`).toContain(`data-step="${i}"`)
    }
  })
  it('the chart view plots numeric metrics as lines and keeps text metrics as labels', () => {
    const html = renderScene(REFERENCE_SCENE, 'chart')
    expect(html).toContain('class="series"')
    expect(html).toContain('>yes<')
  })
})

describe('judge parsing', () => {
  const b = BRIEFS[0]
  it('maps verdicts by fact id and treats unknown or absent ones as missing', () => {
    const j = parseJudgement('```json\n' + JSON.stringify({ facts: [{ id: 'rotation', verdict: 'correct', evidence: 'A, B, C' }, { id: 'equal-share', verdict: 'maybe' }], falseClaims: ['x'] }) + '\n```', b)!
    expect(j.facts.map((f) => f.verdict)).toEqual(['correct', 'missing', 'missing', 'missing'])
    expect(j.falseClaims).toEqual(['x'])
  })
  it('returns null on unusable replies', () => {
    expect(parseJudgement('no json here', b)).toBeNull()
  })
})
