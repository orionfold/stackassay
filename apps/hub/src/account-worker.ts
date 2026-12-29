/**
 * The Worker behind the reader's account (ADR 0038, 0042): sign-in by emailed link or passkey, the saved read, asks
 * and email choices. Nothing is sold through it (2026-12-28, when Stack Assay became free and open source).
 *   VITE_ACCOUNT_URL   optional: another origin for the Worker, or `off` for a build with no accounts
 * Without it a dev server uses the sandbox Worker, a build the live one, and a test run none, so no test calls out.
 */
export type AccountEnv = { DEV?: boolean; MODE?: string; VITE_ACCOUNT_URL?: string }
const env = (import.meta as ImportMeta & { env?: AccountEnv }).env ?? {}

export const ACCOUNT_WORKERS = {
  sandbox: 'https://licences-sandbox.stackassay.com',
  live: 'https://licences.stackassay.com',
}

/** The account Worker's origin for this build, or null where it has none. Pure. */
export function accountWorkerUrl(e: AccountEnv = env): string | null {
  const asked = e.VITE_ACCOUNT_URL?.trim()
  if (asked === 'off') return null
  if (asked) return asked
  if (e.MODE === 'test') return null
  return e.DEV ? ACCOUNT_WORKERS.sandbox : ACCOUNT_WORKERS.live
}
