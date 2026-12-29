import { OutcomeFirst } from '../outcome'
import { Panel } from '@stackassay/lab-kit'
import { Bot, CircleHelp, Database, FileText, Gauge, GitPullRequest, LayoutGrid, ListChecks, MessagesSquare, Play, Ruler, Scale, ShieldCheck, SlidersHorizontal, UserRound, Users, Wallet, Wrench } from 'lucide-react'
import type { ReactNode } from 'react'
import { parseLine, type Values } from '../actions'
import { Act, Answer, FilterPill, Inset, Meter, NextBar, NextStep, Part, Raw, Row, StageHead, Status, type Tone } from '../shell'
import type { Slot } from '../state'
import { Beside, type StationCtx } from '../station'
import { COMMANDS } from './commands'
import { AgentCornersPart, BaselineTable, CAUSES, causeSays, CellDetail, GateTable, HeatGrid, HeatLegend, Missing, mono, RULES_NOTE, Say, TrustTable, type Own } from './parts'
import { putOn, cap, label, list, longDate, numberWord, pct, plural, pts, read, unitId, usd, type Sample } from './sample'
import type { StageId } from './spec'
import type { Cause, FailedConversation } from './state'

/**
 * The six stages on a buyer's own machine, drawn from the repo's own state document, and the sections of them the
 * site's recording shares. Each one draws every state a repo passes through: nothing set up, a domain not yet proved,
 * a grid part of the way, a verdict, failures triaged or not, a baseline stored or not, a gate that held or found a
 * regression. Nothing here is the lab's: a model goes by the label the Stack gives it, and every figure is read from
 * the files in the repo. An action opens the Stack's own command on the commands screen, where it runs.
 */

type C = StationCtx<StageId, Sample, Own>

const STAGE_SAYS = { adopt: 'Adopt', prove: 'Prove', fix: 'Fix', watch: 'Run and watch' } as const
const SLOT_STAGE: Record<Slot, StageId> = { setup: 'setup', units: 'tasks', run: 'run', verdict: 'verdict', fix: 'fix', running: 'gate' }
const STAGE_LABEL: Record<StageId, string> = { setup: 'set up', tasks: 'the tasks', run: 'the run', verdict: 'the verdict', fix: 'the fix', gate: 'the gate' }

/** The command `status` names as next, read back into a verb and its flags. */
export const nextOf = (s: Sample) => (s.status.next ? parseLine(s.help, s.status.next) : null)

/**
 * Where the work stands: the stage the next command belongs to, and that command's verb. With no next command, or one
 * that belongs to no stage, the stage follows from what `status` reports and what is on file. Pure.
 */
export function stageNow(s: Sample): { stage: StageId; verb: string | null } {
  const next = nextOf(s)
  const slot = next ? s.help.verbs.find((v) => v.name === next.verb)?.stage : null
  const byStatus: Record<Sample['status']['stage'], StageId> = { adopt: s.domain.exists || s.domain.builtIn ? 'tasks' : 'setup', prove: s.assay ? 'verdict' : 'run', fix: 'fix', watch: 'gate' }
  return { stage: slot ? SLOT_STAGE[slot] : byStatus[s.status.stage], verb: next?.verb ?? null }
}

/** Where each stage stands, in a few words under its name. */
export const liveWord = {
  setup: (s: Sample) => (s.setup.agents.length && s.setup.simulators.length ? `${plural(s.setup.agents.length, 'agent')}, ${plural(s.setup.simulators.length, 'simulated user')}` : 'nobody named yet'),
  tasks: (s: Sample) => {
    const n = read(s).tasks
    const v = s.domain.validated
    return !n ? 'no task yet' : v ? (v.ok && v.current !== false ? `${plural(n, 'task')}, proved` : `${plural(n, 'task')}, prove again`) : s.domain.builtIn ? `${plural(n, 'task')}, built in` : `${plural(n, 'task')}, not proved`
  },
  run: (s: Sample) => {
    const r = read(s)
    return !r.cells ? 'nothing to run yet' : !r.done ? 'not run yet' : r.done < r.cells ? `${r.done} of ${r.cells} cells` : `${plural(r.cells, 'cell')} on file`
  },
  runTone: (s: Sample): Tone => {
    const r = read(s)
    return r.cells > 0 && r.done >= r.cells ? 'ok' : 'none'
  },
  verdict: (s: Sample) => (!s.assay ? 'no verdict yet' : s.assay.verdict === 'yes' ? (s.assay.winner ? `${label(s, s.assay.winner)} wins` : 'the scores can be trusted') : s.assay.verdict === 'no' ? 'no trusted simulated user' : 'no winner'),
  verdictTone: (s: Sample): Tone => (!s.assay ? 'none' : s.assay.verdict === 'yes' ? 'ok' : 'no'),
  fix: (s: Sample) => (!s.conversations.run ? 'nothing failed yet' : !s.conversations.failed ? 'nothing failed' : s.triage ? `${s.triage.totals.simulatedUser + s.triage.totals.task + s.triage.totals.agent} of ${s.triage.failed} named` : `${s.conversations.failed} failed, not triaged`),
  gate: (s: Sample) => (s.gate ? (s.gate.verdict === 'yes' ? 'held' : s.gate.verdict === 'no' ? 'a regression' : 'no verdict') : s.baseline ? 'baseline stored' : 'no baseline yet'),
  gateTone: (s: Sample): Tone => (s.gate ? (s.gate.verdict === 'yes' ? 'ok' : 'no') : s.baseline ? 'ok' : 'none'),
}

/** A button that opens one of the Stack's commands, under the name the station gives it. */
function Open({ c, verb, values, primary, children }: { c: C; verb: string; values?: Values; primary?: boolean; children?: ReactNode }) {
  const x = COMMANDS.verbs[verb]
  return (
    <Act primary={primary} icon={x?.icon} onClick={() => c.command(verb, values)}>
      {children ?? x?.label ?? verb}
    </Act>
  )
}

/**
 * What `status` says of this repo: the step it is on, what waits on a person and the one next command. Shown in full
 * on set up. On any other stage it is shown only where the next step belongs.
 */
function Standing({ c, here, quiet }: { c: C; here: StageId; /** The stage already carries the next step's button. */ quiet?: boolean }) {
  const { s } = c
  const now = stageNow(s)
  const next = nextOf(s)
  if (here !== 'setup' && now.stage !== here) return null
  return (
    <NextStep
      title={here === 'setup' ? 'Where this repo stands' : 'The next step'}
      step={
        <>
          {STAGE_SAYS[s.status.stage]}, the step {mono('sim status')} reports
        </>
      }
      why={s.status.why}
      waits={s.status.waits}
      also={s.config.problem}
      line={s.status.next}
    >
      {next && <Open c={c} verb={next.verb} values={next.values} primary={!quiet} />}
      {now.stage !== here && <Act onClick={() => c.go(now.stage)}>Go to {STAGE_LABEL[now.stage]}</Act>}
    </NextStep>
  )
}

