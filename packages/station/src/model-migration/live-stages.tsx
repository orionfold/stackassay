import { Panel } from '@stackassay/lab-kit'
import { ArrowLeftRight, Ban, CircleCheck, CircleDashed, CirclePlus, CircleX, Compass, Cpu, Database, Eye, FileText, FlaskConical, GitPullRequest, LayoutGrid, ListChecks, PenLine, Play, Scale, Server, SlidersHorizontal, Terminal, Wallet, Wrench } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { parseLine, type Values } from '../actions'
import { asText } from '../settings'
import { Act, Card, Cards, Choose, Dots, DotsLegend, Inset, Mark, Meter, NextBar, NextStep, Part, Raw, Row, StageHead, Status, Tile, type Tone } from '../shell'
import type { Slot } from '../state'
import { Beside, type StationCtx } from '../station'
import type { Own } from './ask-parts'
import { COMMANDS } from './commands'
import { ByJob, CannotYet, chips, DOCTOR_CHECKS, EveryAnswer, firstLine, JobTable, OneRun, RULE_SAYS, SwitchCorners, SwitchOutcome, VerdictLead, Why } from './parts'
import { candidatesDiffer, cap, longDate, numberWord, pct, plural, progress, read, usd, type Model, type Sample } from './sample'
import type { StageId } from './spec'

/**
 * The six stages on a buyer's own machine, drawn from the repo's own state document. Each one draws every state a repo
 * passes through: nothing named, cases and no baseline, a baseline and no candidate, a run part of the way, a verdict,
 * fixes. Nothing here is the lab's: a model goes by the name the config gives it, and every figure is read from the
 * files in this repo. An action opens the Stack's own command on the commands screen, where it runs.
 */

type C = StationCtx<StageId, Sample, Own>

const STAGE_SAYS = { adopt: 'Adopt', prove: 'Prove', fix: 'Fix', watch: 'Run and watch' } as const
const SLOT_STAGE: Record<Slot, StageId> = { setup: 'setup', units: 'calls', run: 'run', verdict: 'verdict', fix: 'fix', running: 'switch' }
const STAGE_LABEL: Record<StageId, string> = { setup: 'set up', calls: 'your calls', run: 'the run', verdict: 'the verdict', fix: 'what needs you', switch: 'switch and watch' }

const currentName = (s: Sample) => String(s.config?.current ?? '')
const named = (s: Sample): string[] => (Array.isArray(s.config?.candidates) ? (s.config.candidates as string[]) : [])
const pair = (s: Sample): (Sample & { current: Model; candidate: Model }) | null => (s.current && s.candidate && s.verdict !== 'none' ? (s as Sample & { current: Model; candidate: Model }) : null)
const mono = (t: ReactNode) => <span className="font-mono text-[14.5px] [overflow-wrap:anywhere]">{t}</span>

/** The command `status` names as next, read back into a verb and its flags. */
export const nextOf = (s: Sample) => (s.status.next ? parseLine(s.help, s.status.next) : null)

/**
 * Where the work stands: the stage the next command belongs to, and that command's verb. With no next command, or one
 * that belongs to no stage, the stage follows from what `status` reports and what is on file. Pure.
 */
export function stageNow(s: Sample): { stage: StageId; verb: string | null } {
  const next = nextOf(s)
  const slot = next ? s.help.verbs.find((v) => v.name === next.verb)?.stage : null
  const byStatus: Record<Sample['status']['stage'], StageId> = { adopt: currentName(s) && named(s).length ? 'calls' : 'setup', prove: s.verdict === 'none' ? 'run' : 'verdict', fix: 'fix', watch: 'switch' }
  return { stage: slot ? SLOT_STAGE[slot] : byStatus[s.status.stage], verb: next?.verb ?? null }
}

/** The fixes on file and how many their replays accepted: each request rule, and the rewrite. */
function fixes(s: Sample) {
  const port = read(s).arms.find((a) => a.arm === 'informed')
  const all = s.adapted.length + (port ? 1 : 0)
  const accepted = s.adapted.filter((a) => a.accepted).length + (port?.accepted ? 1 : 0)
  return { all, accepted, port }
}

/** The moves drawn up and not yet on file: a name pointed at a model other than the one that answers it now. */
const moves = (s: Sample, own: Own): Record<string, string> => Object.fromEntries(Object.entries(own.serve).filter(([name, to]) => s.routes.some((r) => r.name === name && r.model !== to)))

