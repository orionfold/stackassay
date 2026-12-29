import type { AskRecord } from '../ask'
import { Status } from '../shell'
import type { AskQuestion, StationCtx, StationSpec } from '../station'
import { cannotYetAnswer, cause, causes, hasJobs, jobRecords, jobsAnswer, moved, pair, type Own } from './ask-parts'
import { modelName } from './parts'
import { answered, cap, isLab, KINDS, numberWord, pct, plural, read, usd, type LabSample, type Sample as AnySample } from './sample'

export { cause, causes, type Own }
import type { StageId } from './spec'

/**
 * Ask on the Model migration station: the records on file as Ask reads them, and the prepared questions. Each answer
 * is a function of the state, cites its records, and is checked against them by the shell before it is shown.
 */

/** Every prepared answer here speaks of the lab's recording, so it is given only that. */
type Sample = LabSample
type C = StationCtx<StageId, Sample, Own>

const alternatives = (s: Sample) => s.alternatives.slice().sort((x, y) => x.lost - y.lost || y.passRate - x.passRate)
const altSays = (s: Sample, a: Sample['alternatives'][number]) =>
  `${a.verdict === 'go' ? 'go' : a.verdict === 'no-go' ? `no-go, ${a.lost} lost` : 'no verdict'}; ${pct(a.passRate)} of trials passed${a.breaks ? `; rejects or cuts off ${a.breaks} of ${s.lab.requestFeatures} request features` : ''}`

/** The records Ask reads, in words: every figure an answer may give is in one of these. */
export function records({ s, replay }: C): AskRecord[] {
  const r = read(s)
  const lost = r.lost
  const informed = r.arms.find((a) => a.arm === 'informed')
  const blind = r.arms.find((a) => a.arm === 'blind')
  const { a, b } = answered(s, replay.at)
  const out: AskRecord[] = [
    {
      id: 'verdict',
      label: `the ${r.calls * 2} graded answers and the verdict`,
      text: [
        `${s.candidate.label} against ${s.current.label}: ${s.verdict}.`,
        `${s.cases.length} calls, ${s.trials} trials each, ${r.calls} answers a model.`,
        `${s.current.label} passed ${pct(s.current.passRate)} of trials and ${s.candidate.label} ${pct(s.candidate.passRate)}.`,
        `${KINDS.map((k) => `${k.label} ${s.counts[k.kind] ?? 0}`).join(', ')}.`,
      ].join(' '),
    },
    {
      id: 'lost',
      label: `the failed checks on the ${plural(lost.length, 'lost call')}`,
      text: [
        ...lost.map((c) => `${c.id}: ${c.after.reasons.join('; ')}.`),
        `${plural(causes(s).length, 'cause')} in all.`,
        ...causes(s).map((g) => `${g.cause}: ${g.ids.length} (${g.ids.join(', ')}).`),
        `${lost.filter((c) => /^field /.test(c.after.reasons[0] ?? '')).length} are one field of a typed answer.`,
        `${lost.filter((c) => /rejected the request|cut off/.test(c.after.reasons.join(' '))).length} were rejected or cut off by the endpoint.`,
      ].join(' '),
    },
    {
      id: 'run',
      label: 'the answers on file at this moment',
      text: `${a} of ${s.cases.length} calls answered by ${s.current.label} and ${b} of ${s.cases.length} by ${s.candidate.label}, ${s.trials} trials each.`,
    },
    {
      id: 'one-run',
      label: `the ${s.trials} trials of each model`,
      text: `${s.oneRun.apparentLosses.length} pairings of one run of each model show ${s.oneRun.min} to ${s.oneRun.max} calls that look lost. All ${s.trials} trials a side show ${lost.length}.`,
    },
    { id: 'settings', label: 'the Stack’s trials setting', text: s.trialsSays },
    {
      id: 'cost',
      label: 'what the recorded run cost',
      text: `${r.calls} calls by ${s.candidate.label} cost ${usd(s.candidate.usd)} and ${r.calls} by ${s.current.label} cost ${usd(s.current.usd)}: ${s.cases.length} calls, ${s.trials} trials each.`,
    },
    {
      id: 'checks',
      label: 'the proof of the checks',
      text: `${s.planted.expectedPassed} of ${s.planted.expected} expected answers pass and ${s.planted.wrongCaught} of ${s.planted.wrong} planted wrong answers are caught.`,
    },
  ]
  if (informed)
    out.push({
      id: 'port',
      label: `the replay of all ${s.cases.length} calls on each rewritten prompt`,
      text: [
        `Rewritten by ${s.port.by} after seeing the lost calls: ${informed.back} of ${lost.length} lost calls back, ${informed.newly.length} newly lost (${informed.newly.join(', ')}), ${informed.newly.length + informed.still} lost in all, ${informed.accepted ? 'accepted' : 'not accepted'}.`,
        blind ? `A rewrite not shown the lost calls: ${blind.back} of ${lost.length} back, ${blind.newly.length + blind.still} lost in all.` : '',
      ].join(' '),
    })
  if (s.features.length)
    out.push({
      id: 'requests',
      label: `the ${s.features.length} request cases and each rule’s replay`,
      text: [
        `${s.candidate.label} rejects or cuts off ${r.breaks.length} of ${s.features.length}.`,
        ...r.breaks.map((f) => `${f.title}: rejected on ${f.after.rejected} and cut off on ${f.after.cut} of ${f.after.trials} trials.`),
        ...s.rules.map((x) => `The ${x.rule} rule, replayed: passed ${x.passed} of ${x.trials}.`),
      ].join(' '),
    })
  if (s.alternatives.length)
    out.push({
      id: 'candidates',
      label: `the lab’s recorded switches from ${s.current.label}`,
      text: [`${s.alternatives.length} successors on ${s.cases.length} calls; ${s.alternatives.filter((x) => x.lost === 0).length} lost nothing.`, ...s.alternatives.map((x) => `${x.label}${x.named ? `, the successor ${s.lab.vendor} named` : ''}: ${altSays(s, x)}.`)].join(' '),
    })
  return [...out, ...jobRecords(s)]
}

