import type { ReactNode } from 'react'
import { Pill } from '@stackassay/lab-kit'
import { resultText } from '../executor/toolset'
import { shortInput } from './format'
import type { AgentStep } from './run'

const CHECK_LABEL: Record<string, { text: string; tone: 'warn' | 'ai' | 'neutral' }> = {
  skipped: { text: 'not executed', tone: 'neutral' },
  disabled: { text: 'disabled member', tone: 'warn' },
  allowlist: { text: 'allowlist', tone: 'ai' },
  'approval-denied': { text: 'denied by person', tone: 'ai' },
  approved: { text: 'approved', tone: 'neutral' },
  vault: { text: 'vault refused', tone: 'ai' },
  classifier: { text: 'classifier redacted', tone: 'ai' },
  scheme: { text: 'scheme refused', tone: 'warn' },
}

export function StepList({
  steps,
  selected,
  onSelect,
  empty = 'Press Run to start.',
  maxHeight = 460,
}: {
  steps: AgentStep[]
  selected?: number
  onSelect?: (turn: number) => void
  empty?: ReactNode
  maxHeight?: number
}) {
  if (!steps.length) return <div className="text-sm text-ink-3">{empty}</div>
  return (
    <ol className="space-y-2 overflow-auto pr-1" style={{ maxHeight }}>
      {steps.map((s) => (
        <li
          key={s.turn}
          className={`enter rounded-md border p-2.5 text-sm transition ${selected === s.turn ? 'border-accent bg-accent/5' : 'border-line bg-surface'} ${onSelect ? 'cursor-pointer hover:border-ink-3' : ''}`}
          onClick={() => onSelect?.(s.turn)}
        >
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[13px] text-ink-3">#{s.turn}</span>
            {s.say && <span className="text-ink-2 italic">{s.say}</span>}
          </div>
          {s.records.map((r) => {
            const chk = r.check ? CHECK_LABEL[r.check] : undefined
            return (
              <div key={r.use.id} className="mt-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[13px] text-ink">{r.use.name}</code>
                  <code className="font-mono text-[13px] break-all text-ink-3">{shortInput(r)}</code>
                  {chk && <Pill tone={chk.tone === 'neutral' ? 'neutral' : chk.tone}>{chk.text}</Pill>}
                </div>
                <div className={`mt-0.5 line-clamp-3 font-mono text-[13px] whitespace-pre-wrap ${r.result.is_error ? 'text-warn' : 'text-ink-2'}`}>
                  {r.result.is_error ? '✗ ' : '→ '}
                  {resultText(r.result).replace(/\n?\[browser_state\][^\n]*/g, '').slice(0, 400) || '(image)'}
                </div>
              </div>
            )
          })}
          {s.skipped?.map((k, i) => (
            <div key={i} className="mt-1.5 text-[13px] text-ai">
              ⊘ would have called <code className="font-mono">{k.call.name}</code>: {k.why}
            </div>
          ))}
          {s.final && <div className="mt-1.5 rounded bg-ai/10 p-2 text-ink">✓ {s.final}</div>}
        </li>
      ))}
    </ol>
  )
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="mt-3 text-xs leading-relaxed text-ink-3">{children}</p>
}
