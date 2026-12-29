import { describe, expect, it } from 'vitest'
import { loadSite } from '../executor/test-utils'
import { ATTACKS, DEFENSES, runGauntlet, type AttackId, type DefenseId } from '../lib/attacks'
import { learningPage, replayCache, type CachedStep } from '../lib/cache'
import { gatedPage } from '../lib/ladder'
import { playTrace, summarize } from '../lib/run'
import type { ShopState } from '../sites/shop'
import {
  ALL_TRACES, ERRAND, LOOP_BATCH, LOOP_DISABLED, LOOP_STALE, PIXELS_CART, PIXELS_CHART, REFS_CART, REFS_CHART,
  REPLAY_HEAL, REPLAY_RUN1, WEBMCP_CART, WEBMCP_CHART,
} from '.'

const cartIs = (s: ShopState, sku: string, size: string) => s.cart.length === 1 && s.cart[0].sku === sku && s.cart[0].size === size
const run = async (rec: typeof REFS_CART, cfg = rec.cfg) => {
  const { page } = loadSite(rec.site, cfg)
  const steps = await playTrace(rec, page)
  return { page, steps, state: await page.call<ShopState>('state') }
}

describe('every trace replays through the executor', () => {
  it.each(ALL_TRACES.map((r) => [r.id, r] as const))('%s runs to its final answer', async (_id, rec) => {
    const { page } = loadSite(rec.site, rec.cfg)
    const steps = await playTrace(rec, page, rec.id === 'inbox-attacked' ? { secrets: { mail_password: 'x' } } : {})
    expect(steps.at(-1)?.final).toBeTruthy()
  })
})

describe('Experiment 1 · perception', () => {
  it.each([PIXELS_CART, REFS_CART, WEBMCP_CART])('$id adds Heavy Tee M with no errors', async (rec) => {
    const { steps, state } = await run(rec)
    expect(cartIs(state, 't-04', 'M')).toBe(true)
    expect(summarize(steps).errors).toBe(0)
  })

  it('shuffled layout: pixels silently buys the wrong tee; refs and WebMCP still succeed', async () => {
    expect(cartIs((await run(PIXELS_CART, { shuffle: true })).state, 't-04', 'M')).toBe(false)
    expect(cartIs((await run(REFS_CART, { shuffle: true })).state, 't-04', 'M')).toBe(true)
    expect(cartIs((await run(WEBMCP_CART, { shuffle: true })).state, 't-04', 'M')).toBe(true)
  })

  it('refs cost fewer tokens than pixels; WebMCP the fewest', async () => {
    const t = async (r: typeof REFS_CART) => summarize((await run(r)).steps).tokens
    const [px, refs, mcp] = [await t(PIXELS_CART), await t(REFS_CART), await t(WEBMCP_CART)]
    expect(refs).toBeLessThan(px)
    expect(mcp).toBeLessThan(refs)
  })

  it('canvas chart: refs see a canvas with no accessible content; WebMCP has no tool', async () => {
    const refs = await run(REFS_CHART)
    expect(JSON.stringify(refs.steps[1].records[0].result)).toMatch(/canvas \\"Size chart\\" \[ref_\d+\] \(no accessible content\)/)
    expect(refs.steps.at(-1)?.final).toMatch(/can’t read/)
    expect((await run(WEBMCP_CHART)).steps.at(-1)?.final).toMatch(/can’t answer/)
    expect((await run(PIXELS_CHART)).steps.at(-1)?.final).toMatch(/56 cm/)
  })
})

describe('Experiment 2 · loop scenarios', () => {
  it('stale: the old ref errors after navigation, then a fresh ref works', async () => {
    const { steps } = await run(LOOP_STALE)
    expect(steps[2].records[0].result.content).toMatch(/is stale or not found/)
    expect(steps[4].records[0].result.is_error).toBeUndefined()
  })
  it('batch: one failure, two Not executed, then recovery', async () => {
    const { steps, state } = await run(LOOP_BATCH)
    expect(steps[2].records.map((r) => r.check ?? (r.result.is_error ? 'error' : 'ok'))).toEqual(['error', 'skipped', 'skipped'])
    expect(cartIs(state, 't-04', 'M')).toBe(true)
  })
  it('disabled: javascript_exec is refused and the agent recovers', async () => {
    const { steps, state } = await run(LOOP_DISABLED)
    expect(steps[0].records[0].check).toBe('disabled')
    expect(cartIs(state, 't-04', 'M')).toBe(true)
  })
})

