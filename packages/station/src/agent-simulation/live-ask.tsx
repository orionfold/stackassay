import type { AskAnswer, AskRecord } from '../ask'
import type { AskQuestion, StationCtx, StationSpec } from '../station'
import { failedAnswer, restatedAnswer, stateRecords, trustAnswer, type Own } from './ask-parts'
import { COMMANDS } from './commands'
import { criterionSays, nextOf, stageNow } from './live-stages'
import { label, list, pct, plural, pts, read, usd, widestRestated, type Sample } from './sample'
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
  return [{ id: 'status', label: 'what sim status reports', text: [s.status.why, ...s.status.waits, s.status.next ?? ''].join(' ') }, ...stateRecords(s)]
}

const elsewhere = (stage: StageId, to: StageId, label: string) => (stage === to ? undefined : [{ label, go: to }])
const EVERY: StageId[] = ['setup', 'tasks', 'run', 'verdict', 'fix', 'gate']

const QUESTIONS: AskQuestion<StageId, Sample, Own>[] = [
  {
    id: 'next',
    on: [...EVERY, 'commands', 'settings'],
    question: () => 'What should I do next?',
    answer: ({ s, stage }) => {
      const next = nextOf(s)
      const now = stageNow(s)
      const name = next ? (COMMANDS.verbs[next.verb]?.label ?? next.verb) : ''
      return {
        says: [s.status.why, ...(s.status.waits.length ? [`Waiting on you. ${s.status.waits.join('. ')}.`] : []), ...(next ? [`The next command is ${name}.`] : [])],
        from: ['status'],
        then: next ? [{ label: 'Open it in commands', command: { verb: next.verb, values: next.values, by: 'The command sim status names as next. Change anything before you run it.' } }] : elsewhere(stage, now.stage, 'Go to that stage'),
      }
    },
  },
  {
    // A plan: the commands that take this repo from where it stands to a verdict, to run in order on one yes.
    id: 'to-verdict',
    on: ['setup', 'tasks', 'run', 'commands'],
    question: ({ s }) => (!s.assay && s.setup.cells.length ? 'What would it take to get a verdict here?' : null),
    answer: ({ s }) => {
      const u = s.setup
      const proved = Boolean(s.domain.validated?.ok && s.domain.validated.current !== false)
      return {
        says: [
          `Today’s settings make ${plural(u.cells.length, 'cell')} and ${plural(u.cells.reduce((n, x) => n + x.conversations, 0), 'conversation')}, and the Stack’s own estimate for them is ${usd(u.estimateUsd)}.`,
          `The plan ${proved || s.domain.builtIn ? '' : 'proves the tasks, then '}runs the grid and ends with a verdict. The run states its estimate before it spends, and no cell starts past the stop you set.`,
        ],
        from: ['setup'],
        plan: {
          steps: [
            ...(proved || s.domain.builtIn ? [] : [{ verb: 'validate', values: {}, why: 'Free and offline. It proves every planted wrong ending is caught before any model is paid for.' }]),
            { verb: 'assay', values: {}, why: 'Every agent under every simulated user, the known-better check, then the verdict.' },
          ],
        },
      }
    },
  },
  {
    id: 'so-far',
    on: ['run'],
    question: ({ s }) => (read(s).cells ? 'How far has the run got?' : null),
    answer: ({ s, stage }) => {
      const r = read(s)
      return {
        says: [`${r.done} of ${plural(r.cells, 'cell')} are on file.`, s.assay ? (r.done < r.cells ? 'The same command takes up the cells that are missing. A verdict read now rests on the ones on file.' : 'Every cell is in, and the verdict was read from all of them.') : 'Nothing has run yet.'],
        from: ['run'],
        then: s.assay ? elsewhere(stage, 'verdict', 'Open the verdict') : undefined,
      }
    },
  },
  {
    id: 'winner',
    on: ['run', 'verdict'],
    question: ({ s }) => (s.assay ? 'Which agent won?' : null),
    answer: ({ s, stage }): Answer => {
      const a = s.assay!
      const r = read(s)
      const led = r.tops.filter((t) => t.n)
      return {
        says: [a.winner ? `${label(s, a.winner)} won.` : a.verdict === 'yes' ? 'One agent ran, and its scores can be trusted.' : `No agent won.${led.length > 1 ? ` ${list(led.map((t) => `${label(s, t.agent)} led under ${plural(t.n, 'simulated user')}`))}.` : ''}`, `The verdict is ${a.verdict}. ${a.reason}`],
        from: ['grid', 'verdict'],
        then: elsewhere(stage, 'verdict', 'Open the verdict'),
      }
    },
  },
  {
    id: 'trust',
    on: ['setup', 'verdict'],
    question: ({ s }) => (read(s).checked.length ? 'Which simulated users can I trust?' : null),
    answer: ({ s, stage }) => ({ ...trustAnswer(s), then: elsewhere(stage, 'verdict', 'Open the verdict') }),
  },
  {
    id: 'failed',
    on: ['verdict', 'fix'],
    question: ({ s }) => (s.conversations.failed ? 'What failed, and whose fault was it?' : null),
    answer: ({ s, stage }) => failedAnswer(s, stage),
  },
  {
    id: 'restated',
    on: ['fix'],
    question: ({ s }) => (widestRestated(s) ? 'What do the pass rates look like with the simulated user’s failures and the task’s set aside?' : null),
    answer: ({ s }) => restatedAnswer(s),
  },
  {
    id: 'proof',
    on: ['tasks'],
    question: ({ s }) => (read(s).tasks ? 'How do I know a task can fail?' : null),
    answer: ({ s }): Answer => {
      const v = s.domain.validated
      return {
        says: [
          v
            ? `Validate replayed ${plural(v.tasks, 'task')} on the mocks, and ${v.wrongCaught} of ${v.wrong} planted wrong endings are caught${v.current === false ? '. The domain has changed since, so prove it again' : ''}.`
            : s.domain.builtIn
              ? 'These are τ²-bench’s own retail tasks, which carry no planted wrong endings, so nothing of that kind is proved here.'
              : `Nothing is proved yet. ${plural(s.domain.wrongEndings, 'planted wrong ending')} ${s.domain.wrongEndings === 1 ? 'is' : 'are'} on file.`,
          'A planted wrong ending is a plausible mistake. The proof is offline and free: each task’s expected actions are replayed on your mocks, and every wrong ending must be caught.',
        ],
        from: ['tasks'],
        then: v || s.domain.builtIn ? undefined : [{ label: 'Open it in commands', command: { verb: 'validate', values: {}, by: 'The free, offline proof. Change anything before you run it.' } }],
      }
    },
  },
  {
    id: 'gate',
    on: ['gate'],
    question: ({ s }) => (s.gate ? 'Did the changed agent hold against the baseline?' : s.baseline ? 'What does the stored baseline hold?' : 'What would a baseline store?'),
    answer: ({ s }): Answer => {
      const g = s.gate
      const b = s.baseline
      if (g)
        return {
          says: [
            `${g.verdict === 'yes' ? 'It held.' : g.verdict === 'no' ? 'No, it is a regression.' : 'There is no verdict.'} ${g.reason}`,
            ...g.simulators.map((x) => `Under ${label(s, x.simulator)} the baseline passed ${pct(x.baselineMean)} and the candidate ${x.candidateMean === null ? 'did not run' : pct(x.candidateMean)}; a drop counts above ${pts(x.thresholdPts)} points.`),
            g.lostTasks.length ? `${plural(g.lostTasks.length, 'task')} passed every baseline trial and failed every trial now.` : 'No task was lost.',
          ],
          units: undefined,
          from: ['gate'],
        }
      if (b)
        return {
          says: [`${label(s, b.agent)} on ${plural(b.tasks.length, 'task')}, ${plural(b.trials, 'trial')}. ${b.simulators.map((x) => `Under ${label(s, x.simulator)} its trials passed ${x.trialRates.map(pct).join(', ')}, a swing of ${pts(x.swingPts)} points.`).join(' ')}`, criterionSays(b.criterion), 'No gate has run against it yet.'],
          from: ['gate'],
        }
      return {
        says: ['The agent you have now under every simulated user, on two trials or more, with each trial’s pass rate, the swing between trials and how many trials each task passed. You commit the file.', `${criterionSays(s.setup.gate)} That is the criterion in the config now, and it is written into the baseline when it is stored.`],
        from: ['gate'],
        then: [{ label: 'Open it in commands', command: { verb: 'baseline', values: { 'dry-run': true }, by: 'The baseline’s own dry run, which states the estimate and spends nothing.' } }],
      }
    },
  },
  {
    id: 'real',
    on: ['verdict'],
    question: () => 'Do these simulated users behave like my customers?',
    answer: ({ s }): Answer => {
      const f = s.fidelity
      const n = s.transcripts.conversations
      return {
        says: [
          f ? `The simulated conversations were compared with ${plural(f.real.n, 'real conversation')}. ${f.note}` : n ? `Not known yet. ${plural(n, 'real conversation')} ${n === 1 ? 'is' : 'are'} on file, and no comparison has run.` : 'Not known yet. No real conversation is on file, and a pass rate cannot say.',
          'The comparison reports gaps per simulated user on turns, the mix of actions and who supplies information. It has no pass mark of its own.',
        ],
        from: ['real'],
      }
    },
  },
]

export const LIVE_ASK: NonNullable<StationSpec<StageId, Sample, Own>['ask']> = {
  about: 'this screening',
  note: 'A prepared question is answered from the files in this repo and calls no model.',
  records: liveRecords,
  questions: QUESTIONS,
  after: 'next',
}
