import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { tokensToCss, type DtcgColor } from './css'

const json = JSON.parse(readFileSync(new URL('./lab-kit.tokens.json', import.meta.url), 'utf8'))
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('lab kit tokens (DTCG)', () => {
  it('tokens.css is generated from the token file', () => {
    expect(read('../tokens.css')).toBe(tokensToCss(json))
  })
  it('every colour has sRGB components that match its hex', () => {
    for (const [name, t] of Object.entries(json.color)) {
      if (name.startsWith('$')) continue
      const v = (t as { $value: DtcgColor }).$value
      expect(v.colorSpace, name).toBe('srgb')
      const hex = '#' + v.components.map((c) => Math.round(c * 255).toString(16).padStart(2, '0')).join('')
      expect(hex, name).toBe(v.hex)
    }
  })
  it('text colours meet WCAG AA (4.5:1) on every surface', () => {
    const c = (n: string) => json.color[n].$value.hex as string
    for (const text of ['ink', 'ink-2', 'ink-3', 'accent', 'you', 'ai', 'warn'])
      for (const bg of ['bg', 'surface', 'surface-2']) expect(contrast(c(text), c(bg)), `${text} on ${bg}`).toBeGreaterThanOrEqual(4.5)
    expect(contrast(c('code-ink'), c('code-bg'))).toBeGreaterThanOrEqual(4.5)
  })
  it('every colour theme.css maps into Tailwind exists as a token', () => {
    const used = [...read('../theme.css').matchAll(/--color-[\w-]+: var\(--([\w-]+)\)/g)].map((m) => m[1])
    expect(used.length).toBeGreaterThan(10)
    for (const n of used) expect(json.color[n], n).toBeDefined()
  })
})
