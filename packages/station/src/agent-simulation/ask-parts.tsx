import type { AskAnswer, AskRecord } from '../ask'
import { Status } from '../shell'
import { criterionSays } from './live-stages'
import type { Own } from './parts'
import { label, landed, list, pct, plural, pts, putOn, read, said, unitId, usd, widestRestated, type Sample } from './sample'
import type { StageId } from './spec'

export type { Own }
export { said }

/**
 * What Ask on the Agent simulation station shares, whichever files it answers from: the state document as records in
 * words, and the answers both the recording and a buyer's own files give the same way. Every figure an answer may give
 * is in one of these records, written as the answer says it.
 */

type Answer = AskAnswer<StageId>

const margin = (x: number) => `${x > 0 ? '+' : ''}${pts(x)}`

/** The state document, in words. `at` is how far a replay has got, or null. */
export function stateRecords(s: Sample, at: number | null = null): AskRecord[] {
  const r = read(s)
  const a = s.assay
  const u = s.setup
  const d = s.domain
  const out: AskRecord[] = []
  out.push({
    id: 'setup',
    label: 'the settings',
    text: [
      `${plural(u.agents.length, 'agent')}: ${list(u.agents.map((m) => label(s, m.name))) || 'none named'}.`,
      `${plural(u.simulators.length, 'simulated user')}: ${list(u.simulators.map((m) => label(s, m.name))) || 'none named'}.`,
      `${plural(u.trials, 'trial')} a task, ${plural(r.tasks, 'task')}.`,
      u.cells.length ? `Today’s settings make ${plural(u.cells.length, 'cell')} and ${plural(u.cells.reduce((n, x) => n + x.conversations, 0), 'conversation')}; the Stack’s own estimate for them is ${usd(u.estimateUsd)}.` : 'Today’s settings make no grid yet.',
      u.knownBetter.on ? `The known-better check is on${u.knownBetter.agent ? `, run on ${label(s, u.knownBetter.agent)}` : ''}.` : 'The known-better check is off.',
      u.own.listed ? 'Your own agent is listed.' : 'Your own agent is not listed.',
      `The gate’s criterion in the config: ${criterionSays(u.gate)}`,
      `A command stops starting cells at ${usd(u.caps.maxUsd)}.`,
    ].join(' '),
  })
  out.push({
    id: 'tasks',
    label: 'the tasks and their proof',
    text: [
      d.builtIn ? `${plural(r.tasks, 'task')} from τ²-bench’s own retail set, with no files of yours and no planted wrong endings.` : `${plural(r.tasks, 'task')} in ${d.dir}, with ${plural(d.tools.length, 'tool')} and ${plural(d.wrongEndings, 'planted wrong ending')}.`,
      d.validated ? `validate: ${d.validated.ok ? 'every task holds' : 'a task does not hold'} on ${plural(d.validated.tasks, 'task')}, and ${d.validated.wrongCaught} of ${d.validated.wrong} planted wrong endings are caught${d.validated.current === false ? '; the domain has changed since' : ''}.` : 'validate has proved nothing on these tasks.',
    ].join(' '),
  })
  if (r.cells) {
    const on = at === null ? null : landed(s, at)
    out.push({ id: 'run', label: 'the cells on file at this moment', text: `${on ? on.size : r.done} of ${plural(r.cells, 'cell')} on file.${a && a.missing.length ? ` Still to run: ${a.missing.join(', ')}.` : ''}` })
  }
  if (a && r.onFile.length) {
    out.push({
      id: 'grid',
      label: `the ${plural(r.onFile.length, 'cell')} of agents under simulated users`,
      text: [
        ...r.onFile.map((c) => `${c.kind === 'known-better' ? `${label(s, c.agent)} handed the expected actions` : label(s, c.agent)} under ${label(s, c.simulator)}: ${c.k} of ${c.n} passed, ${pct(c.rate)}${c.lo !== null && c.hi !== null ? `, 95% interval ${pct(c.lo)} to ${pct(c.hi)}` : ''}.`),
        ...r.leaders.map((l) => `Under ${label(s, l.simulator)} ${l.top.length === 1 ? `${label(s, l.top[0])} led` : `${list(l.top.map((x) => label(s, x)))} tied`} at ${pct(l.rate)}.`),
        ...r.tops.map((t) => `${label(s, t.agent)} led under ${plural(t.n, 'simulated user')}.`),
        ...r.spread.map((x) => `${label(s, x.agent)} ran from ${pct(x.lo)} to ${pct(x.hi)}, ${pts(x.pts)} points, by the simulated user alone.`),
      ].join(' '),
    })
    out.push({
      id: 'trust',
      label: 'the known-better check',
      text: [
        r.checked.length ? `The check ran under ${plural(r.checked.length, 'simulated user')}: ${r.passedCheck.length} passed it and ${r.checked.length - r.passedCheck.length - r.noHeadroom.length} failed it.${r.noHeadroom.length ? ` Under ${r.noHeadroom.length} the plain agent passed every task, so the check had nothing to tell.` : ''}` : 'The known-better check did not run, so every simulated user’s scores count unchecked.',
        ...r.checked.map((t) => `${label(s, t.simulator)}: the plain agent passed ${pct(t.check!.plain)} and the agent handed the expected actions ${pct(t.check!.kb)}, ${margin(t.check!.marginPts)} points on ${t.check!.tasks} tasks, so its scores ${t.trusted ? 'count' : 'do not count'}.`),
        ...r.trust.filter((t) => t.knownWorse).map((t) => `Under ${label(s, t.simulator)} on the known-worse arm, the same model with the policy withheld passed ${pct(t.knownWorse!.kw)} against ${pct(t.knownWorse!.plain)} plain on ${t.knownWorse!.tasks} tasks, ${t.knownWorse!.lower ? `${pts(t.knownWorse!.gapPts)} points lower` : 'not lower'}.`),
      ].join(' '),
    })
    out.push({
      id: 'verdict',
      label: 'the verdict and its reason',
      text: [
        `Verdict: ${a.verdict}${a.winner ? `, ${label(s, a.winner)} wins` : ''}. ${said(s, a.reason)}`,
        `The noise is ${pts(a.noisePts)} points, on ${plural(a.trials, 'trial')}.`,
        r.tau ? `Kendall’s tau between two simulated users’ orders runs from ${pts(r.tau.min)} to ${pts(r.tau.max)}.` : '',
        r.taskAgreement ? `Two simulated users judged ${pct(r.taskAgreement.min)} to ${pct(r.taskAgreement.max)} of the tasks the same way.` : '',
        a.finished === false ? `${plural(a.missing.length, 'cell')} of the grid ${a.missing.length === 1 ? 'is' : 'are'} not on file.` : '',
      ]
        .filter(Boolean)
        .join(' '),
    })
    out.push({
      id: 'cost',
      label: 'what the cells on file took',
      text: `${plural(r.onFile.length, 'cell')}, ${plural(a.spend.conversations, 'conversation')} and ${a.spend.calls} model calls${a.spend.usd ? `, ${usd(a.spend.usd)} on OpenRouter` : ''}${a.spend.agentCalls ? `; ${a.spend.agentCalls} calls went to your own agent` : ''}.`,
    })
  }
  const v = s.conversations
  if (v.run) {
    const t = s.triage
    const w = widestRestated(s)
    out.push({
      id: 'failed',
      label: 'the failed conversations and what triage read',
      text: [
        `${plural(v.failed, 'conversation')} failed in the cells of agents under simulated users. ${plural(v.total, 'conversation')} in ${plural(v.cells, 'cell')} are on file with their words, the known-better check’s included. ${v.shown.length} failed ones are carried here with their words.`,
        t ? `Triage read ${plural(t.failed, 'failed conversation')}: the rules put ${putOn(t.totals)}, and ${t.totals.unclear} are unclear.` : 'Triage has not read this run.',
        ...(t?.rules ?? []).filter((x) => x.n).map((x) => `The rule ${x.rule} fired ${x.n} times and names the ${x.side}.`),
        ...(t?.rates ?? []).filter((x) => x.restatedN !== x.n).map((x) => `${label(s, x.agent)} under ${label(s, x.simulator)}: ${pct(x.rate)} measured, ${x.passed} of ${x.n}; ${pct(x.restatedRate)} restated, ${x.passed} of ${x.restatedN}, with ${setAside(x)} set aside.`),
        w ? `The widest move is ${label(s, w.agent)} under ${label(s, w.simulator)}.` : '',
      ]
        .filter(Boolean)
        .join(' '),
    })
  }
  const b = s.baseline
  const g = s.gate
  out.push({
    id: 'gate',
    label: 'the baseline and the gate',
    text: [
      b
        ? `A baseline is stored: ${label(s, b.agent)} on ${plural(b.tasks.length, 'task')}, ${plural(b.trials, 'trial')}. ${b.simulators.map((x) => `Under ${label(s, x.simulator)} its trials passed ${x.trialRates.map(pct).join(', ')}, a mean of ${pct(x.mean)} and a swing of ${pts(x.swingPts)} points.`).join(' ')} Its criterion: ${criterionSays(b.criterion)}`
        : `No baseline is stored, so no gate has run. The criterion in the config: ${criterionSays(u.gate)}`,
      g
        ? `The gate ran ${label(s, g.agent)}: ${g.verdict}. ${said(s, g.reason)} ${g.simulators.map((x) => `Under ${label(s, x.simulator)} the baseline passed ${pct(x.baselineMean)} and the candidate ${x.candidateMean === null ? 'did not run' : pct(x.candidateMean)}${x.dropPts === null ? '' : x.dropPts > 0 ? `, a drop of ${pts(x.dropPts)} points` : x.dropPts < 0 ? `, up ${pts(-x.dropPts)} points` : ', no drop'}; a drop counts above ${pts(x.thresholdPts)} points.`).join(' ')} ${g.lostTasks.length ? `${plural(g.lostTasks.length, 'task')} lost: ${g.lostTasks.join(', ')}.` : 'No task was lost.'}`
        : b
          ? 'No gate has run against it.'
          : '',
    ]
      .filter(Boolean)
      .join(' '),
  })
  const f = s.fidelity
  out.push({
    id: 'real',
    label: 'the real conversations on file',
    text: [
      s.transcripts.conversations ? `${plural(s.transcripts.conversations, 'real conversation')} on file, redacted by pattern.` : 'No real conversation is on file.',
      f ? `They were compared with the simulated ones: ${plural(f.real.n, 'real conversation')}, ${plural(f.simulators.length, 'simulated user')}. ${f.note}` : 'No comparison with the simulated conversations is on file.',
    ].join(' '),
  })
  return out
}

