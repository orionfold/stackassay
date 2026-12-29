import { BRIDGE, BRIDGE_ROWS, IDEA_PARTS, IDEAS, bridgePart, briefBridge, ideaWords } from '@stackassay/tracks'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BRIEF_BRIDGE_COPY, BRIEF_BRIDGE_ID, BriefBridgeTile, PartOfferings } from './BriefBridge'

const tile = (slug: string) => renderToStaticMarkup(<BriefBridgeTile slug={slug} className="" titleClass="" linkClass="" />)
const matched = IDEAS.filter((i) => BRIDGE.briefs[i.slug]?.byTask?.length)
const context = IDEAS.filter((i) => !BRIDGE.briefs[i.slug]?.byTask?.length)

describe('a brief’s tile of What AI can do', () => {
  it('draws every row in scope for every published brief, under the id the floor chip links to', () => {
    for (const i of IDEAS) {
      const html = tile(i.slug)
      expect(html, i.slug).toContain(`id="${BRIEF_BRIDGE_ID}"`)
      for (const r of BRIDGE_ROWS) expect(html, `${i.slug} ${r.id}`).toContain(`?brief=${i.slug}#row-${r.id}`)
    }
  })

  it('quotes the brief’s own words on each row two readers matched, and says both readers are AI models', () => {
    expect(matched.length).toBeGreaterThan(0)
    for (const i of matched) {
      const b = briefBridge(i.slug)
      const html = tile(i.slug)
      expect(html).toContain('both AI models')
      for (const id of b.rows) expect(html, `${i.slug} ${id}`).toContain(`“${b.words[id]}”`.replace(/&/g, '&amp;').replace(/'/g, '&#x27;'))
    }
  })

  it('draws a business’s own read in place of the brief’s: its rows and words, no line written for the brief, no brief in the links', () => {
    const i = matched.find((x) => ideaWords(x.slug).length)!
    const [a, b] = BRIDGE_ROWS
    const html = renderToStaticMarkup(<BriefBridgeTile slug={i.slug} own={{ rows: [a.id, b.id], words: { [a.id]: 'we renew it before it lapses', [b.id]: 'a clerk signs every filing' } }} className="" titleClass="" linkClass="" />)
    expect(html).toContain(BRIEF_BRIDGE_COPY.own(2).replace(/’/g, '’'))
    expect(html).toContain(BRIEF_BRIDGE_COPY.ownWords)
    expect(html).toContain('“we renew it before it lapses”')
    expect(html).not.toContain('both AI models')
    expect(html).not.toContain(BRIEF_BRIDGE_COPY.found)
    expect(html).not.toContain('?brief=')
    expect(html).toContain(`#row-${a.id}`)
    expect(renderToStaticMarkup(<BriefBridgeTile slug={i.slug} own={{ rows: [], words: {} }} className="" titleClass="" linkClass="" />), 'no confirmed row, no tile').toBe('')
  })

  it('says so, and quotes nothing, where a brief is not matched by its own task yet', () => {
    for (const i of context) {
      const html = tile(i.slug)
      expect(html, i.slug).toContain(briefBridge(i.slug).read ? 'picked no row in common' : 'Nobody has matched this brief by its own task yet')
      expect(html, i.slug).not.toContain(BRIEF_BRIDGE_COPY.words)
    }
  })
})

describe('what the sources on a brief’s rows found', () => {
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')
  it('draws every line as written, each with a link to the sources on the rows it rests on', () => {
    const withWords = IDEAS.filter((i) => ideaWords(i.slug).length)
    expect(withWords.length).toBeGreaterThan(50)
    for (const i of withWords) {
      const html = tile(i.slug)
      expect(html, i.slug).toContain(BRIEF_BRIDGE_COPY.found)
      expect(html, i.slug).toContain('An AI model wrote the lines')
      for (const l of ideaWords(i.slug)) {
        expect(html, `${i.slug}: ${l.says}`).toContain(esc(l.says))
        for (const r of l.rows) expect(html).toContain(esc(BRIEF_BRIDGE_COPY.sources(BRIDGE.rows.find((x) => x.id === r)!.name)))
      }
    }
  })

  it('has lines only for a brief matched by its own task, on rows and parts that brief has, and at most five', () => {
    for (const i of IDEAS) {
      const lines = ideaWords(i.slug)
      if (!BRIDGE.briefs[i.slug]?.byTask?.length) {
        expect(lines, i.slug).toEqual([])
        expect(tile(i.slug), i.slug).not.toContain(BRIEF_BRIDGE_COPY.found)
        continue
      }
      expect(lines.length, i.slug).toBeLessThanOrEqual(5)
      const rows = briefBridge(i.slug).rows
      for (const l of lines) {
        for (const r of l.rows) expect(rows, `${i.slug}: ${l.says}`).toContain(r)
        for (const p of l.parts) expect(i.parts, `${i.slug}: ${l.says}`).toContain(p)
        expect(l.says).not.toMatch(/[—–]/)
      }
    }
  })
})

describe('what the lab publishes and ships for a part', () => {
  const lines = (part: string) => renderToStaticMarkup(<PartOfferings part={part} />)
  it('links each thing to its page, and says nothing yet on the side that is empty, and draws nothing where both are', () => {
    for (const id of Object.keys(IDEA_PARTS)) {
      const p = bridgePart(id)
      const html = lines(id)
      for (const o of [...p.publish, ...p.ship]) expect(html, `${id} ${o.name}`).toContain(`${o.path.replace(/^\//, '')}"`)
      const none = (p.publish.length ? 0 : 1) + (p.ship.length ? 0 : 1)
      expect(html.split('Nothing yet').length - 1, id).toBe(none === 2 ? 0 : none)
      if (none === 2) expect(html, id).toBe('')
    }
  })

  it('names only parts a brief can list', () => {
    for (const id of Object.keys(BRIDGE.parts)) if (!IDEA_PARTS[id]) expect(['context-engineering', 'routing']).toContain(id)
  })
})

describe('Signal reads and briefs, tied by part', () => {
  it('lists on each read the briefs that need a part its claims were checked against, and on those parts the read', async () => {
    const { SIGNALS, readMeetsBriefs } = await import('@stackassay/tracks')
    const { IdeasForRead, ideasForRead, partsOfRead } = await import('./Ideas')
    let tied = 0
    for (const g of SIGNALS) {
      const parts = partsOfRead(g.id)
      const briefs = ideasForRead(g.id)
      for (const i of briefs) expect(i.parts.some((p) => parts.includes(p)), `${g.id} ${i.slug}`).toBe(true)
      for (const p of parts) expect(renderToStaticMarkup(<PartOfferings part={p} />), `${g.id} ${p}`).toContain(`signal/${g.id}/"`)
      const html = renderToStaticMarkup(<IdeasForRead signalId={g.id} />)
      if (briefs.length) expect(html).toContain(`${briefs.length} of the ${IDEAS.length} published idea briefs need`)
      // A read whose claims were checked against no part still lists the briefs in a field its claims are about.
      else if (readMeetsBriefs(g.id).length) expect(html).not.toContain('published idea briefs need')
      else expect(html).toBe('')
      tied += briefs.length
    }
    expect(tied).toBeGreaterThan(0)
  })
})
