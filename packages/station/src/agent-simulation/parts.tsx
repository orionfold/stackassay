import { Panel } from '@stackassay/lab-kit'
import type { ReactNode } from 'react'
import { Inset, Raw, Status, type Step } from '../shell'
import { CornersTable, quality, time, usd as money, type CornersRow } from '../triangle'
import { label, pct, plural, pts, unitId, type Sample } from './sample'
import type { AgentCorners, BaselineState, Cause, CellState, FailedConversation, GateState, StateMessage, StateTask } from './state'

/**
 * The drawing parts the Agent simulation station's stages share, on the lab's recording and on a buyer's own files
 * alike: the grid of agents by simulated users, the known-better check, a failed conversation in its own words, the
 * causes triage names, the baseline and the gate. Every figure is read from the state document. Nothing here speaks
 * of the lab.
 */

/** The reader's own choices on screen: the task and the cell opened, and the cause the failed conversations are filtered by. */
export interface Own {
  task: string | null
  cell: string | null
  cause: Cause | 'all'
}

export const mono = (t: ReactNode) => <span className="font-mono text-[14.5px] [overflow-wrap:anywhere]">{t}</span>
export const Say = ({ children }: { children: ReactNode }) => <p className="max-w-3xl text-[15.5px] text-ink-2">{children}</p>

const TH = 'py-1.5 pr-3 text-left text-[13.5px] font-semibold text-ink-3'
const TD = 'py-2 pr-3 align-top'

/**
 * The fill of a grid cell by its pass rate, in four steps on the blue ramp the site's heatmaps share. The steps are
 * fixed, so a shade means the same on every grid, and ink stays readable on each.
 */
export const HEAT: { from: number; fill: string; says: string }[] = [
  { from: 0.9, fill: '#8fb9ee', says: '90% or more' },
  { from: 0.8, fill: '#bfdafc', says: '80% to under 90%' },
  { from: 0.7, fill: '#e7eff9', says: '70% to under 80%' },
  { from: 0, fill: '#ffffff', says: 'under 70%' },
]
export const heatOf = (rate: number) => HEAT.find((h) => rate >= h.from) ?? HEAT[HEAT.length - 1]

export function HeatLegend() {
  return (
    <ul aria-label="What a cell’s shade means" className="flex flex-wrap gap-x-5 gap-y-1.5 text-[14px] text-ink-2">
      {HEAT.map((h) => (
        <li key={h.from} className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="inline-block size-3.5 rounded-[2px] border border-line" style={{ background: h.fill }} />
          {h.says} of conversations passed
        </li>
      ))}
      <li className="inline-flex items-center gap-2">
        <span aria-hidden="true" className="inline-block size-3.5 rounded-[2px] border-[1.5px] border-dashed border-ink-3" />
        not run yet
      </li>
    </ul>
  )
}

/** One cell in words, for a screen reader and the title. */
export const cellSays = (s: Sample, c: CellState): string =>
  c.onFile
    ? `${c.kind === 'known-better' ? `${label(s, c.agent)}, handed the expected actions,` : label(s, c.agent)} under ${label(s, c.simulator)}: ${c.k} of ${c.n} conversations passed, ${pct(c.rate)}`
    : `${label(s, c.agent)} under ${label(s, c.simulator)}: not run yet`

/**
 * The grid: one row an agent, one column a simulated user, and under them the same model handed the expected actions
 * (the known-better check). A cell is a button that opens it. `on` limits the cells drawn as on file (a replay).
 */
