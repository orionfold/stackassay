import { CLAIMS, SIGNALS } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'
import { siteHref } from './Demo'
import type { RecordedSignal } from './recorded'
import RECORDED from './recorded.json'

const DATA = RECORDED as RecordedSignal
const SETTLED = new Set(['supported', 'mixed', 'contradicted'])

describe('Signal demo (recorded reads)', () => {
  it('has a read for every lab read and each of three businesses', () => {
    const businesses = new Set(DATA.runs.map((r) => r.business))
    expect(businesses.size).toBe(3)
    for (const s of SIGNALS) for (const b of businesses) expect(DATA.runs.some((r) => r.signal === s.id && r.business === b), `${s.id} x ${b}`).toBe(true)
    expect(new Set(DATA.runs.map((r) => r.id)).size).toBe(DATA.runs.length)
  })

  it('keeps the engine’s rules: a settled verdict cites a reference, a test names what to run, a watch names its event', () => {
    const ledger = new Set(CLAIMS.map((c) => `ledger-${c.id}`))
    for (const r of DATA.runs) {
      expect(r.read.claims.length, r.id).toBeGreaterThan(0)
      expect(r.read.claims.length, r.id).toBeLessThanOrEqual(8)
      for (const c of r.read.claims) {
        expect(['ignore', 'watch', 'test', 'decide'], `${r.id} ${c.id}`).toContain(c.call)
        if (SETTLED.has(c.verdict)) expect(c.refs.length, `${r.id} ${c.id}`).toBeGreaterThan(0)
        if (c.call === 'decide') expect(SETTLED.has(c.verdict), `${r.id} ${c.id}`).toBe(true)
        if (c.call === 'test') expect(c.next?.href, `${r.id} ${c.id}`).toBeTruthy()
        if (c.call === 'watch') expect(c.next?.label, `${r.id} ${c.id}`).toBeTruthy()
        // A cited ledger entry still exists, and the engine never saw the lab's own read of the same trend.
        for (const ref of c.refs) {
          if (ref.id.startsWith('ledger-')) expect(ledger.has(ref.id), `${r.id}: ${ref.id}`).toBe(true)
          expect(ref.id.startsWith(`read-${r.signal}-`), `${r.id}: ${ref.id}`).toBe(false)
        }
        expect(`${c.text} ${c.evidence} ${c.why}`, `${r.id} ${c.id}`).not.toMatch(/[—–]/)
      }
    }
  })

  it('shows every step with its time, and what the check refused when a read took two tries', () => {
    for (const r of DATA.runs) {
      expect(r.steps.map((s) => s.step).slice(0, 3), r.id).toEqual(['references', 'reading', 'checking'])
      expect(r.steps.at(-1)?.step, r.id).toBe('done')
      for (let i = 1; i < r.steps.length; i++) expect(r.steps[i].at, r.id).toBeGreaterThanOrEqual(r.steps[i - 1].at)
      expect(r.read.attempts > 1, r.id).toBe(!!r.read.caught?.length)
    }
    expect(DATA.runs.some((r) => r.read.caught?.length)).toBe(true)
  })

  it('gives the same trend different calls for different businesses', () => {
    for (const s of SIGNALS) {
      // How many claims got each call, and which claims got a call other than ignore: two businesses can make the
      // same number of each call and still act on different claims.
      const shapes = new Set(
        DATA.runs
          .filter((r) => r.signal === s.id)
          .map((r) => `${['decide', 'test', 'watch', 'ignore'].map((c) => r.read.claims.filter((x) => x.call === c).length).join('-')} ${r.read.claims.filter((x) => x.call !== 'ignore').map((x) => `${x.call}:${x.text.toLowerCase().slice(0, 40)}`).sort().join('|')}`),
      )
      expect(shapes.size, s.id).toBeGreaterThan(1)
    }
  })

  it('links a reference to a page of the public site', () => {
    expect(siteHref('/findings/#claims')).toMatch(/findings\/#claims$/)
    expect(siteHref('/tracks/agent-harnesses/#rerun')).toMatch(/tracks\/agent-harnesses\/$/)
    expect(siteHref('/m/signal/lab/situational-awareness-letter/#decide')).toMatch(/signal\/situational-awareness-letter\/#decide$/)
    expect(siteHref('/assays/')).toMatch(/findings\/#claims$/)
  })
})

describe('Signal explainer (how a read works)', () => {
  it('still tells the recorded read it was written from (update packages/tracks/src/explainers/signal.ts after a re-recording)', () => {
    const r = DATA.runs.find((x) => x.id === 'situational-awareness-letter--support')!
    expect({ words: r.words, refs: r.refs, attempts: r.read.attempts, caught: r.read.caught?.length, seconds: Math.round(r.ms / 1000), claims: r.read.claims.length }).toEqual({ words: 696, refs: 47, attempts: 2, caught: 2, seconds: 30, claims: 8 })
    expect(['decide', 'test', 'watch', 'ignore'].map((c) => r.read.claims.filter((x) => x.call === c).length)).toEqual([4, 2, 1, 1])
  })
})
