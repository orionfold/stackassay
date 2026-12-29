import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { asAmount, draftOf, matching, outcomePatch, OutcomeSettings, OutcomeStands, restsOn } from './outcome'
import { RECORDING, SAMPLE, SPEC } from './model-migration/Station'
import { LIVE_SPEC } from './model-migration/live'
import { fromLive } from './model-migration/state'
import { Station } from './station'
import type { Host } from './host'
import type { Help, Outcome, OutcomeState, Reading } from './state'
import { quality, time, Triangle, usd } from './triangle'

const text = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, '’').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/\s+/g, ' ')
const suite = RECORDING.suite
const none: OutcomeState = suite.outcome!
const yours = { kind: 'yours' as const, at: '2026-12-09T12:00:00.000Z' }
const OUTCOME: Outcome = {
  outcome: 'Every support email answered correctly within the hour.',
  unit: 'email',
  bar: {
    quality: { value: { atLeast: 0.9, words: '90% of units done right' }, basis: yours, was: { value: null, empty: 'Nobody has said what a person achieves on this today.' } },
    latency: { value: { words: '2 to 4 business days', atMostMs: 345_600_000 }, basis: { kind: 'sourced', sources: [{ title: 'A seller’s page', where: 'https://example.com/pricing' }], shows: 'The seller states its standard processing time.' } },
    cost: { value: null, empty: 'No page read states what a person is paid for one.' },
  },
}
const on: OutcomeState = { ...none, value: OUTCOME }

describe('the outcome and its bar', () => {
  it('says what a value rests on, and never invents one for an empty slot', () => {
    expect(restsOn(yours)).toBe('Set here on 2026-12-09.')
    expect(restsOn({ kind: 'judged', reason: 'Nobody waits on each step.' })).toBe('Our judgement. Nobody waits on each step.')
    expect(restsOn(OUTCOME.bar.latency.basis)).toBe('The seller states its standard processing time.')
    expect(restsOn(null, 'No page read states it.')).toBe('No page read states it.')
    const t = text(renderToStaticMarkup(<OutcomeStands outcome={on} />))
    expect(t).toContain('Every support email answered correctly within the hour.')
    expect(t).toContain('One unit is one email.')
    expect(t).toMatch(/Quality On file: 90% of units done right\. Set here on 2026-12-09\./)
    expect(t).toMatch(/Time On file: 2 to 4 business days\. The seller states its standard processing time\. A seller’s page/)
    expect(t).toMatch(/Cost Empty\. No page read states what a person is paid for one\./)
    expect(renderToStaticMarkup(<OutcomeStands outcome={on} />)).toContain('href="https://example.com/pricing"')
  })

  it('says a Stack runs with no outcome on file, and offers to set one only where it can be saved', () => {
    const t = text(renderToStaticMarkup(<OutcomeStands outcome={none} />))
    expect(t).toContain('No outcome is on file yet. The Stack runs without one')
    expect(t).not.toContain('Say what you are trying to get done')
    expect(text(renderToStaticMarkup(<OutcomeStands outcome={none} onChange={() => {}} />))).toContain('Say what you are trying to get done')
    expect(text(renderToStaticMarkup(<OutcomeStands outcome={{ ...none, problem: 'outcome: say what is to be got done, in a sentence' }} />))).toContain('.stackassay/outcome.json does not load.')
  })

  it('starts the form from the file, and from the kit’s default unit when there is no file', () => {
    expect(draftOf(none)).toEqual({ outcome: '', unit: 'call', check: '', quality: '', amount: '', timeUnit: 'hours', cost: '' })
    expect(draftOf(on)).toMatchObject({ outcome: OUTCOME.outcome, unit: 'email', quality: '90', amount: '4', timeUnit: 'days', cost: '' })
    expect(asAmount(90_000)).toEqual({ amount: '90', unit: 'seconds' })
    expect(asAmount(1500)).toEqual({ amount: '1.5', unit: 'seconds' })
  })

  it('sends only what changed, in plain figures, and nothing until the outcome is said', () => {
    const blank = draftOf(none)
    expect(outcomePatch(none, blank)).toEqual({})
    expect(outcomePatch(none, { ...blank, quality: '95' })).toEqual({})
    expect(outcomePatch(none, { ...blank, outcome: ' Answer support email. ', quality: '95', amount: '4', timeUnit: 'hours', cost: '3.5' })).toEqual({
      outcome: 'Answer support email.',
      unit: 'call',
      bar: { quality: { atLeast: 0.95 }, latency: { amount: 4, unit: 'hours' }, cost: { usd: 3.5 } },
    })
    const d = draftOf(on)
    expect(outcomePatch(on, d)).toEqual({})
    expect(outcomePatch(on, { ...d, cost: '12' })).toEqual({ bar: { cost: { usd: 12 } } })
    expect(outcomePatch(on, { ...d, amount: '2' })).toEqual({ bar: { latency: { amount: 2, unit: 'days' } } })
    expect(outcomePatch(on, { ...d, check: 'the customer’s reply' })).toEqual({ check: 'the customer’s reply' })
  })

  it('draws the form with every slot’s basis, a way back to a replaced default, and is shut on a recording', () => {
    const open = renderToStaticMarkup(<OutcomeSettings outcome={on} save={async () => {}} />)
    const t = text(open)
    expect(t).toContain('The outcome and its bar .stackassay/outcome.json')
    expect(t).toContain('For a call to a model, this Stack’s kind of work, it starts as one call. Time is measured on the call, from request to reply.')
    // Only the slot that was changed here can go back.
    expect(t.match(/Put the default back/g)).toHaveLength(1)
    expect(t).toMatch(/On file: 90% of units done right\. Set here on 2026-12-09\. Put the default back/)
    // Every field can be typed in; only Save waits for a change.
    expect(open).not.toMatch(/<(input|textarea|select)[^>]*disabled=""/)
    const shut = renderToStaticMarkup(<OutcomeSettings outcome={none} />)
    expect(shut.match(/<(input|textarea|select)[^>]*disabled=""/g)).toHaveLength(7)
    expect(text(shut)).toContain('In the station on your own machine, this is saved to .stackassay/outcome.json')
    expect(text(shut)).not.toContain('Put the default back')
  })
})

