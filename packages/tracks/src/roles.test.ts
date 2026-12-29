import { describe, expect, it } from 'vitest'
import { IDEA_CAST, IDEAS } from './ideas'
import { ROLE_FACE, ROLE_OF_FACE, ROLE_WORKS, ROLES, registerRoleDocs, roleDoc, roleFace, roleJobWorks, rolesForIdea } from './roles'
import { ROLE_DOCS } from './roles-full'

/** Role profiles: the short form every page carries and the full records agree, and every line has its quote and source. */
describe('roles', () => {
  it('links a job to a person’s works only for a real role and job, with a count and the square’s address', () => {
    for (const [slug, jobs] of Object.entries(ROLE_WORKS.roles)) {
      const card = ROLES.find((r) => r.role === slug)
      expect(card, slug).toBeDefined()
      for (const [job, n] of Object.entries(jobs)) {
        expect(card!.jobs.map((j) => j.id)).toContain(job)
        expect(n).toBeGreaterThan(0)
        expect(roleJobWorks(slug, job)).toEqual({ person: ROLE_WORKS.person, works: n, path: `${ROLE_WORKS.path}#roles/${slug}/${job}` })
      }
    }
    expect(roleJobWorks('no-such-role', 'j1')).toBeUndefined()
  })

  it('holds the same roles in the short form and in full, in the same order', () => {
    expect(ROLES.map((r) => r.role)).toEqual(ROLE_DOCS.map((r) => r.role))
    for (const [i, card] of ROLES.entries()) {
      const doc = ROLE_DOCS[i]
      expect(card.jobs.map((j) => [j.id, j.name, j.change])).toEqual(doc.jobs.map((j) => [j.id, j.name, j.change]))
      expect(card.sources).toBe(doc.sources.length)
      expect(card.lines).toBe(doc.jobs.reduce((n, j) => n + Object.values(j.eras).reduce((m, l) => m + l.length, 0), 0))
      expect(card.briefs).toEqual(doc.briefs)
    }
  })

  it('gives every line and split a quote and a source the role lists, at a public address', () => {
    for (const r of ROLE_DOCS) {
      const ids = new Set(r.sources.map((s) => s.id))
      const eras = new Set(r.eras.map((e) => e.id))
      for (const s of r.sources) expect(s.url, `${r.role} ${s.id}`).toMatch(/^https?:\/\//)
      for (const j of r.jobs)
        for (const [era, lines] of Object.entries(j.eras)) {
          expect(eras.has(era), `${r.role} ${j.id} ${era}`).toBe(true)
          for (const l of lines) {
            expect(l.quote.trim().length, `${r.role} ${j.id}`).toBeGreaterThan(0)
            expect(ids.has(l.source), `${r.role} ${j.id} ${l.source}`).toBe(true)
          }
        }
      for (const s of r.splits) expect(ids.has(s.source) && s.quote.trim().length > 0, `${r.role} split ${s.name}`).toBe(true)
    }
  })

  it('carries no trace of where a source text is stored', () => {
    for (const r of ROLE_DOCS) for (const s of r.sources) expect(Object.keys(s)).not.toEqual(expect.arrayContaining(['file']))
  })

  it('links a role only to briefs the site has, by three in five or more of what the brief takes', () => {
    const slugs = new Set(IDEAS.map((i) => i.slug))
    for (const r of ROLES)
      for (const b of r.briefs) {
        expect(slugs.has(b.slug), `${r.role} ${b.slug}`).toBe(true)
        expect(b.met * 5).toBeGreaterThanOrEqual(b.of * 3)
        for (const j of b.jobs) expect(r.jobs.some((x) => x.id === j), `${r.role} ${b.slug} ${j}`).toBe(true)
      }
    expect(rolesForIdea(IDEAS[0].slug).length).toBeLessThanOrEqual(6)
  })

  it('gives every role a face of its own, shared with a brief only where the brief shows that same role', () => {
    for (const r of ROLES) expect(ROLE_FACE[r.role], r.role).toBeTruthy()
    const faces = ROLES.map((r) => roleFace(r.role))
    expect(new Set(faces).size).toBe(faces.length)
    const shared = faces.filter((f) => IDEA_CAST.some((c) => c.face === f)).sort()
    expect(shared).toEqual(Object.keys(ROLE_OF_FACE).sort())
    for (const [face, role] of Object.entries(ROLE_OF_FACE)) expect(roleFace(role)).toBe(face)
  })

  it('hands a full record to a page only once the records are registered', () => {
    registerRoleDocs([])
    expect(roleDoc(ROLES[0].role)).toBeUndefined()
    registerRoleDocs(ROLE_DOCS)
    expect(roleDoc(ROLES[0].role)?.sources.length).toBe(ROLES[0].sources)
  })
})
