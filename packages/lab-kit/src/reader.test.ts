import { describe, expect, it } from 'vitest'
import { cleanWho, dropFact, setWho, isRef, markStory, mergeStories, storyFinished, readStories, ANSWER_VALUES, dismissNudge, emptyRead, markSeen, noteAsk, MAX_KEPT_WORDS, readCalls, readKept, setCall, toggleKept, parseRead, readAsks, readCounts, readIdeas, readLabel, setAnswer, setDepth, setTeam, toggleField, toggleHave, toggleShortlist, hasHave, haveFields, setSigner } from './reader'
import { emptySaved, readKey, savedPart } from './reader-account'
import { READER_READ_COPY } from './reader-read'

const A = 'idea-a'
const B = 'idea-b'

describe('a reader’s own read, kept in the browser', () => {
  it('starts empty and says nothing in the header', () => {
    expect(readCounts(emptyRead())).toEqual({ answers: 0, answered: 0, facts: 0, shortlist: 0, kept: 0, calls: 0 })
    expect(readLabel(readCounts(emptyRead()))).toBeNull()
  })

  it('holds an answer per line, and the same answer given again takes it back', () => {
    let r = setAnswer(emptyRead(), A, 'D1', 4, 1)
    r = setAnswer(r, A, 'D2', 0, 2)
    expect(r.ideas[A].answers).toEqual({ D1: 4, D2: 0 })
    expect(r.last).toBe(A)
    r = setAnswer(r, A, 'D1', 5, 3)
    expect(r.ideas[A].answers.D1).toBe(5)
    r = setAnswer(r, A, 'D1', 5, 4)
    expect(r.ideas[A].answers).toEqual({ D2: 0 })
    // A brief left with nothing on it is dropped, so the header never counts an empty idea.
    r = setAnswer(r, A, 'D2', 0, 5)
    expect(r.ideas).toEqual({})
  })

  it('counts what the reader did, and "I don’t know" is an answer', () => {
    let r = setAnswer(emptyRead(), A, 'D1', 4, 1)
    r = setAnswer(r, A, 'D3', 0, 2)
    r = setAnswer(r, B, 'V1', 1, 3)
    r = toggleField(r, 'tax', B)
    r = setTeam(r, 'solo', B)
    r = toggleHave(r, 'done', ['tax'], B)
    r = toggleHave(r, 'buyers', ['tax'], B)
    r = setDepth(r, B, 'hold', 4)
    r = toggleShortlist(r, B, 5)
    expect(readCounts(r)).toEqual({ answers: 3, answered: 2, facts: 5, shortlist: 1, kept: 0, calls: 0 })
    expect(readLabel(readCounts(r))).toBe('3 answers on 2 ideas')
    expect(readIdeas(r).map((i) => i.slug)).toEqual([B, A])
  })

  it('words the header from what there is: answers, then facts, then the shortlist', () => {
    expect(readLabel({ answers: 1, answered: 1, facts: 2, shortlist: 1, kept: 0, calls: 0 })).toBe('1 answer on 1 idea')
    expect(readLabel({ answers: 0, answered: 0, facts: 1, shortlist: 1, kept: 0, calls: 0 })).toBe('1 fact about you')
    expect(readLabel({ answers: 0, answered: 0, facts: 2, shortlist: 0, kept: 0, calls: 0 })).toBe('2 facts about you')
    expect(readLabel({ answers: 0, answered: 0, facts: 0, shortlist: 2, kept: 0, calls: 0 })).toBe('2 ideas on your shortlist')
  })

  it('takes a fact back when it is pressed again', () => {
    let r = toggleField(emptyRead(), 'tax')
    r = toggleField(r, 'tax')
    r = setTeam(setTeam(r, 'team'), 'team')
    r = toggleHave(toggleHave(r, 'done', ['tax']), 'done', ['tax'])
    r = setSigner(setSigner(r, A, 'with', 3), A, 'with', 4)
    r = toggleShortlist(toggleShortlist(r, A, 1), A, 2)
    r = setDepth(setDepth(r, A, 'notyet', 3), A, 'notyet', 4)
    expect(readCounts(r)).toEqual({ answers: 0, answered: 0, facts: 0, shortlist: 0, kept: 0, calls: 0 })
    expect(r.ideas).toEqual({})
    expect(setTeam(setTeam(emptyRead(), 'team'), 'solo').me.team).toBe('solo')
  })

  it('reads back what it wrote, and reads anything else as empty', () => {
    let r = setAnswer(emptyRead(), A, 'F4', 3, 7)
    r = dismissNudge(toggleShortlist(toggleField(r, 'tax', A), A, 8))
    expect(parseRead(JSON.stringify(r))).toEqual(r)
    for (const raw of [null, '', 'not json', '[]', '{"v":2,"ideas":{}}', '42']) expect(parseRead(raw)).toEqual(emptyRead())
    // A hand edit keeps what is well formed and drops the rest.
    const odd = parseRead(JSON.stringify({ v: 1, ideas: { [A]: { answers: { D1: 4, D2: 2, nope: 5, V1: 'x' }, at: 'now' }, 'Bad Slug': { answers: { D1: 5 } }, [B]: { answers: {} } }, me: { fields: ['tax', 'tax', 7], team: 'crowd', done: 'yes' }, last: 'Bad Slug' }))
    expect(odd).toEqual({ v: 1, ideas: { [A]: { answers: { D1: 4 }, at: 0 } }, me: { fields: ['tax'] } })
    expect([...ANSWER_VALUES]).toEqual([5, 4, 3, 1, 0])
  })

  it('notes how much of a brief’s record of changes its reader has seen, and nothing else moves', () => {
    const r = setAnswer(emptyRead(), A, 'D1', 4, 7)
    const seen = markSeen(r, A, 2)
    expect(seen.ideas[A]).toEqual({ answers: { D1: 4 }, at: 7, seen: 2 })
    expect(seen.last).toBe(r.last)
    // It never goes back, never notes a brief the reader holds no read on, and an answer after it keeps it.
    expect(markSeen(seen, A, 1)).toBe(seen)
    expect(markSeen(seen, A, 2)).toBe(seen)
    expect(markSeen(r, A, 0)).toBe(r)
    expect(markSeen(r, B, 3)).toBe(r)
    expect(setAnswer(seen, A, 'D2', 5, 9).ideas[A].seen).toBe(2)
    expect(parseRead(JSON.stringify(seen))).toEqual(seen)
    expect(parseRead(JSON.stringify({ v: 1, ideas: { [A]: { answers: { D1: 4 }, at: 7, seen: -1 }, [B]: { answers: { D1: 4 }, at: 7, seen: 1.5 } } })).ideas).toEqual({ [A]: { answers: { D1: 4 }, at: 7 }, [B]: { answers: { D1: 4 }, at: 7 } })
  })

  // Until an account keeps the read, nothing in the header may say it is saved (founder, 2026-12-04): only the
  // lines shown once that is true do.
  it('says the read is saved only in the lines shown once an account keeps it', () => {
    for (const [key, line] of Object.entries(READER_READ_COPY)) if (!key.endsWith('Kept') && typeof line === 'string') expect(line, key).not.toMatch(/\bsaved\b/i)
    expect(READER_READ_COPY.cardTitleKept).toMatch(/\bsaved\b/i)
    expect(READER_READ_COPY.line).toContain('this browser')
    expect(READER_READ_COPY.cardTitle).toBe('Nothing has been sent to us')
  })

  it('keeps "did this work" and "know buyers" by field, so a brief from another field never says them', () => {
    let r = toggleHave(emptyRead(), 'done', ['tax', 'legal-paralegal'], A)
    expect(hasHave(r, 'done', ['tax'])).toBe(true)
    expect(hasHave(r, 'done', ['legal-paralegal', 'design-ux'])).toBe(true)
    expect(hasHave(r, 'done', ['design-ux'])).toBe(false)
    expect(hasHave(r, 'buyers', ['tax'])).toBe(false)
    // Taken back on a brief, it goes for that brief's fields and stays for the rest.
    r = toggleHave(r, 'done', ['tax'], B)
    expect(r.me.done).toEqual(['legal-paralegal'])
    expect(toggleHave(r, 'done', ['legal-paralegal']).me.done).toBeUndefined()
    // On a brief with two fields, it holds for the one the reader called their own.
    expect(toggleHave(toggleField(emptyRead(), 'tax'), 'buyers', ['tax', 'legal-paralegal']).me.buyers).toEqual(['tax'])
  })

  it('reads a copy kept before the facts were by field as said for the reader’s own fields', () => {
    expect(haveFields(true, ['tax'])).toEqual(['tax'])
    expect(haveFields(true, [])).toEqual([])
    expect(haveFields(['tax', 'tax', 'Not A Slug', 7], [])).toEqual(['tax'])
    expect(parseRead(JSON.stringify({ v: 1, ideas: {}, me: { fields: ['tax'], done: true, buyers: ['hr-recruiting'] } })).me).toEqual({ fields: ['tax'], done: ['tax'], buyers: ['hr-recruiting'] })
    expect(parseRead(JSON.stringify({ v: 1, ideas: {}, me: { fields: [], done: true } })).me).toEqual({ fields: [] })
  })

  it('keeps a signer answer on its own brief, and counts it as a fact', () => {
    let r = setSigner(emptyRead(), A, 'am', 1)
    expect(r.ideas[A].signer).toBe('am')
    expect(readCounts(r).facts).toBe(1)
    expect(parseRead(JSON.stringify(r)).ideas[A].signer).toBe('am')
    expect(parseRead(JSON.stringify({ v: 1, ideas: { [A]: { answers: {}, signer: 'yes', at: 1 } }, me: { fields: [] } })).ideas).toEqual({})
    r = setSigner(r, A, 'neither', 2)
    expect(r.ideas[A].signer).toBe('neither')
  })

  it('keeps what the reader asked the lab for, the first time they asked, and counts none of it as an answer or a fact', () => {
    let r = noteAsk(noteAsk(emptyRead(), 'part-schedule', 20), 'decide-language', 10)
    r = noteAsk(r, 'part-schedule', 99)
    expect(readAsks(r)).toEqual([{ key: 'decide-language', at: 10 }, { key: 'part-schedule', at: 20 }])
    expect(noteAsk(r, 'Not A Key', 1)).toBe(r)
    expect(readCounts(r)).toEqual({ answers: 0, answered: 0, facts: 0, shortlist: 0, kept: 0, calls: 0 })
    expect(readLabel(readCounts(r))).toBeNull()
    expect(parseRead(JSON.stringify(r)).asks).toEqual({ 'part-schedule': 20, 'decide-language': 10 })
    expect(parseRead(JSON.stringify({ v: 1, ideas: {}, me: { fields: [] }, asks: { 'Bad Key': 1, 'part-x': 'soon', 'part-y': -1 } })).asks).toBeUndefined()
    expect(readAsks(emptyRead())).toEqual([])
  })

  it('keeps a thing by its reference with its words as they stood, and lets it go when pressed again', () => {
    const ref = 'claim:tax-agents/arithmetic'
    let r = toggleKept(emptyRead(), ref, '  A tax engine has to do the arithmetic.  ', 5)
    expect(r.kept).toEqual({ [ref]: { at: 5, words: 'A tax engine has to do the arithmetic.' } })
    r = toggleKept(r, 'stack:model-migration', undefined, 9)
    expect(readKept(r).map((k) => k.ref)).toEqual(['stack:model-migration', ref])
    expect(readCounts(r).kept).toBe(2)
    expect(readLabel(readCounts(r))).toBe('2 things kept')
    expect(parseRead(JSON.stringify(r)).kept).toEqual(r.kept)
    expect(toggleKept(r, 'Not a ref', 'x')).toBe(r)
    expect(toggleKept(r, 'page:home', 'x')).toBe(r)
    r = toggleKept(toggleKept(r, ref), 'stack:model-migration')
    expect(r.kept).toBeUndefined()
    expect(toggleKept(emptyRead(), ref, 'w'.repeat(MAX_KEPT_WORDS + 50), 1).kept![ref].words).toHaveLength(MAX_KEPT_WORDS)
    expect(parseRead(JSON.stringify({ v: 1, ideas: {}, me: { fields: [] }, kept: { 'claim:a/b': { at: -1 }, 'bad ref': { at: 1 }, 'row:planning': { at: 3, words: 7 } } })).kept).toEqual({ 'row:planning': { at: 3 } })
  })

  it('keeps the reader\'s call on a claim, changes it, and takes it back when made again', () => {
    const ref = 'claim:tax-agents/arithmetic'
    let r = setCall(emptyRead(), ref, 'test', 5)
    expect(r.calls).toEqual({ [ref]: { call: 'test', at: 5 } })
    r = setCall(r, ref, 'watch', 6)
    expect(readCalls(r)).toEqual([{ ref, call: 'watch', at: 6 }])
    expect(readLabel(readCounts(r))).toBe('1 call of your own')
    expect(parseRead(JSON.stringify(r)).calls).toEqual(r.calls)
    expect(setCall(r, 'stack:model-migration', 'test')).toBe(r)
    expect(setCall(r, ref, 'watch', 7).calls).toBeUndefined()
    expect(parseRead(JSON.stringify({ v: 1, ideas: {}, me: { fields: [] }, calls: { [ref]: { call: 'buy', at: 1 }, 'row:planning': { call: 'test', at: 1 } } })).calls).toBeUndefined()
  })
})

