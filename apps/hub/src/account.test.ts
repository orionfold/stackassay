import { describe, expect, it } from 'vitest'
import { accountWho, requestSignIn, supportMailto } from './account-api'
import { accountSessionLive } from '@stackassay/lab-kit'
import { accountWorkerUrl, ACCOUNT_WORKERS } from './account-worker'

describe('account (ADR 0038)', () => {
  it('reads a session token as live only inside its 7 days, so the header never says Account over an ended session', () => {
    const b64url = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    const now = Date.parse('2026-12-04T00:00:00Z')
    const token = (x: unknown) => `${b64url({ k: 'session', e: 'reader@example.com', x })}.signature`
    expect(accountSessionLive(token(now + 1000), now)).toBe(true)
    expect(accountSessionLive(token(now - 1000), now)).toBe(false)
    expect(accountSessionLive(token('soon'), now)).toBe(false)
    expect(accountSessionLive('not a token', now)).toBe(false)
    expect(accountSessionLive(null, now)).toBe(false)
  })
  it('fills in the support email with the account', () => {
    const m = supportMailto('pat@acme.test')
    expect(m.startsWith('mailto:support@stackassay.com?subject=Help%20with%20my%20Stack%20Assay%20account&body=')).toBe(true)
    expect(decodeURIComponent(m.split('body=')[1])).toContain('Account: pat@acme.test')
  })
  it('calls the Worker with the session as a bearer token, and the sign-in without one', async () => {
    const calls: { url: string; auth: string | null; body: string }[] = []
    const f = (async (url: string, init: RequestInit) => {
      calls.push({ url, auth: new Headers(init.headers).get('authorization'), body: String(init.body) })
      return new Response(JSON.stringify({ ok: true, email: 'pat@acme.test' }))
    }) as unknown as typeof fetch
    await requestSignIn('https://w.test/', 'pat@acme.test', f)
    expect((await accountWho('https://w.test', 'tok', f)).body.email).toBe('pat@acme.test')
    expect(calls).toEqual([
      { url: 'https://w.test/account/sign-in', auth: null, body: '{"email":"pat@acme.test"}' },
      { url: 'https://w.test/account/licences', auth: 'Bearer tok', body: '{}' },
    ])
  })
  it('finds the account Worker without any checkout setting: sandbox in dev, live in a build, none in a test or when turned off', () => {
    expect(accountWorkerUrl({ DEV: true })).toBe(ACCOUNT_WORKERS.sandbox)
    expect(accountWorkerUrl({})).toBe(ACCOUNT_WORKERS.live)
    expect(accountWorkerUrl({ DEV: true, MODE: 'test' })).toBeNull()
    expect(accountWorkerUrl({ VITE_ACCOUNT_URL: 'off' })).toBeNull()
    expect(accountWorkerUrl({ MODE: 'test', VITE_ACCOUNT_URL: 'http://localhost:8791' })).toBe('http://localhost:8791')
  })
})
