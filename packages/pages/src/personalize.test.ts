import { SIGNATURES } from '@stackassay/inform'
import { STACKS, TRACKS } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'
import { personalize, TRACK_SIGNALS } from './personalize'
import { EMPTY_PROFILE, type Profile } from './profile'

const content = { tracks: TRACKS, stacks: STACKS }
const profile = (p: Partial<Profile>): Profile => ({ ...EMPTY_PROFILE, ...p })
const at = (r: ReturnType<typeof personalize>, id: string) => r.tracks.find((p) => p.item.id === id)!

describe('personalize (ADR 0039)', () => {
  it('returns the public order, with no reasons, for the empty profile', () => {
    const r = personalize(content, EMPTY_PROFILE)
    expect(r.personalized).toBe(false)
    expect(r.tracks.map((p) => p.item.id)).toEqual(TRACKS.map((t) => t.id))
    expect(r.stacks.map((p) => p.item.id)).toEqual(STACKS.map((s) => s.id))
    expect([...r.tracks, ...r.stacks].every((p) => p.reason === null && p.score === 0)).toBe(true)
  })

  it('maps only real signals to real tracks, and covers every track', () => {
    const ids = new Set(SIGNATURES.map((s) => s.id))
    expect(Object.keys(TRACK_SIGNALS).sort()).toEqual(TRACKS.map((t) => t.id).sort())
    for (const [track, signals] of Object.entries(TRACK_SIGNALS)) for (const s of signals) expect(ids.has(s), `${track}: ${s}`).toBe(true)
  })

  it('puts a stated priority first and says why', () => {
    const r = personalize(content, profile({ priorities: { 'browser-use': 1 } }))
    expect(r.personalized).toBe(true)
    expect(r.tracks[0].item.id).toBe('browser-use')
    expect(r.tracks[0].reason).toBe('Ranked 1st: you listed it as a priority.')
  })

  it('names the technologies found and the adopted Stack in the reason', () => {
    const r = personalize(content, profile({ stack: [{ signal: 'docker', where: ['Dockerfile'] }, { signal: 'claude-cli', where: ['bridge.ts'] }], stacks: ['agent-harnesses'] }))
    const h = r.tracks[0]
    expect(h.item.id).toBe('agent-harnesses')
    expect(h.matched.adopted).toEqual(['Agent harnesses Stack'])
    expect(h.reason).toMatch(/^Ranked 1st: you use .*Docker containers.* and you run the Agent harnesses Stack\.$/)
    expect(r.stacks[0].item.id).toBe('agent-harnesses')
  })

  it('ranks a stated priority above scan matches alone', () => {
    const r = personalize(content, profile({ priorities: { explorables: 0.8 }, stack: [{ signal: 'playwright', where: ['package.json'] }] }))
    expect(r.tracks.map((p) => p.item.id).slice(0, 2)).toEqual(['explorables', 'browser-use'])
    expect(at(r, 'browser-use').reason).toBe('Ranked 2nd: you use Playwright browsers.')
  })

  it('moves a track marked not a priority to the end, and keeps ties in the public order', () => {
    const first = TRACKS[0].id
    const r = personalize(content, profile({ priorities: { [first]: 0 } }))
    expect(r.tracks[r.tracks.length - 1].item.id).toBe(first)
    expect(r.tracks[r.tracks.length - 1].reason).toBe('Ranked lower because you marked it as not a priority.')
    expect(r.tracks.slice(0, -1).map((p) => p.item.id)).toEqual(TRACKS.slice(1).map((t) => t.id))
  })

  it("ranks a track higher when their own re-run differs from ours, and names it; an agreeing one moves nothing", () => {
    const last = TRACKS[TRACKS.length - 1]
    const e = last.experiments[0]
    const f = { experiment: `${last.id}/${e.id}`, track: last.id, sentence: 's', at: '2026-11-24T19:09:22Z' }
    const r = personalize(content, profile({ findings: [{ ...f, verdict: 'differs' }] }))
    expect(r.tracks[0].item.id).toBe(last.id)
    expect(r.tracks[0].reason).toBe(`Ranked 1st: your own re-run of ${e.title} differs from ours.`)
    const same = personalize(content, profile({ findings: [{ ...f, verdict: 'agrees' }] }))
    expect(same.tracks.map((p) => p.item.id)).toEqual(TRACKS.map((t) => t.id))
  })

  it('ranks a track higher when the last assay of its Stack regressed, and names the Stack', () => {
    const stack = STACKS.find((s) => s.track !== TRACKS[0].id)!
    const reg = { stack: stack.id, track: stack.track, suite: 's1', suiteName: 'Harnesses on our tasks', run: 'r2', texts: ['t1 on ori passed before and fails now (0 of 1)'], count: 1, at: '2026-11-24T19:09:22Z' }
    const r = personalize(content, profile({ regressions: [reg] }))
    expect(r.tracks[0].item.id).toBe(stack.track)
    expect(r.tracks[0].reason).toBe(`Ranked 1st: your last assay of the ${stack.name} Stack regressed.`)
    expect(personalize(content, profile({ regressions: [] })).tracks.map((p) => p.item.id)).toEqual(TRACKS.map((t) => t.id))
  })

  it('is pure: the same input gives the same output and nothing is mutated', () => {
    const p = profile({ priorities: { 'agent-simulation': 0.5 } })
    const before = JSON.stringify(p)
    expect(personalize(content, p)).toEqual(personalize(content, p))
    expect(JSON.stringify(p)).toBe(before)
    expect(TRACKS.map((t) => t.id)).toEqual(personalize(content, EMPTY_PROFILE).tracks.map((x) => x.item.id))
  })
})
