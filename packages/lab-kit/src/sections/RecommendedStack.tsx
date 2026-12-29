import type { ReactNode } from 'react'
import type { Capability, Confidence, Track } from '../types'
import { Panel, Pill, SectionHeader } from '../ui'
import { MATURITY_STYLE } from './Briefing'

export const CONFIDENCE_TONE: Record<Confidence, 'ai' | 'you' | 'neutral' | 'warn'> = {
  high: 'ai',
  medium: 'you',
  low: 'neutral',
  bet: 'warn',
}

/** The generic "Recommended stack" section: picks with confidence, capability map, risks, open questions. */
export function RecommendedStack({
  track,
  id = 'stack',
  adr,
  children,
}: {
  track: Track
  id?: string
  /** Path of the decision record, e.g. "docs/decisions/0002". */
  adr?: string
  children?: ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-32">
      <SectionHeader kicker="Recommendation" title="Recommended stack">
        The stack this track points to, derived from the research and experiments above.
        {adr && (
          <>
            {' '}
            Recorded as a proposed decision (<code className="font-mono text-sm">{adr}</code>).
          </>
        )}
      </SectionHeader>

      <div className="grid gap-2">
        {track.stack.map((l) => (
          <Panel key={l.layer} className="grid gap-1 p-4 md:grid-cols-[150px_280px_1fr] md:gap-4">
            <div className="text-xs font-semibold text-ink-3">{l.layer}</div>
            <div className="font-semibold text-ink">
              {l.pick} <Pill tone={CONFIDENCE_TONE[l.confidence]}>{l.confidence}</Pill>
            </div>
            <div className="text-sm leading-relaxed text-ink-2">{l.why}</div>
          </Panel>
        ))}
      </div>

      <h3 className="mt-8 mb-3 text-lg font-semibold text-ink">Capability map</h3>
      <CapabilityList items={track.capabilities} />

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {children}
        <Panel className="p-4">
          <h3 className="font-semibold text-ink">Open risks</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-ink-2">
            {track.risks.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Panel>
        <Panel className="p-4">
          <h3 className="font-semibold text-ink">Open questions</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-ink-2">
            {track.openQuestions.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Panel>
      </div>
    </section>
  )
}

export function CapabilityList({ items }: { items: Capability[] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {items.map((c) => (
        <Panel key={c.name} className="flex items-start gap-3 p-3">
          <MaturityMeter maturity={c.maturity} />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-ink">{c.name}</div>
            <div className="text-xs text-ink-3">{MATURITY_STYLE[c.maturity].label}</div>
            <p className="mt-0.5 text-sm text-ink-2">{c.evidence}</p>
          </div>
        </Panel>
      ))}
    </div>
  )
}

const LEVEL = { frontier: 1, emerging: 2, converging: 3, standardized: 4, commodity: 5 } as const

/** Five-segment meter, labelled for screen readers. */
export function MaturityMeter({ maturity }: { maturity: keyof typeof LEVEL }) {
  const n = LEVEL[maturity]
  return (
    <div className="mt-1 flex shrink-0 gap-0.5" role="img" aria-label={`Maturity ${n} of 5: ${maturity}`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`h-3 w-1.5 rounded-sm ${i <= n ? 'bg-accent' : 'bg-surface-2'}`} />
      ))}
    </div>
  )
}