describe('starting from a published outcome', () => {
  // Made up for the test: a station names no brief.
  const list = [
    { id: 'one', name: 'Permit packets for sign shops', outcome: 'A permit filed and issued.', price: '$100 per permit' },
    { id: 'two', name: 'Thesis formatting', outcome: 'A thesis accepted by the format reviewer.' },
  ]

  it('searches the name, the outcome and the price, every word', () => {
    expect(matching(list, '').map((c) => c.id)).toEqual(['one', 'two'])
    expect(matching(list, 'permit $100').map((c) => c.id)).toEqual(['one'])
    expect(matching(list, 'REVIEWER').map((c) => c.id)).toEqual(['two'])
    expect(matching(list, 'permit thesis')).toEqual([])
  })

  it('is offered where the host carries the list and the page may save, and nowhere else', () => {
    const none = { file: '.stackassay/outcome.json', value: null, problem: null, work: null }
    const offered = renderToStaticMarkup(<OutcomeSettings outcome={none} save={async () => {}} choices={async () => list} />)
    expect(text(offered)).toContain('Start from an idea brief')
    expect(text(offered)).toContain('Choose an idea brief')
    expect(renderToStaticMarkup(<OutcomeSettings outcome={none} save={async () => {}} />)).not.toContain('data-outcome-start')
    expect(renderToStaticMarkup(<OutcomeSettings outcome={none} choices={async () => list} />)).not.toContain('data-outcome-start')
  })
})

