import { describe, expect, it } from 'vitest'
import { ANSWER_CHOICES, CLAIM_NAMES, claimKind, claimLabel, gateLine, gatesLabel, depthAsks, leadPrice, leftToFind, lensScore, lineClaim, priceStands, yourRead, type ClaimId, type Lens, fieldName, IDEA_CAST, IDEA_FIELDS, IDEA_PARTS, IDEA_RUBRIC, IDEAS, IDEAS_PUBLISHED, IDEAS_TARGET, ideaBySlug, ideaParts, ideaPerson, partsReady } from './ideas'
import { IDEA_SOURCES, ideaPages } from './idea-sources'
import { stackOnSale, STACKS } from './stacks'
import { TRACKS } from './index'

describe('idea briefs', () => {
  it('counts the briefs in the file as published, toward the target', () => {
    expect(IDEAS_PUBLISHED).toBe(IDEAS.length)
    expect(IDEAS_PUBLISHED).toBeGreaterThan(0)
    expect(IDEAS_PUBLISHED).toBeLessThanOrEqual(IDEAS_TARGET)
  })

  it('gives every brief an address of its own, a buyer, a price, a reason and parts the lab knows', () => {
    expect(new Set(IDEAS.map((i) => i.slug)).size).toBe(IDEAS.length)
    for (const i of IDEAS) {
      expect(i.slug, i.name).toMatch(/^[a-z0-9-]+$/)
      for (const k of ['name', 'outcome', 'buyer', 'price', 'trigger', 'risk'] as const) expect(i[k].length, `${i.slug} ${k}`).toBeGreaterThan(3)
      expect(i.fields.length, i.slug).toBeGreaterThan(0)
      for (const f of i.fields) expect(fieldName(f), `${i.slug} field ${f}`).not.toBe(f)
      for (const p of i.parts) expect(IDEA_PARTS[p], `${i.slug} part ${p}`).toBeDefined()
      for (const r of IDEA_RUBRIC) expect(i.scores[r.id], `${i.slug} ${r.id}`).toBeGreaterThanOrEqual(1)
      expect(ideaParts(i)).toHaveLength(i.parts.length)
    }
  })

  // "Ready today" is a claim about what is on sale: a part that names a Stack is ready only while that Stack is sold.
  it('calls a part ready only when what answers it is on the site today', () => {
    for (const [id, p] of Object.entries(IDEA_PARTS)) {
      const stack = p.path?.match(/^stacks\/([a-z-]+)\/$/)?.[1]
      if (stack) expect(Boolean(STACKS.find((s) => s.id === stack && stackOnSale(s))), `${id}: ${stack}`).toBe(p.status === 'live')
      const track = p.path?.match(/^tracks\/([a-z-]+)\/$/)?.[1]
      if (track) expect(TRACKS.some((t) => t.id === track), `${id}: ${track}`).toBe(true)
    }
  })

  it('shows each person beside a published brief from their own field, with one photo each', () => {
    expect(new Set(IDEA_CAST.map((c) => c.face)).size).toBe(IDEA_CAST.length)
    for (const c of IDEA_CAST) {
      const brief = ideaBySlug(c.idea)
      expect(brief, c.who).toBeDefined()
      expect(brief!.fields, c.who).toContain(c.field)
      expect(IDEA_FIELDS, c.who).toContain(c.field)
      expect(ideaPerson(brief!).said).toBe(c.said)
    }
  })

  it('calls a claim sourced only with a page behind it, and lists pages by their address', () => {
    for (const i of IDEAS) {
      const pages = ideaPages(i.slug)
      for (const [id, c] of Object.entries(i.claims ?? {})) {
        const pg = pages[id as ClaimId]
        if (c.status === 'sourced' || c.status === 'part' && c.listed) expect(c.read, `${i.slug} ${id}`).toBeGreaterThan(0)
        // What the shared data says a brief's sources file holds is what it holds.
        expect(pg?.sources.length ?? 0, `${i.slug} ${id}`).toBe(c.listed)
        expect(Boolean(pg?.note), `${i.slug} ${id}`).toBe(Boolean(c.noted))
        expect(c.listed, `${i.slug} ${id}`).toBeLessThanOrEqual(4)
        for (const s of pg?.sources ?? []) expect(s.url, `${i.slug} ${id}`).toMatch(/^https?:\/\//)
        if (c.status === 'judged' || c.status === 'open' || c.status === 'seen') expect(c.listed, `${i.slug} ${id}`).toBe(0)
      }
      if (!i.claims) expect(pages, i.slug).toEqual({})
    }
    for (const slug of Object.keys(IDEA_SOURCES)) expect(ideaBySlug(slug), slug).toBeDefined()
  })

  it('states who can stop a brief only from a page a reader can open, and keeps it out of the counted claims', () => {
    let briefs = 0
    for (const i of IDEAS) {
      const pages = ideaPages(i.slug).gates ?? []
      // What the shared data says of a brief's gates is what its sources file holds, in the same order.
      expect(pages.map(({ who, standing }) => ({ who, standing })), i.slug).toEqual(i.gates ?? [])
      if (!i.gates) continue
      briefs += 1
      expect(i.gates.length, i.slug).toBeGreaterThan(0)
      const weight = { bars: 0, conditions: 1, silent: 2, allows: 3 }
      expect(i.gates.map((g) => weight[g.standing]), i.slug).toEqual([...i.gates.map((g) => weight[g.standing])].sort((a, b) => a - b))
      for (const g of pages) {
        expect(g.says, `${i.slug} ${g.who}`).toMatch(/\.$/)
        expect(g.read, `${i.slug} ${g.who}`).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        expect(g.sources.length, `${i.slug} ${g.who}`).toBeGreaterThan(0)
        for (const s of g.sources) expect(s.url, `${i.slug} ${g.who}`).toMatch(/^https:\/\//)
      }
      expect(gatesLabel(i.gates), i.slug).toContain(`${i.gates[0].who}’s terms`)
      expect(Object.keys(i.claims ?? {}), i.slug).not.toContain('gates')
    }
    expect(briefs).toBeGreaterThan(0)
    expect(gateLine({ who: 'DoorDash', standing: 'bars' })).toBe('DoorDash’s terms bar it')
    expect(gateLine({ who: 'Uber Eats', standing: 'bars' })).toBe('Uber Eats’ terms bar it')
    expect(gatesLabel([{ who: 'Google', standing: 'conditions' }])).toBe('Google’s terms allow it, with conditions')
    expect(gateLine({ who: 'Grubhub', standing: 'silent' })).toBe('Grubhub’s terms are silent on it')
    expect(gatesLabel([{ who: 'A', standing: 'bars' }, { who: 'B', standing: 'silent' }])).toBe('A’s terms bar it, and we read 1 more')
  })

  it('states published prices where they replaced the first estimate, and says what a price rests on', () => {
    for (const i of IDEAS) {
      expect(leadPrice(i), i.slug).toMatch(/\d/)
      if (i.priceWas) {
        expect(i.priceGap, i.slug).toBeTruthy()
        expect(ideaPages(i.slug).price?.note, i.slug).toBeTruthy()
        expect(i.claims!.price.listed, i.slug).toBeGreaterThan(0)
        expect(priceStands(i), i.slug).toMatch(/^from /)
      } else expect(['in line with published prices', 'an estimate'], i.slug).toContain(priceStands(i))
    }
  })

  it('shows every claim at a glance and lists what is left to find out, never a claim sourced in full', () => {
    for (const i of IDEAS.filter((x) => x.claims)) {
      expect(Object.keys(i.claims!).sort(), i.slug).toEqual(CLAIM_NAMES.map(([id]) => id).sort())
      const left = leftToFind(i)
      for (const { id, todo } of left) {
        expect(i.claims![id].status, `${i.slug} ${id}`).not.toBe('sourced')
        expect(todo.length).toBeGreaterThan(10)
      }
      expect(left.length, i.slug).toBe(Object.values(i.claims!).filter((c) => c.status !== 'sourced').length)
    }
    expect(claimKind('part')).toBe('sourced')
    expect(claimKind('notfound')).toBe('open')
    expect(claimKind('judged')).toBe('judged')
  })

  it('gives depth a kind and a note exactly where a rule was read for it, and asks a reader only where the rules ask for a standing', () => {
    const withClaims = IDEAS.filter((i) => i.claims)
    for (const i of withClaims) {
      const c = i.claims!.depth
      expect([Boolean(c.kind), Boolean(c.noted), c.read > 0], i.slug).toEqual(c.status === 'sourced' ? [true, true, true] : [false, false, false])
      expect(depthAsks(c), i.slug).toBe(c.kind === 'licence' || c.kind === 'registration')
    }
    // Every kind is on a live brief, so the row is drawn for each on real data.
    expect([...new Set(withClaims.flatMap((i) => (i.claims!.depth.kind ? [i.claims!.depth.kind] : [])))].sort()).toEqual(['condition', 'licence', 'none', 'registration', 'signer'])
    expect(depthAsks(undefined)).toBe(false)
    expect(depthAsks({ status: 'judged', read: 0, listed: 0 })).toBe(false)
  })

  it('gives a reader who agrees with every answer the lab’s read, and moves it with each answer that differs', () => {
    const i = IDEAS[0]
    for (const l of ['D', 'V', 'F'] as Lens[]) {
      const lines = IDEA_RUBRIC.filter((r) => r.lens === l)
      expect(yourRead(i, l, {})).toBeUndefined()
      expect(yourRead(i, l, { [lines[0].id]: 0 }), 'does not know').toBeUndefined()
      expect(yourRead(i, l, Object.fromEntries(lines.map((r) => [r.id, i.scores[r.id]])))).toBe(lensScore(i, l))
      const low = yourRead(i, l, Object.fromEntries(lines.map((r) => [r.id, 1])))!
      const high = yourRead(i, l, Object.fromEntries(lines.map((r) => [r.id, 5])))!
      expect(low).toBeLessThanOrEqual(lensScore(i, l))
      expect(high).toBeGreaterThanOrEqual(lensScore(i, l))
      expect(low).toBeGreaterThanOrEqual(0)
      expect(high).toBeLessThanOrEqual(100)
    }
    // One line a step lower, on a question with three lines, moves the read by a third of a step.
    const d = IDEA_RUBRIC.filter((r) => r.lens === 'D')
    expect(yourRead(i, 'D', { [d[0].id]: i.scores[d[0].id] - 1 })).toBeCloseTo(i.d - 20 / d.length)
    expect(ANSWER_CHOICES.map(([, v]) => v)).toEqual([5, 4, 3, 1, 0])
  })

  it('answers a question from its claim where a source could settle it, else as the model’s judgment', () => {
    const i = IDEAS.find((x) => x.claims?.bought.status === 'sourced')!
    expect(lineClaim(i, 'D1')).toBe(i.claims!.bought)
    expect(claimLabel(lineClaim(i, 'D1'))).toMatch(/^Sourced, \d+ sources?$/)
    expect(lineClaim(i, 'V1').status).toBe('judged')
    expect(claimLabel(lineClaim(i, 'V1'))).toBe('Our model’s judgment')
  })

  // The pages read are a file per brief: the data every page's script carries holds no address of one.
  it('keeps the pages read out of the data every page carries', () => {
    expect(JSON.stringify(IDEAS)).not.toMatch(/https?:\/\//)
  })

  it('never says a brief is buildable from ready parts alone while one is missing', () => {
    for (const i of IDEAS) expect(partsReady(i), i.slug).toBeLessThanOrEqual(i.parts.length)
  })
})