export function HeatGrid({ s, cells, agents, simulators, checks, on, picked, onPick }: { s: Sample; cells: CellState[]; agents: string[]; simulators: string[]; checks: string[]; on?: Set<string>; picked?: string | null; onPick?: (id: string) => void }) {
  const at = (agent: string, sim: string, kind: CellState['kind']) => cells.find((c) => c.agent === agent && c.simulator === sim && c.kind === kind)
  const row = (agent: string, kind: CellState['kind']) => (
    <tr key={`${kind}-${agent}`} className="border-t border-line">
      <th scope="row" className="py-2 pr-3 text-left align-middle text-[15px] font-semibold text-ink">
        {label(s, agent)}
        {kind === 'known-better' && <span className="block text-[13.5px] font-normal text-ink-3">handed the expected actions</span>}
      </th>
      {simulators.map((sim) => {
        const c = at(agent, sim, kind)
        if (!c) return <td key={sim} className="p-1 text-center text-[13.5px] text-ink-3" />
        const here = c.onFile && (!on || on.has(c.id)) && c.rate !== null
        return (
          <td key={sim} className="p-1">
            <button
              type="button"
              // The name a screen reader hears starts with the words on the cell, so speaking what is seen finds it.
              aria-label={here ? `${pct(c.rate)} ${c.k} of ${c.n}. ${cellSays(s, c)}` : `not run yet. ${label(s, c.agent)} under ${label(s, c.simulator)}`}
              aria-pressed={picked === c.id}
              onClick={() => onPick?.(c.id)}
              className={`block w-full min-w-[6.5rem] rounded px-2 py-1.5 text-left ${here ? 'border border-line' : 'border-[1.5px] border-dashed border-ink-3 bg-surface'} ${picked === c.id ? 'ring-2 ring-accent' : ''}`}
              style={here ? { background: heatOf(c.rate!).fill } : undefined}
            >
              {here ? (
                <>
                  <span className="block font-mono text-[15.5px] font-semibold text-ink">{pct(c.rate)}</span>
                  <span className="block font-mono text-[13px] text-ink">
                    {c.k} of {c.n}
                  </span>
                </>
              ) : (
                <span className="block py-2 text-[13.5px] text-ink-2">not run yet</span>
              )}
            </button>
          </td>
        )
      })}
    </tr>
  )
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <caption className="sr-only">Pass rate of each agent under each simulated user</caption>
        <thead>
          <tr>
            <th scope="col" className={TH}>
              Agent
            </th>
            {simulators.map((sim) => (
              <th key={sim} scope="col" className="px-1 py-1.5 text-left text-[13.5px] font-semibold text-ink-2">
                {label(s, sim)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {agents.map((a) => row(a, 'plain'))}
          {checks.map((a) => row(a, 'known-better'))}
        </tbody>
      </table>
    </div>
  )
}

/** One cell opened: its pass rate with the interval, its trials, its calls and what it cost. */
export function CellDetail({ s, c }: { s: Sample; c: CellState }) {
  if (!c.onFile)
    return (
      <Say>
        {cellSays(s, c)}. It would hold {plural(c.conversations, 'conversation')}
        {c.estimateUsd !== null ? `, and its estimate is ${`$${c.estimateUsd.toFixed(2)}`}` : ''}.
      </Say>
    )
  return (
    <div className="space-y-1 text-[15.5px] text-ink-2">
      <p>
        <span className="font-semibold text-ink">{cellSays(s, c)}.</span>
        {c.lo !== null && c.hi !== null && (
          <>
            {' '}
            With {c.n} conversations the 95% interval runs from {pct(c.lo)} to {pct(c.hi)}.
          </>
        )}
      </p>
      <p>
        {c.trialRates.length > 1 ? `Its ${c.trialRates.length} trials passed ${c.trialRates.map(pct).join(', ')}. ` : `${plural(c.trials, 'trial')}. `}
        {c.calls ? `${c.calls} model calls` : 'No model call counted'}
        {c.agentCalls ? `, ${c.agentCalls} of them to your own agent` : ''}
        {c.usd !== null ? `, $${c.usd.toFixed(2)} on OpenRouter` : ', not priced yet'}
        {c.infra ? `. ${plural(c.infra, 'conversation')} ended on an infrastructure error and ${c.infra === 1 ? 'is' : 'are'} left out` : ''}.{' '}
        {c.words ? 'Its conversations are kept beside it.' : 'Its conversations were not kept, so triage cannot read it.'}
      </p>
    </div>
  )
}

/**
 * The known-better check, a simulated user a row: the plain agent, the same agent handed the expected actions, and
 * whether its scores count. Where the known-worse arm ran, the same model with the policy withheld is a column too.
 */
export function TrustTable({ s }: { s: Sample }) {
  const trust = s.assay?.trust ?? []
  if (!trust.length) return null
  const arm = trust.some((t) => t.knownWorse)
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] border-collapse text-[15.5px]">
        <thead>
          <tr>
            <th scope="col" className={TH}>
              Simulated user
            </th>
            <th scope="col" className={TH}>
              Plain agent
            </th>
            <th scope="col" className={TH}>
              Handed the expected actions
            </th>
            <th scope="col" className={TH}>
              Margin
            </th>
            {arm && (
              <th scope="col" className={TH}>
                Policy withheld
              </th>
            )}
            <th scope="col" className={TH}>
              Its scores
            </th>
          </tr>
        </thead>
        <tbody>
          {trust.map((t) => (
            <tr key={t.simulator} className="border-t border-line">
              <th scope="row" className={`${TD} text-left font-semibold text-ink`}>
                {label(s, t.simulator)}
              </th>
              <td className={`${TD} font-mono text-[14.5px]`}>{t.check ? pct(t.check.plain) : 'not run'}</td>
              <td className={`${TD} font-mono text-[14.5px]`}>{t.check ? pct(t.check.kb) : 'not run'}</td>
              <td className={`${TD} font-mono text-[14.5px]`}>{t.check ? `${t.check.marginPts > 0 ? '+' : ''}${pts(t.check.marginPts)} points` : ''}</td>
              {arm && (
                <td className={`${TD} font-mono text-[14.5px]`} data-known-worse={t.knownWorse ? (t.knownWorse.lower ? 'lower' : 'not lower') : undefined}>
                  {t.knownWorse ? `${pct(t.knownWorse.kw)}, ${t.knownWorse.lower ? `${pts(t.knownWorse.gapPts)} points lower` : 'not lower'}` : 'not run'}
                </td>
              )}
              <td className={TD}>
                {t.check ? <Status tone={t.trusted ? 'yes' : 'no'}>{t.trusted ? 'Count' : 'Do not count'}</Status> : <span className="text-ink-2">Count, unchecked</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const COST_BASIS: Record<NonNullable<AgentCorners['costBasis']>, string> = {
  'by-model': 'The provider’s cost for the agent’s model.',
  'list-price': 'The agent’s own tokens at its model’s price, an estimate.',
  mixed: 'Part the provider’s cost for the agent’s model, part its tokens at its price.',
}

/** One agent as a row of the table, in the words the Stack's own report uses. Pure. */
export function agentRow(s: Sample, a: AgentCorners): CornersRow {
  const r = a.reading
  return {
    name: label(s, a.agent),
    note: a.notApart && a.notApart < a.conversations ? `${a.notApart} of ${plural(a.conversations, 'conversation')} were recorded before the agent’s part was counted apart, and are in quality only.` : undefined,
    quality: quality(r, 'conversation'),
    time: a.reply ? time(a.reply.medianMs) : 'not timed',
    timeMore: a.reply ? `${time(a.reply.slowestTenthMs)} for the slowest tenth of ${plural(a.reply.replies, 'reply', 'replies')}. ${time(r.latency.medianMs)} of the agent’s own time a conversation.` : undefined,
    cost: a.costBasis ? money(r.cost.perUnitDoneRightUsd) : 'not priced',
    costMore: a.costBasis ? COST_BASIS[a.costBasis] : undefined,
    against: r.against,
  }
}

/**
 * Each agent as quality, time and cost, a row an agent, with the trade between them under it. Time and cost are the
 * agent's own: nobody waits on or pays for a simulated customer in production. Nothing where the document carries no
 * triangle. `onBar` opens where the bar is set; the site's recording has none.
 */
export function AgentCornersPart({ s, onBar }: { s: Sample; onBar?: () => void }) {
  const t = s.assay?.triangle
  if (!t?.agents.length) return null
  const untimed = t.agents.every((a) => !a.reply)
  const unpriced = t.agents.every((a) => !a.costBasis)
  return (
    <CornersTable
      rows={t.agents.map((a) => agentRow(s, a))}
      trades={t.trades.map((x) => x.trade.says)}
      cols={{ name: 'Agent', quality: 'conversations done right on every trial', time: 'one reply, at the median', cost: 'one conversation done right' }}
      aside="Beside the verdict, and no part of it. Time and cost are the agent’s own, without the simulated customer."
      empty={
        untimed || unpriced
          ? `These conversations were recorded before the agent’s ${untimed && unpriced ? 'replies were timed and its spend counted' : untimed ? 'replies were timed' : 'spend was counted'} apart from the simulated customer’s, so ${untimed && unpriced ? 'time and cost are' : untimed ? 'time is' : 'cost is'} empty here. The whole conversation’s figures are never put in their place. A new run fills them.`
          : undefined
      }
      outcome={s.outcome?.value ?? null}
      onBar={onBar}
    />
  )
}

const WHO: Record<StateMessage['role'], string> = { user: 'Simulated user', assistant: 'Agent', tool: 'Tool' }

/** A conversation in its own words. `mark` is the message a rule points at. */
export function Words({ c, from = 0, to, mark }: { c: FailedConversation; from?: number; to?: number; mark?: number | null }) {
  const shown = c.messages.slice(from, to)
  return (
    <ol className="space-y-2">
      {shown.map((m) => (
        <li key={m.n} className={`rounded px-3 py-2 ${m.role === 'user' ? 'bg-highlight' : 'bg-surface-2'} ${mark === m.n ? 'outline outline-2 outline-warn' : ''}`}>
          <p className="mb-0.5 text-[13.5px] text-ink-3">
            <span className="font-mono">{m.n}</span> <span className={`font-semibold ${m.role === 'user' ? 'text-you' : m.role === 'assistant' ? 'text-ai' : 'text-ink-2'}`}>{WHO[m.role]}</span>
            {m.error && <span className="text-warn"> returned an error</span>}
            {mark === m.n && <span className="font-semibold text-warn"> the message the rule points at</span>}
          </p>
          {m.text && <p className="text-[15px] leading-normal [overflow-wrap:anywhere] whitespace-pre-wrap text-ink">{m.text}</p>}
          {m.calls?.map((t, i) => (
            <p key={i} className="font-mono text-[13.5px] [overflow-wrap:anywhere] text-ink-2">
              calls {t.name}({t.arguments})
            </p>
          ))}
          {m.cut > 0 && <p className="text-[13px] text-ink-3">{m.cut} more characters are on file.</p>}
        </li>
      ))}
    </ol>
  )
}

const CAUSE_SAYS: Record<Cause, string> = { 'simulated user': 'The simulated user', task: 'The task', agent: 'The agent', unclear: 'Unclear' }
/** The causes in the order every list, chip and bar shows them. */
export const CAUSES: Cause[] = ['simulated user', 'task', 'agent', 'unclear']
export const causeSays = (c: Cause | null) => (c ? CAUSE_SAYS[c] : 'Not triaged')

/** What every showing of a cause carries: these are rule readings, and nobody has published how often they are right. */
export const RULES_NOTE = 'A cause here is a rule’s reading of the conversation, shown with the message it rests on. The rules have no published accuracy, so read the message before you act on one.'

const args = (a: Record<string, unknown>) => JSON.stringify(a)

export const taskOf = (s: Sample, id: string): StateTask | undefined => s.domain.tasks.find((t) => t.id === id)

export function whyTitle(s: Sample, id: string) {
  const c = s.conversations.shown.find((x) => unitId(x) === id)
  return c ? `Task ${c.task}, ${label(s, c.agent)} under ${label(s, c.simulator)}` : 'One conversation'
}

export function whyLede(s: Sample, id: string) {
  const c = s.conversations.shown.find((x) => unitId(x) === id)
  if (!c) return ''
  return `Trial ${c.trial + 1} of this task failed. ${c.cause ? `By the rules, the cause is ${c.cause === 'unclear' ? 'unclear' : `the ${c.cause}`}.` : 'Triage has not read it yet.'}`
}

/** One failed conversation, a step at a time: what the customer wanted, the conversation, what the check found, whose fault by the rules. */
export function whySteps(s: Sample, c: FailedConversation): Step[] {
  const t = taskOf(s, c.task)
  const point = c.evidence.find((e) => e.message !== null)?.message ?? null
  const half = Math.ceil(c.messages.length / 2)
  const failedSaid = c.checks?.said.filter((x) => !x.met) ?? []
  const missed = c.checks?.actions.filter((a) => !a.match) ?? []
  const steps: Step[] = [
    {
      title: 'What the customer wanted',
      body: t ? (
        <div className="space-y-2 text-[15.5px] text-ink">
          <p className="text-ink-2">The simulated user is handed this scenario. The agent never sees it.</p>
          <Inset>
            <Raw>{[t.scenario.reason, t.scenario.known, t.scenario.unknown, t.scenario.instructions].filter((x) => x && x !== '.').join('\n\n')}</Raw>
          </Inset>
          <p className="text-ink-2">
            {t.actions.length ? `A correct agent takes ${plural(t.actions.length, 'action')}, ending with ${t.actions[t.actions.length - 1].name}.` : 'A correct agent changes nothing.'}
            {t.communicate.length ? ` It must also say ${t.communicate.map((x) => `“${x}”`).join(', ')}.` : ''}
          </p>
        </div>
      ) : (
        <p className="text-[15.5px] text-ink-2">The scenario of task {c.task} is not carried in this document. It is in the run’s own files.</p>
      ),
    },
    {
      title: 'How it opened',
      body: <Words c={c} to={half} mark={point} />,
    },
    {
      title: 'How it ended',
      body: (
        <div className="space-y-2">
          <Words c={c} from={half} mark={point} />
          <p className="text-[14.5px] text-ink-2">
            It ended with <span className="font-mono text-[13.5px]">{c.end}</span>.{c.messagesLeft ? ` ${plural(c.messagesLeft, 'later message')} ${c.messagesLeft === 1 ? 'is' : 'are'} on file and not shown here.` : ''}
          </p>
        </div>
      ),
    },
    {
      title: 'What the check found',
      body: c.checks ? (
        <div className="space-y-2 text-[15.5px] text-ink">
          {c.checks.db !== null && <p>{c.checks.db ? <Status tone="yes">The end state is the expected one.</Status> : <Status tone="no">The end state is not the expected one.</Status>}</p>}
          {missed.length > 0 && (
            <div>
              <p className="text-ink-2">
                {plural(missed.length, 'expected action')} of {c.checks.actions.length} {missed.length === 1 ? 'was' : 'were'} not made as expected.
              </p>
              <Inset className="mt-1">
                <Raw>{missed.map((a) => `${a.name}(${args(a.arguments)})`).join('\n')}</Raw>
              </Inset>
            </div>
          )}
          {!missed.length && c.checks.actions.length > 0 && <p className="text-ink-2">All {c.checks.actions.length} expected actions were made.</p>}
          {failedSaid.map((x) => (
            <p key={x.text}>
              <Status tone="no">Not said.</Status> <span className="text-ink-2">{x.text}</span>
            </p>
          ))}
          <p className="text-ink-2">The check is τ²-bench’s own. It compares the end state, the actions and what had to be said. No model grades the end state.</p>
        </div>
      ) : (
        <p className="text-[15.5px] text-ink-2">The check’s detail was not kept for this conversation. It failed.</p>
      ),
    },
    {
      title: 'Whose fault, by the rules',
      body: (
        <div className="space-y-2 text-[15.5px] text-ink">
          {c.cause ? (
            <>
              <p>
                <span className="font-semibold">{causeSays(c.cause)}.</span>{' '}
                <span className="text-ink-2">{c.by === 'judge' ? 'Named by the judge on your flat-plan endpoint.' : c.cause === 'unclear' ? (c.evidence.length ? 'Rules fired for more than one cause on this conversation.' : 'No rule fired on this conversation.') : 'Named by a rule.'}</span>
              </p>
              {c.evidence.map((e) => (
                <Inset key={e.rule}>
                  <p className="mb-1 text-[13.5px] text-ink-3">
                    The rule <span className="font-mono">{e.rule}</span>
                    {e.message !== null ? `, at message ${e.message}` : ', on the whole conversation'}
                  </p>
                  <p className="text-[15px] [overflow-wrap:anywhere] text-ink">{e.says}</p>
                </Inset>
              ))}
              {c.notes.map((n) => (
                <p key={n} className="text-ink-2">
                  {n}
                </p>
              ))}
              <p className="text-[14.5px] text-ink-2">{RULES_NOTE}</p>
            </>
          ) : (
            <p className="text-ink-2">Triage has not read this run. It is free and offline, and names the simulated user, the task, the agent or unclear for each failed conversation, with the message it rests on.</p>
          )}
        </div>
      ),
    },
  ]
  return steps
}

/** The stored baseline, a simulated user a row: each trial's pass rate, the mean, and the swing between trials. */
export function BaselineTable({ s, b }: { s: Sample; b: BaselineState }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] border-collapse text-[15.5px]">
        <thead>
          <tr>
            <th scope="col" className={TH}>
              Simulated user
            </th>
            <th scope="col" className={TH}>
              Each trial
            </th>
            <th scope="col" className={TH}>
              Mean
            </th>
            <th scope="col" className={TH}>
              Swing between trials
            </th>
            <th scope="col" className={TH}>
              Its scores
            </th>
          </tr>
        </thead>
        <tbody>
          {b.simulators.map((x) => (
            <tr key={x.simulator} className="border-t border-line">
              <th scope="row" className={`${TD} text-left font-semibold text-ink`}>
                {label(s, x.simulator)}
              </th>
              <td className={`${TD} font-mono text-[14.5px]`}>{x.trialRates.map(pct).join(', ')}</td>
              <td className={`${TD} font-mono text-[14.5px]`}>{pct(x.mean)}</td>
              <td className={`${TD} font-mono text-[14.5px]`}>{pts(x.swingPts)} points</td>
              <td className={TD}>{x.trusted ? (b.knownBetter.ran ? <Status tone="yes">Count</Status> : <span className="text-ink-2">Count, unchecked</span>) : <Status tone="no">Do not count</Status>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** The gate, a simulated user a row: the baseline's mean, the candidate's, the drop, and what a drop had to pass to count. */
export function GateTable({ s, g }: { s: Sample; g: GateState }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[44rem] border-collapse text-[15.5px]">
        <thead>
          <tr>
            <th scope="col" className={TH}>
              Simulated user
            </th>
            <th scope="col" className={TH}>
              Baseline
            </th>
            <th scope="col" className={TH}>
              Candidate
            </th>
            <th scope="col" className={TH}>
              Drop
            </th>
            <th scope="col" className={TH}>
              A drop counts above
            </th>
            <th scope="col" className={TH}>
              Tasks lost
            </th>
            <th scope="col" className={TH}>
              Reading
            </th>
          </tr>
        </thead>
        <tbody>
          {g.simulators.map((x) => (
            <tr key={x.simulator} className="border-t border-line">
              <th scope="row" className={`${TD} text-left font-semibold text-ink`}>
                {label(s, x.simulator)}
                {!x.trusted && <span className="block text-[13.5px] font-normal text-ink-3">its scores do not count</span>}
              </th>
              <td className={`${TD} font-mono text-[14.5px]`}>{pct(x.baselineMean)}</td>
              <td className={`${TD} font-mono text-[14.5px]`}>{x.candidateMean === null ? 'not run' : pct(x.candidateMean)}</td>
              <td className={`${TD} font-mono text-[14.5px]`}>{x.dropPts === null ? '' : x.dropPts > 0 ? `${pts(x.dropPts)} points` : x.dropPts < 0 ? `none, up ${pts(-x.dropPts)} points` : 'none'}</td>
              <td className={`${TD} font-mono text-[14.5px]`}>{pts(x.thresholdPts)} points</td>
              <td className={`${TD} font-mono text-[14.5px]`}>{x.lost.length ? x.lost.join(', ') : 'none'}</td>
              <td className={TD}>{!x.finished ? <span className="text-ink-2">Not finished</span> : x.regressed || x.lost.length > g.criterion.maxLostTasks ? <Status tone="no">Worse</Status> : <Status tone="yes">Held</Status>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** A panel that says one plain thing: what is not on file yet, and what would put it there. */
export function Missing({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Panel className="space-y-2 px-5 py-4">
      <p className="text-[16.5px] text-ink">{title}</p>
      {children}
    </Panel>
  )
}
