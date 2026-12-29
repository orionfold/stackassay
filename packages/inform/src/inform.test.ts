import { TRACKS } from '@stackassay/tracks'
import { describe, expect, it } from 'vitest'
import { classify } from './classify'
import { asIsByArea, gapsThrough, needCoverage, resolveEvidence, validateToBe } from './engine'
import { INFORM_AREAS, STACKASSAY_SCAN } from './index'
import type { BusinessProfile, ToBePick } from './types'

const meta = { name: 'demo', scannedAt: '2026-11-17', hasRemote: false }

describe('classify', () => {
  it('detects dependencies, files and content patterns with evidence paths', () => {
    const scan = classify(
      [
        { path: 'package.json', text: JSON.stringify({ name: 'demo', dependencies: { react: '1', stripe: '1' }, devDependencies: { vitest: '1' } }) },
        { path: 'wrangler.toml', text: 'name = "demo"' },
        { path: '.github/workflows/ci.yml', text: 'on: push' },
        { path: 'src/server.ts', text: "fetch('https://openrouter.ai/api/v1/chat')" },
        { path: 'src/a.test.ts', text: 'it()\nit()' },
      ],
      meta,
    )
    const ids = scan.signals.map((s) => s.id)
    expect(ids).toEqual(expect.arrayContaining(['react', 'payments', 'vitest', 'deploy-config', 'ci', 'openrouter']))
    expect(scan.signals.find((s) => s.id === 'openrouter')!.evidence).toEqual(['src/server.ts'])
    expect(scan.facts).toMatchObject({ testFiles: 1, deployConfigs: ['wrangler.toml'], ciConfigs: ['.github/workflows/ci.yml'] })
    expect(scan.packages[0]).toMatchObject({ name: 'demo', kind: 'root', dependencies: 3 })
  })

  it('ignores files without text for content patterns and survives broken package.json', () => {
    const scan = classify([{ path: 'package.json', text: '{oops' }, { path: 'x.ts' }], meta)
    expect(scan.signals).toEqual([])
    expect(scan.packages).toEqual([])
  })

  it('detects design systems, DTCG tokens and accessibility audits (ADR 0012)', () => {
    const scan = classify(
      [
        { path: 'package.json', text: JSON.stringify({ dependencies: { '@primer/react': '1', '@fluentui/react-components': '1', '@carbon/react': '1' }, devDependencies: { 'axe-core': '1', '@terrazzo/parser': '1' } }) },
        { path: 'tokens/color.json', text: '{ "brand": { "$type": "color", "$value": "#0969da" } }' },
        { path: 'components.json', text: '{ "$schema": "https://ui.shadcn.com/schema.json" }' },
      ],
      meta,
    )
    const design = scan.signals.filter((s) => s.area === 'design').map((s) => s.id)
    expect(design.sort()).toEqual(['axe-core', 'carbon', 'dtcg-tokens', 'fluent', 'primer', 'shadcn', 'token-build'])
    expect(scan.signals.find((s) => s.id === 'dtcg-tokens')!.evidence).toEqual(['tokens/color.json'])
  })

  it('does not read a non-shadcn components.json, or source that mentions the patterns, as a design signal', () => {
    const scan = classify(
      [
        { path: 'src/primer/components.json', text: '{ "components": [] }' },
        { path: 'src/a.test.ts', text: `'{ "$schema": "https://ui.shadcn.com/schema.json" }' '{ "$value": "#fff" }'` },
      ],
      meta,
    )
    expect(scan.signals).toEqual([])
  })

  it('detects charts, diagrams, 3D and motion libraries (explorables track)', () => {
    const scan = classify([{ path: 'package.json', text: JSON.stringify({ dependencies: { 'd3-scale': '1', mermaid: '1', three: '1', '@remotion/player': '1' } }) }], meta)
    expect(scan.signals.map((s) => s.id).sort()).toEqual(['charts', 'diagrams', 'motion', 'three-d'])
  })

  it('counts an axe-core gate only in root scripts or tests, not inside a lab', () => {
    const files = [
      { path: 'scripts/audit-site.mjs', text: 'await window.axe.run(document)' },
      { path: 'labs/x-lab/scripts/probe.ts', text: 'await window.axe.run(document)' },
    ]
    expect(classify(files, meta).signals.find((s) => s.id === 'a11y-gate')!.evidence).toEqual(['scripts/audit-site.mjs'])
  })

  it('records a git remote only when there is one', () => {
    expect(classify([], { ...meta, hasRemote: true }).signals.map((s) => s.id)).toEqual(['git-remote'])
  })
})

