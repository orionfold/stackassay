import { describe, expect, it } from 'vitest'
import { detectTells, oklch, parseRgb, sideTab, type SnapElement, type Snapshot } from './rules.mjs'

const NONE = { w: 0, c: 'rgb(0, 0, 0)' }
const LINE = { w: 1, c: 'rgb(227, 224, 217)' }
let n = 0
function el(over: Partial<SnapElement> = {}): SnapElement {
  return {
    i: n++, tag: 'div', path: `div#e${n}`, role: null, selected: false, ok: '', text: '', w: 400, h: 200, parent: -1, headingAncestor: -1, inNav: false,
    font: '"Source Sans 3", sans-serif', generic: 'sans-serif', fontSize: 16, fontStyle: 'normal', color: 'rgb(29, 28, 26)', upper: false, tracking: 0,
    bg: 'rgba(0, 0, 0, 0)', bgImage: '', bgClip: 'border-box', borders: [NONE, NONE, NONE, NONE], radius: 0, shadow: 'none', backdrop: 'none', before: null,
    ...over,
  }
}
function snap(elements: SnapElement[], body: Partial<Snapshot['body']> = {}): Snapshot {
  elements.forEach((e, i) => (e.i = i))
  return { body: { bg: 'rgb(255, 255, 255)', font: '"Source Sans 3", sans-serif', fontSize: 16, ...body }, html: { bg: 'rgba(0, 0, 0, 0)' }, elements }
}
const ids = (s: Snapshot) => detectTells(s).tells.map((t) => t.id)
const BLUE = 'rgb(59, 91, 219)'

describe('colour', () => {
  it('converts sRGB to OKLCH', () => {
    const white = oklch([1, 1, 1])
    expect(white.l).toBeCloseTo(1, 2)
    expect(white.c).toBeLessThan(0.001)
    const violet = oklch(parseRgb('rgb(139, 92, 246)')!.slice(0, 3))
    expect(violet.h).toBeGreaterThan(265)
    expect(violet.h).toBeLessThan(320)
  })
})

describe('T1 one-edge stripe', () => {
  it('flags a coloured top inset shadow and a coloured left border', () => {
    expect(sideTab(el({ shadow: `${BLUE} 0px 4px 0px 0px inset`, borders: [LINE, LINE, LINE, LINE], radius: 16 }))).toBe('top')
    expect(sideTab(el({ borders: [LINE, LINE, LINE, { w: 3, c: BLUE }], radius: 8 }))).toBe('left')
  })
  it('ignores grey dividers, even borders, table cells, alerts, selected tabs and opt-outs', () => {
    expect(sideTab(el({ borders: [{ w: 1, c: 'rgb(227, 224, 217)' }, NONE, NONE, NONE] }))).toBeNull()
    expect(sideTab(el({ borders: [{ w: 2, c: BLUE }, { w: 2, c: BLUE }, { w: 2, c: BLUE }, { w: 2, c: BLUE }] }))).toBeNull()
    expect(sideTab(el({ tag: 'td', borders: [NONE, NONE, NONE, { w: 4, c: BLUE }] }))).toBeNull()
    expect(sideTab(el({ role: 'alert', borders: [NONE, NONE, NONE, { w: 4, c: BLUE }] }))).toBeNull()
    expect(sideTab(el({ role: 'tab', selected: true, borders: [NONE, NONE, { w: 2, c: BLUE }, NONE] }))).toBeNull()
    expect(ids(snap([el({ ok: 'T1', borders: [NONE, NONE, NONE, { w: 4, c: BLUE }] })]))).not.toContain('T1')
  })
})

describe('typography tells', () => {
  it('T4 flags Instrument Serif headings and Inter body text', () => {
    expect(ids(snap([el({ tag: 'h1', font: '"Instrument Serif", serif', generic: 'serif', text: 'Hi' })]))).toContain('T4')
    expect(ids(snap([], { font: 'Inter, sans-serif' }))).toContain('T4')
    expect(ids(snap([el({ tag: 'h1', text: 'Hi' })]))).not.toContain('T4')
  })
  it('T5 flags an italic word inside the h1', () => {
    const h1 = el({ tag: 'h1', text: 'Measure the stack' })
    const em = el({ tag: 'em', text: 'before', fontStyle: 'italic', parent: 0, headingAncestor: 0 })
    expect(ids(snap([h1, em]))).toContain('T5')
  })
  it('T6 flags repeated tracked all-caps labels before headings, not a single one', () => {
    const one = [el({ text: 'THE TRACKS', upper: true, tracking: 0.16, before: 1 }), el({ tag: 'h2', text: 'Tracks' })]
    expect(ids(snap(one))).not.toContain('T6')
    const two = [...one, el({ text: 'BRIEFINGS', upper: true, tracking: 0.16, before: 3 }), el({ tag: 'h2', text: 'Briefings' })]
    expect(ids(snap(two))).toContain('T6')
  })
  it('T7 flags a small pill right above the h1', () => {
    const pill = el({ text: 'New', w: 60, h: 22, radius: 11, fontSize: 12, bg: 'rgb(238, 241, 253)', borders: [LINE, LINE, LINE, LINE], before: 1 })
    expect(ids(snap([pill, el({ tag: 'h1', text: 'Hi' })]))).toContain('T7')
  })
})

