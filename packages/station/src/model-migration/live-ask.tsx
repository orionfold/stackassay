import type { AskAnswer, AskRecord } from '../ask'
import type { AskQuestion, StationCtx, StationSpec } from '../station'
import { cannotYetAnswer, causes, hasJobs, jobRecords, jobsAnswer, moved, pair, type Own } from './ask-parts'
import { COMMANDS } from './commands'
import { nextOf, stageNow } from './live-stages'
import { cap, KINDS, numberWord, pct, plural, progress, read, type Sample } from './sample'
import type { StageId } from './spec'

/**
 * Ask on a buyer's own machine: the files in this repo as Ask reads them, and prepared questions answered from them at
 * whatever point the repo has reached. Nothing here is the lab's. Each answer cites its records and is held to the
 * same check as on the site: a number that is in no cited record keeps the answer back.
 */

type C = StationCtx<StageId, Sample, Own>
type Answer = AskAnswer<StageId>

/** The repo's files, in words: every figure an answer may give is in one of these. */
export function liveRecords({ s }: C): AskRecord[] {
  const r = read(s)
  const p = progress(s)
  const lost = r.lost
  const port = r.arms.find((a) => a.arm === 'informed')
  const out: AskRecord[] = [
    { id: 'status', label: 'what swap status reports', text: [s.status.why, ...s.status.waits, s.status.next ?? ''].join(' ') },
    {
      id: 'files',
      label: 'the answers on file',
      text: `${s.cases.length} cases, ${s.trials} trials each, ${p.want} answers a model. ${p.a} of ${p.want} answers by the model you run and ${p.b} of ${p.want} by the candidate are on file.`,
    },
    { id: 'settings', label: 'the Stack’s trials setting', text: `${s.trials} trials a call. ${s.trialsSays}` },
  ]
  if (s.planted.expected + s.planted.wrong > 0)
    out.push({
      id: 'checks',
      label: 'the proof of the checks',
      text: `${s.planted.expectedPassed} of ${s.planted.expected} expected answers pass and ${s.planted.wrongCaught} of ${s.planted.wrong} planted wrong answers are caught.`,
    })
  if (s.verdict !== 'none' && s.current && s.candidate)
    out.push({
      id: 'verdict',
      label: `the ${p.a + p.b} graded answers and the verdict`,
      text: [
        `${s.candidate.model} against ${s.current.model}: ${s.verdict}. ${s.reason}`,
        `${s.cases.length} calls, ${s.trials} trials each.`,
        `${s.current.model} passed ${pct(s.current.passRate)} of trials and ${s.candidate.model} ${pct(s.candidate.passRate)}.`,
        `${KINDS.map((k) => `${k.label} ${s.counts[k.kind] ?? 0}`).join(', ')}.`,
      ].join(' '),
    })
  if (lost.length)
    out.push({
      id: 'lost',
      label: `the failed checks on the ${plural(lost.length, 'lost call')}`,
      text: [
        ...lost.map((c) => `${c.id}: ${c.after.reasons.join('; ')}.`),
        `${plural(causes(s).length, 'cause')} in all.`,
        ...causes(s).map((g) => `${g.cause}: ${g.ids.length} (${g.ids.join(', ')}).`),
        `${lost.filter((c) => /^field /.test(c.after.reasons[0] ?? '')).length} are one field of a typed answer.`,
        `${lost.filter((c) => (c.after.rejected ?? 0) + (c.after.cut ?? 0) > 0).length} were rejected or cut off by the endpoint.`,
      ].join(' '),
    })
  if (s.oneRun)
    out.push({
      id: 'one-run',
      label: `the ${s.trials} trials of each model`,
      text: `${s.oneRun.apparentLosses.length} pairings of one run of each model show ${s.oneRun.min} to ${s.oneRun.max} calls that look lost. All ${s.trials} trials a side show ${lost.length}.`,
    })
  if (port)
    out.push({
      id: 'port',
      label: `the replay of all ${s.cases.length} calls on the rewritten prompt`,
      text: `Rewritten by ${s.port.by}: ${port.back} of ${lost.length} lost calls back, ${port.newly.length} newly lost (${port.newly.join(', ')}), ${port.newly.length + port.still} lost in all, ${port.accepted ? 'accepted' : 'not accepted'}.`,
    })
  if (s.adapted.length)
    out.push({
      id: 'requests',
      label: `the ${plural(s.adapted.length, 'request')} the endpoint rejected or cut off, and each rule’s replay`,
      text: s.adapted.map((a) => `${a.case}: ${a.on === 'rejected' ? 'rejected' : 'cut off'}; the ${a.rules.join(' and ')} rule, replayed: passed ${a.passed} of ${a.trials}, ${a.accepted ? 'accepted' : 'not accepted'}.`).join(' '),
    })
  return [...out, ...jobRecords(s)]
}

