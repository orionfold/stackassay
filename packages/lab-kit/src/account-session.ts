import { siteUrl } from './site'

/**
 * The account's session in this browser (ADR 0038, 0042): a 7-day token from the fulfilment Worker, kept in
 * localStorage under one key. A buyer's licences and a reader's saved read sit behind the same session.
 */
export const ACCOUNT_URL = siteUrl('http://localhost:5170/account/')
export const ACCOUNT_SESSION_KEY = 'stackassay:account'
export const ACCOUNT_EVENT = 'stackassay:account'

/** Save or clear the account session, and tell this page's header. */
export function setAccountSession(session: string | null) {
  if (session) localStorage.setItem(ACCOUNT_SESSION_KEY, session)
  else localStorage.removeItem(ACCOUNT_SESSION_KEY)
  window.dispatchEvent(new Event(ACCOUNT_EVENT))
}

/** What a session token says about itself. The Worker checks the signature; this only reads. Pure. */
function tokenBody(token: string | null | undefined): { e?: unknown; x?: unknown } | null {
  if (!token) return null
  try {
    const d = JSON.parse(atob(token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))) as unknown
    return d && typeof d === 'object' ? (d as { e?: unknown; x?: unknown }) : null
  } catch {
    return null
  }
}

/**
 * Whether a stored session token is still inside its 7 days. The token's first part is base64url JSON whose `x` is the
 * expiry in milliseconds; the Worker checks the signature, this only reads the date so the header does not say
 * "Account" over a session the account page will turn away. A token that cannot be read counts as ended. Pure.
 */
export function accountSessionLive(token: string | null | undefined, nowMs: number): boolean {
  const x = tokenBody(token)?.x
  return typeof x === 'number' && x > nowMs
}

/** The address a session token was issued for, to say who is signed in. Pure. */
export function accountSessionEmail(token: string | null | undefined): string | null {
  const e = tokenBody(token)?.e
  return typeof e === 'string' && e ? e : null
}

/** This browser's session token while it is live, else null. */
export function liveAccountSession(nowMs = Date.now()): string | null {
  try {
    const t = localStorage.getItem(ACCOUNT_SESSION_KEY)
    return accountSessionLive(t, nowMs) ? t : null
  } catch {
    return null
  }
}
