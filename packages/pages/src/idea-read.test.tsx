import { emptyRead, registerReaderAccount, setAnswer, setDepth, setSigner, setTeam, toggleField, toggleHave, toggleShortlist } from '@stackassay/lab-kit'
import { IDEA_RUBRIC, IDEAS } from '@stackassay/tracks'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { IdeaBriefBody } from './Ideas'
import { ClaimsAtAGlance, depthSourced, edgeLines, signerAsks, IDEA_READ_COPY as C, KeepRead, Questions, YourReadChip } from './IdeaRead'

const b = IDEAS[0]
// The site's pages name the Worker the account lives behind (ADR 0042); a build with none keeps the read in the browser.
registerReaderAccount({ base: 'https://licences.test' })
const flat = (o: object): string[] => Object.values(o).flatMap((v) => (typeof v === 'string' ? [v] : typeof v === 'function' ? [] : flat(v)))

describe('a reader’s own read on an idea brief', () => {
  it('draws the brief as it was for a reader who has done nothing, with a place for their answers', () => {
    const html = renderToStaticMarkup(<IdeaBriefBody idea={b} />)
    for (const id of ['who-pays', 'build', 'questions', 'keep', 'parts', 'experiment']) expect(html, id).toContain(`id="${id}"`)
    expect(html).toContain(C.keep)
    expect(html).toContain(C.keepNone)
    expect(html).toContain(C.isThisYou)
    // Five choices on each line of the open question, none pressed.
    const d = IDEA_RUBRIC.filter((r) => r.lens === 'D').length
    expect(html.match(/aria-pressed="false"[^>]*>Don’t know</g)?.length).toBe(d)
    expect(html).not.toContain('aria-pressed="true"')
    expect(html).not.toContain('live only in this browser')
  })

  // Until an account keeps the read, nothing says "saved" and nothing is sent (decision 3, ADR 0042): the words
  // "saved to your account" belong to the lines shown once that is true.
  it('says the read is saved only once an account keeps it, and asks for an email only when there is something to save', () => {
    const { kept: _kept, keptFailed: _failed, ...before } = C
    for (const line of [...flat(before), C.nudge(3), C.nudgeOff(3), C.keepIn('a@b.test'), C.sent('a@b.test'), C.dontKnow('x'), C.yourReadOf(3, 11)]) expect(line).not.toMatch(/\bsaved\b/i)
    expect(C.kept('a@b.test')).toMatch(/\bsaved to your account\b/)
    const html = renderToStaticMarkup(<IdeaBriefBody idea={b} />)
    expect(html).not.toMatch(/\bsaved\b/i)
    // A reader who has done nothing is asked for nothing.
    expect(html).not.toContain('type="email"')
    for (const line of [C.keepNone, C.keepSome, C.keepNoneOff, C.keepSomeOff, C.keepIn('a@b.test')]) expect(line).toMatch(/nothing (of it )?(has been|is) sent to us|kept in this browser/)
  })

  it('offers Save with an email once there is something to save, the weekly email apart from it, and no clearing of an account’s copy', () => {
    const r = toggleShortlist(setAnswer(emptyRead(), b.slug, IDEA_RUBRIC[0].id, 4, 1), b.slug, 2)
    const tile = (read = r) => renderToStaticMarkup(<KeepRead idea={b} read={read} change={() => {}} clear={() => {}} className="" titleClass="" />)
    const out = tile()
    expect(out).toContain(C.keepSome)
    expect(out).toContain('type="email"')
    expect(out).toContain(C.saveNote)
    expect(out).toContain(C.clear)
    // The weekly email needs the newsletter's address, which a test build does not have; where it shows it is never ticked.
    expect(out).not.toContain('checked=""')
    expect(C.weeklyNote).toContain('Saving alone adds you to no list.')
    expect(tile(emptyRead())).not.toContain('type="email"')
    // A build with no account behind it keeps the browser-only tile.
    registerReaderAccount({ base: null })
    const off = tile()
    expect(off).toContain(C.keepSomeOff)
    expect(off).not.toContain(C.saveNote)
    registerReaderAccount({ base: 'https://licences.test' })
  })

  it('shows the depth row where a rule was read: what the rules ask for, and answers to pick only where they ask for a standing', () => {
    const shown = IDEAS.filter(depthSourced)
    expect(shown.length).toBeGreaterThan(0)
    for (const i of IDEAS) {
      const html = renderToStaticMarkup(<IdeaBriefBody idea={i} />)
      const held = edgeLines(i, setDepth(emptyRead(), i.slug, 'hold', 1))
      if (!depthSourced(i)) {
        expect(html, i.slug).not.toContain(C.depth)
        // What a reader said about depth says nothing back while the row is not shown.
        expect(held, i.slug).toEqual([])
        continue
      }
      const c = i.claims!.depth
      const asks = c.kind === 'licence' || c.kind === 'registration'
      expect(html, i.slug).toContain(C.depth)
      expect(html, i.slug).toContain(C.depthKind[c.kind!].replace(/’/g, '&#x27;'))
      // Where the rules ask for no credential of the person doing the work, the row is the fact and its sources.
      expect(html.includes(C.depthHold), i.slug).toBe(asks)
      expect(html.includes(C.depthNotYet), i.slug).toBe(asks)
      expect(held, i.slug).toEqual(asks ? [C.edge.hold] : [])
    }
    // Each form of the row is drawn on a live brief.
    expect(new Set(shown.map((i) => i.claims!.depth.kind)).size).toBe(Object.keys(C.depthKind).length)
  })

  it('says back what the reader brings, in the order they would read it', () => {
    let r = toggleField(emptyRead(), b.fields[0], b.slug)
    expect(edgeLines(b, r)).toEqual([C.edge.field])
    r = setTeam(toggleHave(toggleHave(r, 'done', b.fields), 'buyers', b.fields), 'solo')
    expect(edgeLines(b, r)).toEqual([C.edge.field, C.edge.done, C.edge.buyers, C.edge.solo])
    // Said on this brief, "did this work" and "know buyers" are not said back on a brief from another field.
    const other = IDEAS.find((i) => !i.fields.some((f) => b.fields.includes(f)))!
    expect(edgeLines(other, r)).toEqual([C.edge.solo])
    // A signer brief says the reader's signer answer back, and only on that brief.
    const signs = IDEAS.find((i) => signerAsks(i))!
    expect(edgeLines(signs, setSigner(emptyRead(), signs.slug, 'with', 1))).toEqual([C.edge.signerWith])
    expect(edgeLines(b, setSigner(emptyRead(), signs.slug, 'with', 1)).includes(C.edge.signerWith)).toBe(signs.slug === b.slug)
    // A field the brief is not written for says nothing about this brief.
    expect(edgeLines(b, toggleField(emptyRead(), 'no-such-field'))).toEqual([])
  })

  it('draws the reader’s answer pressed, their read beside ours, and the line after the third answer', () => {
    const [d1, d2, d3] = IDEA_RUBRIC.filter((r) => r.lens === 'D').map((r) => r.id)
    let r = setAnswer(setAnswer(emptyRead(), b.slug, d1, 1, 1), b.slug, d2, 1, 2)
    const two = renderToStaticMarkup(<Questions idea={b} read={r} change={() => {}} />)
    expect(two.match(/aria-pressed="true"/g)?.length).toBe(2)
    expect(two).toContain('Your read: ')
    expect(two).not.toContain('live only in this browser')
    r = setAnswer(r, b.slug, d3, 0, 3)
    const three = renderToStaticMarkup(<Questions idea={b} read={r} change={() => {}} />)
    expect(three).toContain(C.nudge(3))
    expect(renderToStaticMarkup(<Questions idea={b} read={{ ...r, nudged: true }} change={() => {}} />)).not.toContain('live only in this browser')
  })

  it('shows every claim at a glance and adds what the reader does not know to what is left', () => {
    const html = renderToStaticMarkup(<ClaimsAtAGlance idea={b} read={emptyRead()} />)
    for (const name of ['Buyers', 'Paid for', 'Price', 'Why now', 'Pain', 'Rivals', 'AI can do it', 'Licence']) expect(html).toContain(name)
    expect(html).toContain(C.left)
    // The tile leads with how much of the brief is sourced, counted from the brief's own claims.
    const sourced = Object.values(b.claims!).filter((c) => c.status === 'sourced' || c.status === 'part').length
    expect(html).toContain(`${sourced} of 8 claims rest on a source we read`)
    const line = IDEA_RUBRIC[0]
    const unsure = renderToStaticMarkup(<ClaimsAtAGlance idea={b} read={setAnswer(emptyRead(), b.slug, line.id, 0, 1)} />)
    expect(unsure).toContain('You don’t know yet.')
    expect(html).not.toContain('You don’t know yet.')
  })

  it('marks a brief’s row on the Ideas page with the reader’s count, or that it is shortlisted', () => {
    expect(renderToStaticMarkup(<YourReadChip slug={b.slug} read={emptyRead()} />)).toBe('')
    expect(renderToStaticMarkup(<YourReadChip slug={b.slug} read={setAnswer(emptyRead(), b.slug, 'D1', 5, 1)} />)).toContain(`Your read, 1 of ${IDEA_RUBRIC.length}`)
    expect(renderToStaticMarkup(<YourReadChip slug={b.slug} read={toggleShortlist(emptyRead(), b.slug, 1)} />)).toContain(C.shortlisted)
  })
})