const elsewhere = (stage: StageId, to: StageId, label: string) => (stage === to ? undefined : [{ label, go: to }])
const EVERY: StageId[] = ['setup', 'calls', 'run', 'verdict', 'fix', 'switch']

const QUESTIONS: AskQuestion<StageId, Sample, Own>[] = [
  {
    id: 'next',
    on: [...EVERY, 'commands', 'settings'],
    question: () => 'What should I do next?',
    answer: ({ s, stage }) => {
      // A report is already on screen as the verdict, so the step that moves the work on is the verdict's own.
      const named = nextOf(s)
      const next = named?.verb === 'report' && s.verdict ? undefined : named
      const now = stageNow(s)
      const label = next ? (COMMANDS.verbs[next.verb]?.label ?? next.verb) : ''
      return {
        says: [s.status.why, ...(s.status.waits.length ? [`Waiting on you. ${s.status.waits.join('. ')}.`] : []), ...(next ? [`The next command is ${label}.`] : [])],
        from: ['status'],
        then: next ? [{ label: 'Open it in commands', command: { verb: next.verb, values: next.values, by: 'The command swap status names as next. Change anything before you run it.' } }] : named && s.verdict ? elsewhere(stage, s.verdict === 'go' ? 'switch' : 'fix', s.verdict === 'go' ? 'Go to the switch' : 'See what needs you') : elsewhere(stage, now.stage, 'Go to that stage'),
      }
    },
  },
  {
    // On Settings: what the one setting every run turns on does, from the Stack's own words for it.
    id: 'trials',
    on: ['settings', 'setup'],
    question: ({ s }) => (s.trials ? `What does ${s.trials} trials a call buy me?` : null),
    answer: ({ s }) => {
      const p = progress(s)
      return {
        says: [`This repo runs ${s.trials} trials a call. ${s.trialsSays}`, `With ${s.cases.length} cases that is ${p.want} answers a model, and each model is paid for every one of them.`],
        from: ['settings', 'files'],
      }
    },
  },
  {
    // A plan: the commands that take this repo from where it stands to a verdict, to run in order on one yes.
    id: 'to-verdict',
    on: ['setup', 'calls', 'run', 'commands'],
    question: ({ s }) => (s.cases.length && s.current && s.candidate && s.verdict === 'none' ? 'What would it take to get a verdict here?' : null),
    answer: ({ s }) => {
      const p = progress(s)
      const base = p.a < p.want
      return {
        says: [
          `${p.a} of ${p.want} answers by the model you run are on file, and ${p.b} of ${p.want} by the candidate. A verdict needs every trial of both.`,
          `The plan proves the checks, ${base ? 'records the model you run, ' : ''}then judges the candidate. A paid command states its estimate before it spends, and none starts past the stop you set.`,
        ],
        from: ['files'],
        plan: {
          steps: [
            { verb: 'validate', values: {}, why: 'Free and offline. It proves the checks catch a wrong answer before any model is paid for.' },
            ...(base ? [{ verb: 'baseline', values: {}, why: 'The answers of the model you run, kept on file. Once that model is retired they cannot be recorded again.' }] : []),
            { verb: 'assay', values: {}, why: 'The candidate on the same calls and trials, then the verdict.' },
          ],
        },
      }
    },
  },
  {
    id: 'so-far',
    on: ['run'],
    question: ({ s }) => (s.cases.length ? 'How far has the run got?' : null),
    answer: ({ s, stage }) => {
      const p = progress(s)
      const judged = s.verdict !== 'none'
      return {
        says: [
          `${p.a} of ${p.want} answers by the model you run are on file, and ${p.b} of ${p.want} by the candidate.`,
          judged ? `Every trial is in, and the verdict on them is a ${s.verdict}.` : 'A call counts as lost only when every trial of it fails, so there is no verdict until both models have answered every call.',
        ],
        from: ['files'],
        then: judged ? elsewhere(stage, 'verdict', 'Open the verdict') : undefined,
      }
    },
  },
  {
    id: 'why',
    on: ['verdict', 'run', 'switch'],
    question: ({ s }) => (s.verdict !== 'no-go' || !s.current || !s.candidate ? null : s.candidate.passRate >= s.current.passRate ? 'Why is this a no-go when the pass rate went up?' : 'Why is this a no-go?'),
    answer: ({ s, stage }) => ({
      says: [
        `${(s.candidate?.passRate ?? 0) >= (s.current?.passRate ?? 0) ? 'The average is made of different calls.' : 'The pass rate fell, and the verdict is on single calls.'} ${pct(s.current?.passRate ?? 0)} to ${pct(s.candidate?.passRate ?? 0)} of trials is ${s.counts.fixed} calls fixed and ${s.counts['better-unsteady']} better, against ${s.counts.regression} lost on every trial and ${s.counts.unsteady} now unsteady.`,
        'The verdict is a no-go when any call that passed every time before fails every time now.',
      ],
      figure: moved(s),
      units: [{ label: 'Lost on every trial', ids: read(s).lost.map((c) => c.id) }],
      from: ['verdict'],
      then: elsewhere(stage, 'verdict', 'Open the verdict'),
    }),
  },
  {
    id: 'jobs',
    on: ['verdict', 'run'],
    question: ({ s }) => (hasJobs(s) ? 'Where does the switch help and where does it hurt?' : null),
    answer: ({ s, stage }) => ({ ...jobsAnswer(s), then: elsewhere(stage, 'verdict', 'Open the verdict') }),
  },
  {
    id: 'cannot-yet',
    on: ['fix', 'verdict'],
    question: ({ s }) => (s.failsToday?.count ? `What can ${s.failsToday.current} not do yet?` : null),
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
      const refused = lost.filter((c) => (c.after.rejected ?? 0) + (c.after.cut ?? 0) > 0).length
      return {
        says: [
          `The ${lost.length} lost calls fall into ${plural(groups.length, 'cause')}. ${cap(numberWord(fields))} ${fields === 1 ? 'is' : 'are'} one field of a typed answer, the kind of field a product routes on.`,
          refused ? `${cap(numberWord(refused))} ${refused === 1 ? 'was' : 'were'} rejected or cut off by the endpoint, which a request rule may answer.` : 'None was rejected or cut off by the endpoint, so each one is what the model said.',
        ],
        units: groups.map((g) => ({ label: `${g.cause}, ${g.ids.length}`, ids: g.ids })),
        from: ['lost'],
      }
    },
  },
  {
    id: 'rewrite',
    on: ['verdict', 'fix'],
    question: ({ s }) => (read(s).lost.length && read(s).arms.some((a) => a.arm === 'informed') ? 'What does the rewritten prompt win back, and what does it break?' : null),
    answer: ({ s, stage }) => {
      const r = read(s)
      const lost = r.lost.length
      const a = r.arms.find((x) => x.arm === 'informed')!
      return {
        says: [
          `On the rewritten prompt ${a.back === lost ? `all ${lost}` : `${a.back} of the ${lost}`} lost calls pass every time again, and ${plural(a.newly.length, 'call')} that always passed now ${a.newly.length === 1 ? 'fails' : 'fail'} every time.`,
          a.accepted ? 'The replay is judged like any run and it holds, so the rewrite is accepted.' : 'The replay is judged like any run, on every call and not only the ones the rewriter saw. It does not hold, so the rewrite is not accepted.',
        ],
        figure: pair([lost, 'lost on the prompt as the product sends it'], [a.newly.length + a.still, 'lost on the rewritten prompt']),
        units: a.newly.length ? [{ label: 'Newly lost', ids: a.newly }] : undefined,
        from: ['port'],
        then: elsewhere(stage, 'fix', 'Open the replay'),
      }
    },
  },
  {
    id: 'trials',
    on: ['calls', 'setup'],
    question: ({ s }) => (s.trials > 1 ? `Why ${numberWord(s.trials)} trials a call? One would be cheaper.` : null),
    answer: ({ s }) => {
      const one = s.oneRun
      return {
        says: [
          one
            ? `One run cannot tell a lost call from a call that passes only sometimes. Pair one run of each model here, in any of the ${one.apparentLosses.length} ways, and ${one.min === one.max ? one.min : `${one.min} to ${one.max}`} ${one.max === 1 ? 'call looks' : 'calls look'} lost. All ${s.trials} trials a side show ${read(s).lost.length}.`
            : 'One run cannot tell a lost call from a call that passes only sometimes. A call counts as lost only when it passed every trial before and fails every trial now.',
          ...(s.trialsSays ? [`The setting’s own note reads, “${s.trialsSays}”`] : []),
        ],
        from: one ? ['one-run', 'settings'] : ['settings'],
      }
    },
  },
  {
    id: 'checks',
    on: ['calls'],
    question: ({ s }) => (s.planted.expected + s.planted.wrong > 0 ? 'How do I know the checks catch a wrong answer?' : null),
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
    answer: (): Answer => ({
      says: ['This station cannot see that. It reads one repository’s cases, the answers on file and their checks, and nothing outside them.'],
      from: [],
      notCovered: true,
    }),
  },
]


export const LIVE_ASK: NonNullable<StationSpec<StageId, Sample, Own>['ask']> = {
  about: 'this switch',
  note: 'A prepared question is answered from the files in this repo and calls no model.',
  records: liveRecords,
  questions: QUESTIONS,
  after: 'next',
}
