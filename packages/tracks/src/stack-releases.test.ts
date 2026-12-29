import { describe, expect, it } from 'vitest'
import { parseChangelog, STACK_RELEASES, upgradeCommand } from './stack-releases'
import { STACKS } from './stacks'

describe('Stack release notes', () => {
  it('reads the house changelog format', () => {
    const md = `# Changelog\n\nIntro.\n\n## Unreleased\n\n- Not yet.\n\n## 0.1.1 (2026-11-20)\n\n- Installs with \`npm i\`: 0.1.0\n  could not.\n- Second.\n\n## 0.1.0 (2026-11-19)\n\n- First.\n`
    expect(parseChangelog(md)).toEqual([
      { version: '0.1.1', date: '2026-11-20', notes: ['Installs with `npm i`: 0.1.0 could not.', 'Second.'] },
      { version: '0.1.0', date: '2026-11-19', notes: ['First.'] },
    ])
  })
  it('reads Keep a Changelog, skipping group headings and keeping paragraphs', () => {
    const md = `## [0.2.0] - 2026-11-21\n\nNow on the kit.\n\n### Changed\n\n- Same commands.\n\n## [0.1.0] - 2026-11-20\n\n### Added\n\n- First.\n`
    expect(parseChangelog(md)).toEqual([
      { version: '0.2.0', date: '2026-11-21', notes: ['Now on the kit.', 'Same commands.'] },
      { version: '0.1.0', date: '2026-11-20', notes: ['First.'] },
    ])
  })
  it('has release notes for every Stack on sale, newest first, each with notes', () => {
    for (const s of STACKS.filter((x) => x.status === 'available')) {
      const r = STACK_RELEASES.find((x) => x.id === s.id)
      expect(r, s.id).toBeDefined()
      expect(r!.package).toBe(`@stackassay/stack-${s.id}`)
      expect(r!.releases.length, s.id).toBeGreaterThan(0)
      const dates = r!.releases.map((x) => x.date)
      expect(dates, s.id).toEqual([...dates].sort().reverse())
      for (const rel of r!.releases) expect(rel.notes.length, `${s.id} ${rel.version}`).toBeGreaterThan(0)
    }
  })
  it('upgrades with one npm command', () => {
    expect(upgradeCommand('@stackassay/stack-agent-harnesses')).toBe('npm i @stackassay/stack-agent-harnesses@latest')
  })
})
