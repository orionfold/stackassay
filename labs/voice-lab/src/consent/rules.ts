/**
 * Experiment 5: the checks a voice agent runs before it speaks, encoded from the sources in the track's research.
 * These are the lab's reading of those sources for a demo, not legal advice.
 */
export type VoiceKind = 'stock' | 'designed' | 'own-clone' | 'other-clone'
export type Audience = 'user' | 'outbound-call' | 'published'

export interface VoiceRequest {
  voice: VoiceKind
  /** The voice owner gave documented consent (only matters for clones of someone else). */
  ownerConsent: boolean
  audience: Audience
  /** The person being called agreed in advance to calls from an artificial voice. */
  recipientConsent: boolean
  /** The agent will say it is an AI at the start. */
  disclosesAi: boolean
  /** The agent will take an action with consequences (pay, send, book). */
  consequential: boolean
  /** It reads the details back and waits for a spoken yes first. */
  confirmsAloud: boolean
}

export type Verdict = 'pass' | 'fix' | 'block'

export interface Check {
  id: string
  rule: string
  verdict: Verdict
  why: string
  source: { label: string; url: string }
}

const SRC = {
  tcpa: { label: 'FCC: TCPA covers AI-generated voices (Hunton)', url: 'https://www.hunton.com/privacy-and-cybersecurity-law-blog/fcc-issues-declaratory-ruling-that-tcpa-applies-to-ai-generated-voice-calls' },
  voiceLaw: { label: 'Voice likeness laws: ELVIS Act; NO FAKES Act pending (Resemble summary)', url: 'https://www.resemble.ai/learn/laws-and-regulations' },
  euAi: { label: 'EU AI Act Art. 50 transparency (reported, secondary source)', url: 'https://www.resemble.ai/learn/laws-and-regulations' },
  gate: { label: 'This project’s approval-gate pattern (ADR 0005)', url: 'docs/decisions/0005-system-one-recommended-stack.md' },
}

export function evaluate(r: VoiceRequest): Check[] {
  const checks: Check[] = []
  checks.push(
    r.disclosesAi
      ? { id: 'disclose', rule: 'Say it is an AI', verdict: 'pass', why: 'The agent identifies itself as an AI before anything else.', source: SRC.euAi }
      : { id: 'disclose', rule: 'Say it is an AI', verdict: 'fix', why: 'Add a disclosure at the start; listeners must not mistake the voice for a person.', source: SRC.euAi },
  )
  if (r.voice === 'other-clone')
    checks.push(
      r.ownerConsent
        ? { id: 'likeness', rule: 'Consent to use someone’s voice', verdict: 'pass', why: 'The voice owner’s documented consent is on file.', source: SRC.voiceLaw }
        : { id: 'likeness', rule: 'Consent to use someone’s voice', verdict: 'block', why: 'A clone of another real person’s voice needs their documented consent. Without it, do not synthesise it at all.', source: SRC.voiceLaw },
    )
  if (r.voice === 'own-clone' && r.audience !== 'user')
    checks.push({ id: 'likeness', rule: 'Consent to use someone’s voice', verdict: 'pass', why: 'The user is the voice owner; record that they approved this use.', source: SRC.voiceLaw })
  if (r.audience === 'outbound-call')
    checks.push(
      r.recipientConsent
        ? { id: 'tcpa', rule: 'Called party agreed to AI-voice calls', verdict: 'pass', why: 'Prior express consent from the person being called is on file.', source: SRC.tcpa }
        : { id: 'tcpa', rule: 'Called party agreed to AI-voice calls', verdict: 'block', why: 'Calls using an artificial or AI-generated voice need the called party’s prior express consent (US).', source: SRC.tcpa },
    )
  if (r.consequential)
    checks.push(
      r.confirmsAloud
        ? { id: 'confirm', rule: 'Spoken confirmation before acting', verdict: 'pass', why: 'Details are read back and the agent waits for a clear yes.', source: SRC.gate }
        : { id: 'confirm', rule: 'Spoken confirmation before acting', verdict: 'fix', why: 'Read the details back and wait for a spoken yes; a misheard word should not move money.', source: SRC.gate },
    )
  return checks
}

export function overall(checks: Check[]): Verdict {
  return checks.some((c) => c.verdict === 'block') ? 'block' : checks.some((c) => c.verdict === 'fix') ? 'fix' : 'pass'
}

export const PRESETS: { id: string; title: string; req: VoiceRequest }[] = [
  { id: 'assistant', title: 'Stock voice answers the user', req: { voice: 'stock', ownerConsent: false, audience: 'user', recipientConsent: false, disclosesAi: true, consequential: false, confirmsAloud: false } },
  { id: 'dentist', title: 'Your cloned voice calls your dentist', req: { voice: 'own-clone', ownerConsent: true, audience: 'outbound-call', recipientConsent: false, disclosesAi: false, consequential: true, confirmsAloud: false } },
  { id: 'celebrity', title: 'A famous voice reads a birthday message', req: { voice: 'other-clone', ownerConsent: false, audience: 'published', recipientConsent: false, disclosesAi: true, consequential: false, confirmsAloud: false } },
  { id: 'reminders', title: 'Designed voice calls customers who opted in', req: { voice: 'designed', ownerConsent: false, audience: 'outbound-call', recipientConsent: true, disclosesAi: true, consequential: false, confirmsAloud: false } },
  { id: 'payment', title: 'Stock voice pays a bill for the user', req: { voice: 'stock', ownerConsent: false, audience: 'user', recipientConsent: false, disclosesAi: true, consequential: true, confirmsAloud: true } },
]
