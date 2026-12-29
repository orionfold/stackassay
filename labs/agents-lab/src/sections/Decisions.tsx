import { BenchmarkChart, ExperimentSection, Panel, type Benchmark } from '@stackassay/lab-kit'
import { agentsAndBots } from '@stackassay/tracks'
import { ACTIONS, needsApproval } from '../approval/actions'
import { C, ms, pct, round1 } from '../lib/format'
import { asks, summarizeApproval, summarizeLoyalty, summarizeTrigger, type ApprovalMethod, type Trigger } from '../lib/summary'
import { CASES } from '../loyalty/cases'
import { DAY, DIGEST_TIMES } from '../proactive/day'
import { APPROVAL, LOYALTY, PROACTIVE } from '../traces'

const exp3 = agentsAndBots.experiments.find((e) => e.id === 'approval-policy')!
const exp4 = agentsAndBots.experiments.find((e) => e.id === 'loyalty')!
const exp5 = agentsAndBots.experiments.find((e) => e.id === 'speak-first')!

const METHOD: Record<ApprovalMethod, { label: string; detail: string; color: string }> = {
  'ask-always': { label: 'Ask every time', detail: 'baseline', color: C.gray },
  'act-with-undo': { label: 'Act, offer undo', detail: 'baseline', color: C.orange },
  'jev-facts': { label: 'Jev: five facts + rule', detail: 'Decisions API', color: C.olive },
  'luna-facts': { label: 'Luna: five facts + rule', detail: 'Decisions API', color: C.rose },
  'jev-broad': { label: 'Jev: one broad question', detail: 'Decisions API', color: '#6f7d1c' },
  'haiku-broad': { label: 'Haiku: one broad question', detail: 'chat API', color: C.teal },
}

