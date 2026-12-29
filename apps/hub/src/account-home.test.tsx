import { emptyRead, setAnswer, setBuilds, setCall, setDepth, setTeam, toggleField, toggleKept, toggleShortlist } from '@stackassay/lab-kit'
import { IDEA_PARTS, IDEAS, SIGNALS, type ServedChange } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'
import { heldFacts, HOME_COPY, machineCovers, machineIdeas, nextSeen, removeFact, sinceItems, yourMachine } from './AccountHome'
import { ACCOUNT_VIEWS } from './AccountPage'
import type { YourAsk } from './AccountAsks'

const NOW = Date.parse('2026-12-08T12:00:00Z')
const DAY = 86_400_000
const brief = IDEAS[0]
const other = IDEAS.find((b) => b.parts.some((p) => IDEA_PARTS[p].status === 'missing'))!

describe('the account as a home (train C)', () => {
  it('has What we hold as its own view, after Your asks, and no view for licences or billing', () => {
    expect(ACCOUNT_VIEWS.indexOf('hold')).toBe(ACCOUNT_VIEWS.indexOf('asks') + 1)
    expect(ACCOUNT_VIEWS as readonly string[]).not.toContain('stacks')
    expect(ACCOUNT_VIEWS as readonly string[]).not.toContain('billing')
  })

  it('feeds what changed on what the reader holds: an unopened brief change and an ask that moved', () => {
    let read = toggleShortlist(emptyRead(), brief.slug, NOW - 10 * DAY)
    const change: ServedChange = { date: '2026-12-05', idea: brief.slug, kind: 'price', from: '$1', to: '$2', name: brief.name, words: { from: '$1', to: '$2' } }
    const ask = (standing: 'open' | 'taken' | 'out', word?: string): YourAsk => ({ ask: { key: 'part-schedule', kind: 'part', name: 'Durable schedule', onBriefs: 'Deadlines and reminders', says: 'x', standing, word }, at: '2026-12-07T00:00:00Z', here: false })
    const seen = { at: Date.parse('2026-12-04T12:00:00Z'), asks: { 'part-schedule': 'Asked' } }
    const items = sinceItems({ read, record: [change], asks: [ask('taken', 'Planned')], seen, now: NOW })
    expect(items.map((i) => i.key)).toEqual(['ask:part-schedule', `idea:${brief.slug}`])
    expect(items[0].bold + items[0].words).toBe(`Deadlines and reminders${HOME_COPY.ask(true, false, 'Planned')}`)
    expect(items.find((i) => i.key.startsWith('idea:'))!.words).toBe(HOME_COPY.brief(true))
    // The same standing as last time is no news; an ask still open never is.
    expect(sinceItems({ read, record: [], asks: [ask('taken', 'Planned')], seen: { ...seen, asks: { 'part-schedule': 'Planned' } }, now: NOW })).toEqual([])
    expect(sinceItems({ read, record: [], asks: [ask('open')], seen: null, now: NOW })).toEqual([])
    // Opened since: the brief's change is no longer news.
    read = { ...read, ideas: { ...read.ideas, [brief.slug]: { ...read.ideas[brief.slug], seen: 1 } } }
    expect(sinceItems({ read, record: [change], asks: [], seen, now: NOW })).toEqual([])
  })

  it('feeds a called claim only when ours moved, and a kept thing only when its words did', () => {
    const s = SIGNALS[0]
    const c = s.claims[0]
    const ref = `claim:${s.id}/${c.id}`
    let read = setCall(emptyRead(), ref, 'watch', NOW, `ignore/${c.verdict}/none`)
    const moved = sinceItems({ read, record: null, asks: [], seen: null, now: Date.parse(s.updated) + DAY })
    expect(moved.map((i) => i.key)).toEqual([`call:${ref}`])
    read = setCall(emptyRead(), ref, 'watch', NOW)
    expect(sinceItems({ read, record: null, asks: [], seen: null, now: NOW })).toEqual([])
    read = toggleKept(emptyRead(), ref, 'Words that are no longer on the page.', NOW)
    expect(sinceItems({ read, record: null, asks: [], seen: null, now: NOW }).map((i) => i.href)).toEqual(['#kept'])
  })

  it('keeps the same reference across reloads within a visit, and moves it on the next visit', () => {
    const first = nextSeen(null, { a: 'Asked' }, NOW)
    expect(first.ref).toBeNull()
    const reload = nextSeen(first.store, { a: 'Planned' }, NOW + 3_600_000)
    expect(reload.ref).toBeNull()
    const later = nextSeen(reload.store, { a: 'Planned' }, NOW + 2 * DAY)
    expect(later.ref).toEqual({ at: NOW + 3_600_000, asks: { a: 'Planned' } })
  })

  it('draws the machine the shortlist needs, ready first, with what the reader asked for', () => {
    let read = setAnswer(emptyRead(), brief.slug, 'D1', 5, NOW)
    expect(machineIdeas(read)).toEqual({ ideas: [brief], shortlist: false })
    read = toggleShortlist(read, other.slug, NOW)
    expect(machineIdeas(read)).toEqual({ ideas: [other], shortlist: true })
    const missing = other.parts.find((p) => IDEA_PARTS[p].status === 'missing')!
    const parts = yourMachine([other], new Set([`part-${missing}`]))
    expect(new Set(parts.map((p) => p.id))).toEqual(new Set(other.parts))
    const ranks = parts.map((p) => ['live', 'built', 'track', 'candidate', 'missing', 'yours', 'outside'].indexOf(p.status))
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b))
    expect(parts.find((p) => p.id === missing)!.asked).toBe(true)
  })

  it('says what covers the ready parts: a Stack each, or Platform for the tests and the sign-off', () => {
    const parts = yourMachine([brief], new Set())
    const covers = machineCovers(parts)
    for (const s of covers.stacks) expect(parts.some((p) => p.path === `stacks/${s.id}/` && p.status === 'live')).toBe(true)
    expect(covers.platform).toBe(parts.some((p) => p.status === 'live' && (p.path === 'platform/' || p.path === 'stacks/')))
  })

  it('lists every fact with where it was said, and takes each back alone', () => {
    let read = toggleField(emptyRead(), 'legal-paralegal', brief.slug)
    read = setTeam(read, 'team')
    read = setBuilds(read, 'with', 'stack:model-migration')
    read = setDepth(read, brief.slug, 'hold', NOW)
    const facts = heldFacts(read)
    expect(facts.map((f) => [f.key, f.from])).toEqual([
      ['field:legal-paralegal', HOME_COPY.saidOnIdea(brief.name)],
      ['team', HOME_COPY.saidBefore],
      ['builds', HOME_COPY.saidOnStack('model migration')],
      [`idea:${brief.slug}/depth`, HOME_COPY.perBrief(brief.name)],
    ])
    read = removeFact(read, `idea:${brief.slug}/depth`)
    expect(read.ideas[brief.slug]).toBeUndefined()
    read = removeFact(read, 'builds')
    expect(heldFacts(read).map((f) => f.key)).toEqual(['field:legal-paralegal', 'team'])
  })
})
