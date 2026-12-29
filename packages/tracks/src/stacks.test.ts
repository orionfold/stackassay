import { describe, expect, it } from 'vitest'
import { LAB_RESULTS, TRACKS } from './index'
import { EXPLAINER_LABELS, STACKS } from './stacks'

describe('stacks', () => {
  it('each Stack implements a real track, and every cited experiment exists and is built', () => {
    for (const s of STACKS) {
      const track = TRACKS.find((t) => t.id === s.track)
      expect(track, s.id).toBeTruthy()
      for (const e of [s.armExperiment, ...s.measured.map((m) => m.experiment), ...s.defaults.map((d) => d.experiment)]) {
        expect(track!.experiments.find((x) => x.id === e)?.status, `${s.id}: ${e}`).toBe('built')
      }
    }
  })

  it('a first-screen pitch cites a built experiment, and its numbers are the lab\u2019s', () => {
    for (const s of STACKS.filter((x) => x.pitch)) {
      const track = TRACKS.find((t) => t.id === s.track)!
      expect(track.experiments.find((x) => x.id === s.pitch!.proof.experiment)?.status, s.id).toBe('built')
      expect(s.pitch!.headline.length, s.id).toBeLessThanOrEqual(60)
      // The card line fits a search result and names the product.
      expect(s.pitch!.card.length, s.id).toBeLessThanOrEqual(160)
      expect(s.pitch!.card, s.id).toContain(`${s.name.toLowerCase()} Stack`)
    }
    // The harness pitch's multiple is the dearest harness's cost per solved hard task over the cheapest's.
    const r = LAB_RESULTS.find((x) => x.key === 'agent-harnesses/same-model')!
    const per = Object.values(r.arms).map((a) => a.usdPerPass).filter((x) => x > 0)
    const multiple = `${(Math.max(...per) / Math.min(...per)).toFixed(1)}\u00d7`
    expect(STACKS.find((x) => x.id === 'agent-harnesses')!.pitch!.lede).toContain(multiple)
    expect(STACKS.find((x) => x.id === 'agent-harnesses')!.pitch!.card).toContain(multiple)
  })

  it('every Stack on sale opens on the buyer\u2019s job, and the factory pitch quotes the lab\u2019s finding', () => {
    for (const s of STACKS.filter((x) => x.status === 'available')) expect(s.pitch?.headline, s.id).toBeTruthy()
    // 90 green runs, 2 wrong: the numbers in the factory track's own finding.
    const finding = TRACKS.find((t) => t.id === 'software-factories')!.findings.map((f) => f.title).find((t) => /green in all 90 runs; 2 of them were still wrong/.test(t))
    expect(finding).toBeTruthy()
    const pitch = STACKS.find((x) => x.id === 'software-factories')!.pitch!
    expect(pitch.lede).toMatch(/green in all 90 runs, and 2 of those changes were still wrong/)
    expect(pitch.card).toMatch(/all 90 lab runs and 2 changes were still wrong/)
  })

  it('a track that has a Stack discloses it beside its Players table', () => {
    for (const s of STACKS) expect(TRACKS.find((t) => t.id === s.track)!.comparison?.disclosure, s.track).toMatch(/Stack/)
  })

  it('each Stack explains itself to a buyer: what it is, why you need it, what you are buying, why now, beside its category', () => {
    for (const s of STACKS) {
      expect(s.explainer.map((r) => r.label), s.id).toEqual([...EXPLAINER_LABELS])
      for (const r of s.explainer) {
        expect(r.category.length, `${s.id}: ${r.label}`).toBeGreaterThan(40)
        expect(r.stack.length, `${s.id}: ${r.label}`).toBeGreaterThan(40)
      }
    }
  })

  it('says nothing about price', () => {
    expect(JSON.stringify(STACKS)).not.toMatch(/\$\d|per month|per seat|pricing|price/i)
  })
})