describe('where a reader stopped in a story (train B2)', () => {
  it('notes the part in view and the parts read through, and writes nothing when neither moved', () => {
    let r = markStory(emptyRead(), 'model-migration-to-stack', 'part-1-the-trend', undefined, 5)
    expect(r.stories).toEqual({ 'model-migration-to-stack': { at: 5, part: 'part-1-the-trend', done: [] } })
    const same = markStory(r, 'model-migration-to-stack', 'part-1-the-trend', undefined, 9)
    expect(same).toBe(r)
    r = markStory(r, 'model-migration-to-stack', 'part-2', 'part-1-the-trend', 10)
    expect(r.stories!['model-migration-to-stack']).toEqual({ at: 10, part: 'part-2', done: ['part-1-the-trend'] })
    expect(markStory(r, 'model-migration-to-stack', 'part-2', 'part-1-the-trend', 11)).toBe(r)
    expect(markStory(r, 'Bad Slug', 'part-2')).toBe(r)
    expect(markStory(r, 'a-story', 'not a part')).toBe(r)
    expect(readStories(markStory(r, 'another-story', 'part-3', undefined, 20)).map((s) => s.slug)).toEqual(['another-story', 'model-migration-to-stack'])
  })

  it('survives the browser’s storage and, since 2026-12-08, is part of the saved read', () => {
    const r = markStory(emptyRead(), 'a-story', 'part-2', 'part-1', 7)
    expect(parseRead(JSON.stringify(r)).stories).toEqual(r.stories)
    expect(parseRead(JSON.stringify({ ...r, stories: { 'a-story': { at: 1, part: '<b>', done: [] }, ok: { at: 2, part: 'p', done: ['x', 'x', 3] } } })).stories).toEqual({ ok: { at: 2, part: 'p', done: ['x'] } })
    expect(savedPart(r).stories).toEqual(r.stories)
    expect(readCounts(r)).toEqual(readCounts(emptyRead()))
  })

  it('knows how many parts a story has, says when it is read to the end, and merges two browsers by the newer place', () => {
    let r = markStory(emptyRead(), 'a-story', 'p2', 'p1', 5, 3)
    expect(r.stories?.['a-story']).toEqual({ at: 5, part: 'p2', done: ['p1'], of: 3 })
    expect(storyFinished(r.stories!['a-story'])).toBe(false)
    r = markStory(markStory(r, 'a-story', 'p3', 'p2', 6), 'a-story', 'p3', 'p3', 7)
    expect(storyFinished(r.stories!['a-story'])).toBe(true)
    expect(storyFinished({ at: 1, part: 'p', done: ['p'] })).toBe(false)
    const phone = { 'a-story': { at: 9, part: 'p1', done: ['p4'] }, other: { at: 2, part: 'x', done: [] } }
    expect(mergeStories(r.stories, phone)).toEqual({ 'a-story': { at: 9, part: 'p1', done: ['p1', 'p2', 'p3', 'p4'], of: 3 }, other: { at: 2, part: 'x', done: [] } })
    expect(mergeStories(undefined, undefined)).toBeUndefined()
  })

  it('takes a passage as a kept thing', () => {
    expect(isRef('passage:model-migration-to-stack/part-1-the-trend-a1b2c3')).toBe(true)
    expect(toggleKept(emptyRead(), 'passage:a-story/part-1-0k3x9z', 'Some words.', 3).kept).toEqual({ 'passage:a-story/part-1-0k3x9z': { at: 3, words: 'Some words.' } })
  })
})

