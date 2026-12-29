import type { AskRecord } from '../ask'
import type { AskQuestion, StationCtx, StationSpec } from '../station'
import { failedAnswer, restatedAnswer, said, stateRecords, trustAnswer, type Own } from './ask-parts'
import { criterionSays } from './live-stages'
import { isLab, label, landed, list, numberWord, plural, pts, read, usd, widestRestated, type LabSample, type Sample as AnySample } from './sample'
import type { StageId } from './spec'

/**
 * Ask on the Agent simulation station's recording: the lab's records as Ask reads them, and the prepared questions a
 * first-time reader asks of this run. Each answer is a function of the state, cites its records, and is checked
 * against them by the shell before it is shown.
 */

/** Every prepared answer here speaks of the lab's recording, so it is given only that. */
type Sample = LabSample
type C = StationCtx<StageId, Sample, Own>

/** The records Ask reads, in words: the state document's, and the lab's own repeat trials. */
export function records({ s, replay }: C): AskRecord[] {
  const t = s.lab.trials
  const p = s.lab.published
  return [
    ...stateRecords(s, replay.at),
    {
      id: 'lab-trials',
      label: 'the lab’s repeat trials of one pair',
      text: [
        ...t.map((x) => `${label(s, x.agent)} under ${label(s, x.simulator)}, ${plural(x.passed.length, 'trial')} of ${x.tasks} tasks: ${x.passed.join(', ')} passed, a swing of ${pts(x.swingPts)} points.`),
        t.length ? `The swings run from ${pts(Math.min(...t.map((x) => x.swingPts)))} to ${pts(Math.max(...t.map((x) => x.swingPts)))} points.` : '',
        `In τ²-bench’s own published runs of ${plural(p.agents, 'agent')}, ${plural(p.trials, 'trial')} each, one pair’s trials swung up to ${pts(p.maxSwingPts)} points.`,
      ]
        .filter(Boolean)
        .join(' '),
    },
  ]
}

const elsewhere = (stage: StageId, to: StageId, label: string) => (stage === to ? undefined : [{ label, go: to }])