const Bullets = ({ items }: { items: ReactNode[] }) => (
  <ul className="space-y-1.5 text-[15.5px]">
    {items.map((t, i) => (
      <li key={i} className="flex gap-2">
        <span aria-hidden className="mt-[0.6em] size-1.5 shrink-0 rounded-[1px] bg-ink-3" />
        <span className="min-w-0">{t}</span>
      </li>
    ))}
  </ul>
)

/* 1. Set up */

/**
 * Who meets whom: the agents, your own agent's endpoint, the simulated users, the trials, the known-better check and
 * the caps. `env` adds what this machine's environment holds (whether a variable is set, never its value).
 */
export function SetupRows({ c, env, children }: { c: C; env: boolean; children?: ReactNode }) {
  const { s } = c
  const u = s.setup
  const tasks = read(s).tasks
  return (
    <Panel className="px-5 py-4">
      <Row title="The agents" icon={Bot} note="Each one is run under every simulated user.">
        {u.agents.length ? (
          <Bullets
            items={u.agents.map((a) => (
              <>
                <span className="font-semibold text-ink">{label(s, a.name)}</span> {a.own ? <span className="text-ink-2">your own agent, behind your endpoint</span> : mono(a.id)}
              </>
            ))}
          />
        ) : (
          <p className="text-[15.5px]">No agent is named yet.</p>
        )}
      </Row>
      <Row title="Your own agent" icon={UserRound} note="The agent you ship, behind an endpoint.">
        {u.own.listed ? (
          <div className="space-y-1 text-[15.5px]">
            <p>
              {u.own.url ? (
                <>
                  Listed, at {mono(u.own.url)}
                  {u.own.from ? `, from the ${u.own.from}` : ''}. The model name sent is {mono(u.own.model)}.
                </>
              ) : (
                'Listed, and no address is set for it yet. Set SIM_AGENT_URL, or agent.url in the config.'
              )}
            </p>
            {u.own.command && <p className="text-ink-2">The Stack starts it with {mono(u.own.command)} before the cells and stops it after.</p>}
            {env && <p className="text-ink-2">{u.own.tokenSet ? 'SIM_AGENT_TOKEN is set and is sent as a bearer token.' : 'SIM_AGENT_TOKEN is not set, so no token is sent.'}</p>}
            {u.own.problem && <p className="text-warn">{u.own.problem}</p>}
            <p className="text-ink-2">Its model spend is on your endpoint and is in no estimate or cap here.</p>
          </div>
        ) : (
          <p className="text-[15.5px] text-ink-2">
            Not listed. Name {mono('own')} among the agents and point SIM_AGENT_URL at an OpenAI-compatible chat completions endpoint. Each turn your agent gets the conversation and the tool definitions and answers with words or tool calls, and the Stack runs those calls on the mocks.
          </p>
        )}
      </Row>
      <Row title="The simulated users" icon={Users} note="Each plays the customer on every task.">
        {u.simulators.length ? (
          <Bullets
            items={u.simulators.map((a) => (
              <>
                <span className="font-semibold text-ink">{label(s, a.name)}</span> {a.plan ? <span className="text-ink-2">a flat-plan endpoint{env ? (u.plan.urlSet && u.plan.modelSet ? ', and its two variables are set' : ', and SIM_PLAN_URL and SIM_PLAN_MODEL are not both set') : ''}</span> : mono(a.id)}
              </>
            ))}
          />
        ) : (
          <p className="text-[15.5px]">No simulated user is named yet.</p>
        )}
        {u.simulators.length === 1 && <p className="mt-1.5 text-[15.5px] text-ink-2">One simulated user cannot show whether another would rank the agents differently. A winner needs two that pass the known-better check.</p>}
      </Row>
      <Row title="Tasks and trials" icon={ListChecks} note="How many conversations a cell holds.">
        <p className="text-[15.5px]">
          {tasks ? `${plural(tasks, 'task')}${u.tasks ? ', chosen in the config' : ''}` : 'No task on file yet'}, {plural(u.trials, 'trial')} a task.
          {u.cells.length > 0 && (
            <span className="text-ink-2">
              {' '}
              That is {plural(u.cells.length, 'cell')} and {plural(u.cells.reduce((n, x) => n + x.conversations, 0), 'conversation')}.
            </span>
          )}
        </p>
        {u.trials === 1 && <p className="mt-1 text-[15.5px] text-ink-2">One trial cannot show how far the same pair moves between trials, so a close race gets no winner.</p>}
      </Row>
      <Row title="The known-better check" icon={ShieldCheck} note="Whether a simulated user can tell a better agent.">
        <p className="text-[15.5px]">
          {u.knownBetter.on
            ? `On${u.knownBetter.agent ? `, run on ${label(s, u.knownBetter.agent)}` : ''}. The same model is handed each task’s expected actions and must score higher than without them. A simulated user that does not rank it higher has its scores set aside.`
            : 'Off. Every simulated user’s scores count unchecked.'}
        </p>
      </Row>
      <Row title="Caps" icon={Gauge} note="What stops a run.">
        <p className="text-[15.5px]">
          A command stops starting cells at {usd(u.caps.maxUsd)}. A cell has {Math.round(u.caps.timeoutMs / 60000)} minutes, and {u.caps.concurrency} conversations run at once.
        </p>
      </Row>
      <Row title="The gate’s criterion" icon={GitPullRequest} note="Written before any changed agent runs.">
        <p className="text-[15.5px]">
          For {label(s, u.gate.agent)}, a drop counts above {pts(u.gate.maxDropPts)} points and above the baseline’s own swing between trials, and {u.gate.maxLostTasks === 0 ? 'no task may be lost' : `${plural(u.gate.maxLostTasks, 'task')} may be lost`}.
        </p>
      </Row>
      {children}
    </Panel>
  )
}

export function LiveSetup({ c }: { c: C }) {
  const { s } = c
  return (
    <div className="space-y-8">
      <StageHead title="Name who meets whom" once="sim-setup">
        <p>Say which agents to compare and which simulated users play the customer. The Stack prices the grid before it runs a cell, so nothing is spent until you say so.</p>
      </StageHead>
      <Standing c={c} here="setup" />
      {s.outcome && <OutcomeFirst title="What the screening is for" outcome={s.outcome} outcomes={c.outcomes} onChange={() => c.settings()} />}
      <SetupRows c={c} env>
        <Row title="Ready to run" icon={Wallet} note={<>What {mono('sim doctor')} checks.</>}>
          <p className="text-[15.5px] text-ink-2">
            {s.setup.cells.length ? `Today’s settings would run ${plural(s.setup.cells.length, 'cell')}, and the Stack’s own estimate for them is ${usd(s.setup.estimateUsd)}. ` : 'With no domain to read, there is no grid to price yet. '}
            Docker, the image, a key for each provider, your agent’s endpoint and the domain are each checked and marked.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Open c={c} verb="doctor" />
            <Act icon={SlidersHorizontal} onClick={() => c.settings()}>
              Change these in settings
            </Act>
          </div>
        </Row>
      </SetupRows>
      <NextBar>
        <Act icon={FileText} onClick={() => c.go('tasks')}>
          Next, the tasks
        </Act>
      </NextBar>
    </div>
  )
}