/** Which simulated users passed the known-better check, with each one's margin. */
export function trustAnswer(s: Sample): Answer {
  const r = read(s)
  const ok = r.passedCheck
  const failed = r.failedCheck.filter((t) => t.check!.headroom)
  // Trusted is whoever the known-better check passed, and whoever the known-worse arm settled where it could not tell.
  const trusted = [...ok, ...r.onKnownWorse.filter((t) => !ok.some((o) => o.simulator === t.simulator))]
  return {
    says: [
      `${trusted.length} of the ${r.checked.length} the check ran under${trusted.length ? `, ${list(trusted.map((t) => label(s, t.simulator)))}` : ''}. The check hands the same model each task’s expected actions, and a simulated user that can tell a better agent scores it higher than without them.`,
      failed.length ? `${list(failed.map((t) => label(s, t.simulator)))} did not, so ${failed.length === 1 ? 'its scores are' : 'their scores are'} set aside.` : 'None failed it.',
      ...(r.noHeadroom.length
        ? [
            `Under ${list(r.noHeadroom.map((t) => label(s, t.simulator)))} the plain agent passed every task, so the check had nothing to tell. ${
              r.onKnownWorse.length
                ? `${list(r.onKnownWorse.map((t) => label(s, t.simulator)))} ranked the same model with the policy withheld lower, so ${r.onKnownWorse.length === 1 ? 'its scores count' : 'their scores count'}.`
                : r.noHeadroom.some((t) => t.knownWorse)
                  ? 'The same model with the policy withheld did not settle it, so those scores do not count.'
                  : 'Until the known-worse arm runs, those scores do not count.'
            }`,
          ]
        : []),
    ],
    figure: {
      label: r.checked.map((t) => `${label(s, t.simulator)}: ${margin(t.check!.marginPts)} points.`).join(' '),
      node: (
        <ul className="space-y-1.5 text-[14.5px] leading-snug">
          {r.checked.map((t) => (
            <li key={t.simulator}>
              <Status tone={t.trusted ? 'yes' : 'no'}>{label(s, t.simulator)}</Status> <span className="text-ink-2">{margin(t.check!.marginPts)} points</span>
            </li>
          ))}
        </ul>
      ),
    },
    from: ['trust'],
  }
}

