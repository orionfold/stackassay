import { OutcomeFirst } from '../outcome'
import { Panel } from '@stackassay/lab-kit'
import { hubUrl, ScenePanel } from '@stackassay/pages'
import { BookOpen, FileText, FlaskConical, GitPullRequest, Play, Repeat, RotateCcw, Scale, Square, Wrench } from 'lucide-react'
import { useMemo } from 'react'
import { Act, Answer, Meter, NextBar, Part, Row, StageHead } from '../shell'
import { Beside, Closing, ClosingLink, type StationCtx } from '../station'
import { ASK } from './ask'
import { said } from './ask-parts'
import { BaselinePart, criterionSays, DomainParts, FailedList, FidelityPart, Leaders, liveWord, Proof, RunGrid, SetupRows, TriagePart, TrustPart, WhatToChange } from './live-stages'
import { AgentCornersPart, RULES_NOTE, Say, type Own } from './parts'
import { putOn, cap, isLab, label, landed, list, longDate, numberWord, plural, pts, read, recordedOrder, usd, type LabSample, type Sample } from './sample'
import { screeningScene } from './scene'
import type { LabPart, StageId } from './spec'

/**
 * The six stages on the lab's recorded grid, for the site: every word here that speaks of the lab, its recording, its
 * repeat trials or a replay. Nothing here calls a model, runs a command or writes a file. A buyer's own page does not
 * carry this file (./live-stages.tsx draws the same stages on the repo's own files).
 */

type C = StationCtx<StageId, Sample, Own>

/** The lab's recording, for the bodies that speak of it. A stage draws one of these only when the state is one. */
const ofLab = (s: Sample): LabSample => {
  if (!isLab(s)) throw new Error('not the lab’s recording')
  return s
}

/** Outside research the lab cites. It is other people’s measurement on other tasks, and is said to be wherever it is shown. */
export const CITED = {
  title: 'Mind the Sim2Real Gap in User Simulation for Agentic Tasks',
  who: 'Zhou, Neubig, Sap et al.',
  url: 'https://arxiv.org/html/2603.11245v2',
  says: 'Across 165 τ-bench tasks, agents succeeded 63.6% of the time with 451 real people and up to 77.8% with simulated users.',
}

/* 1. Set up */

function LabSetup({ c }: { c: C }) {
  const s = ofLab(c.s)
  const r = read(s)
  const scene = useMemo(() => screeningScene(s), [s])
  return (
    <div className="space-y-8">
      <StageHead title={`${cap(numberWord(r.grid.agents.length))} agents, ${numberWord(r.grid.simulators.length)} simulated users, one grid`}>
        <p>
          The lab named {numberWord(r.grid.agents.length)} agents and {numberWord(r.grid.simulators.length)} simulated users and ran every agent under every one of them, on the same {r.tasks} retail tasks. On your own machine this is where you name the agent you ship, behind its endpoint, and who plays its customers.
        </p>
      </StageHead>
      <ScenePanel scene={scene} frameTitle="The screening as a diagram: each simulated user is handed a task’s scenario and talks to each agent, the agent’s tool calls are answered by mocks, and the end-state check gives the verdict" />
      {c.s.outcome && <OutcomeFirst title="What the screening is for" outcome={c.s.outcome} outcomes={c.outcomes} />}
      <SetupRows c={c} env={false}>
        <Row title="This recording" icon={FlaskConical} note={`Recorded on ${longDate(s.lab.recordedOn)}.`}>
          <p className="text-[15.5px] text-ink-2">
            {s.lab.says} The tasks are τ²-bench {s.lab.tau2}’s retail set. One simulated user, {label(s, 'plan')}, was reached through a subscription in place of a metered key, which the Stack calls a flat-plan endpoint. What you see is the Stack’s own reading of the lab’s files.
          </p>
        </Row>
      </SetupRows>
      <NextBar>
        <Act primary icon={FileText} onClick={() => c.go('tasks')}>
          Next, the tasks
        </Act>
      </NextBar>
    </div>
  )
}

/* 2. The tasks */

function LabTasks({ c }: { c: C }) {
  const s = ofLab(c.s)
  const r = read(s)
  return (
    <div className="space-y-8">
      <StageHead title={`${r.tasks} retail tasks, the same for every agent`}>
        <p>
          A task is a scenario the simulated user is handed and the actions a correct agent takes. The lab ran τ²-bench’s own retail tasks, so every cell of the grid faced the same {r.tasks}. On your own machine this stage holds your tools, your tasks and the wrong endings you plant.
        </p>
      </StageHead>
      <Panel className="space-y-3 px-5 py-4">
        <Proof s={s} />
        <Say>Pick a task to read what the simulated user was told and what a correct agent does. The agent never sees the scenario.</Say>
      </Panel>
      <DomainParts c={c} />
      <NextBar>
        <Act primary icon={Play} onClick={() => c.go('run')}>
          Next, the run
        </Act>
      </NextBar>
    </div>
  )
}

/* 3. The run */

