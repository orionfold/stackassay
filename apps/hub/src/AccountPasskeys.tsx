import { useEffect, useState } from 'react'
import { browserSupportsWebAuthn, startAuthentication, startRegistration, type PublicKeyCredentialCreationOptionsJSON, type PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser'
import { track } from '@stackassay/lab-kit'
import { listPasskeys, longDate, passkeyAdd, passkeyAddOptions, passkeyLabel, passkeyRemove, passkeySignIn, passkeySignInOptions, type AccountPasskey } from './account-api'
import { link, primary, secondary } from './ui'

/**
 * Passkeys (ADR 0044; the founder, 2026-12-08): a second way into the account beside the emailed link, which stays
 * the default and the way back in. Added here while signed in; used on the Sign in form. We hold a public key, the
 * label the browser gave and two dates, never a fingerprint, a face or a private key.
 */
export const PASSKEY_COPY = {
  title: 'Passkeys',
  lede: 'A passkey signs you back in with your fingerprint, face or device PIN, with no email. It is kept by your browser or password manager, and one in iCloud Keychain, Google Password Manager or 1Password works on your other devices too. The emailed link still works.',
  none: 'No passkey yet.',
  add: 'Add a passkey',
  adding: 'Waiting for your browser…',
  added: (day: string) => `Added ${day}`,
  used: (day: string) => `last used ${day}`,
  remove: 'Remove',
  removeNote: 'Removing a passkey stops new sign-ins with it. Remove it from your browser or password manager too.',
  unsupported: 'This browser does not support passkeys. The emailed link signs you in.',
  cancelled: 'No passkey was added.',
  failed: 'That did not go through. Try again.',
  signIn: 'Sign in with a passkey',
  signingIn: 'Waiting for your passkey…',
  signInFailed: 'That passkey did not sign you in. Try again, or use the emailed link.',
  withPasskey: 'With a passkey',
  withPasskeyLine: 'Your fingerprint, face or device PIN, if you added a passkey to your account. No email.',
  withLink: 'With an emailed link',
}
const C = PASSKEY_COPY


/** A browser that closed its own prompt (the person cancelled) says NotAllowedError; that is not an error to show. */
const cancelled = (e: unknown) => e instanceof Error && (e.name === 'NotAllowedError' || e.name === 'AbortError')

export function Passkeys({ base, session }: { base: string; session: string }) {
  const [keys, setKeys] = useState<AccountPasskey[] | null>(null)
  const [state, setState] = useState<'idle' | 'adding' | 'cancelled' | 'error'>('idle')
  const supported = typeof window !== 'undefined' && browserSupportsWebAuthn()
  useEffect(() => {
    void listPasskeys(base, session).then((r) => setKeys(r.body.passkeys ?? []))
  }, [base, session])

  const add = async () => {
    setState('adding')
    try {
      const o = await passkeyAddOptions(base, session)
      if (!o.ok || !o.body.options) return setState('error')
      const response = await startRegistration({ optionsJSON: o.body.options as PublicKeyCredentialCreationOptionsJSON })
      const r = await passkeyAdd(base, session, response, passkeyLabel(navigator.userAgent))
      if (!r.ok || !r.body.passkey) return setState('error')
      setKeys((k) => [...(k ?? []), r.body.passkey!])
      setState('idle')
      track('select_content', { content_type: 'passkey_added', from: 'account' })
    } catch (e) {
      setState(cancelled(e) ? 'cancelled' : 'error')
    }
  }

  return (
    <section aria-labelledby="passkeys-title">
      <h2 id="passkeys-title" className="font-display text-[1.75rem] font-medium text-ink">
        {C.title}
      </h2>
      <p className="mt-3 max-w-3xl text-[16px] text-ink-2">{C.lede}</p>
      {keys && keys.length > 0 ? (
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {keys.map((k) => (
            <li key={k.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3 text-[16px]">
              <span>
                <span className="font-medium text-ink">{k.label}</span>
                <span className="block text-[14.5px] text-ink-3">
                  {C.added(longDate(k.createdAt))}
                  {k.usedAt ? `, ${C.used(longDate(k.usedAt))}` : ''}
                </span>
              </span>
              <button
                type="button"
                className={`${link} text-[15px]`}
                onClick={() =>
                  void passkeyRemove(base, session, k.id).then((r) => {
                    if (r.ok) setKeys((all) => (all ?? []).filter((x) => x.id !== k.id))
                  })
                }
              >
                {C.remove}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        keys && <p className="mt-3 text-[16px] text-ink-2">{C.none}</p>
      )}
      {keys && keys.length > 0 && <p className="mt-3 max-w-3xl text-[14.5px] text-ink-3">{C.removeNote}</p>}
      <div className="mt-4">
        {supported ? (
          <button type="button" className={secondary} disabled={state === 'adding'} onClick={() => void add()}>
            {state === 'adding' ? C.adding : C.add}
          </button>
        ) : (
          <p className="text-[16px] text-ink-2">{C.unsupported}</p>
        )}
        {state === 'cancelled' && <p className="mt-2 text-[15px] text-ink-2">{C.cancelled}</p>}
        {state === 'error' && (
          <p className="mt-2 text-[15px] text-warn" role="alert">
            {C.failed}
          </p>
        )}
      </div>
    </section>
  )
}

/** On the Sign in form, beside the emailed link (the founder, 2026-12-08): sign in with a passkey the browser holds. */
export function PasskeySignIn({ base, onSession }: { base: string; onSession: (session: string) => void }) {
  const [state, setState] = useState<'idle' | 'waiting' | 'error'>('idle')
  const go = async () => {
    setState('waiting')
    try {
      const o = await passkeySignInOptions(base)
      if (!o.ok || !o.body.options) return setState('error')
      const response = await startAuthentication({ optionsJSON: o.body.options as PublicKeyCredentialRequestOptionsJSON })
      const r = await passkeySignIn(base, response)
      if (!r.ok || !r.body.session) return setState('error')
      track('login', { method: 'passkey' })
      onSession(r.body.session)
    } catch (e) {
      setState(cancelled(e) ? 'idle' : 'error')
    }
  }
  return (
    <div className="space-y-3">
      <h3 className="text-[16px] font-semibold text-ink">{C.withPasskey}</h3>
      <p className="text-[16px] text-ink-2">{C.withPasskeyLine}</p>
      <button type="button" className={primary} disabled={state === 'waiting'} onClick={() => void go()}>
        {state === 'waiting' ? C.signingIn : C.signIn}
      </button>
      {state === 'error' && (
        <p className="text-[15px] text-warn" role="alert">
          {C.signInFailed}
        </p>
      )}
    </div>
  )
}

/** Whether this browser can use passkeys at all; the Sign in form shows the passkey side only where it can. */
export const passkeysSupported = (): boolean => typeof window !== 'undefined' && browserSupportsWebAuthn()
