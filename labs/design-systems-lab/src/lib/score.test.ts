import { describe, expect, it } from 'vitest'
import manifest from '../primer/manifest.json'
import { extractCode, scoreComponents, scoreTokens, tokenShare, type Manifest } from './score'

const m = manifest as Manifest

describe('manifest', () => {
  it('is built from the installed Primer packages', () => {
    expect(m.components.length).toBeGreaterThan(50)
    expect(m.exports['@primer/react']).toContain('Button')
    expect(m.tokens['--fgColor-default']).toMatch(/^#/)
  })
})

describe('extractCode', () => {
  it('takes the tsx block and all css blocks', () => {
    const c = extractCode('hi\n```tsx\nconst a = 1\n```\n```css\n.a{}\n```\n```css\n.b{}\n```')
    expect(c.tsx.trim()).toBe('const a = 1')
    expect(c.css).toContain('.a{}')
    expect(c.css).toContain('.b{}')
  })
})

describe('scoreComponents', () => {
  it('flags invented imports, props and subcomponents, and allows generic attributes', () => {
    const tsx = `import { Button, ActionList, FancyCard } from '@primer/react'
      import type { ButtonProps } from '@primer/react'
      export default () => <>
        <Button variant="primary" onClick={() => {}} aria-label="x" color="red">Go</Button>
        <ActionList><ActionList.Item onSelect={() => {}}>A</ActionList.Item><ActionList.Bogus /></ActionList>
        <FancyCard />
        <div className="x" />
      </>`
    const s = scoreComponents(tsx, m)
    expect(s.parsed).toBe(true)
    expect(s.unknownImports).toEqual(['FancyCard'])
    expect(s.unknownProps).toEqual(['Button.color'])
    expect(s.unknownElements).toEqual(['ActionList.Bogus', 'FancyCard'])
  })
  it('follows import aliases', () => {
    const s = scoreComponents(`import { Button as B } from '@primer/react'\nconst x = <B size="small" wobble />`, m)
    expect(s.unknownProps).toEqual(['Button.wobble'])
  })
})

describe('scoreTokens', () => {
  it('splits real tokens, invented tokens and raw values', () => {
    const css = `.a { color: var(--fgColor-default); background: var(--bgColor-magic); padding: 16px var(--space-md); border: 1px solid #d1d9e0; width: 300px; }`
    const t = scoreTokens({ tsx: '', css }, m)
    expect(t.token).toBe(2)
    expect(t.invented).toBe(1)
    expect(t.raw).toBe(3) // 16px, 1px, #d1d9e0 — width is not scored
    expect(t.nearMiss).toBe(1) // #d1d9e0 is a Primer border color
    expect(tokenShare(t)).toBeCloseTo(2 / 6)
  })
  it('reads inline style objects', () => {
    const t = scoreTokens({ tsx: `const x = <div style={{ backgroundColor: 'var(--bgColor-muted)', padding: 12, marginTop: 0 }} />`, css: '' }, m)
    expect(t.token).toBe(1)
    expect(t.raw).toBe(1)
  })
})

describe('removed sx prop', () => {
  it('is an invented prop, but its values are still scored', () => {
    const tsx = `import { Button } from '@primer/react'\nconst x = <Button sx={{ bg: 'var(--bgColor-muted)', px: '12px', ':hover': { color: 'red' } }}>Go</Button>`
    expect(scoreComponents(tsx, m).unknownProps).toEqual(['Button.sx'])
    const t = scoreTokens({ tsx, css: '' }, m)
    expect([t.token, t.raw]).toEqual([1, 1])
  })
})
