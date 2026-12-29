import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Assist returns early when it is a panel. A hook called after that return runs in the pill and the card and not in
 * the panel, so opening the panel changes the number of hooks and React stops the page (found 2026-12-09, when the
 * card's fade was added below the return). The tests here have no browser, so this reads the source.
 */
describe('Assist', () => {
  it('calls every hook before the panel’s early return', () => {
    const src = readFileSync(join(import.meta.dirname, 'assist.tsx'), 'utf8')
    const body = src.slice(src.indexOf('export function Assist('))
    const end = body.indexOf('\n}\n')
    const after = body.slice(body.indexOf("if (mode === 'panel')\n"), end)
    expect(after.length).toBeGreaterThan(0)
    expect(after.match(/\buse[A-Z]\w*\(/g) ?? []).toEqual([])
  })
})
