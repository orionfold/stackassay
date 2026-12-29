import { describe, expect, it } from 'vitest'
import { accountSessionEmail, accountSessionLive } from './account-session'
import { emptyRead, noteAsk, setAnswer, setTeam, toggleField, toggleShortlist, markSeen } from './reader'
import { anothersCopy, emptySaved, readKey, reconcile, savedPart } from './reader-account'

const b64url = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

describe('the account session, read in the browser', () => {
  it('says who is signed in and whether the 7 days have passed, from the token alone', () => {
    const now = Date.parse('2026-12-04T00:00:00Z')
    const t = `${b64url({ k: 'session', e: 'reader@acme.test', x: now + 1000 })}.sig`
    expect(accountSessionLive(t, now)).toBe(true)
    expect(accountSessionLive(t, now + 1000)).toBe(false)
    expect(accountSessionEmail(t)).toBe('reader@acme.test')
    for (const bad of [null, '', 'not a token', `${b64url({ e: 7 })}.sig`]) {
      expect(accountSessionLive(bad, now)).toBe(false)
      expect(accountSessionEmail(bad)).toBeNull()
    }
  })
})

describe('a read kept with an account (ADR 0042)', () => {
  const A = 'fix-the-invoice-run'
  const one = savedPart(toggleShortlist(setAnswer(emptyRead(), A, 'C1', 5, 10), A, 11))
  const more = savedPart(setTeam(toggleField(setAnswer({ v: 1, ...one }, A, 'D2', 0, 20), 'finance'), 'solo'))
  const none = savedPart(emptyRead())

  it('keeps only the briefs and what the reader brings, and tells two reads apart by what they say', () => {
    const r = { ...toggleField(setAnswer(emptyRead(), A, 'C1', 5, 10), 'finance', A), nudged: true }
    expect(savedPart(r)).toEqual({ ideas: r.ideas, me: r.me })
    // When an answer was given does not make a read different; what was answered does.
    expect(readKey(savedPart(setAnswer(emptyRead(), A, 'C1', 5, 10)))).toBe(readKey(savedPart(setAnswer(emptyRead(), A, 'C1', 5, 99))))
    expect(readKey(one)).not.toBe(readKey(more))
    // Opening a changed brief is a change the account keeps too.
    expect(readKey(savedPart(markSeen(setAnswer(emptyRead(), A, 'C1', 5, 10), A, 1)))).not.toBe(readKey(savedPart(setAnswer(emptyRead(), A, 'C1', 5, 10))))
    // What the reader asked the lab for stays in the browser: it is no part of the saved read.
    const asked = noteAsk(setAnswer(emptyRead(), A, 'C1', 5, 10), 'part-schedule', 12)
    expect(savedPart(asked)).not.toHaveProperty('asks')
    expect(readKey(savedPart(asked))).toBe(readKey(savedPart(setAnswer(emptyRead(), A, 'C1', 5, 10))))
    expect(emptySaved(savedPart(noteAsk(emptyRead(), 'part-schedule', 12)))).toBe(true)
    expect(emptySaved(none)).toBe(true)
    expect(emptySaved(one)).toBe(false)
  })

  it('sends nothing for a signed-in address that never saved a read', () => {
    expect(reconcile(one, null, { reader: false, read: null, rev: null })).toEqual({ do: 'none' })
  })

  it('leaves two copies that say the same thing alone', () => {
    expect(reconcile(one, null, { reader: true, read: one, rev: 3 })).toEqual({ do: 'same' })
  })

  it('takes the account’s copy in a browser that is new or behind, and says so when it held something else', () => {
    expect(reconcile(none, null, { reader: true, read: one, rev: 3 })).toEqual({ do: 'pull', replaced: false })
    expect(reconcile(more, null, { reader: true, read: one, rev: 3 })).toEqual({ do: 'pull', replaced: true })
    expect(reconcile(more, 2, { reader: true, read: one, rev: 3 })).toEqual({ do: 'pull', replaced: true })
    // A browser that holds nothing never empties an account, even on the latest write.
    expect(reconcile(none, 3, { reader: true, read: one, rev: 3 })).toEqual({ do: 'pull', replaced: false })
  })

  it('sends the browser’s copy when it is what was just saved, worked from the latest copy, or the account is empty', () => {
    expect(reconcile(more, null, { reader: true, read: one, rev: 1, held: 'taken' })).toEqual({ do: 'push' })
    expect(reconcile(more, 3, { reader: true, read: one, rev: 3 })).toEqual({ do: 'push' })
    expect(reconcile(one, null, { reader: true, read: none, rev: 4 })).toEqual({ do: 'push' })
    // Save from a browser the account had moved past: the account kept its own, and the browser takes it.
    expect(reconcile(more, null, { reader: true, read: one, rev: 5, held: 'kept' })).toEqual({ do: 'pull', replaced: true })
  })
})

describe('a copy another address keeps', () => {
  it('is told apart by the address it was synced for, so a different address signing in never inherits it', () => {
    expect(anothersCopy('a@acme.test', 'b@acme.test')).toBe(true)
    expect(anothersCopy('a@acme.test', 'a@acme.test')).toBe(false)
    // A read never synced with an account belongs to the browser, and meets whoever signs in by the usual rules.
    expect(anothersCopy(null, 'b@acme.test')).toBe(false)
    expect(anothersCopy('a@acme.test', null)).toBe(false)
  })
})