const elsewhere = (stage: StageId, to: StageId, label: string) => (stage === to ? undefined : [{ label, go: to }])

/** The limit the prepared goal names, in cents. */
const LIMIT_CENTS = 50

const QUESTIONS: AskQuestion<StageId, Sample, Own>[] = [
  {
    id: 'goal',
    on: ['setup', 'calls', 'commands'],
    question: ({ s }) => `Is ${s.candidate.label} safe for my calls? Keep it under ${LIMIT_CENTS} cents.`,
    answer: ({ s }) => {
      const r = read(s)
      const fits = s.candidate.usd <= LIMIT_CENTS / 100
      return {
        says: [
          `That is one command. Judge a candidate runs ${s.candidate.label} on your ${s.cases.length} calls, ${s.trials} trials each, against the answers on file from ${s.current.label}.`,
          `In the lab’s recording those ${r.calls} calls cost ${usd(s.candidate.usd)}, ${fits ? 'which fits your limit' : 'which is over your limit'}. The spend stop is set to your ${LIMIT_CENTS} cents, so no call is started past it.`,
        ],
        from: ['cost'],
        then: [
          {
            label: 'Open it in commands',
            command: { verb: 'assay', values: { candidates: s.candidate.model, trials: String(s.trials), 'max-usd': String(LIMIT_CENTS / 100) }, by: `One candidate, ${numberWord(s.trials)} trials a call and a spend stop at your ${LIMIT_CENTS} cents. Change anything before you run it.` },
          },
        ],
      }
    },
  },
  {
    id: 'so-far',
    on: ['run'],
    question: ({ replay }) => (replay.at !== null ? 'What can I tell from the run so far?' : 'What did the run show?'),
    answer: ({ s, replay, stage }) => {
      const { a, b } = answered(s, replay.at)
      const lost = read(s).lost.length
      return replay.at !== null
        ? { says: [`No verdict yet. ${s.current.label} has answered ${a} of ${s.cases.length} calls and ${s.candidate.label} ${b}. A call counts as lost only when every trial of it fails, so the count is read when the run ends.`], from: ['run'] }
        : {
            says: [`The run has ended, and the verdict is a ${s.verdict}. ${s.current.label} passed ${pct(s.current.passRate)} of trials and ${s.candidate.label} ${pct(s.candidate.passRate)}, and ${plural(lost, 'call')} ${lost === 1 ? 'is' : 'are'} lost on every trial.`],
            from: ['verdict'],
            then: elsewhere(stage, 'verdict', 'Open the verdict'),
          }
    },
  },
  {
    id: 'why',
    on: ['verdict', 'run', 'switch'],
    question: ({ s }) => (s.verdict !== 'no-go' ? null : s.candidate.passRate >= s.current.passRate ? 'Why is this a no-go when the pass rate went up?' : 'Why is this a no-go?'),
    answer: ({ s, stage }) => ({
      says: [
        `The average is made of different calls. ${pct(s.current.passRate)} to ${pct(s.candidate.passRate)} of trials is ${s.counts.fixed} calls fixed and ${s.counts['better-unsteady']} better, against ${s.counts.regression} lost on every trial and ${s.counts.unsteady} now unsteady.`,
        'The verdict is a no-go when any call that passed every time before fails every time now.',
      ],
      figure: moved(s),
      units: [{ label: 'Lost on every trial', ids: read(s).lost.map((c) => c.id) }],
      from: ['verdict'],
      then: elsewhere(stage, 'verdict', 'Open the verdict'),
    }),
  },
  {
    // The job map: the Stack's own sentence on where the switch gains and loses. Not offered while a replay runs.
    id: 'jobs',
    on: ['verdict', 'run'],
    question: ({ s, replay }) => (hasJobs(s) && replay.at === null ? 'Where does the switch help and where does it hurt?' : null),
    answer: ({ s, stage }) => ({ ...jobsAnswer(s), then: elsewhere(stage, 'verdict', 'Open the verdict') }),
  },
  {
    id: 'cannot-yet',
    on: ['fix', 'verdict'],
    question: ({ s }) => (s.failsToday?.count ? `What can ${modelName(s, s.failsToday.current)} not do yet?` : null),
    answer: ({ s, stage }) => ({ ...cannotYetAnswer(s), then: elsewhere(stage, 'fix', 'Open what needs you') }),
  },
  {
    id: 'causes',
    on: ['verdict', 'fix'],
    question: ({ s }) => (read(s).lost.length > 1 ? 'Which lost calls share a cause?' : null),
    answer: ({ s }) => {
      const lost = read(s).lost
      const groups = causes(s)
      const fields = lost.filter((c) => /^field /.test(c.after.reasons[0] ?? '')).length
      return {
        says: [
          `The ${lost.length} lost calls fall into ${plural(groups.length, 'cause')}. ${cap(numberWord(fields))} ${fields === 1 ? 'is' : 'are'} one field of a typed answer, the kind of field a product routes on.`,
          'None was rejected or cut off by the endpoint, so each one is what the model said.',
        ],
        units: groups.map((g) => ({ label: `${g.cause}, ${g.ids.length}`, ids: g.ids })),
        from: ['lost'],
      }
    },
  },
  {
    id: 'rewrite',
    on: ['verdict', 'fix'],
    question: ({ s }) => (read(s).arms.some((a) => a.arm === 'informed') ? 'What does the rewritten prompt win back, and what does it break?' : null),
    answer: ({ s, stage }) => {
      const r = read(s)
      const lost = r.lost.length
      const a = r.arms.find((x) => x.arm === 'informed')!
      const blind = r.arms.find((x) => x.arm === 'blind')
      const after = a.newly.length + a.still
      return {
        says: [
          `On the rewritten prompt ${a.back === lost ? `all ${lost}` : `${a.back} of the ${lost}`} lost calls pass every time again, and ${plural(a.newly.length, 'call')} that always passed now ${a.newly.length === 1 ? 'fails' : 'fail'} every time.`,
          a.accepted ? 'The replay is judged like any run and nothing is lost on it, so the rewrite is accepted.' : 'The replay is judged like any run, on every call and not only the ones the rewriter saw. It is still a no-go, so the rewrite is not accepted.',
          ...(blind ? [`A rewrite that was never shown the lost calls won back ${blind.back} of ${lost}.`] : []),
        ],
        figure: pair([lost, 'lost on the prompt as the product sends it'], [after, 'lost on the rewritten prompt']),
        units: a.newly.length ? [{ label: 'Newly lost', ids: a.newly }] : undefined,
        from: ['port'],
        then: elsewhere(stage, 'fix', 'Open the replay'),
      }
    },
  },
  {
    id: 'rule',
    on: ['fix'],
    question: ({ s }) => (s.rules.length && read(s).lost.length ? 'Would a request rule win the lost calls back?' : null),
    answer: ({ s }) => {
      const r = read(s)
      const f = r.breaks[0]
      const rule = f && s.rules.find((x) => x.feature === f.id)
      return {
        says: [
          `No. A request rule changes what is sent when the endpoint rejects a request or cuts the reply off, and none of the ${r.lost.length} lost calls was rejected or cut off.`,
          ...(f && rule ? [`The rule on file answers a different break. ${s.candidate.label} rejected ${f.title} on ${f.after.rejected} of ${f.after.trials} trials, and with the ${rule.rule} rule applied it passed ${rule.passed} of ${rule.trials}${rule.passed === rule.trials ? ', so the rule is accepted' : ', so the rule is not accepted'}.`] : []),
        ],
        from: ['lost', 'requests'],
      }
    },
  },
  {
    id: 'candidate',
    on: ['setup', 'switch'],
    question: ({ s }) => (s.alternatives.length > 1 ? 'Which candidate is worth a run?' : null),
    answer: ({ s }) => {
      const alts = alternatives(s)
      const clean = alts.filter((a) => a.lost === 0).length
      const named = alts.find((a) => a.named)
      return {
        says: [
          `On the lab’s own ${s.cases.length} calls, ${clean} of the ${alts.length} successors it recorded lost nothing against ${s.current.label}.${named ? ` ${named.label}, the successor ${s.lab.vendor} named, is ${named.lost === 0 ? 'one of them' : 'not one of them'}.` : ''}`,
          'That is the lab’s run on the lab’s calls. It ranks which runs are worth paying for on yours.',
        ],
        figure: {
          label: alts.map((a) => `${a.label}: ${altSays(s, a)}.`).join(' '),
          node: (
            <ul className="space-y-1.5 text-[14.5px] leading-snug">
              {alts.map((a) => (
                <li key={a.to}>
                  <Status tone={a.verdict === 'go' ? 'yes' : 'no'}>{a.label}</Status> <span className="text-ink-2">{altSays(s, a)}</span>
                </li>
              ))}
            </ul>
          ),
        },
        from: ['candidates'],
      }
    },
  },
  {
    id: 'trials',
    on: ['calls', 'setup'],
    question: ({ s }) => (s.trials > 1 ? `Why ${numberWord(s.trials)} trials a call? One would be cheaper.` : null),
    answer: ({ s }) => ({
      says: [
        `One run cannot tell a lost call from a call that passes only sometimes. Pair one run of each model here, in any of the ${s.oneRun.apparentLosses.length} ways, and ${s.oneRun.min === s.oneRun.max ? s.oneRun.min : `${s.oneRun.min} to ${s.oneRun.max}`} calls look lost. All ${s.trials} trials a side show ${read(s).lost.length}.`,
        ...(s.trialsSays ? [`The setting’s own note reads, “${s.trialsSays}”`] : []),
      ],
      from: ['one-run', 'settings'],
    }),
  },
  {
    id: 'checks',
    on: ['calls'],
    question: () => 'How do I know the checks catch a wrong answer?',
    answer: ({ s }) => ({
      says: [
        `The checks are proved before any model is paid for. ${s.planted.expectedPassed} of ${s.planted.expected} expected answers pass, and ${s.planted.wrongCaught} of ${s.planted.wrong} planted wrong answers are caught.`,
        'The proof runs offline and costs nothing, and no model does the grading.',
      ],
      from: ['checks'],
    }),
  },
  {
    id: 'elsewhere',
    on: ['switch'],
    question: () => 'Which of my other systems still call the model being retired?',
    answer: () => ({
      says: ['This station cannot see that. It reads one repository’s cases, the answers on file and their checks, and nothing outside them.'],
      from: [],
      notCovered: true,
    }),
  },
]

/** The context narrowed to the lab's recording, or nothing when the state is not one. */
const lab = (c: StationCtx<StageId, AnySample, Own>): C | null => (isLab(c.s) ? (c as unknown as C) : null)

export const ASK: NonNullable<StationSpec<StageId, AnySample, Own>['ask']> = {
  about: 'this switch',
  note: 'Prepared questions, answered from the lab’s recording.',
  records: (c) => {
    const r = lab(c)
    return r ? records(r) : []
  },
  questions: QUESTIONS.map((q) => ({
    ...q,
    question: (c) => {
      const r = lab(c)
      return r ? q.question(r) : null
    },
    answer: (c) => q.answer(lab(c)!),
  })),
}
