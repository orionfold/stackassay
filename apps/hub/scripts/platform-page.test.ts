import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PLATFORM_EXPLAINER, PLATFORM_TOUR } from '../src/platform-data'

const screen = (name: string) => new URL(`../public/platform/screens/${name}.webp`, import.meta.url)

/** A WebP's width and height from its header (VP8X, VP8 or VP8L). */
function webpSize(buf: Buffer): [number, number] {
  const kind = buf.toString('ascii', 12, 16)
  if (kind === 'VP8X') return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)]
  if (kind === 'VP8 ') return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff]
  const b = buf.readUInt32LE(21)
  return [1 + (b & 0x3fff), 1 + ((b >> 14) & 0x3fff)]
}

describe('Platform page', () => {
  it('answers why you need it, what you get and why now, like a Stack page', () => {
    expect(PLATFORM_EXPLAINER.map((r) => r.label)).toEqual(expect.arrayContaining(['Why you need it', 'What you get', 'Why now']))
  })

  it('shows a real screenshot for every tour step, at the size the page declares, with alt text', () => {
    for (const name of ['home-hero', ...PLATFORM_TOUR.map((t) => t.id)]) expect(existsSync(screen(name)), name).toBe(true)
    for (const t of PLATFORM_TOUR) {
      expect(webpSize(readFileSync(screen(t.id))), t.id).toEqual([t.w, t.h])
      expect(t.alt.length, t.id).toBeGreaterThan(40)
    }
  })
})