/* 2. The tasks */

const call = (a: { name: string; arguments: Record<string, unknown> }) => `${a.name}(${JSON.stringify(a.arguments)})`

/** The domain on file: the policy, the tools and their mocks, the data, and each task with its scenario, expected actions and wrong endings. */
export function DomainParts({ c }: { c: C }) {
  const { s, own, setOwn } = c
  const d = s.domain
  const picked = d.tasks.find((t) => t.id === own.task) ?? d.tasks[0]
  const results = (id: string) => s.assay?.taskResults.find((r) => r.task === id)
  return (
    <>
      {(d.tools.length > 0 || d.policy) && (
        <Part title="The tools and their mocks" icon={Wrench}>
          <Panel className="space-y-3 px-5 py-4">
            <Say>
              {d.policy ? `The policy is ${plural(d.policy.lines, 'line')} long and opens “${d.policy.opening}”. ` : ''}
              {d.tools.length ? `${plural(d.tools.length, 'tool')}, each answered by a mock. ${cap(numberWord(d.tools.filter((t) => t.writes).length))} of them change state, which is what the end-state check reads.` : ''}
              {d.collections.length ? ` The mock data holds ${list(d.collections.map((x) => `${x.records} ${x.name}`))}.` : ''}
            </Say>
            {d.tools.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[36rem] border-collapse text-[15.5px]">
                  <thead>
                    <tr className="text-left text-[13.5px] text-ink-3">
                      <th scope="col" className="py-1.5 pr-3 font-semibold">
                        Tool
                      </th>
                      <th scope="col" className="py-1.5 pr-3 font-semibold">
                        What it does
                      </th>
                      <th scope="col" className="py-1.5 font-semibold">
                        Its mock
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.tools.map((t) => (
                      <tr key={t.name} className="border-t border-line align-top">
                        <td className="py-2 pr-3">{mono(t.name)}</td>
                        <td className="py-2 pr-3 text-ink-2">{t.description}</td>
                        <td className="py-2">{t.mock ? `${t.mock}${t.writes ? ', changes state' : ''}` : <span className="text-warn">none yet</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </Part>
      )}
      {d.tasks.length > 0 && (
        <Part title="The tasks" icon={FileText} aside={<span className="text-[14.5px] text-ink-2">{d.tasksLeft ? `${d.tasks.length} of ${d.tasks.length + d.tasksLeft} carried here, failed ones first` : plural(d.tasks.length, 'task')}</span>}>
          <Panel className="space-y-3 px-5 py-4">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tasks">
              {d.tasks.map((t) => {
                const r = results(t.id)
                const failedIn = r ? Object.keys(r.failed).length : 0
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={picked?.id === t.id}
                    title={r ? `Task ${t.id}: failed a trial in ${failedIn} of ${r.cells} cells` : `Task ${t.id}`}
                    onClick={() => setOwn({ task: t.id })}
                    className={`rounded border px-2 py-1 font-mono text-[13.5px] transition ${picked?.id === t.id ? 'border-accent bg-highlight ring-1 ring-accent' : 'border-line bg-surface hover:bg-surface-2'}`}
                  >
                    {t.id}
                    {r && failedIn > 0 && <span className="ml-1.5 text-warn">{failedIn}</span>}
                  </button>
                )
              })}
            </div>
            {s.assay && <p className="text-[14.5px] text-ink-2">A figure beside a task is the number of cells where it failed a trial.</p>}
            {picked && (
              <div className="grid gap-3 md:grid-cols-2" aria-live="polite">
                <Inset>
                  <p className="mb-1 text-[13.5px] text-ink-3">
                    What the simulated user is handed, task <span className="font-mono">{picked.id}</span>
                  </p>
                  <Raw>{[picked.scenario.reason, picked.scenario.known, picked.scenario.unknown, picked.scenario.instructions].filter((x) => x && x !== '.').join('\n\n')}</Raw>
                </Inset>
                <div className="space-y-3">
                  <Inset>
                    <p className="mb-1 text-[13.5px] text-ink-3">{picked.actions.length ? 'What a correct agent does' : 'A correct agent changes nothing'}</p>
                    {picked.actions.length > 0 && <Raw>{picked.actions.map(call).join('\n')}</Raw>}
                    {picked.communicate.length > 0 && <p className="mt-1.5 text-[14.5px] text-ink-2">It must say {picked.communicate.map((x) => `“${x}”`).join(', ')}.</p>}
                  </Inset>
                  {picked.wrong.map((w) => {
                    const caught = picked.check?.wrong.find((x) => x.name === w.name)
                    return (
                      <Inset key={w.name}>
                        <p className="mb-1 text-[13.5px] text-ink-3">
                          A planted wrong ending, <span className="font-mono">{w.name}</span>
                          {caught && (caught.caught ? <span className="text-ai">, caught by the check</span> : <span className="text-warn">, not caught</span>)}
                        </p>
                        <Raw>{w.actions.length ? w.actions.map(call).join('\n') : 'no action'}</Raw>
                      </Inset>
                    )
                  })}
                  {picked.check && picked.check.problems.length > 0 && <p className="text-[14.5px] text-warn">{picked.check.problems.join(' ')}</p>}
                </div>
              </div>
            )}
          </Panel>
        </Part>
      )}
    </>
  )
}

/** What validate proved, in a sentence, or that nothing shows a check can fail. */
export function Proof({ s }: { s: Sample }) {
  const d = s.domain
  const v = d.validated
  if (v)
    return (
      <p className="max-w-3xl text-[15.5px] text-ink-2">
        {v.ok ? <Status tone="yes">The tasks hold.</Status> : <Status tone="no">A task does not hold.</Status>} Offline and free, each of the {plural(v.tasks, 'task')} was replayed on the mocks, and {v.wrongCaught} of {v.wrong} planted wrong endings were caught
        {v.ok && v.wrongCaught === v.wrong ? ', so no wrong ending can pass by accident' : ''}. Proved on {longDate(v.at)}
        {v.current === false ? ', and the domain has changed since, so prove it again' : ''}.
      </p>
    )
  if (d.builtIn)
    return (
      <p className="max-w-3xl text-[15.5px] text-ink-2">
        These are τ²-bench’s own retail tasks. They carry no planted wrong endings, so validate has nothing of yours to prove. On a domain of your own, every task’s expected actions are replayed on your mocks and every planted wrong ending must be caught.
      </p>
    )
  return (
    <p className="max-w-3xl text-[15.5px] text-ink-2">
      {d.wrongEndings ? `${plural(d.wrongEndings, 'wrong ending')} planted, and nothing is proved yet. ` : 'No wrong ending is planted yet, so nothing shows that a check can fail. '}
      Validate replays each task’s expected actions on your mocks and checks that every planted wrong ending is caught. It is free and offline.
    </p>
  )
}

export function LiveTasks({ c }: { c: C }) {
  const { s } = c
  const d = s.domain
  const n = read(s).tasks
  return (
    <div className="space-y-8">
      <StageHead title="Your tools, your tasks, and endings that must fail" once="sim-tasks">
        <p>A task is a scenario the simulated user is handed and the actions a correct agent takes. A planted wrong ending is a plausible mistake, and the proof is that the check fails it.</p>
      </StageHead>
      <Standing c={c} here="tasks" />
      {d.problem || d.problems.length > 0 ? (
        <Missing title="The domain does not read yet.">
          {d.problem && <Say>{d.problem}</Say>}
          {d.problems.map((p) => (
            <Say key={p}>{p}</Say>
          ))}
          <div className="flex flex-wrap gap-2">
            <Open c={c} verb="validate" />
          </div>
        </Missing>
      ) : !n ? (
        <Missing title="No domain is on file yet.">
          <Say>
            A domain is your policy, a mock for each of your tools, a little data, your tasks and their wrong endings, in {mono(d.dir)}. Setting the repo up writes a worked example to edit into yours, and a mock is drafted for each tool that has none.
          </Say>
          <div className="flex flex-wrap gap-2">
            <Open c={c} verb="init" />
            <Open c={c} verb="mock" />
          </div>
        </Missing>
      ) : (
        <>
          <Panel className="space-y-3 px-5 py-4">
            <Say>
              {d.builtIn ? `${plural(n, 'task')} from τ²-bench’s retail set, with no files of yours.` : <>{plural(n, 'task')} in {mono(d.dir)}{d.wrongEndings ? `, with ${plural(d.wrongEndings, 'planted wrong ending')}` : ''}.</>}
              {d.tasksFrom === 'ids' && !d.tasks.length ? ' Their scenarios are read from a run’s conversations once one is on file.' : ''}
            </Say>
            <Proof s={s} />
            <div className="flex flex-wrap gap-2">
              <Open c={c} verb="validate" />
              <Open c={c} verb="mock" />
            </div>
          </Panel>
          <DomainParts c={c} />
        </>
      )}
      <NextBar>
        <Act icon={Play} onClick={() => c.go('run')}>
          Next, the run
        </Act>
      </NextBar>
    </div>
  )
}

/* 3. The run */

/** The grid of agents by simulated users, the opened cell, and the spend and calls on file. `on` limits the cells drawn as landed (a replay). */
export function RunGrid({ c, on }: { c: C; on?: Set<string> }) {
  const { s, own, setOwn } = c
  const g = read(s).grid
  const picked = g.cells.find((x) => x.id === own.cell)
  return (
    <Part title="Agents by simulated users" icon={LayoutGrid}>
      <Panel className="space-y-3 px-5 py-4">
        <Say>
          A row is an agent and a column is a simulated user. A cell is the share of its conversations that passed.
          {g.checks.length ? ' The last row is the known-better check, the same model handed each task’s expected actions.' : ''} Open a cell for its interval, its calls and its cost.
        </Say>
        <HeatGrid s={s} cells={g.cells} agents={g.agents} simulators={g.simulators} checks={g.checks} on={on} picked={own.cell} onPick={(id) => setOwn({ cell: own.cell === id ? null : id })} />
        <HeatLegend />
        <div aria-live="polite">{picked && (!on || on.has(picked.id) || !picked.onFile ? <CellDetail s={s} c={on && !on.has(picked.id) ? { ...picked, onFile: false } : picked} /> : <Say>This cell has not landed in the replay yet.</Say>)}</div>
      </Panel>
    </Part>
  )
}

export function LiveRun({ c }: { c: C }) {
  const { s } = c
  const r = read(s)
  const a = s.assay
  const says = !r.cells
    ? 'There is no grid to run yet. It is made of the agents, the simulated users and the tasks.'
    : !a
      ? `Nothing has run yet. Today’s settings make ${plural(r.cells, 'cell')}, each an agent under a simulated user on every task.`
      : r.done < r.cells
        ? `The grid is part of the way. ${r.done} of ${r.cells} cells are on file, and the same command takes up the rest.`
        : `Every cell is on file. ${plural(a.spend.conversations, 'conversation')} were run, and each is kept beside its cell.`
  return (
    <div className="space-y-8">
      <StageHead title="The run">
        <p>{says}</p>
      </StageHead>
      <Standing c={c} here="run" />
      {r.cells > 0 && (
        <Panel className="px-5 py-4">
          <Meter label="Cells on file" value={r.done} max={r.cells} text={`${r.done} of ${r.cells} cells`} />
          <p className="mt-2 text-[15.5px] text-ink-2">
            {a
              ? `${plural(a.spend.conversations, 'conversation')} and ${plural(a.spend.calls, 'model call')} so far${a.spend.usd ? `, ${usd(a.spend.usd)} on OpenRouter` : ''}${a.spend.unpriced ? `, with ${plural(a.spend.unpriced, 'call')} not priced yet` : ''}${a.spend.agentCalls ? `. ${plural(a.spend.agentCalls, 'call')} went to your own agent, whose spend is on your endpoint` : ''}.`
              : `The Stack’s own estimate for the whole grid is ${usd(s.setup.estimateUsd)}.`}{' '}
            The run states its estimate before any call and stops starting cells at the spend stop.
          </p>
          {a && a.missing.length > 0 && <p className="mt-1 text-[15.5px] text-ink-2">Still to run: {a.missing.map((id) => mono(id)).reduce<ReactNode[]>((all, m, i) => (i ? [...all, ', ', m] : [m]), [])}.</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Open c={c} verb="assay" values={{ 'dry-run': true }}>
              Price the grid
            </Open>
            <Open c={c} verb="assay" />
          </div>
        </Panel>
      )}
      {r.cells > 0 && <RunGrid c={c} />}
      <NextBar>
        {!r.cells && (
          <Act icon={FileText} onClick={() => c.go('tasks')}>
            Back to the tasks
          </Act>
        )}
        <Act icon={Scale} onClick={() => c.go('verdict')}>
          Next, the verdict
        </Act>
      </NextBar>
    </div>
  )
}

/* 4. The verdict */

/** Who led under each simulated user, and how far each agent's score moved with the simulated user. */
export function Leaders({ s, cell }: { s: Sample; /** As a cell of the verdict's row: its heading inside its panel. */ cell?: boolean }) {
  const r = read(s)
  if (!r.leaders.length) return null
  const body = (
    <>
        <Bullets
        items={r.leaders.map((l) => (
          <>
            Under <span className="font-semibold text-ink">{label(s, l.simulator)}</span>, {l.top.length === 1 ? `${label(s, l.top[0])} led` : `${list(l.top.map((a) => label(s, a)))} tied`} at {pct(l.rate)}
            {r.trust.find((t) => t.simulator === l.simulator && !t.trusted) ? <span className="text-ink-2">, and its scores do not count</span> : ''}.
          </>
        ))}
      />
      {r.spread.length > 0 && <Say>With the agent held still, {list(r.spread.map((x) => `${label(s, x.agent)} ran from ${pct(x.lo)} to ${pct(x.hi)}, ${pts(x.pts)} points`))}, by the simulated user alone.</Say>}
    </>
  )
  if (cell)
    return (
      <Panel className="space-y-3 px-5 py-4" data-leaders>
        <h3 className="flex items-center gap-2 text-[16px] font-semibold text-ink">
          <Users aria-hidden="true" size={16} strokeWidth={1.75} className="shrink-0 text-ink-3" />
          Who led, under whom
        </h3>
        {body}
      </Panel>
    )
  return (
    <Part title="Who led, under whom" icon={Users}>
      <Panel className="space-y-3 px-5 py-4">{body}</Panel>
    </Part>
  )
}
/** Trust per simulated user from the known-better check, agreement between simulated users, and the noise. */
export function TrustPart({ s }: { s: Sample }) {
  const a = s.assay
  const r = read(s)
  if (!a) return null
  const trust = a.trust
  return (
    <Part title="Which simulated users to trust" icon={ShieldCheck}>
      <Panel className="space-y-3 px-5 py-4">
        <Say>
          {r.checked.length
            ? `The known-better check ran under ${plural(r.checked.length, 'simulated user')}. ${r.passedCheck.length || 'None'} ranked the agent handed the expected actions higher${r.failedCheck.length - r.noHeadroom.filter((t) => !t.trusted).length ? `, and ${r.failedCheck.length - r.noHeadroom.filter((t) => !t.trusted).length} did not, so ${r.failedCheck.length - r.noHeadroom.filter((t) => !t.trusted).length === 1 ? 'its' : 'their'} scores are set aside` : ''}.`
            : 'The known-better check did not run, so every simulated user’s scores count unchecked.'}
          {r.noHeadroom.length > 0 &&
            ` Under ${r.noHeadroom.length === r.checked.length ? (r.checked.length === 1 ? 'it' : 'all of them') : r.noHeadroom.length} the plain agent passed every task, so that check had nothing to tell. ${
              r.onKnownWorse.length
                ? `${r.onKnownWorse.length === r.noHeadroom.length ? (r.noHeadroom.length === 1 ? 'It' : 'Each') : r.onKnownWorse.length} ranked the same model with your policy withheld lower, so ${r.onKnownWorse.length === 1 ? 'its' : 'their'} scores count.`
                : trust.some((t) => t.knownWorse)
                  ? 'The same model with your policy withheld did not settle it, so those scores do not count.'
                  : 'The known-worse arm settles it. The same model runs with your policy withheld, and a simulated user that ranks it lower is trusted.'
            }`}
        </Say>
        <TrustTable s={s} />
        {r.tau && r.taskAgreement && (
          <Say>
            Two simulated users’ orders of the agents agree {r.tau.min === r.tau.max ? `at ${pts(r.tau.min)}` : `from ${pts(r.tau.min)} to ${pts(r.tau.max)}`} on Kendall’s tau, where 1 is the same order and -1 the reverse. They judged {r.taskAgreement.min === r.taskAgreement.max ? pct(r.taskAgreement.min) : `${pct(r.taskAgreement.min)} to ${pct(r.taskAgreement.max)}`} of the tasks the same way.
          </Say>
        )}
        <Say>
          The noise here is {pts(a.noisePts)} points, which a lead between two agents must beat under one simulated user. It is the 95% margin for a difference of two pass rates on cells of this size{a.trials > 1 ? ', or the widest swing of one agent between trials where that is larger' : ''}.
          {a.trials === 1 ? ' One trial cannot show how far the same pair moves between trials.' : ''}
        </Say>
      </Panel>
    </Part>
  )
}

/** Fidelity, when it is on file: the gaps per simulated user. With none, what recording real conversations would add. */
export function FidelityPart({ c, actions }: { c: C; actions: boolean }) {
  const { s } = c
  const f = s.fidelity
  const t = s.transcripts
  return (
    <Part title="Against real conversations" icon={Ruler}>
      <Panel className="space-y-3 px-5 py-4">
        {f ? (
          <>
            <Say>
              The simulated conversations of this run were compared with {plural(f.real.n, 'real conversation')} on {longDate(f.at)}, on turns, the mix of actions and who supplies information. {f.note}
            </Say>
            {f.simulators.map((x) => (
              <div key={x.simulator} className="overflow-x-auto">
                <table className="w-full min-w-[36rem] border-collapse text-[15.5px]">
                  <caption className="py-1 text-left text-[15px] font-semibold text-ink">
                    {label(s, x.simulator)}, {plural(x.n, 'simulated conversation')}
                    {x.thin ? ', a thin sample' : ''}
                  </caption>
                  <thead>
                    <tr className="text-left text-[13.5px] text-ink-3">
                      <th scope="col" className="py-1.5 pr-3 font-semibold">
                        Measure
                      </th>
                      <th scope="col" className="py-1.5 pr-3 font-semibold">
                        Real
                      </th>
                      <th scope="col" className="py-1.5 pr-3 font-semibold">
                        Simulated
                      </th>
                      <th scope="col" className="py-1.5 font-semibold">
                        Gap
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {x.rows.map((row) => (
                      <tr key={row.key} className="border-t border-line">
                        <td className="py-1.5 pr-3">{row.label}</td>
                        <td className="py-1.5 pr-3 font-mono text-[14.5px]">{row.real === null ? '' : pts(row.real)}</td>
                        <td className="py-1.5 pr-3 font-mono text-[14.5px]">{row.simulated === null ? '' : pts(row.simulated)}</td>
                        <td className="py-1.5 font-mono text-[14.5px]">{row.gap === null ? '' : pts(row.gap)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            <Say>{Object.keys(f.thresholds).length ? 'The thresholds are your own, from the config.' : 'No pass mark is set. These are gaps to read, and the Stack judges them only by thresholds you set yourself.'}</Say>
          </>
        ) : (
          <>
            <p className="text-[16.5px] text-ink">No comparison with real conversations is on file.</p>
            <Say>
              {t.conversations ? `${plural(t.conversations, 'real conversation')} ${t.conversations === 1 ? 'is' : 'are'} kept in ${t.dir}, redacted by pattern. ` : 'No real conversation is kept yet. '}
              A pass rate cannot say whether these simulated users behave like your customers. Keep finished conversations from your own application, beside your live path and never in the reply path, and the comparison reports the gaps per simulated user on turns, the mix of actions and who supplies information. It reports gaps and has no pass mark of its own.
            </Say>
            {actions && (
              <div className="flex flex-wrap gap-2">
                <Open c={c} verb="record" />
                <Open c={c} verb="fidelity" />
              </div>
            )}
          </>
        )}
      </Panel>
    </Part>
  )
}

/** The verdict in a few words: the winner by name where there is one. */
const VERDICT_WORD = (s: Sample): string => {
  const a = s.assay!
  return a.verdict === 'yes' ? (a.winner ? `${label(s, a.winner)} wins` : 'The scores can be trusted') : a.verdict === 'no' ? 'No simulated user can be trusted' : 'No winner'
}

export function LiveVerdict({ c }: { c: C }) {
  const { s } = c
  const a = s.assay
  // The cell's one button: the next command where it belongs to this stage, else the way to why conversations failed.
  const next = stageNow(s).stage === 'verdict' ? nextOf(s) : null
  const lead =
    next && next.verb !== 'report' ? (
      <Open c={c} verb={next.verb} values={next.values} primary />
    ) : (
      <Act primary icon={Wrench} onClick={() => c.go('fix')}>
        See why conversations failed
      </Act>
    )
  return (
    <div className="space-y-8">
      {a ? (
        <>
          <div className="grid gap-4 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]" data-verdict-row>
            <Answer tone={a.verdict === 'yes' ? 'yes' : 'no'} word={VERDICT_WORD(s)} mark={a.verdict} actions={lead}>
              <p className="mt-2.5 text-[15.5px] leading-relaxed text-ink-2">
                <span className="sr-only">{a.verdict === 'yes' ? 'Yes.' : a.verdict === 'no' ? 'No.' : 'None.'} </span>
                {a.reason}
                {a.finished === false ? ' Cells are still missing, so this is read from the ones on file.' : ''}
              </p>
            </Answer>
            <Leaders s={s} cell />
          </div>
          <Standing c={c} here="verdict" quiet />
          <AgentCornersPart s={s} onBar={() => c.settings()} />
          <TrustPart s={s} />
        </>
      ) : (
        <>
          <StageHead title="No verdict yet">
            <p>A winner is named only when one agent tops every trusted simulated user by more than the noise. Until the grid has run there is nothing to judge.</p>
          </StageHead>
          <Standing c={c} here="verdict" />
          <Missing title="No assay is on file.">
            <Say>The run puts every agent under every simulated user, runs the known-better check, and ends with a verdict of yes, no or none and its reason.</Say>
            <div className="flex flex-wrap gap-2">
              <Open c={c} verb="assay" values={{ 'dry-run': true }}>
                Price the grid
              </Open>
            </div>
          </Missing>
        </>
      )}
      <FidelityPart c={c} actions />
      <NextBar>
        {a && <Open c={c} verb="report" />}
        <Act icon={Wrench} onClick={() => c.go('fix')}>
          Next, the fix
        </Act>
      </NextBar>
    </div>
  )
}

/* 5. The fix */

const CAUSE_ICON: Record<Cause, typeof Bot> = { 'simulated user': UserRound, task: FileText, agent: Bot, unclear: CircleHelp }
/** Each cause's fill in the bar and its legend, from the page's own tokens: the person, a neutral ink, the model, a rule's grey. */
const CAUSE_FILL: Record<Cause, string> = { 'simulated user': 'bg-you', task: 'bg-ink-3', agent: 'bg-ai', unclear: 'bg-line' }
const totalOf = (t: NonNullable<Sample['triage']>['totals'], k: Cause) => (k === 'simulated user' ? t.simulatedUser : k === 'task' ? t.task : k === 'agent' ? t.agent : t.unclear)

const firstWords = (x: FailedConversation) => (x.messages.find((m) => m.role === 'user')?.text ?? '').replace(/\s+/g, ' ').slice(0, 110)

/** The failed conversations carried with their words, as a list that opens one beside it. */
export function FailedList({ c }: { c: C }) {
  const { s, own, setOwn } = c
  const all = s.conversations.shown
  const triaged = all.some((x) => x.cause)
  const shown = own.cause === 'all' ? all : all.filter((x) => x.cause === own.cause)
  return (
    <Part title="Failed conversations, in their own words" icon={MessagesSquare} aside={<span className="text-[14.5px] text-ink-2">{s.conversations.left.conversations ? `${all.length} of ${s.conversations.failed} carried here` : plural(all.length, 'conversation')}</span>}>
      <Panel className="space-y-3 px-5 py-4">
        {triaged && (
          <div className="flex flex-wrap gap-2">
            <FilterPill icon={MessagesSquare} label="All" count={all.length} on={own.cause === 'all'} onClick={() => setOwn({ cause: 'all' })} />
            {CAUSES.filter((k) => all.some((x) => x.cause === k)).map((k) => (
              <FilterPill key={k} icon={CAUSE_ICON[k]} label={causeSays(k)} count={all.filter((x) => x.cause === k).length} on={own.cause === k} onClick={() => setOwn({ cause: k })} />
            ))}
          </div>
        )}
        <ul className="space-y-1.5">
          {shown.map((x) => {
            const id = unitId(x)
            const on = c.unit === id
            return (
              <li key={id}>
                <button type="button" aria-pressed={on} onClick={() => c.open(id)} className={`block w-full rounded border px-3 py-2 text-left transition ${on ? 'border-accent bg-highlight ring-1 ring-accent' : 'border-line bg-surface hover:bg-surface-2'}`}>
                  <span className="block text-[15px] font-semibold text-ink">
                    Task {x.task}, {label(s, x.agent)} under {label(s, x.simulator)}
                    <span className="font-normal text-ink-2">, trial {x.trial + 1}</span>
                  </span>
                  <span className="block text-[14px] text-ink-2">{x.cause ? `By the rules: ${causeSays(x.cause).toLowerCase()}. ` : ''}{firstWords(x) ? `“${firstWords(x)}”` : ''}</span>
                </button>
              </li>
            )
          })}
        </ul>
        {s.conversations.left.conversations > 0 && <Say>{plural(s.conversations.left.conversations, 'more failed conversation')} {s.conversations.left.conversations === 1 ? 'is' : 'are'} on file in the run’s folder. The page carries a bounded share, named causes first.</Say>}
      </Panel>
    </Part>
  )
}

/** What triage found: the causes by rule, each rule with what it sees and cannot see, and the pass rates measured and restated. */
export function TriagePart({ s }: { s: Sample }) {
  const t = s.triage
  if (!t) return null
  const fired = t.rules.filter((x) => x.n > 0)
  const moved = t.rates.filter((x) => x.restatedN !== x.n)
  return (
    <>
      <Part title="Whose fault, by the rules" icon={Scale}>
        <Panel className="space-y-3 px-5 py-4">
          <Say>
            Of {plural(t.failed, 'failed conversation')}, the rules put {putOn(t.totals)}. {t.totals.unclear} are unclear, where no rule fired or rules fired for more than one cause. The task is the cause where it expects a value its scenario never gives the simulated user.
            {t.judge ? ` A judge on your flat-plan endpoint read the unclear ones in ${plural(t.judge.calls, 'call')}.` : ''}
            {t.stale ? ' A cell was recorded after triage ran, so run it again.' : ''}
          </Say>
          <div className="flex h-5 overflow-hidden rounded border border-line" role="img" aria-label={`${t.totals.simulatedUser} simulated user, ${t.totals.task} the task, ${t.totals.agent} agent, ${t.totals.unclear} unclear`}>
            {CAUSES.map((k) => (
              <i key={k} className={`block ${CAUSE_FILL[k]}`} style={{ width: `${(totalOf(t.totals, k) / (t.failed || 1)) * 100}%` }} />
            ))}
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-ink-2">
            {CAUSES.map((k) => (
              <li key={k} className="inline-flex items-center gap-1.5">
                <i className={`block size-[9px] ${CAUSE_FILL[k]}`} /> {causeSays(k)} <span className="font-mono text-[13.5px]">{totalOf(t.totals, k)}</span>
              </li>
            ))}
          </ul>
          {fired.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[44rem] border-collapse text-[15px]">
                <thead>
                  <tr className="text-left text-[13.5px] text-ink-3">
                    <th scope="col" className="py-1.5 pr-3 font-semibold">
                      Rule
                    </th>
                    <th scope="col" className="py-1.5 pr-3 font-semibold">
                      Fired
                    </th>
                    <th scope="col" className="py-1.5 pr-3 font-semibold">
                      What it sees
                    </th>
                    <th scope="col" className="py-1.5 font-semibold">
                      What it cannot see
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {fired.map((x) => (
                    <tr key={x.rule} className="border-t border-line align-top">
                      <td className="py-2 pr-3">
                        {mono(x.rule)}
                        <span className="block text-[13.5px] text-ink-3">names the {x.side}</span>
                      </td>
                      <td className="py-2 pr-3 font-mono text-[14.5px]">{x.n}</td>
                      <td className="py-2 pr-3 text-ink-2">{x.sees}</td>
                      <td className="py-2 text-ink-2">{x.limit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Say>{RULES_NOTE}</Say>
        </Panel>
      </Part>
      <Part title="Pass rates, measured and restated" icon={Gauge}>
        <Panel className="space-y-3 px-5 py-4">
          <Say>The measured rate is the one every verdict uses. The restated rate is a second reading. It is the same passes over the conversations left when the failures the rules put on the simulated user and on the task are set aside, and it changes no verdict. The two are counted separately.</Say>
          {moved.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[46rem] border-collapse text-[15.5px]">
                <thead>
                  <tr className="text-left text-[13.5px] text-ink-3">
                    <th scope="col" className="py-1.5 pr-3 font-semibold">
                      Agent
                    </th>
                    <th scope="col" className="py-1.5 pr-3 font-semibold">
                      Simulated user
                    </th>
                    <th scope="col" className="py-1.5 pr-3 font-semibold">
                      Measured
                    </th>
                    <th scope="col" className="py-1.5 pr-3 font-semibold">
                      Set aside, the simulated user’s
                    </th>
                    <th scope="col" className="py-1.5 pr-3 font-semibold">
                      Set aside, the task’s
                    </th>
                    <th scope="col" className="py-1.5 font-semibold">
                      Restated, a second reading
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {moved.map((x) => (
                    <tr key={`${x.agent}.${x.simulator}`} className="border-t border-line">
                      <td className="py-1.5 pr-3">{label(s, x.agent)}</td>
                      <td className="py-1.5 pr-3">{label(s, x.simulator)}</td>
                      <td className="py-1.5 pr-3 font-mono text-[14.5px]">
                        {pct(x.rate)}, {x.passed} of {x.n}
                      </td>
                      <td className="py-1.5 pr-3 font-mono text-[14.5px]">{x.simulatedUser}</td>
                      <td className="py-1.5 pr-3 font-mono text-[14.5px]">{x.task}</td>
                      <td className="py-1.5 font-mono text-[14.5px]">
                        {pct(x.restatedRate)}, {x.passed} of {x.restatedN}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Say>The rules put no failure on the simulated user or on the task, so the restated rates are the measured ones.</Say>
          )}
        </Panel>
      </Part>
    </>
  )
}

/** What to change, by what the rules found: the simulated user's side, the task's, the agent's, and the ones nobody can call yet. */
export function WhatToChange({ s }: { s: Sample }) {
  const t = s.triage
  if (!t) return null
  const items: ReactNode[] = []
  if (t.totals.simulatedUser) items.push(<>{plural(t.totals.simulatedUser, 'failure')} the rules put on the simulated user. Read the message each rests on. The simulated user left its scenario, so the agent was not at fault, and another simulated user may keep to it.</>)
  if (t.totals.task) items.push(<>{plural(t.totals.task, 'failure')} the rules put on the task. Its scenario never gives the simulated user a value the task expects. Change the task. Name the value in its scenario, or accept more than one value in the expected action.</>)
  if (t.totals.agent) items.push(<>{plural(t.totals.agent, 'failure')} the rules put on the agent. Change the agent for these, in its prompt, its tools or what it says before it ends.</>)
  if (t.totals.unclear) items.push(<>{plural(t.totals.unclear, 'failure')} with no cause named. Read the conversation. The optional judge reads each one on your flat-plan endpoint, and the rules’ results are never changed by it.</>)
  return (
    <Part title="What to change" icon={Wrench}>
      <Panel className="px-5 py-4">
        <Bullets items={items} />
      </Panel>
    </Part>
  )
}

export function LiveFix({ c }: { c: C }) {
  const { s } = c
  const v = s.conversations
  const says = !v.run
    ? 'Nothing has run, so nothing has failed. Once a run is on file, every failed conversation is here in its own words.'
    : !v.kept
      ? 'The newest run kept no conversations, so there are no words to read. Run it again and they are kept beside the cells.'
      : !v.failed
        ? `No conversation failed in the newest run, ${plural(v.total, 'conversation')} in ${plural(v.cells, 'cell')}.`
        : `${v.failed} of the newest run’s conversations failed. Read one before you change anything. A failure can be the simulated user’s doing or the task’s as easily as the agent’s.`
  return (
    <div className="space-y-8">
      <StageHead title="Why conversations failed">
        <p>{says}</p>
      </StageHead>
      <Standing c={c} here="fix" />
      {v.shown.length > 0 && (
        <Beside c={c} idle="Open a conversation and it opens here, a step at a time: what the customer wanted, the words, what the check found and whose fault the rules say it was.">
          <FailedList c={c} />
        </Beside>
      )}
      {v.failed > 0 && !s.triage && (
        <Missing title="Triage has not read this run.">
          <Say>It is free and offline. For each failed conversation it names the simulated user, the task, the agent or unclear, with the message and the rule it rests on, and it restates the pass rates beside the measured ones. {RULES_NOTE}</Say>
          <div className="flex flex-wrap gap-2">
            <Open c={c} verb="triage" primary />
          </div>
        </Missing>
      )}
      <TriagePart s={s} />
      <WhatToChange s={s} />
      {s.triage && (
        <div className="flex flex-wrap gap-2">
          <Open c={c} verb="triage" />
        </div>
      )}
      <NextBar>
        <Act icon={GitPullRequest} onClick={() => c.go('gate')}>
          Next, the gate
        </Act>
      </NextBar>
    </div>
  )
}

/* 6. The gate */

/** The criterion in words, as a baseline stores it or as the config has it now. */
export const criterionSays = (g: { maxDropPts: number; maxLostTasks: number }) =>
  `A drop in pass rate counts when it is above ${pts(g.maxDropPts)} points and above the baseline’s own swing between trials, under a simulated user the baseline trusts. ${g.maxLostTasks === 0 ? 'No task' : `At most ${plural(g.maxLostTasks, 'task')}`} may pass every baseline trial and fail every trial now.`

export function BaselinePart({ c, actions }: { c: C; actions: boolean }) {
  const { s } = c
  const b = s.baseline
  return (
    <Part title="The stored baseline" icon={Database}>
      <Panel className="space-y-3 px-5 py-4">
        {b ? (
          <>
            <Say>
              {label(s, b.agent)} on {plural(b.tasks.length, 'task')}, {plural(b.trials, 'trial')}, stored on {longDate(b.at)} in {mono(b.file)}. {b.knownBetter.ran ? `The known-better check ran on ${b.knownBetter.on ? label(s, b.knownBetter.on) : 'the cheapest model'}.` : 'The known-better check did not run, so its simulated users’ scores count unchecked.'}
              {b.domainChanged ? ' The domain has changed since, so a gate will not run until a new baseline is stored.' : ''}
            </Say>
            <BaselineTable s={s} b={b} />
            <Say>{criterionSays(b.criterion)} The criterion was written into the baseline before any changed agent ran.</Say>
          </>
        ) : (
          <>
            <p className="text-[16.5px] text-ink">No baseline is stored.</p>
            {s.baselineProblem && <p className="text-[15.5px] text-warn">{s.baselineProblem}</p>}
            <Say>
              A baseline is the agent you have now under every simulated user, on two trials or more, with the known-better check. It keeps each trial’s pass rate, the swing between trials and, per task, how many trials passed, in one file you commit. One trial is refused, since one trial cannot show how far the same agent moves by itself.
            </Say>
            <Say>{criterionSays(s.setup.gate)} That is the criterion in the config now, and it is written into the baseline when it is stored.</Say>
          </>
        )}
        {actions && (
          <div className="flex flex-wrap gap-2">
            <Open c={c} verb="baseline" values={{ 'dry-run': true }}>
              Price a baseline
            </Open>
            <Open c={c} verb="baseline" />
          </div>
        )}
      </Panel>
    </Part>
  )
}

export function GatePart({ c, actions }: { c: C; actions: boolean }) {
  const { s } = c
  const g = s.gate
  const b = s.baseline
  return (
    <Part title="The changed agent against it" icon={GitPullRequest}>
      <Panel className="space-y-3 px-5 py-4">
        {g ? (
          <>
            <p className="max-w-3xl text-[16.5px] text-ink">
              {g.verdict === 'yes' ? <Status tone="yes">Held.</Status> : g.verdict === 'no' ? <Status tone="no">Worse.</Status> : <Status tone="no">No verdict.</Status>} {g.reason}
            </p>
            <Say>
              The changed agent, {label(s, g.agent)}, was run on {longDate(g.at)} against the baseline of {label(s, g.baseline.agent)}, {plural(g.baseline.tasks, 'task')} and {plural(g.baseline.trials, 'trial')}.
              {g.againstCurrent === false ? ' A newer baseline has been stored since.' : ''}
              {g.stopped ? ` It stopped early: ${g.stopped}` : ''}
            </Say>
            <GateTable s={s} g={g} />
            <Say>
              {g.lostTasks.length ? `${plural(g.lostTasks.length, 'task')} passed every baseline trial and failed every trial now: ${g.lostTasks.join(', ')}.` : 'No task that passed every baseline trial failed every trial now.'} {criterionSays(g.criterion)}
            </Say>
          </>
        ) : (
          <>
            <p className="text-[16.5px] text-ink">No gate has run.</p>
            <Say>
              {b
                ? 'Change the agent, then run the gate. It runs the changed agent on the baseline’s tasks, trials and simulated users and says whether it got worse. The exit code is the verdict, so a pull request can fail on it.'
                : 'A gate needs a stored baseline first. It then runs a changed agent on the baseline’s tasks, trials and simulated users and says whether it got worse. The exit code is the verdict, so a pull request can fail on it.'}
            </Say>
          </>
        )}
        {actions && b && (
          <div className="flex flex-wrap gap-2">
            <Open c={c} verb="gate" values={{ 'dry-run': true }}>
              Price the gate
            </Open>
            <Open c={c} verb="gate" />
          </div>
        )}
      </Panel>
    </Part>
  )
}

export function LiveGate({ c }: { c: C }) {
  const { s } = c
  return (
    <div className="space-y-8">
      <StageHead title="A gate for the next change" once="sim-gate">
        <p>The verdict judged agents against each other once. The gate judges the agent you have against the one you change it into, every time, on a criterion written down beforehand.</p>
      </StageHead>
      <Standing c={c} here="gate" />
      <BaselinePart c={c} actions />
      <GatePart c={c} actions />
      {s.runs.length > 0 && (
        <Part title="Every run on file" icon={ListChecks}>
          <Panel className="px-5 py-4">
            <ul className="space-y-1.5 text-[15.5px]">
              {s.runs.map((x) => (
                <li key={x.dir}>
                  <span className="font-semibold text-ink">{x.kind === 'assay' ? 'An assay' : x.kind === 'baseline' ? 'A baseline' : 'A gate'}</span>
                  <span className="text-ink-2">
                    {x.at ? `, ${longDate(x.at)}` : ''}, {plural(x.cells, 'cell')}, {plural(x.conversations, 'conversation')}
                    {x.verdict ? `, verdict ${x.verdict}` : ''}, in {mono(x.dir)}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </Part>
      )}
    </div>
  )
}