function LabRun({ c }: { c: C }) {
  const { replay } = c
  const s = ofLab(c.s)
  const a = s.assay
  const order = recordedOrder(a.cells)
  const on = landed(s, replay.at)
  const running = replay.at !== null
  const spent = order.filter((x) => on.has(x.id)).reduce((n, x) => n + (x.usd ?? 0), 0)
  const convs = order.filter((x) => on.has(x.id)).reduce((n, x) => n + x.conversations, 0)
  return (
    <div className="space-y-8">
      <StageHead title="The run, replayed">
        <p>
          {running
            ? 'Cells land in the order the lab recorded them. Each is one agent under one simulated user on every task.'
            : `The lab’s grid finished on ${longDate(s.lab.recordedOn)}. ${plural(order.length, 'cell')} and ${plural(a.spend.conversations, 'conversation')} are on file. Replay it to watch the cells land.`}
        </p>
      </StageHead>
      <Panel className="px-5 py-4">
        <Meter label="Cells on file" value={on.size} max={order.length} text={`${on.size} of ${order.length} cells`} />
        <Meter label="Conversations" value={convs} max={a.spend.conversations} text={`${convs} of ${a.spend.conversations}`} />
        <Meter label="Cost of the calls" value={spent} max={a.spend.usd} text={`${usd(spent)} of ${usd(a.spend.usd)}`} />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {running ? (
            <Act icon={Square} onClick={replay.stop}>
              Stop the replay
            </Act>
          ) : (
            <Act icon={RotateCcw} onClick={replay.start}>
              Replay the run
            </Act>
          )}
          <span className="text-[15.5px] text-ink-2">A replay of recorded cells. On your machine the grid fills as your providers answer, and a stop ends the run at the next cell.</span>
        </div>
        <p className="mt-3 text-[15.5px] text-ink-2" aria-live="polite">
          {running ? 'A leaderboard under one simulated user can be reversed by the next, so the verdict waits for every cell.' : `Verdict: ${a.verdict}. ${a.spend.calls} model calls were made, and every conversation is kept beside its cell.`}
        </p>
      </Panel>
      <RunGrid c={c} on={running ? on : undefined} />
      <NextBar>
        <Act primary icon={Scale} onClick={() => c.go('verdict')}>
          Next, the verdict
        </Act>
      </NextBar>
    </div>
  )
}

/* 4. The verdict */

function LabVerdict({ c }: { c: C }) {
  const s = ofLab(c.s)
  const a = s.assay
  const r = read(s)
  const led = r.tops.filter((t) => t.n)
  return (
    <div className="space-y-8">
      <div className="grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]" data-verdict-row>
        <Answer
          tone={a.verdict === 'yes' ? 'yes' : 'no'}
          word={a.winner ? `${label(s, a.winner)} wins` : 'No winner, though every agent led somewhere'}
          mark={a.verdict}
          actions={
            <Act primary icon={Wrench} onClick={() => c.go('fix')}>
              See why conversations failed
            </Act>
          }
        >
          <p className="mt-2.5 text-[15.5px] leading-relaxed text-ink-2">
            <span className="sr-only">{a.verdict === 'yes' ? 'Yes.' : a.verdict === 'no' ? 'No.' : 'None.'} </span>
            {said(s, a.reason)}
          </p>
          {!a.winner && led.length > 1 && (
            <p className="mt-2 text-[15.5px] leading-relaxed text-ink-2">
              {list(led.map((t) => `${label(s, t.agent)} led under ${numberWord(t.n)} simulated ${t.n === 1 ? 'user' : 'users'}`))}. A team that screened with one of them would have named a winner that the next one reverses.
            </p>
          )}
        </Answer>
        <Leaders s={s} cell />
      </div>
      <AgentCornersPart s={s} />
      <TrustPart s={s} />
      <FidelityPart c={c} actions={false} />
      <Part title="What others measured against real people" icon={BookOpen}>
        <Panel className="space-y-2 px-5 py-4">
          <Say>
            This is cited research, and none of it is the lab’s data. {CITED.says} The lab never ran these simulated users against people, so nothing on this page says which of them is closest to a customer.
          </Say>
          <p className="text-[15px]">
            <a href={CITED.url} className="text-accent underline underline-offset-[3px] hover:text-ink">
              {CITED.title}
            </a>
            <span className="text-ink-2">, {CITED.who}</span>
          </p>
        </Panel>
      </Part>
      <NextBar>
        <Act primary icon={Wrench} onClick={() => c.go('fix')}>
          Next, the fix
        </Act>
        <Closing c={c} />
      </NextBar>
    </div>
  )
}

/* 5. The fix */

function LabFix({ c }: { c: C }) {
  const s = ofLab(c.s)
  const v = s.conversations
  const t = s.triage
  return (
    <div className="space-y-8">
      <StageHead title={`${v.failed} conversations failed. Read one before you blame the agent`}>
        <p>
          Every conversation of the grid is kept in its own words.{' '}
          {t ? `The Stack’s rules read the ${t.failed} that failed and put ${putOn(t.totals)}. ${t.totals.unclear} have no cause named.` : 'Triage has not read them.'} {RULES_NOTE}
        </p>
      </StageHead>
      {v.shown.length > 0 && (
        <Beside c={c} idle="Open a conversation and it opens here, a step at a time: what the customer wanted, the words, what the check found and whose fault the rules say it was.">
          <FailedList c={c} />
        </Beside>
      )}
      <TriagePart s={s} />
      <WhatToChange s={s} />
      <NextBar>
        <Act primary icon={GitPullRequest} onClick={() => c.go('gate')}>
          Next, the gate
        </Act>
      </NextBar>
    </div>
  )
}