/** What failed and whose doing the rules say it was, with the conversations carried in their own words. */
export function failedAnswer(s: Sample, stage: StageId): Answer {
  const v = s.conversations
  const t = s.triage
  return {
    says: [
      `${plural(v.failed, 'conversation')} failed in the cells of agents under simulated users.${t ? ` The rules put ${putOn(t.totals)}, and ${t.totals.unclear} are unclear.` : ' Triage has not read this run, so no cause is named yet.'}`,
      t ? 'Each cause is a rule’s reading, shown with the message it rests on. The rules have no published accuracy, so read the message before you act on one.' : 'Triage is free and offline. It names the simulated user, the task, the agent or unclear for each one, with the message it rests on.',
    ],
    units: v.shown.length ? [{ label: 'Carried here with their words', ids: v.shown.map(unitId) }] : undefined,
    from: ['failed'],
    then: stage === 'fix' ? undefined : [{ label: 'Open the fix', go: 'fix' }],
  }
}

/** What a restated rate sets aside, as two counts: the simulated user's failures and the task's. */
const setAside = (x: { simulatedUser: number; task: number }) => `${plural(x.simulatedUser, 'failure')} the rules put on the simulated user and ${x.task} on the task`

/** The cell where setting the simulated user's failures and the task's aside moves the measured rate furthest. */
export function restatedAnswer(s: Sample): Answer {
  const w = widestRestated(s)!
  return {
    says: [
      `The widest move is ${label(s, w.agent)} under ${label(s, w.simulator)}. It measured ${pct(w.rate)}, ${w.passed} of ${w.n}, and restates to ${pct(w.restatedRate)}, ${w.passed} of ${w.restatedN}, with ${setAside(w)} set aside.`,
      'The restated rate is a second reading. It sets aside the failures the rules put on the simulated user and on the task, and no verdict uses it.',
    ],
    from: ['failed'],
  }
}
