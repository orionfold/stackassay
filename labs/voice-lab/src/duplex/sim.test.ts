import { describe, expect, it } from 'vitest'
import { SCENARIOS } from './scenarios'
import { mentionShare, parseAction, runScenario, type CallModel } from './sim'

describe('parseAction', () => {
  it('reads a tool call or a say, tolerating fences', () => {
    expect(parseAction('```json\n{"tool":"book_table","args":{"party_size":6}}\n```')).toEqual({ tool: 'book_table', args: { party_size: 6 } })
    expect(parseAction('{"say":"Booked."}')).toEqual({ say: 'Booked.' })
    expect(parseAction('sure thing')).toBeNull()
  })
})

describe('mentionShare', () => {
  it('counts groups with any alternative present', () => {
    expect(mentionShare('Booked Trattoria Lucia for six at 7.', [['six', '6'], ['trattoria lucia'], ['7']])).toBe(1)
    expect(mentionShare('Booked for four.', [['six', '6'], ['four']])).toBe(0.5)
  })
})

/** A scripted thinker for the table scenario: search, then book, for the party size in the latest user line. */
const fakeThinker: CallModel = async ({ prompt }, signal) => {
  await new Promise((r, j) => {
    const id = setTimeout(r, 5)
    signal.addEventListener('abort', () => (clearTimeout(id), j(new Error('aborted'))))
  })
  const party = /six people/.test(prompt) ? 6 : 4
  const searched = new RegExp(`search_restaurants\\([^)]*"party_size":${party}[^)]*\\) returned`).test(prompt)
  const booked = new RegExp(`book_table\\([^)]*"party_size":${party}[^)]*\\) returned`).test(prompt)
  const action = !searched
    ? { tool: 'search_restaurants', args: { cuisine: 'italian', party_size: party, time: '19:00' } }
    : !booked
      ? { tool: 'book_table', args: { restaurant_id: 'r1', party_size: party, time: '19:00' } }
      : { say: `Booked Trattoria Lucia for ${party} at 7.` }
  return { text: JSON.stringify(action), costUsd: 0 }
}

describe('runScenario', () => {
  const scn = SCENARIOS.find((s) => s.id === 'table-party')!

  it('queue: books the stale request first, then fixes it (one orphan)', async () => {
    const r = await runScenario(scn, 'queue', fakeThinker, 1, 0.01)
    expect(r.error).toBeNull()
    expect(r.correct).toBe(true)
    expect(r.orphans).toBe(1)
  })

  it('cancel: the change cancels the running search, so nothing stale is booked', async () => {
    const r = await runScenario(scn, 'cancel', fakeThinker, 1, 0.01)
    expect(r.correct).toBe(true)
    expect(r.orphans).toBe(0)
    expect(r.events.some((e) => e.kind === 'tool' && e.status === 'cancelled')).toBe(true)
  })

  it('template talker answers at once', async () => {
    const r = await runScenario(scn, 'template-talker', fakeThinker, 1, 0.01)
    expect(r.firstResponseMs).toBeLessThan(5)
    expect(r.changeResponseMs).toBeLessThan(5)
  })
})

describe('score with expectAll', () => {
  it('accepts a change met by a second order, and still flags a double order', async () => {
    const { score } = await import('./sim')
    const pizza = SCENARIOS.find((s) => s.id === 'pizza')!
    const order = (items: string[], t: number) => ({ t, kind: 'tool' as const, tool: 'place_order', args: { restaurant: 'Tony’s', items }, status: 'done' as const, commits: true })
    const split = score(pizza, 'queue', 1, [order(['large pepperoni'], 1), order(['large veggie'], 2)], 1, 3, 2, 0, null)
    expect(split.correct).toBe(true)
    expect(split.orphans).toBe(0)
    const double = score(pizza, 'queue', 1, [order(['large pepperoni'], 1), order(['large pepperoni', 'large veggie'], 2)], 1, 3, 2, 0, null)
    expect(double.correct).toBe(true) // the last order is right…
    expect(double.orphans).toBe(1) // …but a stale pepperoni was also ordered
  })
})
