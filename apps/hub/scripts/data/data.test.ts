import { CLAIMS, IDEAS, ROLES, STACKS, TRACKS } from '@stackassay/tracks'
import { ROLE_DOCS } from '@stackassay/tracks/roles-full'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { openInChatGpt, openInClaude } from '../../src/agent-links'
import { DATASETS, dataFiles, joinHeadline, publicUrl, trackData, trackMarkdown } from './build'

const HUB = new URL('../../', import.meta.url).pathname
const files = dataFiles()

describe('research as data (agent strategy, phase 1a)', () => {
  it('is current on disk (run gen:pages)', () => {
    for (const [file, text] of Object.entries(files)) expect(readFileSync(join(HUB, file), 'utf8'), file).toBe(text)
  })

  it('writes a Markdown twin for every track, plus findings and Stacks, and every dataset in the index', () => {
    for (const t of TRACKS) expect(files[`public/tracks/${t.id}.md`], t.id).toBeTruthy()
    expect(files['public/findings.md']).toBeTruthy()
    expect(files['public/stacks.md']).toBeTruthy()
    const index = JSON.parse(files['public/data/index.json'])
    expect(index.datasets.map((d: { file: string }) => d.file)).toEqual(DATASETS.map((d) => d.file))
    for (const d of DATASETS) expect(files[`public/data/${d.file}`], d.file).toBeTruthy()
  })

  it('maps dev URLs to public ones and leaves dev-only fields out', () => {
    expect(publicUrl('http://localhost:5181/#stack-arm')).toBe('https://stackassay.com/labs/factory/#stack-arm')
    expect(publicUrl('https://example.com/x')).toBe('https://example.com/x')
    for (const [file, text] of Object.entries(files)) expect(text, file).not.toMatch(/localhost:\d{4}/)
    for (const t of TRACKS) {
      const d = trackData(t) as Record<string, unknown>
      expect(d.appUrl).toBeUndefined()
      expect(d.accent).toBeUndefined()
      expect(d.url).toBe(`https://stackassay.com/tracks/${t.id}/`)
    }
  })

  it('carries a licence, a canonical URL and a date on every file', () => {
    for (const d of DATASETS) {
      const j = JSON.parse(files[`public/data/${d.file}`])
      expect(j.license, d.file).toBe('https://creativecommons.org/licenses/by/4.0/')
      expect(j.updated, d.file).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
    for (const [file, text] of Object.entries(files).filter(([f]) => f.endsWith('.md'))) {
      expect(text, file).toMatch(/^---\ntitle: .+\nurl: https:\/\/stackassay\.com\/.+\nupdated: \d{4}-\d{2}-\d{2}\n/)
      expect(text, file).toContain('CC BY 4.0')
    }
  })

  it('writes a Markdown twin for every role, with every quote and source of its record, and lists them all', () => {
    const index = files['public/roles.md']
    const listed = JSON.parse(files['public/data/index.json']).markdown as string[]
    expect(ROLE_DOCS.map((r) => r.role).sort()).toEqual(ROLES.map((r) => r.role).sort())
    for (const r of ROLE_DOCS) {
      const md = files[`public/roles/${r.role}.md`]
      expect(md, r.role).toBeTruthy()
      expect(index, r.role).toContain(`https://stackassay.com/roles/${r.role}.md`)
      expect(listed, r.role).toContain(`https://stackassay.com/roles/${r.role}.md`)
      for (const j of r.jobs) {
        expect(md, `${r.role} ${j.id}`).toContain(`#### ${j.name}`)
        for (const l of Object.values(j.eras).flat()) expect(md, `${r.role} ${j.id}`).toContain(`> ${l.quote.replace(/\n+/g, ' ')}`)
      }
      for (const x of r.splits) expect(md, `${r.role} ${x.name}`).toContain(`> ${x.quote.replace(/\n+/g, ' ')}`)
      for (const x of r.sources) expect(md, `${r.role} ${x.id}`).toContain(x.title)
    }
  })

  it('serves the record of what changed on the briefs as one file', () => {
    const served = JSON.parse(files['public/ideas/changes.json']) as { changes: { idea: string }[] }
    expect(Array.isArray(served.changes)).toBe(true)
    for (const c of served.changes) expect(IDEAS.some((i) => i.slug === c.idea), c.idea).toBe(true)
  })

  it('writes a sources file per brief with the pages read, and keeps them in the dataset and the Markdown copy', () => {
    const briefs = JSON.parse(files['public/data/ideas.json']).briefs as { slug: string; claims?: Record<string, { status: string; read: number; note?: string; sources: { url: string }[] }> }[]
    for (const i of IDEAS.filter((x) => x.claims)) {
      const pages = JSON.parse(files[`public/ideas/${i.slug}.sources.json`]) as Record<string, { note?: string; sources: { publisher: string; title: string; url: string }[] }>
      const data = briefs.find((x) => x.slug === i.slug)!.claims!
      for (const [id, c] of Object.entries(i.claims!)) {
        expect(pages[id]?.sources.length ?? 0, `${i.slug} ${id}`).toBe(c.listed)
        expect(data[id].sources, `${i.slug} ${id}`).toEqual(pages[id]?.sources ?? [])
        expect(data[id].status, `${i.slug} ${id}`).toBe(c.status)
        for (const s of pages[id]?.sources ?? []) expect(files[`public/ideas/${i.slug}.md`], `${i.slug} ${id}`).toContain(`(${s.url})`)
      }
    }
  })

  it('writes an outcome file per researched brief, from the brief and the pages read for its price', () => {
    for (const i of IDEAS.filter((x) => x.claims)) {
      const o = JSON.parse(files[`public/ideas/${i.slug}.outcome.json`]) as { outcome: string; from: { id: string }; bar: Record<'quality' | 'latency' | 'cost', { value: unknown; basis?: { kind: string; sources?: { where: string }[] }; empty?: string }> }
      expect(o.outcome, i.slug).toBe(i.outcome)
      expect(o.from.id, i.slug).toBe(i.slug)
      // Every slot either holds a value with what it rests on, or is empty and says why.
      for (const slot of Object.values(o.bar)) expect(slot.value === null ? Boolean(slot.empty?.trim()) : Boolean(slot.basis), i.slug).toBe(true)
      const pages = (JSON.parse(files[`public/ideas/${i.slug}.sources.json`]) as Record<string, { sources: { url: string }[] }>).price?.sources ?? []
      if (o.bar.cost.basis?.kind === 'sourced') expect(o.bar.cost.basis.sources!.map((s) => s.where), i.slug).toEqual(pages.map((s) => s.url))
      // The brief's Markdown copy links to it, under the price.
      expect(files[`public/ideas/${i.slug}.md`], i.slug).toContain(`(https://stackassay.com/ideas/${i.slug}.outcome.json)`)
    }
  })

  it('keeps every claim, every Stack and the Stack disclosure', () => {
    expect(JSON.parse(files['public/data/claims.json']).claims).toHaveLength(CLAIMS.length)
    expect(JSON.parse(files['public/data/stacks.json']).stacks).toHaveLength(STACKS.length)
    expect(files['public/stacks.md']).toContain('Stacks are built by Stack Assay, the lab that measured them')
    for (const s of STACKS) expect(trackMarkdown(TRACKS.find((t) => t.id === s.track)!)).toContain(`/stacks/${s.id}/`)
  })

  it('shows each track’s picks and findings in its twin', () => {
    for (const t of TRACKS) {
      const md = files[`public/tracks/${t.id}.md`]
      for (const f of t.findings) expect(md, t.id).toContain(`### ${f.title}`)
      for (const p of t.stack) expect(md, t.id).toContain(p.layer)
    }
  })

  it('opens a page in Claude or ChatGPT with a prompt naming its public Markdown twin', () => {
    const c = new URL(openInClaude('/tracks/browser-use.md'))
    expect(c.origin + c.pathname).toBe('https://claude.ai/new')
    expect(c.searchParams.get('q')).toContain('https://stackassay.com/tracks/browser-use.md')
    expect(new URL(openInChatGpt('/findings.md')).searchParams.get('q')).toContain('https://stackassay.com/findings.md')
  })
})

describe('content manifest (ADR 0039)', () => {
  const m = JSON.parse(files['public/data/manifest.json'])
  it('lists every track, experiment, claim and Stack once, with a hash and a date', () => {
    const ids = (kind: string) => m.items.filter((i: { kind: string }) => i.kind === kind).map((i: { id: string }) => i.id)
    expect(ids('track')).toEqual(TRACKS.map((t) => t.id))
    expect(ids('experiment').length).toBe(TRACKS.reduce((n, t) => n + t.experiments.length, 0))
    expect(ids('claim')).toEqual(CLAIMS.map((c) => c.id))
    expect(ids('stack')).toEqual(STACKS.map((s) => s.id))
    expect(ids('story').length).toBeGreaterThan(0)
    expect(ids('trend').length).toBeGreaterThan(0)
    expect(ids('idea'), 'every idea brief, so an app that bundles the briefs can tell one changed').toEqual(IDEAS.map((i) => i.slug))
    expect(files['../../packages/pages/src/content-manifest.gen.json'], 'Platform carries the same manifest').toBe(files['public/data/manifest.json'])
    expect(JSON.parse(files['../../packages/pages/src/stories.gen.json']).stories.length, 'Platform carries every story').toBeGreaterThan(0)
    const keys = m.items.map((i: { kind: string; id: string }) => `${i.kind}:${i.id}`)
    expect(new Set(keys).size).toBe(keys.length)
    for (const i of m.items) {
      expect(i.hash, i.id).toMatch(/^[0-9a-f]{16}$/)
      expect(i.date, `${i.kind}:${i.id}`).toMatch(i.kind === 'trend' ? /^\d{4}(-\d{2}){0,2}$/ : /^\d{4}-\d{2}-\d{2}$/)
    }
    expect(m.version).toMatch(/^[0-9a-f]{16}$/)
  })
})

describe('Signal titles in the content feed', () => {
  it('joins a headline and title with a colon, never after a full stop', () => {
    expect(joinHeadline('First principles start with who pays', 'Build an AI company')).toBe('First principles start with who pays: Build an AI company')
    expect(joinHeadline('AI prepares the return. Ask what does the arithmetic.', 'AI agents that prepare tax returns')).toBe('AI prepares the return. Ask what does the arithmetic. AI agents that prepare tax returns')
    for (const t of Object.values(files)) expect(t).not.toMatch(/\.: /)
  })
})