/** Where each stage stands, in a few words under its name. */
export const liveWord = {
  setup: (s: Sample) => (!currentName(s) ? 'no model named' : !named(s).length ? 'no candidate named' : `${numberWord(1 + named(s).length)} models named`),
  calls: (s: Sample) => (s.cases.length ? plural(s.cases.length, 'case') : 'no case yet'),
  run: (s: Sample) => {
    const p = progress(s)
    return !p.want ? 'nothing to run yet' : !(p.a + p.b) ? 'not run yet' : p.full ? `${p.a + p.b} answers on file` : `${p.a + p.b} of ${p.want * 2} answers`
  },
  runTone: (s: Sample): Tone => (progress(s).full ? 'ok' : 'none'),
  fix: (s: Sample) => {
    if (s.verdict === 'none') return 'nothing to fix yet'
    const f = fixes(s)
    const lost = read(s).lost.length
    return f.all ? `${f.accepted} accepted, ${f.all - f.accepted} not` : lost ? `${lost} lost, no fix on file` : 'nothing needs a fix'
  },
  switch: (s: Sample, own: Own) => {
    const mapped = s.routes.filter((r) => r.mapped).length
    return Object.keys(moves(s, own)).length ? 'a move drawn up' : mapped ? `${plural(mapped, 'name')} mapped` : 'no name mapped'
  },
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
          {STAGE_SAYS[s.status.stage]}, the step {mono('swap status')} reports
        </>
      }
      why={s.status.why}
      waits={s.status.waits}
      also={s.problem}
      line={s.status.next}
    >
      {next && <Open c={c} verb={next.verb} values={next.values} primary={!quiet} />}
      {now.stage !== here && <Act onClick={() => c.go(now.stage)}>Go to {STAGE_LABEL[now.stage]}</Act>}
    </NextStep>
  )
}

const Say = ({ children }: { children: ReactNode }) => <p className="max-w-3xl text-[15.5px] text-ink-2">{children}</p>

/* 1. Set up */

