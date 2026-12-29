import { FileText, GitPullRequest, MessagesSquare, Play, Plug, Scale, Wrench } from 'lucide-react'
import type { ComponentType } from 'react'
import type { StationCtx, StationSpec } from '../station'
import { COMMANDS } from './commands'
import { LIVE_ASK } from './live-ask'
import { LiveFix, LiveGate, LiveRun, LiveSetup, LiveTasks, LiveVerdict, liveWord, stageNow } from './live-stages'
import { whyLede, whySteps, whyTitle, type Own } from './parts'
import { unitId, unitOf, type Sample } from './sample'

/**
 * The Agent simulation station's spec: set up, the tasks, the run, the verdict, the fix and the gate. The stages draw
 * the repo's own files (./live-stages.tsx). The site hands in the lab's part (./lab-stages.tsx), and a stage then
 * draws the lab's recording in the lab's words. Every number, message and cause is read from the Stack's state
 * document as the Stack itself printed it.
 */
export const STAGE_IDS = ['setup', 'tasks', 'run', 'verdict', 'fix', 'gate'] as const
export type StageId = (typeof STAGE_IDS)[number]

type C = StationCtx<StageId, Sample, Own>
type Spec = StationSpec<StageId, Sample, Own>

/** What only the site has: the stages as they speak of the lab's recording, Ask's prepared answers, the replay and the closing. */
export interface LabPart {
  bodies: Record<StageId, ComponentType<{ c: C }>>
  /** Where a stage of the recording stands, in a few words. */
  word: Record<StageId, (c: C) => string>
  ask: NonNullable<Spec['ask']>
  replay: NonNullable<Spec['replay']>
  closing: Spec['closing']
}

/** What the Agent simulation Stack fills in: six stages, a conversation as the unit, and the steps of one conversation's "why". */
export function makeSpec(lab?: LabPart): Spec {
  // A stage is the lab's only where the lab's part was handed in and the state is its recording.
  const on = (s: Sample) => (lab && s.lab ? lab : null)
  const body = (id: StageId, Live: ComponentType<{ c: C }>) =>
    function Stage({ c }: { c: C }) {
      const Lab = on(c.s)?.bodies[id]
      return Lab ? <Lab c={c} /> : <Live c={c} />
    }
  return {
    stack: 'agent-simulation',
    name: 'Agent simulation',
    job: 'Before your support agent meets customers, simulated ones meet it here. You run your agent on your own tools and tasks under several simulated users, see which of them can be trusted, read why a conversation failed, and gate the next change.',
    rail: { title: lab ? 'A screening, in six steps' : 'Your screening, in six steps', says: lab ? 'Each step shows where the recorded screening stood. Open any step.' : 'Each step shows where this repo stands. Open any step. The next one to do is marked.' },
    journey: lab ? 'The steps of a screening' : 'The steps of a screening, in this repo',
    unit: { noun: 'conversation', home: 'fix', kind: (s, id) => unitOf(s, id)?.cause ?? undefined },
    why: {
      icon: MessagesSquare,
      title: whyTitle,
      lede: whyLede,
      steps: (s, id) => {
        const c = unitOf(s, id)
        return c ? whySteps(s, c) : []
      },
    },
    own: () => ({ task: null, cell: null, cause: 'all' }),
    now: (s) => (s.lab ? null : stageNow(s)),
    replay: lab?.replay,
    closing: lab?.closing ?? { says: () => '', href: '', label: '' },
    // Ask answers from the lab's recording on the site, and from the repo's own files on a buyer's machine.
    ask: lab?.ask ?? LIVE_ASK,
    commands: COMMANDS,
    // The Guide is read from this repo's own files. The lab's recording has no journey of a reader's own.
    guide: lab ? undefined : (s) => s.guide,
    stages: [
      { id: 'setup', label: 'Set up', icon: Plug, slot: 'setup', status: 'adopt', word: (c) => on(c.s)?.word.setup(c) ?? liveWord.setup(c.s), tone: ({ s }) => (s.setup.agents.length && s.setup.simulators.length ? 'ok' : 'none'), Body: body('setup', LiveSetup) },
      { id: 'tasks', label: 'The tasks', icon: FileText, slot: 'units', status: 'adopt', word: (c) => on(c.s)?.word.tasks(c) ?? liveWord.tasks(c.s), tone: ({ s }) => (s.domain.tasks.length + s.domain.tasksLeft || s.assay ? 'ok' : 'none'), Body: body('tasks', LiveTasks) },
      { id: 'run', label: 'The run', icon: Play, slot: 'run', status: 'prove', word: (c) => on(c.s)?.word.run(c) ?? liveWord.run(c.s), tone: ({ s, replay }) => (!s.lab ? liveWord.runTone(s) : replay.at !== null ? 'now' : 'ok'), Body: body('run', LiveRun) },
      { id: 'verdict', label: 'The verdict', icon: Scale, slot: 'verdict', status: 'prove', word: (c) => on(c.s)?.word.verdict(c) ?? liveWord.verdict(c.s), tone: ({ s }) => liveWord.verdictTone(s), Body: body('verdict', LiveVerdict) },
      {
        id: 'fix',
        label: 'The fix',
        icon: Wrench,
        slot: 'fix',
        status: 'fix',
        word: (c) => on(c.s)?.word.fix(c) ?? liveWord.fix(c.s),
        // A failed conversation opens beside the list here: the first one carried with its words.
        units: { first: (s) => (s.conversations.shown[0] ? unitId(s.conversations.shown[0]) : undefined) },
        Body: body('fix', LiveFix),
      },
      { id: 'gate', label: 'The gate', icon: GitPullRequest, slot: 'running', status: 'watch', word: (c) => on(c.s)?.word.gate(c) ?? liveWord.gate(c.s), tone: ({ s }) => liveWord.gateTone(s), Body: body('gate', LiveGate) },
    ],
  }
}
