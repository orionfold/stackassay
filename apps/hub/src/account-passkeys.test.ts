import { describe, expect, it } from 'vitest'
import { passkeyLabel } from './account-api'
import { PASSKEY_COPY } from './AccountPasskeys'

describe('passkeys on the account (ADR 0044)', () => {
  it('labels a passkey by the browser and device that made it', () => {
    expect(passkeyLabel('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36')).toBe('Chrome on Mac')
    expect(passkeyLabel('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1')).toBe('Safari on iPhone')
    expect(passkeyLabel('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0')).toBe('Edge on Windows')
    expect(passkeyLabel('Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36')).toBe('Chrome on Android')
    expect(passkeyLabel('Mozilla/5.0 (Macintosh; Intel Mac OS X 14.7; rv:133.0) Gecko/20100101 Firefox/133.0')).toBe('Firefox on Mac')
    expect(passkeyLabel('')).toBe('Passkey')
  })

  it('never promises the link goes away, and names no dash', () => {
    expect(PASSKEY_COPY.lede).toContain('The emailed link still works.')
    for (const v of Object.values(PASSKEY_COPY)) if (typeof v === 'string') expect(v).not.toMatch(/[—–]| - /)
  })
})
