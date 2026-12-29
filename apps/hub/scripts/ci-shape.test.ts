import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The deploy's shape: the gate steps run ahead of the deploy, the browser audit runs beside it, and the audit is
 * still part of the chain a push to main must pass locally (scripts/preflight.mjs and its pre-push hook). Moving the
 * audit out of the gate is safe only while all three hold.
 */
const root = resolve(__dirname, '../../..')
const read = (p: string) => readFileSync(resolve(root, p), 'utf8')
const ci = read('.github/workflows/ci.yml')
const job = (name: string) => {
  const start = ci.indexOf(`\n  ${name}:\n`)
  expect(start, `job ${name}`).toBeGreaterThan(-1)
  const next = ci.slice(start + 1).search(/\n  [a-z-]+:\n/)
  return next === -1 ? ci.slice(start) : ci.slice(start, start + 1 + next)
}
const runs = (text: string) => [...text.matchAll(/- run: (pnpm [^\n]+)/g)].map((m) => m[1])

describe('CI and the preflight chain', () => {
  it('gates the deploy on the fast checks and never on the audit', () => {
    expect(runs(job('check'))).toEqual(expect.arrayContaining(['pnpm typecheck', 'pnpm test', 'pnpm build:site', 'pnpm check:site', 'pnpm check:seo']))
    expect(job('check')).not.toContain('audit:site')
    expect(job('check')).not.toContain('playwright install')
    expect(job('deploy')).toMatch(/\n {4}needs: check\n/)
  })

  it('audits the site the deploy ships, beside the deploy', () => {
    const audit = job('audit')
    expect(audit).toMatch(/\n {4}needs: check\n/)
    expect(runs(audit)).toContain('pnpm audit:site')
    expect(audit).toContain('key: site-${{ github.run_id }}-${{ github.run_attempt }}')
    expect(audit).not.toContain('build:site')
  })

  it('keeps every CI step, the audit included, in the chain a push to main must pass first', () => {
    const steps = [...read('scripts/preflight.mjs').matchAll(/\{ name: '([^']+)', lane: '(gate|signal)' \}/g)].map((m) => ({ name: m[1], lane: m[2] }))
    expect(steps.filter((s) => s.lane === 'gate').map((s) => `pnpm ${s.name}`)).toEqual(runs(job('check')).filter((r) => !r.includes('--filter') && r !== 'pnpm install --frozen-lockfile'))
    expect(steps.filter((s) => s.lane === 'signal').map((s) => s.name)).toEqual(['audit:site'])
    expect(read('scripts/git-hooks/pre-push')).toContain('refs/heads/main')
    expect(JSON.parse(read('package.json')).scripts.prepare).toContain('core.hooksPath scripts/git-hooks')
  })
})
