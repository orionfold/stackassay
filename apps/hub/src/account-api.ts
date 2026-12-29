import type { PrefsView } from './EmailPrefs'

/**
 * The reader's account (ADR 0038, 0042), as calls to the account Worker (account-worker.ts). Signing in emails a
 * one-time link; the link's token is swapped for a 7-day session token, kept in this browser's localStorage. No
 * passwords, no cookies. Nothing is sold, so nothing here reads a licence, a key or billing (2026-12-28).
 */

export { ACCOUNT_SESSION_KEY as SESSION_KEY } from '@stackassay/lab-kit'

type Fetch = typeof fetch
const post = async <T>(base: string, path: string, body: unknown, session?: string, fetcher: Fetch = fetch): Promise<{ ok: boolean; status: number; body: T }> => {
  const r = await fetcher(`${base.replace(/\/$/, '')}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(session ? { authorization: `Bearer ${session}` } : {}) },
    body: JSON.stringify(body ?? {}),
  })
  return { ok: r.ok, status: r.status, body: (await r.json().catch(() => ({}))) as T }
}

export const requestSignIn = (base: string, email: string, f?: Fetch) => post<{ ok?: boolean; error?: string }>(base, '/account/sign-in', { email }, undefined, f)
export const exchangeSignIn = (base: string, token: string, f?: Fetch) => post<{ session?: string; email?: string; error?: string }>(base, '/account/session', { token }, undefined, f)
/**
 * Who is signed in. The Worker's route is still named for the licences it once listed; only the email is read.
 */
export const accountWho = (base: string, session: string, f?: Fetch) => post<{ email?: string; error?: string }>(base, '/account/licences', {}, session, f)
export const accountEmail = (base: string, session: string, change?: object, f?: Fetch) => post<PrefsView & { error?: string }>(base, '/account/email', change ?? {}, session, f)
/** The "your saved read changed" email for the signed-in reader: read with no `on`, or turn it on or off. */
export const accountNotice = (base: string, session: string, on?: boolean, f?: Fetch) => post<{ reader?: boolean; on?: boolean; error?: string }>(base, '/account/notice', on === undefined ? {} : { on }, session, f)

/** "2027-11-21…" → "21 November 2027". Pure. */
export const longDate = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

/** A mailto link to support that names the account, so the first reply can find it. Pure. */
export function supportMailto(email: string): string {
  const body = ['What happened, and what you expected:', '', '', '---', `Account: ${email}`].join('\n')
  return `mailto:support@stackassay.com?subject=${encodeURIComponent('Help with my Stack Assay account')}&body=${encodeURIComponent(body)}`
}

/* Passkeys (ADR 0044): a second way in beside the emailed link. The browser half is @simplewebauthn/browser. */
export interface AccountPasskey {
  id: string
  label: string
  createdAt: string
  usedAt: string | null
}
export const listPasskeys = (base: string, session: string, f?: Fetch) => post<{ passkeys?: AccountPasskey[]; error?: string }>(base, '/account/passkeys', {}, session, f)
export const passkeyAddOptions = (base: string, session: string, f?: Fetch) => post<{ options?: unknown; error?: string }>(base, '/account/passkey/register/options', {}, session, f)
export const passkeyAdd = (base: string, session: string, response: unknown, label: string, f?: Fetch) => post<{ passkey?: AccountPasskey; error?: string }>(base, '/account/passkey/register', { response, label }, session, f)
export const passkeyRemove = (base: string, session: string, id: string, f?: Fetch) => post<{ ok?: boolean; error?: string }>(base, '/account/passkey/remove', { id }, session, f)
export const passkeySignInOptions = (base: string, f?: Fetch) => post<{ options?: unknown; error?: string }>(base, '/account/passkey/signin/options', {}, undefined, f)
export const passkeySignIn = (base: string, response: unknown, f?: Fetch) => post<{ session?: string; email?: string; error?: string }>(base, '/account/passkey/signin', { response }, undefined, f)

/** A passkey's label from the browser that made it: "Chrome on Mac", "Safari on iPhone". Pure. */
export function passkeyLabel(ua: string): string {
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac OS X|Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'Chromebook' : /Linux/.test(ua) ? 'Linux' : ''
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' : /OPR\//.test(ua) ? 'Opera' : /Chrome\/|CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : ''
  return [browser, os].filter(Boolean).join(' on ') || 'Passkey'
}
