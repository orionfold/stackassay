/**
 * Experiment 5: what a Web Bot Auth signed request looks like, produced by Cloudflare's `web-bot-auth`
 * library (HTTP Message Signatures, RFC 9421) and verified with the same library.
 *
 * The key is the PUBLIC testing-only Ed25519 pair from RFC 9421 Appendix B.1.4, as used in the
 * library's README. It is not a secret and must never sign real traffic.
 */
import { HTTP_MESSAGE_SIGNATURES_DIRECTORY, generateNonce, sign, verify } from 'web-bot-auth'
import { signerFromJWK, verifierFromJWK } from 'web-bot-auth/crypto'

export const RFC9421_TEST_KEY = {
  kty: 'OKP',
  crv: 'Ed25519',
  alg: 'EdDSA',
  kid: 'test-key-ed25519',
  d: 'n4Ni-HpISpVObnQMW0wOhCKROaIKqKtW_2ZYb2p9KcU',
  x: 'JrQLj5P_89iXES9-vFgrIy29clF9CC_oPPsw3c5D0bs',
}

export const AGENT_ORIGIN = 'https://agent.stackassay.example'
export const KEY_DIRECTORY = AGENT_ORIGIN + HTTP_MESSAGE_SIGNATURES_DIRECTORY

export interface SignedRequest {
  method: string
  url: string
  headers: Record<string, string>
  verified: boolean
  keyid: string
  verifyError?: string
}

export async function signRequest(url: string, now = new Date()): Promise<SignedRequest> {
  const signatureAgent = `sig1="${AGENT_ORIGIN}";type=directory`
  const request = new Request(url, { headers: { 'Signature-Agent': signatureAgent } })
  const signer = await signerFromJWK(RFC9421_TEST_KEY)
  const fields = await sign(request, { signer, created: now, expires: new Date(now.getTime() + 300_000), nonce: generateNonce() })
  const headers = { 'Signature-Agent': signatureAgent, 'Signature-Input': fields.signatureInput, Signature: fields.signature }

  // The site's side: verify against a key it resolved from trusted configuration.
  const { d: _private, ...publicJwk } = RFC9421_TEST_KEY
  void _private
  const verifier = await verifierFromJWK(publicJwk)
  let verified = false
  let verifyError: string | undefined
  try {
    await verify(new Request(url, { headers }), {
      resolver: (c) => {
        if (c.keyid !== verifier.keyid) throw new Error('unknown key')
        return verifier
      },
      now,
    })
    verified = true
  } catch (e) {
    verifyError = (e as Error).message
  }
  return { method: 'GET', url, headers, verified, keyid: verifier.keyid, verifyError }
}