const QUESTIONS: AskQuestion<StageId, Sample, Own>[] = [
  {
    id: 'winner',
    on: ['setup', 'run', 'verdict'],
    question: ({ replay }) => (replay.at !== null ? null : 'Which agent won?'),
    answer: ({ s, stage }) => {
      const r = read(s)
      return {
        says: [
          s.assay.winner ? `${label(s, s.assay.winner)} won.` : `No agent won. ${list(r.tops.filter((t) => t.n).map((t) => `${label(s, t.agent)} led under ${plural(t.n, 'simulated user')}`))}, so the winner depended on who played the customer.`,
          `The Stack’s verdict is ${s.assay.verdict}. ${said(s, s.assay.reason)}`,
        ],
        from: ['grid', 'verdict'],
        then: elsewhere(stage, 'verdict', 'Open the verdict'),
      }
    },
  },
  {
    id: 'why-none',
    on: ['run', 'verdict', 'fix'],
    question: ({ s, replay }) => (s.assay.verdict === 'none' && replay.at === null ? 'Why is there no winner?' : null),
    answer: ({ s, stage }) => {
      const r = read(s)
      return {
        says: [
          `A winner is named only when one agent tops every trusted simulated user by more than the noise, which is ${pts(s.assay.noisePts)} points here.`,
          said(s, s.assay.reason),
          r.failedCheck.length ? `${numberWord(r.failedCheck.length).replace(/^./, (x) => x.toUpperCase())} of the ${numberWord(r.checked.length)} simulated users failed the known-better check, so their leaderboards were set aside before the lead was read.` : 'Every simulated user passed the known-better check.',
        ],
        from: ['verdict', 'trust'],
        then: elsewhere(stage, 'verdict', 'Open the verdict'),
      }
    },
  },
  {
    id: 'trust',
    on: ['setup', 'tasks', 'verdict'],
    question: ({ s }) => (read(s).checked.length ? 'Which simulated users can I trust?' : null),
    answer: ({ s, stage }) => ({ ...trustAnswer(s), then: elsewhere(stage, 'verdict', 'Open the verdict') }),
  },
  {
    id: 'moved',
    on: ['run'],
    question: ({ replay }) => (replay.at !== null ? 'What can I tell from the run so far?' : 'How much did the simulated user move each agent’s score?'),
    answer: ({ s, replay }) => {
      const r = read(s)
      if (replay.at !== null) return { says: [`Nothing yet. ${landed(s, replay.at).size} of ${plural(r.cells, 'cell')} are on file. A leaderboard under one simulated user can be reversed by the next, so the verdict waits for every cell.`], from: ['run'] }
      const inside = r.spread.every((x) => x.pts <= s.assay.noisePts)
      return {
        says: [
          `With the agent held still, ${list(r.spread.map((x) => `${label(s, x.agent)} moved ${pts(x.pts)} points`))}, by the simulated user alone.`,
          `The noise in this grid is ${pts(s.assay.noisePts)} points${inside ? ', so every one of those moves is inside it' : ''}. One simulated user and one trial cannot pick between close agents.`,
        ],
        from: ['grid', 'verdict'],
      }
    },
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
    id: 'gate',
    on: ['verdict', 'gate'],
    question: () => 'What would a gate have caught?',
    answer: ({ s, stage }) => {
      const t = s.lab.trials
      const lo = Math.min(...t.map((x) => x.swingPts))
      const hi = Math.max(...t.map((x) => x.swingPts))
      return {
        says: [
          s.baseline ? 'A baseline is stored in this recording.' : 'Nothing in this recording. It compared agents once, stored no baseline, and so ran no gate.',
          `A gate compares the agent you have with the one you change it into. ${criterionSays(s.setup.gate)}`,
          ...(t.length ? [`The swing matters. In the lab’s repeat trials the same agent under the same simulated user moved ${lo === hi ? pts(lo) : `${pts(lo)} to ${pts(hi)}`} points between trials, with nothing changed.`] : []),
        ],
        from: ['gate', 'lab-trials'],
        then: elsewhere(stage, 'gate', 'Open the gate'),
      }
    },
  },
  {
    id: 'cost',
    on: ['setup', 'tasks', 'run', 'commands'],
    question: () => 'What did this run cost?',
    answer: ({ s }) => {
      const r = read(s)
      const sp = s.assay.spend
      return {
        says: [`${plural(r.onFile.length, 'cell')}, ${plural(sp.conversations, 'conversation')} and ${sp.calls} model calls, for ${usd(sp.usd)} on OpenRouter.`, 'On your own machine a run states its estimate before any call and stops starting cells at the spend stop you set.'],
        from: ['cost'],
      }
    },
  },
  {
    id: 'tasks',
    on: ['tasks'],
    question: () => 'Could a wrong ending slip through on these tasks?',
    answer: ({ s }) => ({
      says: [
        s.domain.validated ? 'The proof is on file.' : 'This recording cannot say. Its tasks are τ²-bench’s own retail set, which carries no planted wrong endings, so there was nothing of that kind to prove.',
        'On a domain of your own you plant plausible mistakes as wrong endings. Before any model is paid for, each task’s expected actions are replayed on your mocks and every planted wrong ending must be caught.',
      ],
      from: ['tasks'],
    }),
  },
  {
    id: 'real',
    on: ['verdict', 'gate'],
    question: () => 'Do these simulated users behave like real customers?',
    answer: () => ({
      says: ['This station cannot see that. The recording holds no real conversation, and the lab measured simulated users against each other and a known-better agent, never against people. On your own machine the Stack keeps real conversations beside your live path and reports the gaps.'],
      from: [],
      notCovered: true,
    }),
  },
]

/** The context narrowed to the lab's recording, or nothing when the state is not one. */
const lab = (c: StationCtx<StageId, AnySample, Own>): C | null => (isLab(c.s) ? (c as unknown as C) : null)

export const ASK: NonNullable<StationSpec<StageId, AnySample, Own>['ask']> = {
  about: 'this screening',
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