describe('engine on this repo’s scan', () => {
  it('reads this repo after Phase B: deploy config, CI, analytics, email and a remote, still no billing', () => {
    const ids = new Set(STACKASSAY_SCAN.signals.map((s) => s.id))
    for (const id of ['react', 'typescript', 'vite', 'docker', 'json-traces', 'openrouter', 'claude-cli', 'vitest']) expect(ids.has(id), id).toBe(true)
    for (const id of ['deploy-config', 'ci', 'analytics', 'email-provider']) expect(ids.has(id), id).toBe(true)
    expect(ids.has('git-remote')).toBe(true)
    expect(ids.has('payments')).toBe(false)
    const evidence = (id: string) => STACKASSAY_SCAN.signals.find((s) => s.id === id)!.evidence
    expect(evidence('deploy-config')).toEqual(['wrangler.toml'])
    expect(evidence('ci')).toEqual(['.github/workflows/ci.yml'])
  })

  it('groups AS-IS by every area, keeping empty ones', () => {
    const rows = asIsByArea(STACKASSAY_SCAN)
    expect(rows.map((r) => r.area)).toEqual(INFORM_AREAS.map((a) => a.key))
    expect(rows.find((r) => r.area === 'commerce')!.signals).toEqual([])
  })

  it('finds the design-systems lab’s libraries, tokens and audits in the scan', () => {
    const design = STACKASSAY_SCAN.signals.filter((s) => s.area === 'design')
    for (const id of ['primer', 'fluent', 'carbon', 'dtcg-tokens', 'token-build', 'axe-core', 'tailwind']) expect(design.some((s) => s.id === id), id).toBe(true)
    expect(design.find((s) => s.id === 'primer')!.evidence).toEqual(['labs/design-systems-lab/package.json'])
  })

  it('finds the shared scenes package’s 3D library in the scan', () => {
    expect(STACKASSAY_SCAN.signals.find((s) => s.id === 'three-d')!.evidence).toEqual(['packages/scenes/package.json'])
  })

  it('resolves a track reference to that track’s measured pick', () => {
    const r = resolveEvidence({ kind: 'track', track: 'agent-harnesses', dimension: 'execution' }, TRACKS)!
    expect(r.label).toBe('Agent harnesses, Execution')
    expect(r.text).toMatch(/container/)
  })
})

// A fictional company, so the engine's stage and TO-BE logic stays tested here without Stack Assay's own plan,
// which is founder-only (ADR 0024).
const SAMPLE: BusinessProfile = {
  name: 'Sample Notes',
  oneLine: 'A fictional note-taking app.',
  model: 'Free app, paid sync',
  stageNow: 'a',
  revenueNow: 'n/a',
  costNow: 'n/a',
  buyers: ['note takers'],
  constraints: [],
  source: 'test fixture',
  stages: [
    { id: 'a', label: 'Stage A', when: 'now', offer: 'free app', price: 'free', needs: [
      { id: 'ci-need', area: 'quality', text: 'CI', detect: ['ci'] },
      { id: 'explainers', area: 'design', text: 'Explainers', detect: [] },
    ] },
    { id: 'b', label: 'Stage B', when: 'later', offer: 'sync', price: 'paid', needs: [{ id: 'pay', area: 'commerce', text: 'Checkout', detect: ['payments'] }] },
  ],
}
const pick = (over: Partial<ToBePick>): ToBePick => ({
  id: 'p', area: 'design', stage: 'a', change: 'add', asIs: 'none', toBe: 'x',
  options: [{ name: 'X', tradeoff: '' }, { name: 'Y', tradeoff: '' }], recommended: 'X', why: '',
  evidence: [{ kind: 'track', track: 'explorables', dimension: 'runtime' }], confidence: 'medium', covers: [], ...over,
})

describe('engine on a sample profile', () => {
  it('meets needs from scan signals and lists gaps up to a stage', () => {
    const met = needCoverage(SAMPLE, STACKASSAY_SCAN).filter((n) => n.met).map((n) => n.need.id)
    expect(met).toEqual(['ci-need'])
    expect(gapsThrough(SAMPLE, STACKASSAY_SCAN, 'a').map((g) => g.need.id)).toEqual(['explainers'])
    expect(gapsThrough(SAMPLE, STACKASSAY_SCAN, 'b').map((g) => g.need.id)).toEqual(['explainers', 'pay'])
  })

  it('accepts a TO-BE stack that covers every gap with evidence that resolves', () => {
    const picks = [pick({ id: 'ex', covers: ['explainers'] }), pick({ id: 'pay', area: 'commerce', stage: 'b', covers: ['pay'], adopted: { option: 'Y', adr: '0042' } })]
    expect(validateToBe(picks, SAMPLE, STACKASSAY_SCAN, TRACKS)).toEqual([])
  })

  it('flags bad options, unresolved evidence, uncovered needs and malformed adoptions', () => {
    const bad = [pick({ recommended: 'Nope', evidence: [{ kind: 'track', track: 'missing', dimension: 'runtime' }], adopted: { option: 'Z', adr: '17' } })]
    const problems = validateToBe(bad, SAMPLE, STACKASSAY_SCAN, TRACKS)
    for (const p of ['not an option', 'does not resolve', 'explainers', 'adopted "Z" is not an option', 'not a four-digit id']) expect(problems.some((x) => x.includes(p)), p).toBe(true)
  })
})