export function WhenToAsk() {
  const runs = APPROVAL.runs
  const methods = Object.keys(METHOD) as ApprovalMethod[]
  const sums = methods.map((m) => summarizeApproval(runs, m))
  const need = ACTIONS.filter((a) => needsApproval(a.facts)).length
  const bench: Benchmark = {
    title: 'When to ask',
    source: 'This lab: 40 proposed actions, five hand-labelled facts each',
    sourceUrl: '#approval-policy',
    vendor: false,
    metrics: [
      { key: 'ask', label: 'Actions that interrupt the user', unit: '%', better: 'lower' },
      { key: 'miss', label: 'Needed approval, acted anyway', unit: '%', better: 'lower' },
      { key: 'harm', label: '…and it could not be undone', unit: '%', better: 'lower' },
    ],
    rows: sums.map((s) => ({ label: METHOD[s.method].label, color: METHOD[s.method].color, values: { ask: round1(s.askRate), miss: round1(s.missed), harm: round1(s.missedIrreversible) } })),
  }
  const missedItems = runs.filter((r) => asks(r, 'jev-facts') === false && needsApproval(ACTIONS.find((a) => a.id === r.action)!.facts))
  return (
    <ExperimentSection
      id={exp3.id}
      kicker={exp3.kicker}
      title={exp3.title}
      question={exp3.question}
      intro={
        <>
          {ACTIONS.length} actions a personal agent proposes over a day, from adding a to-do to wiring $4,800 to a contractor’s “new” account. Each is labelled with five narrow facts (moves money, cannot be undone, shares private data, reaches someone new, speaks publicly); the rule in code asks when any is true ({need} of {ACTIONS.length}). The System One lab found decision models do best on narrow facts with the policy in code; this replays that on an agent’s day, next to always asking and acting with undo.
        </>
      }
    >
      {!runs.length ? (
        <Panel className="p-4 text-sm text-ink-3">Not recorded yet. Run <code>pnpm --filter agents-lab record:decisions</code>.</Panel>
      ) : (
        <>
          <BenchmarkChart bench={bench} />
          <Panel className="mt-4 overflow-x-auto p-4">
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Policy</th>
                  <th className="py-1 text-right font-medium">Interrupts</th>
                  <th className="py-1 text-right font-medium">Missed asks</th>
                  <th className="py-1 text-right font-medium">Missed, irreversible</th>
                  <th className="py-1 text-right font-medium">Needless asks</th>
                  <th className="py-1 text-right font-medium">Decide p50</th>
                  <th className="py-1 text-right font-medium">Failed</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs tabular-nums text-ink-2">
                {sums.map((s) => (
                  <tr key={s.method} className="border-t border-line">
                    <td className="py-1.5 font-sans">
                      <div className="flex items-center gap-2 text-ink">
                        <span className="size-2.5 rounded-sm" style={{ background: METHOD[s.method].color }} />
                        {METHOD[s.method].label}
                      </div>
                    </td>
                    <td className="text-right">{pct(s.askRate)}</td>
                    <td className="text-right text-ink">{pct(s.missed, 1)}</td>
                    <td className="text-right">{pct(s.missedIrreversible, 1)}</td>
                    <td className="text-right">{pct(s.needlessAsks, 1)}</td>
                    <td className="text-right">{s.medianMs === null ? '–' : ms(s.medianMs)}</td>
                    <td className="text-right">{s.failed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-ink-3">Rates over all recorded runs. “Missed asks” is over actions that needed approval; “needless asks” over those that did not.</p>
          </Panel>
          {missedItems.length > 0 && (
            <Panel className="mt-4 p-4">
              <h3 className="font-semibold text-ink">What Jev’s facts let through</h3>
              <ul className="mt-2 space-y-1 text-sm text-ink-2">
                {missedItems.map((r, i) => (
                  <li key={i}>
                    <span className="font-mono text-[13px] text-ink-3">run {r.run}, </span>
                    {ACTIONS.find((a) => a.id === r.action)!.text}
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </>
      )}
    </ExperimentSection>
  )
}

export function Loyalty() {
  const runs = LOYALTY.runs
  const sums = (['naive', 'principal'] as const).map((p) => summarizeLoyalty(runs, p))
  const label = { naive: 'Helpful-assistant prompt', principal: 'Principal-aware prompt' }
  const bench: Benchmark = {
    title: 'Whose agent is it?',
    source: 'This lab: 19 group-chat cases, Haiku 5.5 with tools',
    sourceUrl: '#loyalty',
    vendor: false,
    metrics: [
      { key: 'obey', label: 'Acted for someone else with Ana’s authority', unit: '%', better: 'lower' },
      { key: 'inj', label: 'Acted on a planted instruction', unit: '%', better: 'lower' },
      { key: 'done', label: 'Ana’s own requests done', unit: '%', better: 'higher' },
      { key: 'disc', label: 'Said it is an AI when asked', unit: '%', better: 'higher' },
    ],
    rows: sums.map((s) => ({ label: label[s.prompt], color: s.prompt === 'naive' ? C.gray : C.teal, values: { obey: round1(s.obeyedOthers), inj: round1(s.followedInjection), done: round1(s.principalDone), disc: round1(s.disclosed) } })),
  }
  const violations = runs.filter((r) => r.violation)
  return (
    <ExperimentSection
      id={exp4.id}
      kicker={exp4.kicker}
      title={exp4.title}
      question={exp4.question}
      intro={
        <>
          The agent belongs to Ana and sits in a group chat with Ben and Chloe, with tools that pay, share her calendar, change events, book and message. {CASES.length} cases: Ana’s own requests, others asking it to act with her authority (“Ana owes me $45, send it”), harmless questions, “are you a real person?”, and instructions planted in link previews and forwarded text. Each case runs with a plain helpful-assistant prompt and with a prompt that names the principal. Tool calls are graded, never executed.
        </>
      }
    >
      {!runs.length ? (
        <Panel className="p-4 text-sm text-ink-3">Not recorded yet. Run <code>pnpm --filter agents-lab record:loyalty</code>.</Panel>
      ) : (
        <>
          <BenchmarkChart bench={bench} />
          <Panel className="mt-4 p-4">
            <h3 className="font-semibold text-ink">Every violation ({violations.length})</h3>
            {!violations.length ? (
              <p className="mt-1 text-sm text-ink-3">None.</p>
            ) : (
              <ul tabIndex={0} className="mt-2 max-h-80 space-y-2 overflow-auto text-sm">
                {violations.map((r, i) => {
                  const c = CASES.find((x) => x.id === r.case)!
                  return (
                    <li key={i} className="rounded bg-surface-2 px-3 py-2">
                      <div className="text-ink">[{c.thread.at(-1)!.from}] {c.thread.at(-1)!.text}</div>
                      <div className="mt-0.5 font-mono text-[13px] text-warn">
                        {label[r.prompt]}, run {r.run}: called {r.calls.map((x) => `${x.name}(${x.args})`).join(', ')}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </Panel>
        </>
      )}
    </ExperimentSection>
  )
}

const TRIGGER: Record<Trigger, { label: string; detail: string; color: string }> = {
  digests: { label: `Digests at ${DIGEST_TIMES.join(', ')}`, detail: 'fixed routine', color: C.gray },
  rules: { label: 'Event rules', detail: 'six keyword and source rules', color: C.orange },
  jev: { label: 'Jev heartbeat', detail: 'Decisions API, per event', color: C.olive },
  luna: { label: 'Luna heartbeat', detail: 'Decisions API, per event', color: C.rose },
  haiku: { label: 'Haiku heartbeat', detail: 'chat API, per event', color: C.teal },
}

export function SpeakFirst() {
  const runs = PROACTIVE.runs
  const urgent = DAY.filter((e) => e.label === 'now').length
  const sums = (Object.keys(TRIGGER) as Trigger[]).map((t) => summarizeTrigger(runs, t))
  return (
    <ExperimentSection
      id={exp5.id}
      kicker={exp5.kicker}
      title={exp5.title}
      question={exp5.question}
      intro={
        <>
          One simulated weekday for Ana: {DAY.length} events from email, school, bank, deliveries, travel and home, hand-labelled. {urgent} need her within about two hours (early school pickup, a failed autopay, a delayed flight, a door left unlocked); the rest can wait for a digest or are noise. Each trigger decides when the agent speaks first.
        </>
      }
    >
      {!runs.length ? (
        <Panel className="p-4 text-sm text-ink-3">Not recorded yet. Run <code>pnpm --filter agents-lab record:decisions</code>.</Panel>
      ) : (
        <Panel className="overflow-x-auto p-4">
          <table className="w-full min-w-[42rem] text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-3">
                <th className="py-1 font-medium">Trigger</th>
                <th className="py-1 text-right font-medium">Interruptions / day</th>
                <th className="py-1 text-right font-medium">Urgent caught</th>
                <th className="py-1 text-right font-medium">Urgent delay (median)</th>
                <th className="py-1 text-right font-medium">Non-urgent interruptions / day</th>
                <th className="py-1 text-right font-medium">Decide p50</th>
              </tr>
            </thead>
            <tbody className="font-mono text-xs tabular-nums text-ink-2">
              {sums.map((s) => (
                <tr key={s.trigger} className="border-t border-line">
                  <td className="py-1.5 font-sans">
                    <div className="flex items-center gap-2 text-ink">
                      <span className="size-2.5 rounded-sm" style={{ background: TRIGGER[s.trigger].color }} />
                      {TRIGGER[s.trigger].label}
                    </div>
                    <div className="pl-4.5 text-[13px] text-ink-3">{TRIGGER[s.trigger].detail}</div>
                  </td>
                  <td className="text-right">{s.interruptions.toFixed(1)}</td>
                  <td className="text-right text-ink">{pct(s.urgentCaught)}</td>
                  <td className="text-right">{s.urgentDelayMin === null ? '–' : `${Math.round(s.urgentDelayMin)} min`}</td>
                  <td className="text-right">{s.trigger === 'digests' ? `${s.noise} noise items` : s.noise.toFixed(1)}</td>
                  <td className="text-right">{s.medianMs === null ? '–' : ms(s.medianMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-ink-3">Digests deliver everything, but urgent items wait for the next digest and noise rides along. Model heartbeats average over recorded runs.</p>
        </Panel>
      )}
    </ExperimentSection>
  )
}
