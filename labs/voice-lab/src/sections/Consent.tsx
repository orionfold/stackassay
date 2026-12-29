import { Cite, ExperimentSection, Panel, Pill, Segmented } from '@stackassay/lab-kit'
import { fullDuplexVoice } from '@stackassay/tracks'
import { useState } from 'react'
import { evaluate, overall, PRESETS, type Audience, type Verdict, type VoiceKind, type VoiceRequest } from '../consent/rules'

const exp = fullDuplexVoice.experiments.find((e) => e.id === 'consent')!

const VERDICT: Record<Verdict, { label: string; tone: 'neutral' | 'ai' | 'warn'; icon: string }> = {
  pass: { label: 'Can speak', tone: 'ai', icon: '✓' },
  fix: { label: 'Fix first', tone: 'warn', icon: '!' },
  block: { label: 'Blocked', tone: 'warn', icon: '✕' },
}

export function Consent() {
  const [preset, setPreset] = useState(PRESETS[1].id)
  const [req, setReq] = useState<VoiceRequest>(PRESETS[1].req)
  const checks = evaluate(req)
  const verdict = overall(checks)
  const set = <K extends keyof VoiceRequest>(k: K, v: VoiceRequest[K]) => setReq((r) => ({ ...r, [k]: v }))
  const flag = (k: 'ownerConsent' | 'recipientConsent' | 'disclosesAi' | 'consequential' | 'confirmsAloud', label: string, show = true) =>
    show && (
      <label className="inline-flex items-center gap-1.5 text-sm text-ink-2">
        <input type="checkbox" checked={req[k]} onChange={(e) => set(k, e.target.checked)} />
        {label}
      </label>
    )

  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          Scripted only: no voice is cloned or synthesised here. The gate encodes the rules from the track’s sources (the FCC’s TCPA ruling on AI voices, voice-likeness laws, EU disclosure rules) plus this project’s approval-gate pattern. It is the lab’s reading of those sources, not legal advice. Pick a case or change the details.
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <Panel className="p-4">
          <label className="text-xs text-ink-3">
            Case
            <select
              className="mt-1 block w-full rounded border border-line bg-surface px-2 py-1 text-sm text-ink"
              value={preset}
              onChange={(e) => {
                setPreset(e.target.value)
                setReq(PRESETS.find((p) => p.id === e.target.value)!.req)
              }}
            >
              {PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-3 space-y-3">
            <Segmented<VoiceKind>
              label="Voice"
              value={req.voice}
              onChange={(v) => set('voice', v)}
              options={[
                { value: 'stock', label: 'Stock' },
                { value: 'designed', label: 'Designed' },
                { value: 'own-clone', label: 'Your clone' },
                { value: 'other-clone', label: 'Someone else’s clone' },
              ]}
            />
            <Segmented<Audience>
              label="Who hears it"
              value={req.audience}
              onChange={(v) => set('audience', v)}
              options={[
                { value: 'user', label: 'The user' },
                { value: 'outbound-call', label: 'Someone it calls' },
                { value: 'published', label: 'The public' },
              ]}
            />
            <div className="flex flex-col gap-1.5">
              {flag('ownerConsent', 'The voice owner gave documented consent', req.voice === 'other-clone')}
              {flag('recipientConsent', 'The person called agreed to AI-voice calls', req.audience === 'outbound-call')}
              {flag('disclosesAi', 'It says it is an AI at the start')}
              {flag('consequential', 'It will pay, send or book something')}
              {flag('confirmsAloud', 'It reads the details back and waits for a yes', req.consequential)}
            </div>
          </div>
        </Panel>
        <Panel className="p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-ink">Gate result</h3>
            <Pill tone={VERDICT[verdict].tone}>
              {VERDICT[verdict].icon} {VERDICT[verdict].label}
            </Pill>
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {checks.map((c) => (
              <li key={c.id} className="rounded bg-surface-2 px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-ink">{c.rule}</span>
                  <span className={`font-mono text-xs ${c.verdict === 'pass' ? 'text-ink-3' : 'font-semibold text-warn'}`}>
                    {VERDICT[c.verdict].icon} {VERDICT[c.verdict].label}
                  </span>
                </div>
                <div className="mt-0.5 text-ink-2">{c.why}</div>
                <div className="mt-0.5 text-[13px]">{c.source.url.startsWith('http') ? <Cite href={c.source.url}>{c.source.label}</Cite> : <span className="text-ink-3">{c.source.label}</span>}</div>
              </li>
            ))}
          </ul>
          {verdict !== 'block' && req.disclosesAi && (
            <p className="mt-3 text-sm text-ink-2">
              First words: <i>“Hi, this is an AI assistant{req.voice === 'own-clone' ? ' speaking for you in your voice' : ''}{req.audience === 'outbound-call' ? ', calling on behalf of my user' : ''}.”</i>
            </p>
          )}
        </Panel>
      </div>
    </ExperimentSection>
  )
}
