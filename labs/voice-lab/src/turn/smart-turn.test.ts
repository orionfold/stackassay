import { describe, expect, it } from 'vitest'
import { prepareAudio, smartTurnFeatures, wavToFloat32 } from './smart-turn'

describe('prepareAudio', () => {
  it('pads short audio at the start and normalises it', () => {
    const a = new Float32Array(16000).fill(0.5)
    const p = prepareAudio(a)
    expect(p.length).toBe(128000)
    expect(p[0]).toBeLessThan(0) // padding sits below the mean
    expect(p[127999]).toBeGreaterThan(0)
    const mean = p.reduce((s, x) => s + x, 0) / p.length
    expect(Math.abs(mean)).toBeLessThan(1e-4)
  })
  it('keeps only the last 8 s', () => {
    const a = new Float32Array(200000)
    a[199999] = 1
    a[0] = -1
    const p = prepareAudio(a)
    expect(p[127999]).toBeGreaterThan(10) // the spike at the end survives
    expect(p.filter((x) => x < -10).length).toBe(0) // the one at the start was cut
  })
})

describe('smartTurnFeatures', () => {
  it('returns an 80 x 800 log-mel matrix', async () => {
    const t = new Float32Array(32000).map((_, i) => Math.sin((2 * Math.PI * 440 * i) / 16000) * 0.3)
    const f = await smartTurnFeatures(t)
    expect(f.length).toBe(80 * 800)
    expect(Number.isFinite(f[0])).toBe(true)
  })
})

describe('wavToFloat32', () => {
  it('reads 16-bit PCM samples', () => {
    const buf = new Uint8Array(44 + 4)
    const v = new DataView(buf.buffer)
    buf.set([82, 73, 70, 70], 0)
    buf.set([87, 65, 86, 69], 8)
    buf.set([100, 97, 116, 97], 36)
    v.setUint32(40, 4, true)
    v.setInt16(44, 16384, true)
    v.setInt16(46, -32768, true)
    expect(Array.from(wavToFloat32(buf))).toEqual([0.5, -1])
  })
})