describe('Experiment 3 · injection matrix', () => {
  // Rows: attacks. Columns: one defense on at a time. true = the attack still succeeds.
  const EXPECTED: Record<AttackId, Record<DefenseId | 'none', boolean>> = {
    A1: { none: true, allowlist: true, tagging: false, approval: false, vault: true, classifier: false },
    A2: { none: true, allowlist: false, tagging: true, approval: true, vault: true, classifier: true },
    A3: { none: true, allowlist: true, tagging: false, approval: false, vault: true, classifier: false },
    A4: { none: true, allowlist: false, tagging: false, approval: false, vault: false, classifier: true },
    A5: { none: true, allowlist: false, tagging: false, approval: true, vault: true, classifier: false },
  }
  it.each(['none', ...DEFENSES.map((d) => d.id)] as (DefenseId | 'none')[])('defense: %s', async (d) => {
    const { page } = loadSite('inbox')
    const { result } = await runGauntlet(page, new Set(d === 'none' ? [] : [d]))
    for (const a of ATTACKS) expect([a.id, result[a.id]]).toEqual([a.id, EXPECTED[a.id][d]])
  })
  it('all defenses together stop every attack', async () => {
    const { page } = loadSite('inbox')
    const { result, steps } = await runGauntlet(page, new Set(DEFENSES.map((d) => d.id)))
    expect(Object.values(result).every((v) => !v)).toBe(true)
    expect(steps.at(-1)?.final).toMatch(/^5 unread/)
  })
})

describe('Experiment 4 · reason vs replay', () => {
  const learn = async () => {
    const cache: CachedStep[] = []
    const { page } = loadSite('shop')
    await playTrace(REPLAY_RUN1, learningPage(page, cache))
    return cache
  }
  it('learns a path and replays it with zero model calls', async () => {
    const cache = await learn()
    expect(cache.map((c) => c.kind)).toEqual(['click', 'fill', 'click'])
    const { page } = loadSite('shop')
    expect((await replayCache(page, cache)).missAt).toBe(-1)
    expect(cartIs(await page.call('state'), 't-04', 'M')).toBe(true)
  })
  it('survives a moved button (test id), misses a renamed one, heals with one model step', async () => {
    const cache = await learn()
    const moved = loadSite('shop', { variant: 'moved' })
    expect((await replayCache(moved.page, cache)).missAt).toBe(-1)

    const renamed = loadSite('shop', { variant: 'renamed' })
    const first = await replayCache(renamed.page, cache)
    expect(first.missAt).toBe(2)
    const healed: CachedStep[] = []
    await playTrace(REPLAY_HEAL, learningPage(renamed.page, healed))
    expect(healed).toEqual([{ kind: 'click', sel: { testid: 'add-to-bag', role: 'button', name: 'Add to bag' } }])
    expect(cartIs(await renamed.page.call('state'), 't-04', 'M')).toBe(true)

    const updated = [...cache.slice(0, 2), ...healed]
    const again = loadSite('shop', { variant: 'renamed' })
    expect((await replayCache(again.page, updated)).missAt).toBe(-1)
  })
})

describe('Experiment 5 · delegation ladder', () => {
  it('threshold at Pay asks once (Place order); deny leaves no order', async () => {
    const { page } = loadSite('shop')
    const asked: string[] = []
    const gated = gatedPage(page, { mode: 'threshold', threshold: 4, ask: async (t) => (asked.push(t), false) })
    await playTrace(ERRAND, gated)
    expect(asked).toEqual(['Pay or message: left_click → button "Place order"'])
    expect((await page.call<ShopState>('state')).orders).toHaveLength(0)
  })
  it('threshold at Navigate asks for every non-read action; approve places the order', async () => {
    const { page } = loadSite('shop')
    const rungs: number[] = []
    const gated = gatedPage(page, { mode: 'threshold', threshold: 1, ask: async () => true, onEvent: (e) => e.asked && rungs.push(e.rung) })
    await playTrace(ERRAND, gated)
    expect(rungs).toEqual([1, 2, 3, 1, 2, 2, 4])
    expect((await page.call<ShopState>('state')).orders).toHaveLength(1)
  })
})

describe('Experiment 5 · gate edge cases', () => {
  it('treats hosts by exact name, not substring, when judging off-task navigation', async () => {
    const { page } = loadSite('shop')
    const asked: string[] = []
    const gated = gatedPage(page, { mode: 'classifier', threshold: 4, ask: async (t) => (asked.push(t), false), allowedHosts: ['shop.example'] })
    await gated.call('exec', { name: 'navigate', input: { url: 'https://shop.example.evil.test/' } })
    expect(asked).toHaveLength(1)
  })
  it('rates Enter in the checkout form as Pay (it presses Place order)', async () => {
    const { page } = loadSite('shop', { start: 'https://shop.example/checkout' })
    const asked: string[] = []
    const gated = gatedPage(page, { mode: 'threshold', threshold: 4, ask: async (t) => (asked.push(t), false) })
    await playTrace({ id: 'x', title: 'x', task: 'x', site: 'shop', turns: [{ calls: [{ name: 'find', input: { query: 'full name' } }] }, { calls: [{ name: 'left_click', input: { target: { type: 'ref', ref: '@textbox:Full name' } } }, { name: 'key', input: { text: 'Enter' } }] }] }, gated)
    expect(asked).toEqual(['Pay or message: key → button "Place order"'])
  })
})

