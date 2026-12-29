import { ArrowLeftRight, FileText, Play, Scale, Plug, Wrench } from 'lucide-react'
import type { ComponentType } from 'react'
import type { StationCtx, StationSpec } from '../station'
import type { Own } from './ask-parts'
import { COMMANDS } from './commands'
import { LIVE_ASK } from './live-ask'
import { LiveCalls, LiveFix, LiveRun, LiveSetup, LiveSwitch, LiveVerdict, liveWord, stageNow } from './live-stages'
import { caseOf, firstLine, whySteps, whyTitle } from './parts'
import { candidatesDiffer, plural, read, type Sample } from './sample'

/**
 * The Model migration station's spec: set up, your calls, the run, the verdict, what needs you and the switch. The
 * stages draw the repo's own files (./live-stages.tsx). The site hands in the lab's part (./lab-stages.tsx), and a
 * stage then draws the lab's recording in the lab's words. Every number, answer and failed check is read from the
 * Stack's state document as the Stack itself printed it.
 */
export const STAGE_IDS = ['setup', 'calls', 'run', 'verdict', 'fix', 'switch'] as const
export type StageId = (typeof STAGE_IDS)[number]

type C = StationCtx<StageId, Sample, Own>
type Spec = StationSpec<StageId, Sample, Own>

/** What only the site has: the stages as they speak of the lab's recording, Ask's prepared answers, the replay and the closing. */
export interface LabPart {
  bodies: Record<StageId, ComponentType<{ c: C }>>
  /** Where a stage of the recording stands, in a few words. The verdict's are the same on any files. */
  word: Record<Exclude<StageId, 'verdict'>, (c: C) => string>
  /** The call the verdict opens on, when the recording has one to prefer. */
  first: (s: Sample) => string | undefined
  ask: NonNullable<Spec['ask']>
  replay: NonNullable<Spec['replay']>
  closing: Spec['closing']
}

/** What the Model migration Stack fills in: six stages, a call as the unit, and the steps of one call's "why". */
export function makeSpec(lab?: LabPart): Spec {
  // A stage is the lab's only where the lab's part was handed in and the state is its recording.
  const on = (s: Sample) => (lab && s.lab ? lab : null)
  const body = (id: StageId, Live: ComponentType<{ c: C }>) =>
    function Stage({ c }: { c: C }) {
      const Lab = on(c.s)?.bodies[id]
      return Lab ? <Lab c={c} /> : <Live c={c} />
    }
  return {
    stack: 'model-migration',
    name: 'Model migration',
    job: 'A new model arrived, or yours has a retirement date. Here you replay your product’s own calls on the model you might move to, see which jobs it does better and which calls break, and switch when the verdict says go.',
    rail: { title: lab ? 'A switch, in six steps' : 'Your switch, in six steps', says: lab ? 'Each step shows where the recorded switch stood. Open any step.' : 'Each step shows where this repo stands. Open any step. The next one to do is marked.' },
    journey: lab ? 'The steps of a switch' : 'The steps of a switch, in this repo',
    unit: { noun: 'call', home: 'verdict', kind: (s, id) => s.cases.find((c) => c.id === id)?.kind },
    why: {
      icon: Scale,
      title: whyTitle,
      lede: (s, id) => {
        const c = caseOf(s, id)
        return c ? firstLine(c) : ''
      },
      steps: (s, id, open) => {
        const c = caseOf(s, id)
        return c ? whySteps(s, c, open) : []
      },
    },
    own: (s) => ({ trials: s.trials, filter: 'all', routes: { triage: 'current', tools: 'current' }, serve: {} }),
    now: (s) => (s.lab ? null : stageNow(s)),
    replay: lab?.replay,
    closing: lab?.closing ?? { says: () => '', href: '', label: '' },
    // Ask answers from the lab's recording on the site, and from the repo's own files on a buyer's machine.
    ask: lab?.ask ?? LIVE_ASK,
    commands: COMMANDS,
    // The Guide is read from this repo's own files. The lab's recording has no journey of a reader's own.
    guide: lab ? undefined : (s) => s.guide,
    stages: [
      { id: 'setup', label: 'Set up', icon: Plug, slot: 'setup', status: 'adopt', word: (c) => on(c.s)?.word.setup(c) ?? liveWord.setup(c.s), tone: ({ s }) => (s.lab || (s.current && s.candidate) ? 'ok' : 'none'), Body: body('setup', LiveSetup) },
      { id: 'calls', label: 'Your calls', icon: FileText, slot: 'units', status: 'adopt', word: (c) => on(c.s)?.word.calls(c) ?? liveWord.calls(c.s), tone: ({ s }) => (s.cases.length ? 'ok' : 'none'), Body: body('calls', LiveCalls) },
      {
        id: 'run',
        label: 'The run',
        icon: Play,
        slot: 'run',
        status: 'prove',
        word: (c) => on(c.s)?.word.run(c) ?? liveWord.run(c.s),
        tone: ({ s, replay }) => (!s.lab ? liveWord.runTone(s) : replay.at !== null ? 'now' : 'ok'),
        // A call opens beside the grid here too, and none is open until a tile is chosen.
        units: {},
        Body: body('run', LiveRun),
      },
      {
        id: 'verdict',
        label: 'The verdict',
        icon: Scale,
        slot: 'verdict',
        status: 'prove',
        // The journey's word is the verdict over every candidate the config names, which is what status reports. Where
        // the drawn candidate's own verdict is another word, the journey says how many candidates it is over.
        word: ({ s }) => (candidatesDiffer(s) ? `${s.overall.verdict === 'none' ? 'no verdict yet' : s.overall.verdict} over ${plural(s.overall.candidates.length, 'candidate')}` : s.verdict === 'no-go' ? `no-go, ${read(s).lost.length} lost` : s.verdict === 'none' ? 'no verdict yet' : s.verdict),
        tone: ({ s }) => (s.overall.verdict === 'go' ? 'ok' : s.overall.verdict === 'none' ? 'none' : 'no'),
        units: { first: (s) => on(s)?.first(s) ?? (read(s).lost[0] ?? s.cases[0])?.id },
        Body: body('verdict', LiveVerdict),
      },
      { id: 'fix', label: 'What needs you', icon: Wrench, slot: 'fix', status: 'fix', word: (c) => on(c.s)?.word.fix(c) ?? liveWord.fix(c.s), Body: body('fix', LiveFix) },
      { id: 'switch', label: 'Switch and watch', icon: ArrowLeftRight, slot: 'running', status: 'watch', word: (c) => on(c.s)?.word.switch(c) ?? liveWord.switch(c.s, c.own), Body: body('switch', LiveSwitch) },
    ],
  }
}
