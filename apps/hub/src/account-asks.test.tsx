import { ASKS as BRIDGE_ASKS } from '@stackassay/tracks/asks'
import { ASKS_MORE } from '@stackassay/tracks/asks-more'

// The site serves the asks on What AI can do and, since train D, those on briefs, reads, trends, fields and Stacks.
const ASKS = [...BRIDGE_ASKS, ...ASKS_MORE]
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ACCOUNT_ASKS_COPY, askCardLine, servedAsks, YourAsks, yourAsks, type ServedAsk } from './AccountAsks'
import { ACCOUNT_VIEWS, accountView } from './AccountPage'
import servedFile from '../public/data/asks.json'

const served = servedAsks(servedFile)
const ask = (key: string, over: Partial<ServedAsk> = {}): ServedAsk => ({ key, kind: 'part', name: `Name ${key}`, says: `Says ${key}`, standing: 'open', ...over })

describe('Your asks, on the account', () => {
  it('reads the list the site serves: every ask, with a standing and a page for what answers it', () => {
    expect(served.map((a) => a.key)).toEqual(ASKS.map((a) => a.key))
    expect(served.map((a) => a.standing)).toEqual(ASKS.map((a) => a.standing))
    for (const a of served) for (const o of a.answers ?? []) expect(o.path, a.key).toMatch(/\/$|#/)
    expect(servedAsks({ asks: [{ key: 'x' }, null, 'y', { key: 'k', name: 'n', says: 's', standing: 'gone' }] })).toEqual([])
    expect(servedAsks('x')).toEqual([])
  })

  it('lists what the address holds and what only this browser knows, newest first, once each', () => {
    const list = [ask('part-a'), ask('part-b', { standing: 'taken', word: 'Planned' }), ask('decide-c', { standing: 'out', answers: [{ name: 'A track', path: 'tracks/a/' }] })]
    const rows = yourAsks(
      [{ key: 'part-a', at: '2026-12-05T10:00:00.000Z' }, { key: 'decide-c', at: '2026-12-07T10:00:00.000Z' }, { key: 'gone-from-the-site', at: '2026-12-07T11:00:00.000Z' }],
      [{ key: 'part-a', at: Date.parse('2026-12-06T00:00:00Z') }, { key: 'part-b', at: Date.parse('2026-12-06T09:00:00Z') }],
      list,
    )
    expect(rows.map((r) => [r.ask.key, r.at.slice(0, 10), r.here])).toEqual([['decide-c', '2026-12-07', false], ['part-b', '2026-12-06', true], ['part-a', '2026-12-05', false]])
    expect(yourAsks([], [], list)).toEqual([])
  })

  it('draws each ask in the form’s own words with its day and standing, and no count of anyone else', () => {
    const rows = yourAsks(
      [{ key: 'part-b', at: '2026-12-07T10:00:00.000Z' }, { key: 'decide-c', at: '2026-12-06T10:00:00.000Z' }],
      [{ key: 'part-a', at: Date.parse('2026-12-05T00:00:00Z') }],
      [ask('part-a'), ask('part-b', { standing: 'taken', word: 'Planned', onBriefs: 'Deadlines and reminders' }), ask('decide-c', { standing: 'out', answers: [{ name: 'A track', path: 'tracks/a/' }] })],
    )
    const html = renderToStaticMarkup(<YourAsks state={{ count: 3, rows, failed: false }} />)
    expect(html).toContain('Says part-b')
    expect(html).toContain('Asked 7 December 2026. Standing: planned.')
    expect(html).toContain('Deadlines and reminders')
    expect(html).toContain('Asked 6 December 2026. Out. What answers it:')
    expect(html).toMatch(/href="[^"]*tracks\/a\/"[^>]*>A track<\/a>/)
    expect(html).toContain('Asked 5 December 2026. Standing: asked.')
    expect(html.match(new RegExp(ACCOUNT_ASKS_COPY.here, 'g'))).toHaveLength(1)
    expect(html).not.toMatch(/\d+ (others|people|readers)/)
  })

  it('says how to ask where there is nothing, and says so when the list did not load', () => {
    const none = renderToStaticMarkup(<YourAsks state={{ count: 0, rows: [], failed: false }} />)
    expect(none).toContain(ACCOUNT_ASKS_COPY.noneCta)
    expect(none).toContain('what-ai-can-do/#want')
    expect(renderToStaticMarkup(<YourAsks state={{ count: 1, rows: null, failed: true }} />)).toContain(ACCOUNT_ASKS_COPY.failed)
  })

  it('writes the overview card from the newest ask', () => {
    expect(askCardLine(2, null)).toBe('You have asked the lab for 2 things.')
    expect(askCardLine(1, [{ ask: ask('part-b', { name: 'Durable schedule', standing: 'taken', word: 'Planned' }), at: '', here: false }])).toBe('You asked the lab for Durable schedule. It stands at planned.')
    expect(askCardLine(2, [{ ask: ask('part-a', { name: 'Document intake' }), at: '', here: false }])).toBe('You have asked the lab for 2 things. The newest, Document intake, is counted and not taken up yet.')
    expect(askCardLine(1, [{ ask: ask('decide-c', { name: 'Speech', standing: 'out' }), at: '', here: false }])).toBe('You asked the lab for Speech. It is out.')
  })

  it('has its own view, after Your ideas, Your calls, Kept and Your stories', () => {
    expect(ACCOUNT_VIEWS.slice(1, 6)).toEqual(['ideas', 'calls', 'kept', 'stories', 'asks'])
    expect(accountView('#asks')).toBe('asks')
  })
})

describe('asks where the reader meets the gap (train D)', () => {
  it('asks for every open claim on a brief, an unread gate, an untested claim, an unread trend, a field and a Stack off sale, and only those', async () => {
    const { IDEAS, CLAIM_NAMES, SIGNALS, TRENDS, STACKS, stackOnSale, IDEA_FIELDS } = await import('@stackassay/tracks')
    const open = new Set(ASKS_MORE.filter((a) => a.standing === 'open').map((a) => a.key))
    for (const b of IDEAS) {
      for (const [id] of CLAIM_NAMES) if (b.claims) expect(open.has(`check-${b.slug}-${id}`), `${b.slug} ${id}`).toBe(b.claims[id].status !== 'sourced')
      expect(open.has(`gate-${b.slug}`)).toBe(!b.gates?.length)
    }
    for (const s of SIGNALS) for (const c of s.claims) expect(open.has(`run-${s.id}-${c.id}`)).toBe(c.verdict === 'untested')
    for (const t of TRENDS) expect(open.has(`read-${t.cite}`)).toBe(!SIGNALS.some((s) => s.id === t.read))
    for (const f of IDEA_FIELDS) expect(open.has(`field-${f}`)).toBe(true)
    for (const s of STACKS) expect(open.has(`stack-${s.id}`)).toBe(!stackOnSale(s))
    // Every key fits what the list and the newsletter Worker accept, and every ask says where it is made.
    for (const a of ASKS_MORE) {
      expect(a.key).toMatch(/^[a-z0-9-]{1,120}$/)
      expect(a.on).toBeTruthy()
    }
    expect(new Set(ASKS.map((a) => a.key)).size).toBe(ASKS.length)
  })

  it('sends what a reader says we missed as its own kind, with the page and their consent', async () => {
    const { missedInquiry } = await import('@stackassay/pages')
    expect(missedInquiry({ name: 'A brief', slug: 'a-brief' }, { line: 'The fee doubled.', url: 'https://x.gov/fees', name: 'Ada', email: 'ada@acme.test', website: '' })).toEqual({
      name: 'Ada',
      email: 'ada@acme.test',
      company: '',
      message: 'What we missed on A brief (ideas/a-brief/): The fee doubled.',
      website: '',
      topic: 'missed',
      url: 'https://x.gov/fees',
      consent: true,
    })
  })
})
