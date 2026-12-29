import { Panel, Pill, SectionHeader, Segmented, VERDICT_ORDER, type Claim, type Verdict } from '@stackassay/lab-kit'
import { CircleCheck, CircleHelp, CircleMinus, CircleX, ListChecks, Scale, type LucideIcon } from 'lucide-react'
import { CLAIM_SOURCES, CLAIMS, TRACKS } from '@stackassay/tracks'
import { useState } from 'react'

// Lucide icons, not Unicode glyphs (DESIGN.md T12).
const VERDICT: Record<Verdict, { label: string; icon: LucideIcon; tone: 'neutral' | 'ai' | 'warn' }> = {
  supported: { label: 'Supported', icon: CircleCheck, tone: 'ai' },
  mixed: { label: 'Mixed', icon: Scale, tone: 'warn' },
  contradicted: { label: 'Contradicted', icon: CircleX, tone: 'warn' },
  untested: { label: 'Untested', icon: CircleHelp, tone: 'neutral' },
  'not-testable': { label: 'Not testable here', icon: CircleMinus, tone: 'neutral' },
}

const STEPS = [
  { step: 'Read the source', detail: 'Primary text only; note publisher, author, date, and whether the publisher sells what it recommends.' },
  { step: 'Extract claims', detail: 'Each testable statement in our words, with the source’s own number or example beside it.' },
  { step: 'Map to tracks', detail: 'Which layer of the stack it bears on, so it lands in the right lab and ADR.' },
  { step: 'Give a verdict', detail: 'From our recorded runs if they already answer it; otherwise “untested”, with the experiment that would settle it and its priority.' },
  { step: 'Close the loop', detail: 'When the experiment runs, update the verdict and cite the lab; the claim check becomes publishable.' },
]

const trackTitle = (id: string) => TRACKS.find((t) => t.id === id)?.title ?? (id === 'agents-and-bots' ? 'Agents and bots (next)' : id)
const trackAccent = (id: string) => TRACKS.find((t) => t.id === id)?.accent ?? '#8a867e'

export function ClaimsLedger() {
  const [verdict, setVerdict] = useState<Verdict | 'all'>('all')
  const counts = Object.fromEntries(VERDICT_ORDER.map((v) => [v, CLAIMS.filter((c) => c.verdict === v).length])) as Record<Verdict, number>
  const shown = (c: Claim) => verdict === 'all' || c.verdict === verdict
  return (
    <section id="claims" className="scroll-mt-32">
      <SectionHeader kicker="Outside advice, assayed" title="Claims ledger">
        Best-practice articles, papers and vendor benchmarks come in as claims to test. Each claim gets a verdict from this project’s own recorded runs, or the experiment that would settle it. Untested claims become the next track’s experiments. How to add a source is in <code className="font-mono text-sm">docs/patterns/claim-intake.md</code>.
      </SectionHeader>

      <ol className="mb-5 grid gap-3 md:grid-cols-5">
        {STEPS.map((s, i) => (
          <li key={s.step}>
            <Panel className="h-full p-3">
              <div className="font-mono text-xs text-ink-3">{i + 1}</div>
              <div className="text-sm font-semibold text-ink">{s.step}</div>
              <p className="mt-1 text-xs text-ink-2">{s.detail}</p>
            </Panel>
          </li>
        ))}
      </ol>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented<Verdict | 'all'>
          label="Verdict"
          value={verdict}
          onChange={setVerdict}
          options={[{ value: 'all', label: `All (${CLAIMS.length})`, icon: ListChecks }, ...VERDICT_ORDER.filter((v) => counts[v]).map((v) => ({ value: v, label: `${VERDICT[v].label} (${counts[v]})`, icon: VERDICT[v].icon }))]}
        />
        <span className="text-xs text-ink-3">
          {CLAIM_SOURCES.length} sources, {CLAIMS.length} claims, {counts.untested} waiting for an experiment
        </span>
      </div>

      <div className="space-y-4">
        {CLAIM_SOURCES.map((s) => {
          const claims = CLAIMS.filter((c) => c.source === s.id && shown(c))
          if (!claims.length) return null
          return (
            <Panel key={s.id} className="overflow-hidden">
              <div className="border-b border-line p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <a href={s.url} className="font-semibold text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
                    {s.title}
                  </a>
                  <span className="flex items-center gap-2 font-mono text-xs text-ink-3">
                    {s.kind}, {s.date}
                    {s.vendor && <Pill tone="warn">vendor</Pill>}
                  </span>
                </div>
                <div className="text-xs text-ink-3">
                  {s.publisher}
                  {s.author ? `, ${s.author}` : ''}, brought in {s.addedOn}
                </div>
                <p className="mt-2 max-w-4xl text-sm text-ink-2">{s.summary}</p>
              </div>
              <ul className="divide-y divide-line">
                {claims.map((c) => (
                  <li key={c.id} className="grid gap-2 p-4 text-sm md:grid-cols-[1.3fr_9rem_1.5fr]">
                    <div>
                      <div className="text-ink">{c.text}</div>
                      {c.theirEvidence && <div className="mt-0.5 text-xs text-ink-3">Their evidence: {c.theirEvidence}</div>}
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                        {c.tracks.map((t) => (
                          <span key={t} className="inline-flex items-center gap-1 text-[13px] text-ink-3">
                            <span className="size-1.5 rounded-full" style={{ background: trackAccent(t) }} aria-hidden />
                            {trackTitle(t)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <VerdictPill verdict={c.verdict} />
                      {c.priority && <div className="mt-1 text-[13px] text-ink-3">priority: {c.priority}</div>}
                    </div>
                    <div className="text-ink-2">
                      {c.ourEvidence && <div>{c.ourEvidence}</div>}
                      {c.experiment && <div className={`text-xs ${c.ourEvidence ? 'mt-1 text-ink-3' : 'text-ink-2'}`}>{c.verdict === 'untested' ? 'Would settle it: ' : 'Source: '}{c.experiment}</div>}
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          )
        })}
      </div>
    </section>
  )
}

export function VerdictPill({ verdict }: { verdict: Verdict }) {
  const v = VERDICT[verdict]
  return (
    <Pill tone={v.tone}>
      <span className="inline-flex items-center gap-1">
        <v.icon aria-hidden="true" size={13} strokeWidth={2} />
        {v.label}
      </span>
    </Pill>
  )
}