describe('what a reader builds with, and where each fact was said (train C)', () => {
  it('notes the page a fact was said on, and forgets it with the fact', async () => {
    const { dropFact, setBuilds, saidKeys } = await import('./reader')
    let r = toggleField(emptyRead(), 'legal-paralegal', 'brief-a')
    r = setTeam(r, 'solo', 'brief-b')
    r = setBuilds(r, 'with', 'stack:model-migration')
    expect(r.me.builds).toBe('with')
    expect(r.me.from).toEqual({ 'field:legal-paralegal': 'idea:brief-a', team: 'idea:brief-b', builds: 'stack:model-migration' })
    expect(saidKeys(r.me)).toEqual(['field:legal-paralegal', 'team', 'builds'])
    expect(readCounts(r).facts).toBe(3)
    // Said again on another page: the latest page is where it was said.
    r = setBuilds(r, 'self', 'idea:brief-c')
    expect(r.me.from?.builds).toBe('idea:brief-c')
    // The same answer again takes it back, and where it was said goes with it.
    r = setBuilds(r, 'self')
    expect(r.me.builds).toBeUndefined()
    expect(r.me.from?.builds).toBeUndefined()
    r = dropFact(r, 'field:legal-paralegal')
    expect(r.me.fields).toEqual([])
    expect(r.me.from).toEqual({ team: 'idea:brief-b' })
    r = dropFact(r, 'team')
    expect(r.me).toEqual({ fields: [] })
  })

  it('reads back only our keys and pages, and only for facts held', () => {
    const r = parseRead(JSON.stringify({ v: 1, ideas: {}, me: { fields: ['legal-paralegal'], builds: 'notyet', from: { 'field:legal-paralegal': 'idea:a', builds: 'stack:x', team: 'idea:b', 'field:other': 'idea:c', done: 'https://elsewhere' } } }))
    expect(r.me).toEqual({ fields: ['legal-paralegal'], builds: 'notyet', from: { 'field:legal-paralegal': 'idea:a', builds: 'stack:x' } })
    expect(parseRead(JSON.stringify({ v: 1, ideas: {}, me: { fields: [], builds: 'sometimes' } })).me.builds).toBeUndefined()
  })
})

describe('name and company (2026-12-08)', () => {
  it('are kept once given, trimmed to one line, and taken back when cleared or removed', () => {
    let r = setWho(emptyRead(), { name: '  Ada   Lovelace \n', company: 'Analytical Engines' })
    expect(r.me).toMatchObject({ name: 'Ada Lovelace', company: 'Analytical Engines' })
    r = setWho(r, { company: '' })
    expect(r.me.company).toBeUndefined()
    expect(r.me.name).toBe('Ada Lovelace')
    expect(dropFact(r, 'name').me.name).toBeUndefined()
    expect(cleanWho('x'.repeat(300), 100)).toHaveLength(100)
  })
  it('survive a parse and are part of the saved read', () => {
    const r = parseRead(JSON.stringify({ v: 1, ideas: {}, me: { fields: [], name: ' Ada ', company: 7 } }))
    expect(r.me.name).toBe('Ada')
    expect(r.me.company).toBeUndefined()
    const saved = savedPart(r)
    expect(saved.me.name).toBe('Ada')
    expect(emptySaved(saved)).toBe(false)
    expect(readKey(saved)).not.toBe(readKey(savedPart(emptyRead())))
  })
})
