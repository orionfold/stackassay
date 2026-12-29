import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Delete my read, on a page that follows the account (ADR 0042): clearing the read tells the page it changed, and a
 * page still in step with the account would send the empty read up a moment later, making the account again.
 */
describe('Delete my read, on a page that follows the account', () => {
  const b64url = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  const sent: { path: string; body: { read?: unknown } }[] = []
  let held: { read: unknown; rev: number } | null = null

  beforeEach(() => {
    vi.useFakeTimers()
    vi.resetModules()
    sent.length = 0
    held = null
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) })
    vi.stubGlobal('window', new EventTarget())
    vi.stubGlobal('fetch', async (url: string, init: { body: string }) => {
      const path = new URL(url).pathname
      const body = JSON.parse(init.body) as { read?: unknown }
      sent.push({ path, body })
      if (path === '/account/read/delete') held = null
      else if (body.read !== undefined) held = { read: body.read, rev: (held?.rev ?? 0) + 1 }
      return new Response(JSON.stringify({ email: 'reader@acme.test', reader: Boolean(held), read: held?.read ?? null, rev: held?.rev ?? null }), { status: 200 })
    })
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('sends nothing after the delete, so no account is made again', async () => {
    const { setAccountSession } = await import('./account-session')
    const { emptyRead, setAnswer, storeRead, loadRead } = await import('./reader')
    const { deleteSavedRead, keepReadNow, registerReaderAccount, startReaderSync } = await import('./reader-account')
    registerReaderAccount({ base: 'https://w.test' })
    storeRead(setAnswer(emptyRead(), 'fix-the-invoice-run', 'C1', 5, 10))
    setAccountSession(`${b64url({ k: 'session', e: 'reader@acme.test', x: Date.now() + 60_000 })}.sig`)
    startReaderSync()
    await vi.runAllTimersAsync()
    expect(await keepReadNow()).toBe(true)
    expect(held).not.toBeNull()

    expect(await deleteSavedRead()).toBe(true)
    const after = sent.length
    await vi.advanceTimersByTimeAsync(5000)
    expect(sent.slice(after)).toEqual([])
    expect(held).toBeNull()
    expect(Object.keys(loadRead().ideas)).toEqual([])
  })
})