/* 6. The gate */

/** The lab's repeat trials: one agent under one simulated user, several trials with nothing changed. */
function RepeatTrials({ s }: { s: LabSample }) {
  const t = s.lab.trials
  const p = s.lab.published
  if (!t.length) return null
  return (
    <Part title="How far one pair moves with nothing changed" icon={Repeat}>
      <Panel className="space-y-3 px-5 py-4">
        <Say>
          The lab also ran each agent {numberWord(t[0].passed.length)} times under one simulated user, {label(s, t[0].simulator)}, on the same {t[0].tasks} tasks. These are separate runs from the grid on this page. Nothing changed between trials, and the pass rate still moved.
        </Say>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-[15.5px]">
            <thead>
              <tr className="text-left text-[13.5px] text-ink-3">
                <th scope="col" className="py-1.5 pr-3 font-semibold">
                  Agent
                </th>
                <th scope="col" className="py-1.5 pr-3 font-semibold">
                  Tasks passed, each trial
                </th>
                <th scope="col" className="py-1.5 font-semibold">
                  Swing between trials
                </th>
              </tr>
            </thead>
            <tbody>
              {t.map((x) => (
                <tr key={x.agent} className="border-t border-line">
                  <th scope="row" className="py-2 pr-3 text-left font-semibold text-ink">
                    {label(s, x.agent)}
                  </th>
                  <td className="py-2 pr-3 font-mono text-[14.5px]">
                    {x.passed.join(', ')} of {x.tasks}
                  </td>
                  <td className="py-2 font-mono text-[14.5px]">{pts(x.swingPts)} points</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Say>
          In τ²-bench’s own published runs on these tasks, {plural(p.agents, 'agent')} at {plural(p.trials, 'trial')} each, one pair’s trials swung up to {pts(p.maxSwingPts)} points. That is why a baseline needs two trials or more, and why a drop has to beat the baseline’s own swing before it counts.
        </Say>
      </Panel>
    </Part>
  )
}

function LabGate({ c }: { c: C }) {
  const s = ofLab(c.s)
  return (
    <div className="space-y-8">
      <StageHead title="No gate ran in this recording">
        <p>
          The lab compared agents once. It stored no baseline and changed no agent, so there is no gate to show, and this page shows none. On your own machine this stage holds the baseline of the agent you have, the changed agent against it, and the tasks it lost.
        </p>
      </StageHead>
      <BaselinePart c={c} actions={false} />
      <RepeatTrials s={s} />
      <Part title="What a gate would add here" icon={GitPullRequest}>
        <Panel className="space-y-2 px-5 py-4">
          <Say>
            The verdict judged agents against each other. A gate judges one agent against itself after a change. {criterionSays(s.setup.gate)} The verdict is yes, no or none, and the exit code is the verdict, so a pull request can fail on it.
          </Say>
          <Say>The gate refuses to run when the policy, the tools, the data or the tasks changed since the baseline, since the two pass rates would not measure the same thing.</Say>
        </Panel>
      </Part>
      <NextBar>
        <Closing c={c} link={false} />
        <ClosingLink c={c} />
      </NextBar>
    </div>
  )
}

/** What the site adds to the spec: the lab's bodies and words, Ask's prepared answers, the replay and the closing. */
export const LAB_PART: LabPart = {
  bodies: { setup: LabSetup, tasks: LabTasks, run: LabRun, verdict: LabVerdict, fix: LabFix, gate: LabGate },
  word: {
    setup: ({ s }) => `${numberWord(s.setup.agents.length)} agents, ${numberWord(s.setup.simulators.length)} simulated users`,
    tasks: ({ s }) => `${read(s).tasks} retail tasks`,
    run: ({ s, replay }) => (replay.at !== null ? 'replaying now' : `${plural(read(s).done, 'cell')}, ${longDate(ofLab(s).lab.recordedOn)}`),
    verdict: ({ s }) => liveWord.verdict(s),
    fix: ({ s }) => liveWord.fix(s),
    gate: ({ s }) => (s.gate || s.baseline ? liveWord.gate(s) : 'none in this recording'),
  },
  ask: ASK,
  // One cell a tick, in the order the lab recorded them.
  replay: { of: (s) => recordedOrder(s.assay?.cells ?? []).length, next: (at) => at + 1, everyMs: 350 },
  closing: {
    says: (s) => `This was the lab’s grid on ${read(s).tasks} retail tasks. The Stack runs the same screening on your own agent, tools and tasks, in your own repository and on your own model keys.`,
    href: hubUrl('stacks/agent-simulation/'),
    label: 'See the Agent simulation Stack',
  },
}
