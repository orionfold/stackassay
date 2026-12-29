import { describe, expect, it } from 'vitest'
import { signRequest } from './webbotauth'

describe('Web Bot Auth (web-bot-auth library)', () => {
  it('signs a request with Signature-Input/Signature and verifies it', async () => {
    const r = await signRequest('https://shop.example/checkout')
    expect(r.headers['Signature-Input']).toMatch(/^sig1=\("@authority" "signature-agent";key="sig1"\);/)
    expect(r.headers['Signature-Input']).toMatch(/tag="web-bot-auth"/)
    expect(r.headers.Signature).toMatch(/^sig1=:[A-Za-z0-9+/=]+:$/)
    expect(r.verifyError).toBeUndefined()
    expect(r.verified).toBe(true)
  })
})
