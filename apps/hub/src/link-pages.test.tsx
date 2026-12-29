// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'

// The real analytics hook with a measurement id, and a build where accounts are open: both come from the environment.
vi.mock('../../../packages/lab-kit/src/growth', async (real) => {
  const m = await real<typeof import('../../../packages/lab-kit/src/growth')>()
  return { ...m, useGoogleAnalytics: () => m.useGoogleAnalytics('G-TEST1234') }
})
vi.mock('./account-worker', async (real) => ({ ...(await real<typeof import('./account-worker')>()), accountWorkerUrl: () => 'https://accounts.test' }))

/**
 * The account and email pages take a sign-in token or an email proof out of the address as they mount. Google
 * Analytics reads the address when it is configured, from the shell around them, so the token has to be gone by then.
 * Loading either page behind Suspense broke that order (2026-12-25, caught before it shipped).
 */
const seenBy = async (id: 'account' | 'email', path: string) => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 400, headers: { 'content-type': 'application/json' } })))
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.resetModules()
  document.head.innerHTML = ''
  document.body.innerHTML = '<div id="root"></div>'
  window.history.replaceState(null, '', path)
  const w = window as unknown as { gtag?: unknown; dataLayer?: unknown }
  delete w.gtag
  const configured: string[] = []
  w.dataLayer = { push: (a: ArrayLike<unknown>) => void (a[0] === 'config' && configured.push(window.location.href)) }
  const { loadLinkPage, Page } = await import('./pages')
  await loadLinkPage(id)
  const root = createRoot(document.getElementById('root')!)
  await act(async () => root.render(<Page id={id} />))
  await act(async () => root.unmount())
  return configured
}

afterEach(() => vi.unstubAllGlobals())

describe('pages that read the visitor’s link', () => {
  it('take a sign-in token out of the address before analytics reads it', async () => {
    const seen = await seenBy('account', '/account/?signin=SECRET')
    expect(seen).toHaveLength(1)
    expect(seen[0]).not.toContain('SECRET')
  })

  it('take an email proof out of the address before analytics reads it', async () => {
    const seen = await seenBy('email', '/email/#t=SECRET')
    expect(seen).toHaveLength(1)
    expect(seen[0]).not.toContain('SECRET')
  })
})