export function LiveSetup({ c }: { c: C }) {
  const { s } = c
  const cur = currentName(s)
  const cands = named(s)
  const p = progress(s)
  return (
    <div className="space-y-8">
      <StageHead title="Name the switch" once="setup">
        <p>
          A switch starts one of two ways. Your model retires, or a new model arrived and you want to know what it would do to your calls. Either way, say which model you run and which you might move to. The Stack checks it can reach both and prices a run before it starts one, so nothing is spent until you say so.
        </p>
      </StageHead>
      <Standing c={c} here="setup" />
      <SwitchOutcome c={c} onChange={() => c.settings()} />
      <Panel className="px-5 py-4">
        <Row title="The model you run" icon={Cpu} note="It answers your product today.">
          {cur ? (
            <p className="flex flex-wrap items-center gap-x-1.5 text-[15.5px]">
              <Mark side="now" />
              {mono(cur)}
              <span className="text-ink-2">{p.a ? `, with ${plural(p.a, 'answer')} on file` : ', with no answer on file yet'}</span>
            </p>
          ) : (
            <p className="text-[15.5px]">No model is named yet. Name the one that answers your product today.</p>
          )}
        </Row>
        <Row title="Where you might move" icon={ArrowLeftRight} note="Name one candidate or several.">
          {s.alternatives.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[34rem] border-collapse text-[15.5px]">
                <thead>
                  <tr className="text-left text-[13.5px] text-ink-3">
                    <th className="py-1.5 pr-3 font-semibold">Candidate</th>
                    <th className="py-1.5 pr-3 font-semibold">On your calls</th>
                    <th className="py-1.5 font-semibold">Requests rejected or cut off</th>
                  </tr>
                </thead>
                <tbody>
                  {s.alternatives.map((a) => (
                    <tr key={a.to} className="border-t border-line align-top">
                      <td className="py-2 pr-3">
                        <span className="mr-1.5 inline-block align-middle">
                          <Mark side="next" />
                        </span>
                        {mono(a.to)}
                        {a.named && s.alternatives.length > 1 && <span className="block text-[13.5px] text-ink-3">drawn on the stages that follow</span>}
                      </td>
                      <td className="py-2 pr-3">
                        {a.verdict === 'go' ? (
                          <Status tone="yes">Go</Status>
                        ) : a.verdict === 'no-go' ? (
                          <Status tone="no">
                            No-go, {a.lost} lost
                          </Status>
                        ) : (
                          'Not judged yet'
                        )}
                        {a.verdict !== 'none' && <span className="text-ink-2">, {pct(a.passRate)} of trials passed</span>}
                      </td>
                      <td className="py-2">{a.verdict === 'none' ? 'Not known yet' : a.breaks ? a.breaks : 'none'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : cands.length ? (
            <p className="text-[15.5px]">{cands.map((m) => mono(m)).reduce<ReactNode[]>((all, m, i) => (i ? [...all, ', ', m] : [m]), [])}</p>
          ) : (
            <p className="text-[15.5px]">No candidate is named yet.</p>
          )}
          <div className="mt-2">
            <Act icon={SlidersHorizontal} onClick={() => c.settings()}>
              {cur && cands.length ? 'Change the models in settings' : 'Name the models in settings'}
            </Act>
          </div>
        </Row>
        <Row title="A new model arrived" icon={CirclePlus} note="The second way in. No date is needed.">
          <Say>A model you want to try is a candidate like a named successor. It answers the same calls, and it is judged against the answers kept from the model you run, so trying one more model is one more run.</Say>
          <Say>Name it in settings and it is part of the verdict. Or name it on the command for one run, which is kept apart from the verdict on the candidates the config names.</Say>
          <div className="mt-2 flex flex-wrap gap-2">
            <Act icon={SlidersHorizontal} onClick={() => c.settings()}>
              Add it to the candidates in settings
            </Act>
            <Open c={c} verb="assay" values={{ 'dry-run': true }}>
              Price a run on it
            </Open>
          </div>
        </Row>
        <Row title="Ready to run" icon={ListChecks} note={<>What {mono('swap doctor')} checks.</>}>
          <ul className="space-y-1.5 text-[15.5px]">
            {DOCTOR_CHECKS.map((t) => (
              <li key={t} className="flex gap-2">
                <span aria-hidden className="mt-[0.6em] size-1.5 shrink-0 rounded-[1px] bg-ink-3" />
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-2">
            <Open c={c} verb="doctor" />
          </div>
        </Row>
      </Panel>
      <NextBar>
        <Act icon={FileText} onClick={() => c.go('calls')}>
          Next, your calls
        </Act>
      </NextBar>
    </div>
  )
}

/* 2. Your calls */

export function LiveCalls({ c }: { c: C }) {
  const { s } = c
  const n = s.cases.length
  const [opened, setOpened] = useState<string | null>(null)
  const picked = s.cases.find((x) => x.id === opened)
  const pl = s.planted
  const proven = pl.expected + pl.wrong > 0
  const holds = proven && pl.expectedPassed === pl.expected && pl.wrongCaught === pl.wrong
  // The counts above are worked out as the files are read. `status` counts the checks as proven only once validate
  // has put its result on file, so while that step is still the next one the panel says which of the two it shows.
  const onFile = nextOf(s)?.verb !== 'validate'
  const calls = n * s.trials
  const folder = String(s.config?.cases ?? '')
  return (
    <div className="space-y-8">
      <StageHead title="Start from the calls your product makes" once="calls">
        <p>A case is one real request and typed checks on the answer. The Stack drafts cases from a log of your calls, proves the checks offline, and prices the run before you start it.</p>
      </StageHead>
      <Standing c={c} here="calls" />
      <Part title="The cases on file" icon={FileText}>
        <Panel className="space-y-3 px-5 py-4">
          {n ? (
            <>
              <Say>
                {plural(n, 'case')}
                {folder ? <> in {mono(folder)}</> : ''}. The top row of a tile is the model you run and the bottom row the candidate. Open a tile to read the call.
              </Say>
              <div className="flex flex-wrap gap-[5px]">
                {s.cases.map((x) => (
                  <Tile key={x.id} label={`${x.id}: ${firstLine(x).slice(0, 90)}`} selected={opened === x.id} onOpen={() => setOpened(opened === x.id ? null : x.id)}>
                    <Dots passed={x.before.passed} of={x.before.trials || s.trials} pending={!x.before.trials} />
                    <Dots passed={x.after.passed} of={x.after.trials || s.trials} pending={!x.after.trials} />
                  </Tile>
                ))}
              </div>
              <DotsLegend passed="a trial that passed its checks" failed="a trial that failed" />
              {picked && (
                <div className="grid gap-3 md:grid-cols-2" aria-live="polite">
                  <Inset>
                    <p className="mb-1 text-[13.5px] text-ink-3">
                      What the product sends, <span className="font-mono">{picked.id}</span>
                    </p>
                    <Raw>{picked.ask}</Raw>
                  </Inset>
                  <Inset>
                    <p className="mb-1 text-[13.5px] text-ink-3">What a right answer is</p>
                    <Raw>{picked.want}</Raw>
                  </Inset>
                </div>
              )}
              <p className="max-w-3xl text-[15.5px] text-ink-2">
                {holds ? (
                  <>
                    <Status tone="yes">{onFile ? 'The checks hold.' : 'The checks hold on the files as read just now.'}</Status> Offline and free, {pl.expectedPassed} of {pl.expected} expected answers pass and {pl.wrongCaught} of {pl.wrong} planted wrong answers are caught, so no check can pass by accident.
                    {!onFile && <> That proof is not on file yet, so the next step is still {mono('swap validate')}, which records it.</>}
                  </>
                ) : proven ? (
                  <>
                    <Status tone="no">A check does not hold.</Status> {pl.expectedPassed} of {pl.expected} expected answers pass and {pl.wrongCaught} of {pl.wrong} planted wrong answers are caught. Prove the checks to see which case it is.
                  </>
                ) : (
                  'No case carries an expected answer or a planted wrong one yet, so nothing shows that a check can fail.'
                )}
              </p>
              <div className="flex flex-wrap gap-2">
                <Open c={c} verb="validate" />
                <Open c={c} verb="capture">
                  Draft more cases from a log
                </Open>
              </div>
            </>
          ) : (
            <>
              <p className="max-w-3xl text-[16.5px] text-ink">No case is on file yet{folder ? <> in {mono(folder)}</> : ''}.</p>
              <Say>Point the Stack at a log of the calls your product makes and it drafts a case for each, with checks you can read and change.</Say>
              <div className="flex flex-wrap gap-2">
                <Open c={c} verb="capture" />
                <Open c={c} verb="init" />
              </div>
            </>
          )}
        </Panel>
      </Part>
      {n > 0 && (
        <Part title="The run, before it starts" icon={Wallet}>
          <Panel className="space-y-3 px-5 py-4">
            <Say>
              {plural(n, 'case')} at {plural(s.trials, 'trial')} a call is {plural(calls, 'call')} for each model. The model you run is recorded once and its answers are kept for every later candidate. Each paid command states its calls and its estimate before any call, and stops at the spend stop.
            </Say>
            <Say>
              {s.trials < 3 ? `With ${plural(s.trials, 'trial')} the Stack gives no verdict. ` : ''}
              {s.trialsSays}
            </Say>
            <div className="flex flex-wrap gap-2">
              <Open c={c} verb="baseline" values={{ 'dry-run': true }}>
                Price the baseline
              </Open>
              <Open c={c} verb="assay" values={{ 'dry-run': true }}>
                Price a candidate’s run
              </Open>
              <Act icon={SlidersHorizontal} onClick={() => c.settings()}>
                Change the trials in settings
              </Act>
            </div>
          </Panel>
        </Part>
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

export function LiveRun({ c }: { c: C }) {
  const { s } = c
  const p = progress(s)
  const n = s.cases.length
  const cur = currentName(s)
  const picked = s.cases.find((x) => x.id === c.unit)
  const says = !n
    ? 'There is no case to run yet. The run starts from the calls your product makes.'
    : !cur
      ? 'No model is named as the one you run, so there is nothing to record yet.'
      : !p.a
        ? 'Nothing is recorded yet. The model you run is recorded first, since once it is retired its answers cannot be had again.'
        : p.a < p.want
          ? `The baseline is part of the way. ${p.a} of ${p.want} answers by the model you run are on file.`
          : !s.candidate
            ? 'The model you run is recorded. No candidate is named yet to judge against it.'
            : !p.b
              ? 'The model you run is recorded. The candidate has not answered yet.'
              : p.b < p.want
                ? `The candidate’s run is part of the way. ${p.b} of ${p.want} of its answers are on file.`
                : `Both models have answered every call. ${p.a + p.b} answers are on file, each one a line of plain text you can commit.`
  return (
    <div className="space-y-8">
      <StageHead title="The run">
        <p>{says}</p>
      </StageHead>
      <Standing c={c} here="run" />
      {n > 0 && (
        <Panel className="px-5 py-4">
          <Meter label="The model you run" value={p.a} max={p.want} text={`${p.a} of ${p.want} calls`} />
          <Meter label="The candidate" value={p.b} max={p.want} text={`${p.b} of ${p.want} calls`} />
          <p className="mt-2 text-[15.5px] text-ink-2">
            {usd(s.ledger.usd)} spent so far, from the spend ledger in this repo. A command you start shows what it prints as it goes, and these marks are read again from the files when it ends.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Open c={c} verb="baseline" />
            <Open c={c} verb="assay" />
          </div>
          {s.verdict !== 'none' && (
            <p className="mt-3 text-[15.5px] text-ink-2">
              Verdict, {s.verdict}. {plural(read(s).lost.length, 'call')} lost on every trial, {s.counts.fixed} fixed.
            </p>
          )}
          {s.verdict !== 'none' && s.jobs.length > 0 && (
            <div className="mt-3">
              <JobTable c={c} compact />
            </div>
          )}
        </Panel>
      )}
      {n > 0 && (
        <Beside c={c} idle="Open any tile and the call opens here, with what each model answered and the check that judged it." waiting={picked && !picked.before.trials && !picked.after.trials ? 'This call has no answer on file yet. It opens here once a model has answered it.' : undefined}>
          <Part title="Every call, as it is answered" icon={LayoutGrid}>
            <Panel className="space-y-3 px-5 py-4">
              <Say>Top row, the model you run. Bottom row, the candidate. Sorting into lost, fixed and noise waits until every trial is in. Open a tile to read the call.</Say>
              <div className="flex flex-wrap gap-[5px]">
                {s.cases.map((x) => (
                  <Tile key={x.id} label={`${x.id}: ${firstLine(x).slice(0, 90)}`} selected={x.id === c.unit} onOpen={() => c.open(x.id)}>
                    <Dots passed={x.before.passed} of={x.before.trials || s.trials} pending={!x.before.trials} />
                    <Dots passed={x.after.passed} of={x.after.trials || s.trials} pending={!x.after.trials} />
                  </Tile>
                ))}
              </div>
              <DotsLegend passed="a trial that passed its checks" failed="a trial that failed" />
            </Panel>
          </Part>
        </Beside>
      )}
      <NextBar>
        {!n && (
          <Act icon={FileText} onClick={() => c.go('calls')}>
            Back to your calls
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

/**
 * Where the candidates differ: the stage draws one candidate, and the verdict the Stack keeps on file, which status
 * reports and the journey names, is over every candidate the config names. One line says so, in the Stack's words.
 */
function OverAll({ s }: { s: Sample }) {
  if (!candidatesDiffer(s)) return null
  const drawn = s.alternatives.find((a) => a.named)?.to
  return (
    <p className="mt-2 text-[15.5px]">
      {drawn && <>That is {mono(drawn)} on its own. </>}
      Over the {numberWord(s.overall.candidates.length)} candidates the config names, the verdict is {s.overall.verdict === 'no-go' ? 'a no-go' : s.overall.verdict === 'go' ? 'a go' : 'not given yet'}, and that is what status reports. “{s.overall.reason}”
    </p>
  )
}

/** One line when a run on other candidates than the config's is on file: it is kept apart, and this reads it again. */
function SideRuns({ s }: { s: Sample }) {
  const [newest] = s.sideRuns
  if (!newest) return null
  const n = s.sideRuns.length
  const gave = newest.verdict === 'go' ? 'gave a go' : newest.verdict === 'no-go' ? 'gave a no-go' : 'gave no verdict'
  return (
    <p className="mt-2 text-[15.5px]">
      {n === 1 ? 'A run on other candidates is on file' : `${cap(numberWord(n))} runs on other candidates are on file`}, kept apart from the verdict here. {n === 1 ? 'It' : 'The newest'} judged {mono(newest.candidates.join(', '))} on {longDate(newest.at.slice(0, 10))} and {gave}. Read it again with {mono(newest.read)}.
    </p>
  )
}

export function LiveVerdict({ c }: { c: C }) {
  const { s } = c
  const judged = pair(s)
  const r = read(s)
  const lost = r.lost.length
  const others = s.alternatives.filter((a) => !a.named)
  if (!judged)
    return (
      <div className="space-y-8">
        <StageHead title="No verdict yet">
          <p>{s.reason}</p>
          <OverAll s={s} />
          <SideRuns s={s} />
        </StageHead>
        <Standing c={c} here="verdict" />
        <Say>A verdict is read from the answers on file. It is a go when no call the model you run passed every time fails every time on the candidate.</Say>
        <NextBar>
          <Act icon={Play} onClick={() => c.go('run')}>
            Back to the run
          </Act>
        </NextBar>
      </div>
    )
  const no = s.verdict === 'no-go'
  // What trying a command costs, in the Stack's own terms: its help says whether the verb spends, and its dry run prices it.
  const costOf = (verb: string) => (s.help.verbs.find((x) => x.name === verb)?.spends ? 'Spends on your key. Priced before it runs.' : 'Free. Calls no model.')
  // The cell's one button is the step that moves the work on. Reading the report again changes nothing, so where
  // that is all `status` names, the button is the way to the fix or to the switch.
  const next = stageNow(s).stage === 'verdict' ? nextOf(s) : null
  // More than one candidate on file and a page that can draw another: the candidate's name is the way to the others.
  const drawable = s.draw ? s.alternatives.filter((a) => a.named || a.verdict !== 'none') : []
  const pick =
    s.draw && drawable.length > 1 ? (
      <Choose
        label="Candidate"
        icon={FlaskConical}
        side="left"
        value={drawable.find((a) => a.named)?.to ?? judged.candidate.model}
        stops={drawable.map((a) => ({ value: a.to, label: a.to, says: a.verdict === 'go' ? `Go, ${pct(a.passRate)} of trials passed.` : a.verdict === 'no-go' ? `No-go, ${a.lost} lost, ${pct(a.passRate)} of trials passed.` : 'Not judged yet.', icon: a.verdict === 'go' ? CircleCheck : a.verdict === 'no-go' ? CircleX : CircleDashed }))}
        onChange={(to) => s.draw!(to)}
      />
    ) : undefined
  const lead = (
    <VerdictLead verdict={s.verdict} lost={lost} of={s.cases.length} now={judged.current} next={judged.candidate} gain={s.gain} pick={pick}>
      {next && next.verb !== 'report' ? (
        <Open c={c} verb={next.verb} values={next.values} primary />
      ) : no ? (
        <Act primary icon={Wrench} onClick={() => c.go('fix')}>
          See what needs you
        </Act>
      ) : (
        <Act primary icon={ArrowLeftRight} onClick={() => c.go('switch')}>
          Go to the switch
        </Act>
      )}
    </VerdictLead>
  )
  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <SwitchCorners c={c} onBar={() => c.settings()} lead={lead} />
        <Why>
          <div className="mt-3 max-w-3xl space-y-2 text-[16.5px] leading-relaxed text-ink-2">
        <p>
              {s.verdict === 'no-go' ? <Status tone="no">No-go.</Status> : <Status tone="yes">Go.</Status>} {mono(judged.current.model)} passed <strong className="font-semibold text-ink">{pct(judged.current.passRate)}</strong> of its trials and {mono(judged.candidate.model)} <strong className="font-semibold text-ink">{pct(judged.candidate.passRate)}</strong>.{' '}
              <strong className="font-semibold text-ink">
                {lost} of {plural(s.cases.length, 'call')}
              </strong>{' '}
              that passed every time on the model you run {lost === 1 ? 'fails' : 'fail'} every time on the one you would move to.
            </p>
            <p className="mt-2 text-[15.5px]">In the Stack’s own words, “{s.reason}”</p>
            <OverAll s={s} />
            <SideRuns s={s} />
          </div>
          <div className="mt-5">
            <Standing c={c} here="verdict" quiet />
          </div>
        </Why>
      </div>

      <Beside c={c}>
        <EveryAnswer c={c} />
      </Beside>

      <OneRun s={s} lost={lost} />

      <Part title="What now" icon={Compass}>
        <Cards>
          {no ? (
            <Card title="Fix what was lost" icon={Wrench} lead actions={<Act icon={Wrench} onClick={() => c.go('fix')}>See what needs you</Act>}>
              <p>
                {plural(lost, 'call')} {lost === 1 ? 'was' : 'were'} lost on every trial. A rewritten system prompt, replayed on every call, is the fix to try for what a model said
                {s.adapted.length > 0 && `, and a request rule answers the ${plural(s.adapted.length, 'request')} the endpoint rejected or cut off`}.
              </p>
            </Card>
          ) : (
            <Card title="Move a name" icon={ArrowLeftRight} lead actions={<Act icon={ArrowLeftRight} onClick={() => c.go('switch')}>Go to the switch</Act>}>
              <p>Nothing was lost on these calls. The move is one line of config, and moving a name back is the same line.</p>
            </Card>
          )}
          {others.length > 0 && (
            <Card title={others.length === 1 ? 'The other candidate' : 'The other candidates'} icon={FlaskConical} cost={costOf('assay')} actions={<Open c={c} verb="assay" />}>
              <ul className="space-y-1.5 text-ink">
                {others.map((a) => (
                  <li key={a.to} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Mark side="next" />
                      {mono(a.to)}
                    </span>
                    {a.verdict === 'go' ? <Status tone="yes">Go</Status> : a.verdict === 'no-go' ? <Status tone="no">No-go, {a.lost} lost</Status> : <span className="text-ink-2">is not judged yet</span>}
                    {s.draw && a.verdict !== 'none' && (
                      <button type="button" onClick={() => s.draw!(a.to)} className="text-accent underline underline-offset-2 hover:text-ink">
                        Show this candidate
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <p>Judging another candidate is one more run on the answers already kept.</p>
            </Card>
          )}
          {no && (
            <Card title="Switch anyway" icon={ArrowLeftRight} cost="Free. One line of config." actions={<Act icon={ArrowLeftRight} onClick={() => c.go('switch')}>Go to the switch</Act>}>
              <p>It is your product. The verdict keeps listing every lost call, and the move is one line of config that you can move back.</p>
            </Card>
          )}
          <Card title="Keep the verdict" icon={Terminal} cost={costOf('report')} actions={<Open c={c} verb="report" />}>
            <p>Read the verdict again writes it as a report you can commit or attach to a pull request. It reads the answers on file and calls no model.</p>
          </Card>
        </Cards>
      </Part>

      <ByJob c={c} />
    </div>
  )
}

/* 5. What needs you */

const ON_SAYS = { rejected: 'The endpoint rejected the request.', cut: 'Every reply was cut off at the limit.' } as const

export function LiveFix({ c }: { c: C }) {
  const { s } = c
  const r = read(s)
  const lost = r.lost.length
  const f = fixes(s)
  const prompts = s.port.prompts.filter((x) => x.arm === 'informed')
  const cand = s.candidate?.model ?? 'the candidate'
  if (s.verdict === 'none')
    return (
      <div className="space-y-8">
        <StageHead title="Nothing to fix yet">
          <p>A fix answers a call the verdict lists as lost, or a request the candidate’s endpoint rejected. There is no verdict on file yet.</p>
        </StageHead>
        <Standing c={c} here="fix" />
        <CannotYet c={c} />
        <NextBar>
          <Act icon={Play} onClick={() => c.go('run')}>
            Back to the run
          </Act>
        </NextBar>
      </div>
    )
  return (
    <div className="space-y-8">
      <StageHead title={lost || s.adapted.length ? 'Fix what was lost, and prove the fix' : 'Nothing needs you'} once="fix">
        <p>A fix is a proposal until it is replayed. Each one is run on {mono(cand)} again, and it is accepted only if the replay holds.</p>
      </StageHead>
      <Standing c={c} here="fix" />

      <Part title="Requests the endpoint rejects or cuts off" icon={Ban}>
        <Panel className="space-y-3 px-5 py-4">
          {s.adapted.length ? (
            <>
              {s.adapted.map((a) => (
                <div key={a.case} className="space-y-2 border-t border-line pt-3 first:border-t-0 first:pt-0">
                  <p className="text-[16.5px]">
                    {chips([a.case], c.open)} {a.title ? `${a.title}. ` : ''}
                    {ON_SAYS[a.on]}
                  </p>
                  {a.rules.map((rule) => (
                    <Say key={rule}>
                      The {rule.replace(/-/g, ' ')} rule answers it. {RULE_SAYS[rule.replace(/-/g, ' ')] ?? ''}
                    </Say>
                  ))}
                  {a.trials ? (
                    <p className="flex flex-wrap items-center gap-2 text-[16.5px]">
                      Replayed on the candidate <Dots passed={a.passed} of={a.trials} /> {a.passed} of {a.trials}. {a.accepted ? <Status tone="yes">Accepted.</Status> : <Status tone="no">Not accepted.</Status>}
                    </p>
                  ) : (
                    <p className="text-[16.5px]">The changed request has not been replayed yet.</p>
                  )}
                  {!a.accepted && a.reasons.length > 0 && (
                    <Inset>
                      <Raw>{a.reasons.join('\n')}</Raw>
                    </Inset>
                  )}
                  {a.accepted && a.changes.length > 0 && (
                    <ul className="list-disc space-y-1 pl-5 text-[15.5px] text-ink marker:text-ink-3">
                      {a.changes.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
              <Say>Through the Stack’s endpoint an accepted rule is applied on the way, so your code does not change. The verdict still judges the request as your product sends it.</Say>
            </>
          ) : (
            <Say>No call failed because the endpoint rejected the request or cut the reply off, so no request rule is needed.</Say>
          )}
          <div>
            <Open c={c} verb="adapt" />
          </div>
        </Panel>
      </Part>

      <Part title={lost ? `${plural(lost, 'call')} lost for what the model said` : 'No call lost for what the model said'} icon={PenLine}>
        <Panel className="space-y-3 px-5 py-4">
          {!lost ? (
            <Say>No call that passed every time on the model you run fails every time on the candidate, so no prompt needs a rewrite.</Say>
          ) : !f.port ? (
            <>
              <Say>
                No rewrite is on file. A model you name rewrites the system prompt the lost calls share, and the candidate answers every call again on it. The rewrite is judged on all {plural(s.cases.length, 'call')}, including the ones it was never shown.
              </Say>
              <p className="flex flex-wrap items-center gap-1.5 text-[15.5px]">Lost on every trial {chips(r.lost.map((x) => x.id), c.open)}</p>
            </>
          ) : (
            <>
              <Say>
                {s.port.by ? <>{mono(s.port.by)} rewrote</> : 'A model you named rewrote'} the system prompt the lost calls share, and the candidate answered every call again on it. The rewrite is judged on all {plural(s.cases.length, 'call')}, including the ones it was never shown.
              </Say>
              <p className="text-[16.5px]">
                {f.port.accepted ? (
                  <>
                    <Status tone="yes">Accepted.</Status> {f.port.back === lost ? (lost === 1 ? 'The lost call came back' : `All ${lost} lost calls came back`) : `${f.port.back} of ${lost} lost calls came back`} and no other call was lost.
                  </>
                ) : (
                  <>
                    <Status tone="no">Not accepted.</Status> {f.port.back} of {plural(lost, 'lost call')} came back and {plural(f.port.newly.length, 'call')} that the model you run always passed {f.port.newly.length === 1 ? 'was' : 'were'} newly lost. The endpoint does not send this prompt.
                  </>
                )}
              </p>
              {f.port.newly.length > 0 && <p className="flex flex-wrap items-center gap-1.5 text-[15.5px]">Newly lost {chips(f.port.newly, c.open)}</p>}
              {prompts.map((x, i) => (
                <details key={x.suite}>
                  <summary className="cursor-pointer text-[15.5px] text-accent">{prompts.length > 1 ? `Read prompt ${i + 1} before and after` : 'Read the prompt before and after'}</summary>
                  <div className="mt-2 grid gap-3 lg:grid-cols-2">
                    <Inset>
                      <p className="mb-1 text-[13.5px] text-ink-3">As the product sends it</p>
                      <Raw>{x.before}</Raw>
                    </Inset>
                    <Inset>
                      <p className="mb-1 text-[13.5px] text-ink-3">Rewritten</p>
                      <Raw>{x.after}</Raw>
                    </Inset>
                  </div>
                </details>
              ))}
            </>
          )}
          {lost > 0 && (
            <div>
              <Open c={c} verb="port" values={{ rewrite: true }}>
                {f.port ? 'Ask for a new rewrite and replay it' : 'Rewrite the prompt and replay'}
              </Open>
            </div>
          )}
        </Panel>
      </Part>

      <CannotYet c={c} />

      <NextBar>
        <Act icon={ArrowLeftRight} onClick={() => c.go('switch')}>
          Next, switch and watch
        </Act>
        <Act icon={Scale} onClick={() => c.go('verdict')}>
          Back to the verdict
        </Act>
      </NextBar>
    </div>
  )
}

/* 6. Switch and watch */

export function LiveSwitch({ c }: { c: C }) {
  const { s } = c
  const serve = moves(s, c.own)
  const r = read(s)
  const p = progress(s)
  const cur = currentName(s)
  const models = [...new Set([cur, ...named(s)].filter(Boolean))]
  const onFile = (s.config?.serve ?? {}) as Record<string, string>
  const field = s.help.config.fields.find((x) => x.key === 'serve')
  // The serve map with the moves drawn up: a name pointed back at its own model needs no line.
  const drawn = Object.fromEntries(Object.entries({ ...onFile, ...serve }).filter(([name, to]) => name !== to))
  const moved = Object.keys(serve).length > 0
  // The moves drawn up that point a name at a model judged a no-go. Each candidate has its own verdict, so the
  // station's overall verdict (the first candidate's) says nothing about a move to another one.
  const refused = [...new Set(Object.values(serve).filter((to) => s.alternatives.find((x) => x.to === to)?.verdict === 'no-go'))]
  const line = (m: Record<string, string>) => `"serve": ${JSON.stringify(m)}`
  const pick = (name: string, was: string, to: string) => {
    const next = { ...serve }
    if (to === was) delete next[name]
    else next[name] = to
    c.setOwn({ serve: next })
  }
  const gets = (model: string) => {
    if (model === cur)
      return (
        <>
          <Status tone="yes">The baseline.</Status> {p.a ? `${plural(p.a, 'answer')} by this model are kept.` : 'No answer by this model is on file yet.'}
        </>
      )
    const a = s.alternatives.find((x) => x.to === model)
    if (!a || a.verdict === 'none') return <span className="text-ink-2">Not judged on your calls yet.</span>
    if (a.verdict === 'go')
      return (
        <>
          <Status tone="yes">Go.</Status> Nothing lost on your {plural(s.cases.length, 'call')}.
        </>
      )
    return (
      <>
        <Status tone="no">No-go.</Status> {a.lost} of your {plural(s.cases.length, 'call')} would fail every time
        {a.named && chips(r.lost.map((x) => x.id), c.open)}
      </>
    )
  }
  return (
    <div className="space-y-8">
      <StageHead title="Move a name, and keep watch" once="switch">
        <p>Your product sends a name, and the Stack’s config says which model answers it. The endpoint runs on this machine. Choose another model for a name and read what your calls would get before anything changes.</p>
      </StageHead>
      <Standing c={c} here="switch" />

      <Part title="Which model answers each name" icon={ArrowLeftRight}>
        <Panel className="space-y-3 px-5 py-4">
          {s.routes.length ? (
            <div role="table" aria-label="Which model answers each name">
              <div role="row" className="hidden gap-x-4 pb-1.5 text-[13.5px] font-semibold text-ink-3 md:grid md:grid-cols-[minmax(0,14rem)_minmax(0,19rem)_minmax(0,1fr)]">
                <span role="columnheader">Name your product sends</span>
                <span role="columnheader">Answered by</span>
                <span role="columnheader">What these calls would get</span>
              </div>
              {s.routes.map((x) => {
                const to = serve[x.name] ?? x.model
                return (
                  <div role="row" key={x.name} className="grid items-start gap-x-4 gap-y-2 border-t border-line py-3 text-[15.5px] md:grid-cols-[minmax(0,14rem)_minmax(0,19rem)_minmax(0,1fr)]">
                    <span role="cell" className="md:pt-1.5">
                      {mono(x.name)}
                      <span className="block text-[13.5px] text-ink-3">{x.mapped ? 'a name in the serve setting' : 'the model’s own name'}</span>
                    </span>
                    <span role="cell">
                      <select aria-label={`The model that answers ${x.name}`} value={to} onChange={(e) => pick(x.name, x.model, e.target.value)} className="w-full max-w-full rounded border border-line bg-surface px-2 py-1 font-mono text-[14.5px]">
                        {[...new Set([x.model, ...models])].map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </span>
                    <span role="cell" className="md:pt-1" aria-live="polite">
                      {gets(to)}
                      {to === x.model && x.fixes.length > 0 && <span className="block text-ink-2">Sent with the accepted {x.fixes.join(', ')}.</span>}
                    </span>
                  </div>
                )
              })}
            </div>
          ) : (
            <Say>There is no name to answer yet. Name the model you run and a candidate, and each one’s own name is answered here.</Say>
          )}
          {moved && (
            <div className="space-y-2" aria-live="polite">
              <Inset>
                <Raw>{`${s.file}
- ${line(onFile)}
+ ${line(drawn)}`}</Raw>
              </Inset>
              <Say>
                That is the whole move, and moving a name back is the same line. Nothing is written until you save it in settings.
                {refused.length > 0 && ` ${refused.join(' and ')} got a no-go on your calls, so the Stack does not recommend moving a name to it. It is your file.`}
              </Say>
              <div className="flex flex-wrap gap-2">
                {field && (
                  <Act primary icon={SlidersHorizontal} onClick={() => c.settings({ serve: asText(field, drawn) })}>
                    Open this change in settings
                  </Act>
                )}
                <Act onClick={() => c.setOwn({ serve: {} })}>Clear the move</Act>
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Open c={c} verb="serve" values={{ 'dry-run': true }}>
              Print what each name is answered by
            </Open>
            <Open c={c} verb="serve" />
          </div>
        </Panel>
      </Part>

      <Part title="Keep watch" icon={Eye}>
        <Panel className="px-5 py-4">
          <Row title="The baseline" icon={Database} note="Kept in this repository.">
            <Say>{p.a ? `${plural(p.a, 'answer')} by the model you run are kept as plain text. A later candidate can still be judged against them after the model is retired, and a check you add later grades them again for free.` : 'No baseline is on file yet. Record it while the model you run still answers, since after it is retired its answers cannot be had again.'}</Say>
          </Row>
          <Row title="Every change" icon={GitPullRequest} note="The workflow the Stack sets up.">
            <Say>A pull request that touches the cases proves them again, offline and free. The paid run is started by hand and stops at the spend you name.</Say>
          </Row>
          <Row title="Where you are" icon={Terminal} note={<span className="font-mono">swap status</span>}>
            <Say>One free command reads the files and says which step you are on, what waits on you, and the one next command.</Say>
            <div className="mt-2">
              <Open c={c} verb="status" />
            </div>
          </Row>
          <Row title="Spent" icon={Wallet} note="The spend ledger in this repo.">
            <Say>
              {usd(s.ledger.usd)} in all{s.ledger.tracks.length ? `, ${s.ledger.tracks.map((t: { track: string; usd: number }) => `${usd(t.usd)} by ${t.track}`).join(', ')}` : ''}.
            </Say>
          </Row>
          <Row title="The endpoint" icon={Server} note={<span className="font-mono">swap serve</span>}>
            <Say>The endpoint answers on this machine until you stop it, and sends each accepted fix on the way to the model it belongs to.</Say>
          </Row>
        </Panel>
      </Part>
    </div>
  )
}
