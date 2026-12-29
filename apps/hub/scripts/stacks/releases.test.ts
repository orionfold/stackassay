import { STACKS } from '@stackassay/tracks'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { PLATFORM_WHAT, PLATFORM_WHY, platformReleasesJson, releaseFiles, releasesJson } from './releases'
import { entries } from '../../src/entries'

const HUB = new URL('../../', import.meta.url).pathname

describe('Stack release notes files', () => {
  it('are current on disk (run gen:pages)', () => {
    for (const [file, text] of Object.entries(releaseFiles())) expect(readFileSync(join(HUB, file), 'utf8'), file).toBe(text)
  })
  it('serve the shape the release emails read, for every Stack on sale', () => {
    for (const s of STACKS.filter((x) => x.status === 'available')) {
      const j = releasesJson(s.id)!
      expect(Object.keys(j).filter((k) => k !== 'why').sort(), s.id).toEqual(['id', 'name', 'package', 'releases', 'upgrade', 'url', 'what'])
      expect(j.name).toBe(`${s.name} Stack`)
      expect(j.upgrade).toBe(`npm i ${j.package}@latest`)
      for (const r of j.releases) {
        expect(r.version).toMatch(/^\d+\.\d+\.\d+/)
        expect(r.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        expect(r.notes.every((n) => typeof n === 'string' && n.length > 0)).toBe(true)
      }
    }
  })
  it('lists every release in the Atom feed', () => {
    const feed = releaseFiles()['public/stacks/releases.xml']
    expect(feed).toContain('<feed xmlns="http://www.w3.org/2005/Atom">')
    for (const s of STACKS.filter((x) => x.status === 'available')) for (const r of releasesJson(s.id)!.releases) expect(feed).toContain(`/stacks/${s.id}/releases/${r.version}</id>`)
  })
  it('serves Platform\'s notes in the same shape, only once it has a live release', () => {
    expect(platformReleasesJson(null)).toBeNull()
    expect(platformReleasesJson({ id: 'platform', package: '@stackassay/platform', releases: [] })).toBeNull()
    const j = platformReleasesJson({ id: 'platform', package: '@stackassay/platform', releases: [{ version: '0.2.0', date: '2026-12-01', notes: ['Updates waiting'] }] })!
    expect(Object.keys(j).sort()).toEqual(['id', 'name', 'package', 'releases', 'upgrade', 'url', 'what', 'why'])
    expect(j.upgrade).toBe('npm i -g @stackassay/platform@latest')
    expect(j.url).toBe('https://stackassay.com/platform/')
  })

  it('gives a first-time reader each product in two lines, the same words as its page', () => {
    for (const s of STACKS.filter((x) => x.status === 'available')) {
      const j = releasesJson(s.id)!
      expect(j.what).toBe(s.summary)
      if (s.pitch) expect(j.why).toBe(s.pitch.headline)
    }
    const page = entries().find((e) => e.file === 'platform/index.html')!
    expect(page.title.startsWith(PLATFORM_WHY)).toBe(true)
    expect(page.description).toBe(PLATFORM_WHAT)
  })
})