describe('quality, time and cost', () => {
  const t = suite.triangle!
  const names = { a: 'Gemini 2.5 Flash', b: 'Gemini 3.5 Flash-Lite' }

  it('formats a figure at its own size', () => {
    expect([usd(null), usd(0), usd(0.000418), usd(0.042), usd(3.5), usd(1234.4)]).toEqual(['not priced', '$0', '0.042¢', '4.2¢', '$3.50', '$1,234'])
    expect([time(724), time(2500), time(42_000), time(90_000), time(7_200_000)]).toEqual(['724 ms', '2.50 s', '42.0 s', '1.5 min', '2.0 h'])
    expect(quality(t.current, 'call')).toBe(`${t.current.quality.doneRight} of 100 calls`)
  })

  // Each side carries its mark, which a screen reader hears as these words before the name.
  const N = 'Run today: '
  const X = 'Set against it: '
  it('draws both models on each corner from the Stack’s own figures, and no bar where none is on file', () => {
    const h = text(renderToStaticMarkup(<Triangle a={t.current} b={t.candidate} trade={t.trade} names={names} unit="call" outcome={null} />))
    expect(h).toContain(t.trade.says)
    expect(h).toContain(`Quality calls done right on every trial ${X}${names.b} ${t.candidate.quality.doneRight} of 100 calls ${N}${names.a} ${t.current.quality.doneRight} of 100 calls`)
    expect(h).toContain(`${X}${names.b} ${time(t.candidate.latency.medianMs)} ${N}${names.a} ${time(t.current.latency.medianMs)}`)
    expect(h).toContain(`${X}${names.b} ${usd(t.candidate.cost.perUnitDoneRightUsd)} ${N}${names.a} ${usd(t.current.cost.perUnitDoneRightUsd)}`)
    // The repeat price is stated apart where it differs from the first by more than a tenth.
    expect(h).toContain(`${names.a}: ${usd(t.current.cost.firstUsd)} the first time, ${usd(t.current.cost.repeatUsd)} repeated`)
    expect(h).toContain('No outcome is on file, so the two are set against each other and against no bar.')
    expect(h).not.toMatch(/Meets your bar|Misses your bar/)
  })

  it('reads the candidate against the bar, in the Stack’s own sentence, when an outcome is on file', () => {
    const held: Reading = { ...t.candidate, against: { quality: { word: 'not settled', says: 'Too few cases to say.' }, latency: { word: 'meets', says: 'The median is under the bar.' }, cost: { word: 'no bar', says: 'No bar on file for cost.' } } }
    const html = renderToStaticMarkup(<Triangle a={t.current} b={held} trade={t.trade} names={names} unit="call" outcome={OUTCOME} onBar={() => {}} />)
    const h = text(html)
    expect(h).toContain('Not settled against your bar. Too few cases to say.')
    expect(h).toContain('Meets your bar. The median is under the bar.')
    expect(h).toMatch(/No bar on file\.\s+Read against your bar for “Every support email answered correctly within the hour\.”\. Change the bar/)
    expect(html).toContain('data-standing="meets"')
  })
})

describe('on Model migration’s stages', () => {
  const help = RECORDING.help as Help
  const run = { id: 'r', verb: 'report', line: 'swap report', startedAt: '', endedAt: '', exit: 0, log: [], longRunning: false }
  const host = { start: async () => run, read: async () => run, stop: async () => run, save: async () => {}, refresh: () => {}, runs: [], settings: { may: 'run', mayNow: 'run', locked: false, ask: { model: '', may: 'fill' }, askMayNow: 'fill' }, set: async () => {}, outcome: async () => {}, models: async () => {} } as unknown as Host

  it('puts the verdict and the three corners in one row on the site’s recording, with the trade under it, by the models’ names', () => {
    const h = text(renderToStaticMarkup(<Station spec={SPEC} state={SAMPLE} start="verdict" />))
    expect(h).toMatch(/No-go 8 of 100 calls lost on every trial\. Run today: Gemini 2\.5 Flash to Set against it: Gemini 3\.5 Flash-Lite Worse at .* See what needs you Quality calls done right on every trial .* Quality cannot be told apart on these 100 cases \(12 cases favour Gemini 2\.5 Flash, 12 favour Gemini 3\.5 Flash-Lite\)\. Gemini 3\.5 Flash-Lite is about the same on time and 30% cheaper than Gemini 2\.5 Flash\. Beside the verdict, and no part of it\. The verdict is on the calls lost\. This is the whole set\. No outcome is on file, so the two are set against each other and against no bar\. Why this verdict/)
    expect(h).not.toContain('google/gemini-3.5-flash-lite is about')
    expect(h).not.toContain('Change the bar')
  })

  it('opens Set up on the outcome and holds the verdict to the bar, on a buyer’s machine', () => {
    const live = fromLive({ ...suite, outcome: on }, help)
    const setup = text(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live} start="setup" host={host} />))
    expect(setup).toMatch(/What the switch is for Every support email answered correctly within the hour\. One unit is one email\./)
    expect(setup).toContain('Change the outcome or its bar')
    expect(setup.indexOf('What the switch is for')).toBeLessThan(setup.indexOf('The model you run'))
    const verdict = text(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live} start="verdict" host={host} />))
    expect(verdict).toContain('Read against your bar for “Every support email answered correctly within the hour.”. Change the bar')
    const settings = text(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={live} start="settings" host={host} />))
    expect(settings).toContain('The outcome and its bar .stackassay/outcome.json')
    // A document from before the outcome existed draws neither part.
    const { outcome: _o, triangle: _t, ...old } = suite
    const before = fromLive(old as typeof suite, help)
    expect(text(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={before} start="setup" host={host} />))).not.toContain('What the switch is for')
    expect(text(renderToStaticMarkup(<Station spec={LIVE_SPEC} state={before} start="verdict" host={host} />))).not.toContain('Quality calls done right')
  })
})