describe('colour and surface tells', () => {
  it('T2 flags a violet fill', () => expect(ids(snap([el({ bg: 'rgb(139, 92, 246)' })]))).toContain('T2'))
  it('T3 flags gradient text', () => expect(ids(snap([el({ tag: 'h1', text: 'Hi', bgClip: 'text', bgImage: 'linear-gradient(90deg, rgb(0,0,0), rgb(9,9,9))' })]))).toContain('T3'))
  it('T11 flags glass and coloured glows', () => {
    expect(ids(snap([el({ backdrop: 'blur(12px)' })]))).toContain('T11')
    expect(ids(snap([el({ shadow: 'rgba(59, 91, 219, 0.6) 0px 0px 40px 0px' })]))).toContain('T11')
    expect(ids(snap([el({ shadow: 'rgba(0, 0, 0, 0.1) 0px 1px 3px 0px' })]))).not.toContain('T11')
    // Apple liquid glass design is the one exception, and it is marked where it is used (DESIGN.md).
    expect(ids(snap([el({ backdrop: 'blur(12px) saturate(1.5)', ok: 'T11' })]))).not.toContain('T11')
  })
  it('T12 flags emoji in nav links', () => expect(ids(snap([el({ tag: 'a', inNav: true, text: '🚀 Launch' })]))).toContain('T12'))
  it('T19 flags arrows on buttons, T20 middle-dot meta (not blocking), T16 cream paper with a serif', () => {
    expect(ids(snap([el({ tag: 'a', text: 'Open lab →' })]))).toContain('T19')
    expect(detectTells(snap([el({ text: '8 sources · 9 players' })])).blocking).toEqual([])
    expect(ids(snap([el({ text: '8 sources · 9 players' })]))).toContain('T20')
    expect(ids(snap([el({ tag: 'h2', text: 'Hi', generic: 'serif' })], { bg: 'rgb(247, 246, 243)' }))).toContain('T16')
    expect(ids(snap([el({ tag: 'h2', text: 'Hi', generic: 'serif' })], { bg: 'rgb(245, 246, 247)' }))).not.toContain('T16')
  })
})

describe('layout tells and scoring', () => {
  it('T9 flags one large radius on most cards; T10 flags cards in cards', () => {
    const cards = Array.from({ length: 6 }, () => el({ radius: 16, borders: [LINE, LINE, LINE, LINE] }))
    expect(ids(snap(cards))).toContain('T9')
    const outer = el({ radius: 8, borders: [LINE, LINE, LINE, LINE] })
    const inner = [1, 2, 3].map(() => el({ radius: 8, borders: [LINE, LINE, LINE, LINE], parent: 0, w: 300, h: 80 }))
    expect(ids(snap([outer, ...inner]))).toContain('T10')
    const rows = [1, 2, 3].map(() => el({ tag: 'tr', borders: [LINE, NONE, NONE, NONE], parent: 0, w: 300, h: 60 }))
    expect(ids(snap([outer, ...rows]))).not.toContain('T10')
  })
  it('T13 flags three big numbers in one row', () => {
    const row = el({ w: 800, h: 80 })
    const cells = [1, 2, 3].map(() => el({ parent: 0, w: 200, h: 80 }))
    const nums = ['8', '40', '84'].map((t, k) => el({ text: t, fontSize: 40, parent: k + 1, w: 60, h: 48 }))
    expect(ids(snap([row, ...cells, ...nums]))).toContain('T13')
  })
  it('T13 also flags zero-padded 01/02/03 labels on sibling items', () => {
    const grid = el({ w: 900, h: 200 })
    const cards = [1, 2, 3].map(() => el({ parent: 0, w: 280, h: 200 }))
    const labels = ['01', '02', '03'].map((t, k) => el({ text: t, fontSize: 12, parent: k + 1, w: 20, h: 16 }))
    expect(ids(snap([grid, ...cards, ...labels]))).toContain('T13')
  })
  it('tiers by distinct tells, like Krebs', () => {
    const r = detectTells(snap([el({ bg: 'rgb(139, 92, 246)' }), el({ backdrop: 'blur(8px)' }), el({ tag: 'a', text: 'Go →' }), el({ tag: 'h1', text: 'x', bgClip: 'text', bgImage: 'linear-gradient(red, blue)' })]))
    expect(r.distinct).toBe(4)
    expect(r.tier).toBe('high')
    expect(r.blocking).toEqual(['T2', 'T3', 'T11', 'T19'])
    expect(detectTells(snap([el()])).tier).toBe('low')
  })
})
