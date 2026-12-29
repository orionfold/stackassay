import { OutcomeFirst } from '../outcome'
import { Panel, track } from '@stackassay/lab-kit'
import { hubUrl, ScenePanel } from '@stackassay/pages'
import { ArrowLeftRight, Ban, Boxes, CalendarClock, CirclePlus, Compass, Cpu, Eye, FileText, FlaskConical, GitPullRequest, LayoutGrid, ListChecks, PenLine, Play, RotateCcw, Scale, Plug, Square, Terminal, Wallet, Wrench } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Act, Card, Cards, Dots, DotsLegend, Inset, Meter, NextBar, Part, Raw, Row, StageHead, Status, Tile } from '../shell'
import { Beside, Closing, ClosingLink, type StationCtx } from '../station'
import { ASK } from './ask'
import type { Own } from './ask-parts'
import { ARM_SAYS, ByJob, CannotYet, chips, EveryAnswer, firstLine, JobTable, OneRun, RULE_SAYS, SwitchCorners, VerdictLead, Why } from './parts'
import { answered, cap, isLab, longDate, numberWord, pct, plural, read, usd, type Case, type LabSample, type Sample } from './sample'
import { switchScene } from './scene'
import type { LabPart, StageId } from './spec'

/**
 * The six stages on the lab's recorded run, for the site: every word here that speaks of the lab, its recording, a
 * retirement date or a replay. Nothing here calls a model, runs a command or writes a file. A buyer's own page does
 * not carry this file (./live-stages.tsx draws the same stages on the repo's own files).
 */

/** Which model answers each name the product sends: the model you run, or the candidate. */
type Answering = Own['routes'][Case['set']]
type Routes = Own['routes']
const NAMES: Case['set'][] = ['triage', 'tools']

type C = StationCtx<StageId, Sample, Own>

/** The lab's recording, for the bodies that speak of it. A stage draws one of these only when the state is one. */
const ofLab = (s: Sample): LabSample => {
  if (!isLab(s)) throw new Error('not the lab’s recording')
  return s
}

/* 1. Set up */

function LabSetup({ c }: { c: C }) {
  const { s: state, go } = c
  const s = ofLab(state)
  const onNext = () => go('calls')
  const scene = useMemo(() => switchScene(s), [s])
  return (
    <div className="space-y-8">
      <StageHead title="Name the switch" once="setup">
        <p>
          A switch starts one of two ways. Your model retires, or a new model arrived and you want to know what it would do to your calls. Either way, say which model you run and which you might move to. The Stack checks it can reach both and prices a run before it starts one, so nothing is spent until you say so.
        </p>
      </StageHead>
      <ScenePanel scene={scene} frameTitle="The switch as a diagram: your calls go to both models, the old model’s answers are kept, and typed checks give the verdict" />
      {state.outcome && <OutcomeFirst title="What the switch is for" outcome={state.outcome} outcomes={c.outcomes} />}
      <Panel className="px-5 py-4">
        <Row title="The model you run" icon={Cpu} note="It answers your product today.">
          <p>
            <strong className="font-semibold">{s.current.label}</strong> <span className="font-mono text-[14px] text-ink-2">{s.current.model}</span>
          </p>
          <p className="mt-1 text-[15.5px] text-ink-2">
            <Status tone="no">Retirement date, {longDate(s.lab.retires)}.</Status> The date is {s.lab.vendor}’s own. After it, this model’s own answers cannot be recorded.
          </p>
        </Row>
        <Row title="Where you might move" icon={ArrowLeftRight} note="The vendor names one. You may add others.">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] border-collapse text-[15.5px]">
              <thead>
                <tr className="text-left text-[13.5px] text-ink-3">
                  <th className="py-1.5 pr-3 font-semibold">Candidate</th>
                  <th className="py-1.5 pr-3 font-semibold">The lab’s own run against {s.current.label}</th>
                  <th className="py-1.5 font-semibold">Request features it rejects or cuts</th>
                </tr>
              </thead>
              <tbody>
                {s.alternatives.map((a) => (
                  <tr key={a.to} className="border-t border-line align-top">
                    <td className="py-2 pr-3">
                      {a.label}
                      {a.named && <span className="block text-[13.5px] text-ink-3">the vendor’s named successor, played here</span>}
                    </td>
                    <td className="py-2 pr-3">
                      {a.verdict === 'go' ? <Status tone="yes">Go</Status> : <Status tone="no">No-go, {a.lost} lost</Status>}
                      <span className="text-ink-2">, {pct(a.passRate)} of trials passed</span>
                    </td>
                    <td className="py-2">{a.breaks ? `${a.breaks} of ${s.lab.requestFeatures}` : `none of ${s.lab.requestFeatures}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[15.5px] text-ink-2">The lab’s result is on its {s.cases.length} calls, not yours. It tells you which candidates are worth a run, and a run on your own calls decides.</p>
        </Row>
        <Row title="A new model arrived" icon={CirclePlus} note="The second way in. No date is needed.">
          <p className="text-[15.5px]">A model you want to try is a candidate like a named successor. It answers the same calls, and it is judged against the answers already kept from the model you run, so trying one more model is one more run.</p>
          <p className="mt-2 text-[15.5px] text-ink-2">On your machine you add it to the candidates in settings and price its run first. Nothing is named here.</p>
        </Row>
        <Row
          title="Ready to run"
          icon={ListChecks}
          note={
            <>
              What <span className="font-mono">swap doctor</span> checks.
            </>
          }
        >
          <ul className="space-y-1.5 text-[15.5px]">
            {['The config names a model you run and at least one candidate.', 'A key is set for each model’s provider. A key is sent only to its own provider.', 'Both models answer a one-call check.', 'The cases folder holds cases, and each one’s checks hold.'].map((t) => (
              <li key={t} className="flex gap-2">
                <span aria-hidden className="mt-[0.6em] size-1.5 shrink-0 rounded-[1px] bg-ink-3" />
                {t}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[15.5px] text-ink-2">On your machine each line is checked and marked. This page is a recording, so none of it ran here.</p>
        </Row>
      </Panel>
      <NextBar>
        <Act primary icon={FileText} onClick={onNext}>
          Next, your calls
        </Act>
      </NextBar>
    </div>
  )
}

/* 2. Your calls */

function LabCalls({ c: { s: state, go, own, setOwn } }: { c: C }) {
  const s = ofLab(state)
  const { trials } = own
  const onTrials = (n: number) => setOwn({ trials: n })
  const onNext = () => go('run')
  const r = read(s)
  const n = s.cases.length
  const [open, setOpen] = useState<string | null>(null)
  const c = s.cases.find((x) => x.id === open)
  const base = r.perCall.current * n * trials
  const cand = r.perCall.candidate * n * trials
  const triage = s.cases.filter((x) => x.set === 'triage').length
  return (
    <div className="space-y-8">
      <StageHead title="Start from the calls your product makes" once="calls">
        <p>A case is one real request and typed checks on the answer. The Stack drafts cases from a log of your calls, proves the checks offline, and prices the run before you start it.</p>
      </StageHead>
      <Part title="The cases on file" icon={FileText}>
        <Panel className="space-y-3 px-5 py-4">
          <p className="text-[15.5px] text-ink-2">
            {n} cases from the lab’s set. {triage} are decisions returned as one JSON answer and {n - triage} are requests that must call the right tool. None is run yet. Open a tile to read the call.
          </p>
          <div className="flex flex-wrap gap-[5px]">
            {s.cases.map((x) => (
              <Tile key={x.id} label={`${x.id}: ${firstLine(x).slice(0, 90)}`} selected={open === x.id} onOpen={() => setOpen(open === x.id ? null : x.id)}>
                <Dots passed={0} of={s.trials} pending />
                <Dots passed={0} of={s.trials} pending />
              </Tile>
            ))}
          </div>
          {c && (
            <div className="grid gap-3 md:grid-cols-2" aria-live="polite">
              <Inset>
                <p className="mb-1 text-[13.5px] text-ink-3">
                  What the product sends, <span className="font-mono">{c.id}</span>
                </p>
                <Raw>{c.ask}</Raw>
              </Inset>
              <Inset>
                <p className="mb-1 text-[13.5px] text-ink-3">What a right answer is</p>
                <Raw>{c.want}</Raw>
              </Inset>
            </div>
          )}
          <p className="text-[15.5px] text-ink-2">
            <Status tone="yes">The checks hold.</Status> Offline and free: {s.planted.expectedPassed} of {s.planted.expected} expected answers pass and {s.planted.wrongCaught} of {s.planted.wrong} planted wrong answers are caught, so no check can pass by accident.
          </p>
        </Panel>
      </Part>
      <Part title="The run, before it starts" icon={Wallet}>
        <Panel className="space-y-3 px-5 py-4">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[30rem] border-collapse text-[15.5px]">
              <thead>
                <tr className="text-left text-[13.5px] text-ink-3">
                  <th className="py-1.5 pr-3 font-semibold">Step</th>
                  <th className="py-1.5 pr-3 font-semibold">Calls</th>
                  <th className="py-1.5 pr-3 font-semibold">Estimate</th>
                  <th className="py-1.5 font-semibold">
                    <span className="sr-only">Note</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ['Record the model you run', n * trials, base, 'Once. Kept for every later candidate.'],
                    ['Judge the candidate', n * trials, cand, 'On the same calls and trials.'],
                    ['In all', n * trials * 2, base + cand, 'A spend stop ends the run before it is passed.'],
                  ] as const
                ).map(([what, calls, cost, note], i) => (
                  <tr key={what} className="border-t border-line">
                    <td className={`py-2 pr-3 ${i === 2 ? 'font-semibold' : ''}`}>{what}</td>
                    <td className="py-2 pr-3 font-mono text-[14px]">{calls}</td>
                    <td className="py-2 pr-3 font-mono text-[14px]">{usd(cost)}</td>
                    <td className="py-2 text-ink-2">{note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <label className="flex flex-wrap items-center gap-3 text-[15.5px]">
            Trials a call
            <input type="number" min={1} max={8} value={trials} onChange={(e) => onTrials(Math.max(1, Math.min(8, Number(e.target.value) || 1)))} className="w-20 rounded border border-line bg-surface px-2 py-1" />
          </label>
          <p className="text-[15.5px] text-ink-2">
            {trials < 3 ? `With ${plural(trials, 'trial')} the Stack gives no verdict. ` : trials === s.trials ? `${trials} is the default. ` : ''}
            In this recording, one run of each model showed {s.oneRun.min} to {s.oneRun.max} calls that looked lost where {s.trials} trials showed {r.lost.length}. The rest was one model passing only sometimes. The estimate is each model’s cost a call in the recording, at its provider’s prices.
          </p>
        </Panel>
      </Part>
      <NextBar>
        <Act primary icon={Play} onClick={onNext}>
          Next, the run
        </Act>
        <span className="text-[15.5px] text-ink-2">On your machine this starts the run, after one pilot call.</span>
      </NextBar>
    </div>
  )
}

/* 3. The run */

function LabRun({ c }: { c: C }) {
  const { replay, open: onOpen } = c
  const s = ofLab(c.s)
  const r = read(s)
  const n = s.cases.length
  const t = s.trials
  const running = replay.at !== null
  const { a, b } = answered(s, replay.at)
  const spent = (s.current.usd * a) / n + (s.candidate.usd * b) / n
  const picked = s.cases.find((x) => x.id === c.unit)
  const looks = s.cases.slice(0, b).filter((x) => x.before.passed === x.before.trials && x.after.passed === 0).length
  return (
    <div className="space-y-8">
      <StageHead title="The run, replayed">
        <p>{running ? 'Calls go out a few at a time. Each answer is graded the moment it arrives and kept as a line of plain text.' : `The lab’s run finished on ${longDate(s.lab.recordedOn)}. ${r.calls * 2} answers are on file, each one a line of plain text you can commit. Replay it to watch it land.`}</p>
      </StageHead>
      <Panel className="px-5 py-4">
        <Meter label="The model you run" value={a * t} max={r.calls} text={`${a * t} of ${r.calls} calls`} />
        <Meter label="The candidate" value={b * t} max={r.calls} text={`${b * t} of ${r.calls} calls`} />
        <Meter label="Spent" value={spent} max={s.current.usd + s.candidate.usd} text={`${usd(spent)} of ${usd(s.current.usd + s.candidate.usd)}`} />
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
          <span className="text-[15.5px] text-ink-2">A replay of recorded answers. On your machine the tiles fill as your provider answers, and a stop ends the run at the next call.</span>
        </div>
        <p className="mt-3 text-[15.5px] text-ink-2" aria-live="polite">
          {!running ? `Verdict: ${s.verdict}. ${plural(r.lost.length, 'call')} lost on every trial, ${s.counts.fixed} fixed.` : b === 0 ? 'The model you run is recorded first. After its retirement date these answers cannot be had again.' : `${looks} of the ${b} calls judged so far fail every trial on the candidate after passing every trial before. The verdict waits for all ${n}.`}
        </p>
        {!running && s.jobs.length > 0 && (
          <div className="mt-3">
            <JobTable c={c} compact />
          </div>
        )}
      </Panel>
      <Beside c={c} idle="Open any tile and the call opens here, with what each model answered and the check that judged it." waiting={picked && s.cases.indexOf(picked) >= b ? 'This call has not been answered by both models in the replay yet. It opens here when its trials are in.' : undefined}>
        <Part title="Every call, as it is answered" icon={LayoutGrid}>
          <Panel className="space-y-3 px-5 py-4">
            <p className="text-[15.5px] text-ink-2">Top row, the model you run. Bottom row, the candidate. Sorting into lost, fixed and noise waits until every trial is in. Open a tile to read the call.</p>
            <div className="flex flex-wrap gap-[5px]">
              {s.cases.map((x, i) => (
                <Tile key={x.id} label={`${x.id}: ${firstLine(x).slice(0, 90)}`} selected={x.id === c.unit} onOpen={() => onOpen(x.id)}>
                  <Dots passed={x.before.passed} of={x.before.trials} pending={i >= a} />
                  <Dots passed={x.after.passed} of={x.after.trials} pending={i >= b} />
                </Tile>
              ))}
            </div>
            <DotsLegend passed="a trial that passed its checks" failed="a trial that failed" />
          </Panel>
        </Part>
      </Beside>
      <NextBar>
        <Act primary icon={Scale} onClick={() => c.go('verdict')}>
          Next, the verdict
        </Act>
      </NextBar>
    </div>
  )
}

/* 4. The verdict */

function LabVerdict({ c: ctx }: { c: C }) {
  const { go: onGo } = ctx
  const s = ofLab(ctx.s)
  const r = read(s)
  return (
    <div className="space-y-10">
      <div className="space-y-3">
        <SwitchCorners
          c={ctx}
          lead={
            <VerdictLead verdict={s.verdict} lost={r.lost.length} of={s.cases.length} now={s.current} next={s.candidate} gain={s.gain}>
              {s.verdict === 'no-go' ? (
                <Act primary icon={Wrench} onClick={() => onGo('fix')}>
                  See what needs you
                </Act>
              ) : (
                <Act primary icon={ArrowLeftRight} onClick={() => onGo('switch')}>
                  Go to the switch
                </Act>
              )}
            </VerdictLead>
          }
        />
        <Why>
          <div className="mt-3 max-w-3xl space-y-2 text-[16.5px] leading-relaxed text-ink-2">
        <p>
              {s.verdict === 'no-go' ? <Status tone="no">No-go.</Status> : <Status tone="yes">Go.</Status>} {s.current.label} passed <strong className="font-semibold text-ink">{pct(s.current.passRate)}</strong> of its trials and {s.candidate.label} <strong className="font-semibold text-ink">{pct(s.candidate.passRate)}</strong>. Under that average,{' '}
              <strong className="font-semibold text-ink">
                {r.lost.length} of {s.cases.length} calls
              </strong>{' '}
              that passed every time on the model you run fail every time on the one you would move to.
            </p>
          </div>
        </Why>
      </div>

      <Beside c={ctx}>
        <EveryAnswer c={ctx} />
      </Beside>

      <OneRun s={s} lost={r.lost.length} />

      <WhatNow s={s} onGo={onGo} />

      <ByJob c={ctx} />

      <NextBar>
        <Closing c={ctx} />
      </NextBar>
    </div>
  )
}


/** The three ways on from a verdict: fix, judge another, or switch anyway. */
function WhatNow({ s, onGo }: { s: LabSample; onGo: (k: StageId) => void }) {
  const r = read(s)
  const lost = r.lost.length
  const most = Math.max(...NAMES.map((k) => r.lost.filter((c) => c.set === k).length))
  const others = s.alternatives.filter((a) => !a.named && a.verdict === 'go').length
  if (s.verdict !== 'no-go') return null
  return (
    <Part title="What now" icon={Compass}>
      <Cards>
        <Card title="Fix what was lost" icon={Wrench} lead actions={<Act icon={Wrench} onClick={() => onGo('fix')}>See what needs you</Act>}>
          <p>
            All {lost} were lost for what the model said, and {most} share one system prompt. A rewritten prompt, replayed on every call, is the fix to try.
            {r.breaks.length > 0 && ` ${cap(numberWord(r.breaks.length))} ${r.breaks.length === 1 ? 'request is' : 'requests are'} also rejected outright, and a rule answers ${r.breaks.length === 1 ? 'it' : 'them'}.`}
          </p>
        </Card>
        {others > 0 && (
          <Card title="Judge another candidate" icon={FlaskConical} actions={<Act icon={Plug} onClick={() => onGo('setup')}>See the candidates</Act>}>
            <p>
              In the lab’s own run, {numberWord(others)} other successors lost nothing against {s.current.label}. Your calls may differ. It is one more run on the answers already kept.
            </p>
          </Card>
        )}
        <Card title="Switch anyway" icon={ArrowLeftRight} actions={<Act icon={ArrowLeftRight} onClick={() => onGo('switch')}>Go to the switch</Act>}>
          <p>It is your product. The verdict keeps listing every lost call, and the move is one line of config that you can move back.</p>
        </Card>
      </Cards>
    </Part>
  )
}

/* 5. What needs you */


function LabFix({ c: ctx }: { c: C }) {
  const { s: state, open: onOpen, go } = ctx
  const s = ofLab(state)
  const onNext = () => go('switch')
  const onBack = () => go('verdict')
  const r = read(s)
  const lost = r.lost.length
  const controls = s.features.filter((f) => /control/i.test(f.title)).length
  const informed = r.arms.find((a) => a.arm === 'informed')
  const prompts = s.port.prompts.filter((x) => x.arm === 'informed')
  return (
    <div className="space-y-8">
      <StageHead title="Fix what was lost, and prove the fix" once="fix">
        <p>A fix is a proposal until it is replayed. Each one here was run on {s.candidate.label} again, and it is accepted only if the replay holds.</p>
      </StageHead>

      <Part title={r.breaks.length === 1 ? 'A request the new model rejects' : 'Requests the new model rejects'} icon={Ban}>
        <Panel className="space-y-3 px-5 py-4">
          <p className="text-[15.5px] text-ink-2">
            Beside the {s.cases.length} calls, the lab sends {s.features.length} request cases. Each is a call every model passed, sent again with one request feature added, and {numberWord(controls)} are controls with nothing added. The marks are {s.candidate.label}’s {s.trials} trials.
          </p>
          <ul className="grid gap-x-6 gap-y-1.5 text-[15.5px] sm:grid-cols-2">
            {s.features.map((f) => {
              const bad = r.breaks.includes(f)
              return (
                <li key={f.id} className="flex items-center gap-2.5">
                  <Dots passed={f.after.passed} of={f.after.trials} />
                  <span className={bad ? 'font-semibold text-warn' : ''}>
                    {f.title}
                    {bad && `, ${f.after.rejected ? 'rejected' : 'cut off'}`}
                  </span>
                </li>
              )
            })}
          </ul>
          {r.breaks.map((f) => {
            const rule = s.rules.find((x) => x.feature === f.id)
            return (
              <div key={f.id} className="border-t border-line pt-3">
                <p className="text-[16.5px]">
                  {s.current.label} answered this request on {f.before.passed} of {plural(f.before.trials, 'trial')}. {s.candidate.label} returned an error on {f.after.rejected} of {f.after.trials}.
                </p>
                {rule && (
                  <>
                    <p className="mt-2 text-[15.5px] text-ink-2">The rule that answers it. {RULE_SAYS[rule.rule] ?? ''}</p>
                    <p className="mt-2 flex flex-wrap items-center gap-2 text-[16.5px]">
                      Replayed on the candidate <Dots passed={rule.passed} of={rule.trials} /> {rule.passed} of {rule.trials}. {rule.passed === rule.trials ? <Status tone="yes">Accepted.</Status> : <Status tone="no">Not accepted.</Status>}
                    </p>
                    <p className="mt-2 text-[15.5px] text-ink-2">Through the Stack’s endpoint an accepted rule is applied on the way and the opening is taken off the reply again, so your code does not change. The verdict still judges the request as your product sends it.</p>
                  </>
                )}
              </div>
            )
          })}
        </Panel>
      </Part>

      <Part title={`${cap(numberWord(lost))} calls lost for what the model said`} icon={PenLine}>
        <Panel className="space-y-3 px-5 py-4">
          <p className="text-[15.5px] text-ink-2">
            A model you name rewrites the system prompt the lost calls share, and the candidate answers every call again on it. The rewrite is judged on all {s.cases.length} calls, including the ones it was never shown. Here the rewriter was <span className="font-mono text-[14px]">{s.port.by}</span>.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] border-collapse text-[15.5px]">
              <thead>
                <tr className="text-left text-[13.5px] text-ink-3">
                  <th className="py-1.5 pr-3 font-semibold">The rewriter was</th>
                  <th className="py-1.5 pr-3 font-semibold">Lost calls back</th>
                  <th className="py-1.5 pr-3 font-semibold">Newly lost</th>
                  <th className="py-1.5 font-semibold">The replay</th>
                </tr>
              </thead>
              <tbody>
                {r.arms.map((a) => (
                  <tr key={a.arm} className="border-t border-line align-top">
                    <td className="py-2 pr-3">
                      {ARM_SAYS[a.arm]}
                      {a.arm === 'blind' && <span className="block text-[13.5px] text-ink-3">the lab’s comparison</span>}
                    </td>
                    <td className="py-2 pr-3">
                      {a.back} of {lost}
                    </td>
                    <td className="py-2 pr-3">
                      {!a.newly.length ? (
                        'none'
                      ) : a.arm === 'informed' ? (
                        <>
                          {a.newly.length}
                          {chips(a.newly, onOpen)}
                        </>
                      ) : (
                        <>
                          {a.newly.length} <span className="font-mono text-[13.5px]">{a.newly.join(', ')}</span>
                        </>
                      )}
                    </td>
                    <td className="py-2">{a.accepted ? <Status tone="yes">Go, accepted</Status> : <Status tone="no">No-go, not accepted</Status>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {informed && (
            <p className="text-[16.5px]">
              {informed.accepted ? (
                <>
                  <Status tone="yes">Accepted.</Status> Every lost call came back and no other call was lost.
                </>
              ) : (
                <>
                  <Status tone="no">Not accepted.</Status> {informed.back === lost ? `All ${lost} came back` : `${informed.back} of ${lost} came back`} and {plural(informed.newly.length, 'call')} that {s.current.label} always passed {informed.newly.length === 1 ? 'was' : 'were'} newly lost. The replay is still a no-go, so the endpoint does not send this prompt.
                </>
              )}
            </p>
          )}
          {prompts.map((p) => (
            <details key={p.suite}>
              <summary className="cursor-pointer text-[15.5px] text-accent">
                Read the <span className="font-mono text-[14px]">{p.suite}</span> prompt before and after
              </summary>
              <div className="mt-2 grid gap-3 lg:grid-cols-2">
                <Inset>
                  <p className="mb-1 text-[13.5px] text-ink-3">As the product sends it</p>
                  <Raw>{p.before}</Raw>
                </Inset>
                <Inset>
                  <p className="mb-1 text-[13.5px] text-ink-3">Rewritten</p>
                  <Raw>{p.after}</Raw>
                </Inset>
              </div>
            </details>
          ))}
          <p className="text-[15.5px] text-ink-2">
            On your machine <span className="font-mono text-[14px]">swap port --rewrite</span> asks for a new rewrite and replays it, with its estimate first. Nothing is asked for here.
          </p>
          {informed && informed.newly.length > 0 && (
            <div>
              <Act icon={Scale} onClick={() => onOpen(informed.newly[0])}>
                Open the call it broke
              </Act>
            </div>
          )}
        </Panel>
      </Part>

      <CannotYet c={ctx} />

      <NextBar>
        <Act primary icon={ArrowLeftRight} onClick={onNext}>
          Next, switch and watch
        </Act>
        <Act icon={Scale} onClick={onBack}>
          Back to the verdict
        </Act>
      </NextBar>
    </div>
  )
}

/* 6. Switch and watch */

function LabSwitch({ c }: { c: C }) {
  const { open: onOpen } = c
  const s = ofLab(c.s)
  const { routes } = c.own
  const onRoute = (name: Case['set'], to: Answering) => {
    c.setOwn({ routes: { ...routes, [name]: to } })
    track('station_route', { stack: 'model-migration', name, to })
  }
  const r = read(s)
  const moved = NAMES.some((k) => routes[k] === 'candidate')
  const map = (x: Routes) => `"serve": { ${NAMES.map((k) => `"${k}": "${s[x[k]].model}"`).join(', ')} }`
  const goes = s.alternatives.filter((a) => a.verdict === 'go')
  const rulesOn = s.rules.filter((x) => x.passed === x.trials)
  return (
    <div className="space-y-8">
      <StageHead title="Move a name, and keep watch" once="switch">
        <p>Your product sends a name, and the Stack’s config says which model answers it. Choose another model here and read what your calls would get before anything changes.</p>
      </StageHead>

      <Part title="Which model answers each name" icon={ArrowLeftRight}>
        <Panel className="space-y-3 px-5 py-4">
          <p className="text-[15.5px] text-ink-2">The recording holds two kinds of call, so two names stand in for the ones your product would send.</p>
          <div role="table" aria-label="Which model answers each name">
            <div role="row" className="hidden gap-x-4 pb-1.5 text-[13.5px] font-semibold text-ink-3 md:grid md:grid-cols-[9rem_19rem_minmax(0,1fr)]">
              <span role="columnheader">Name your product sends</span>
              <span role="columnheader">Answered by</span>
              <span role="columnheader">What these calls would get</span>
            </div>
            {NAMES.map((k) => {
              const mine = s.cases.filter((c) => c.set === k)
              const lost = r.lost.filter((c) => c.set === k).map((c) => c.id)
              return (
                <div role="row" key={k} className="grid items-start gap-x-4 gap-y-2 border-t border-line py-3 text-[15.5px] md:grid-cols-[9rem_19rem_minmax(0,1fr)]">
                  <span role="cell" className="font-mono text-[14px] md:pt-1.5">
                    <span className="font-sans text-[13.5px] text-ink-3 md:hidden">Name </span>
                    {k}
                  </span>
                  <span role="cell">
                    <select aria-label={`The model that answers ${k}`} value={routes[k]} onChange={(e) => onRoute(k, e.target.value as Answering)} className="w-full max-w-full rounded border border-line bg-surface px-2 py-1 text-[15.5px]">
                      <option value="current">{s.current.label}, the model you run</option>
                      <option value="candidate">{s.candidate.label}, the candidate</option>
                    </select>
                  </span>
                  <span role="cell" className="md:pt-1" aria-live="polite">
                    {routes[k] === 'current' ? (
                      <>
                        <Status tone="yes">The baseline.</Status> Its answers to these {mine.length} calls, {s.trials} trials each, are kept. Its retirement date is {longDate(s.lab.retires)}.
                      </>
                    ) : lost.length ? (
                      <>
                        <Status tone="no">No-go.</Status> {lost.length} of these {mine.length} calls would fail every time
                        {chips(lost, onOpen)}
                      </>
                    ) : (
                      <>
                        <Status tone="yes">Nothing lost.</Status> None of these {mine.length} calls fails every time on the candidate.
                      </>
                    )}
                  </span>
                </div>
              )
            })}
          </div>
          {moved && (
            <div className="space-y-2" aria-live="polite">
              <Inset>
                <Raw>{`.stackassay/model-migration/config.json
- ${map({ triage: 'current', tools: 'current' })}
+ ${map(routes)}`}</Raw>
              </Inset>
              <p className="text-[15.5px] text-ink-2">
                That is the whole move, and moving a name back is the same line.
                {rulesOn.length > 0 && ` Requests to the candidate go with the accepted ${rulesOn.map((x) => x.rule).join(' and ')} rule.`}
                {!r.fixes.portAccepted && ' The rewritten prompt is not sent, since its replay was a no-go.'}
                {s.verdict === 'no-go' && ' The verdict is a no-go, so the Stack does not recommend this move. It is your file.'}
              </p>
              <p className="text-[15.5px] text-ink-2">
                Nothing is written here. On your machine <span className="font-mono text-[14px]">swap serve --dry-run</span> prints what each name would be answered by before the endpoint starts.
              </p>
            </div>
          )}
        </Panel>
      </Part>

      <Part title="Keep watch" icon={Eye}>
        <Panel className="px-5 py-4">
          <Row title={longDate(s.lab.retires)} icon={CalendarClock} note={`${s.lab.vendor}’s retirement date.`}>
            <p className="text-[15.5px]">
              After this date {s.current.label} no longer answers as itself. Its {r.calls} answers are kept as plain text in your repository, so a later candidate can still be judged against it, and a check you add later grades those answers again for free.
            </p>
          </Row>
          {goes.length > 0 && (
            <Row title="Other successors" icon={FlaskConical} note="From the lab’s own runs.">
              <p className="text-[15.5px]">
                {cap(numberWord(goes.length))} of the {numberWord(s.alternatives.length)} successors the lab recorded against {s.current.label} lost nothing on its calls: {goes.map((a) => a.label).join(', ')}. Judging one on your calls is one more run on the answers already kept.
              </p>
            </Row>
          )}
          <Row title="Every change" icon={GitPullRequest} note="The workflow the Stack sets up.">
            <p className="text-[15.5px]">A pull request that touches the cases proves them again, offline and free. The paid run is started by hand and stops at the spend you name.</p>
          </Row>
          <Row title="Where you are" icon={Terminal} note={<span className="font-mono">swap status</span>}>
            <p className="text-[15.5px]">One free command reads the files and says which step you are on, what waits on you, and the one next command.</p>
          </Row>
        </Panel>
      </Part>

      <Part title="The rest of your system" icon={Boxes}>
        <p className="max-w-3xl text-ink-2">
          This station is one Stack at full depth, for one switch. It keeps no history of its own, and everything it shows is read from the answers on file. Platform is where the Stacks you own sit together, with each one’s assay run on a schedule and what got worse named.{' '}
          <a
            href={hubUrl('platform/')}
            onClick={() =>
              track('select_content', {
                content_type: 'cta',
                item_id: 'station-platform',
              })
            }
            className="font-medium text-accent underline underline-offset-[3px] hover:text-ink"
          >
            See Platform
          </a>
        </p>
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
  bodies: { setup: LabSetup, calls: LabCalls, run: LabRun, verdict: LabVerdict, fix: LabFix, switch: LabSwitch },
  word: {
    setup: () => 'two models named',
    calls: ({ s }) => `${s.cases.length} cases`,
    run: ({ s, replay }) => (replay.at !== null ? 'replaying now' : `${read(s).calls * 2} calls, ${longDate(ofLab(s).lab.recordedOn)}`),
    fix: ({ s }) => {
      const f = read(s).fixes
      return `${f.accepted} accepted, ${f.notAccepted} not`
    },
    switch: ({ own }) => (NAMES.some((k) => own.routes[k] === 'candidate') ? 'a move drawn up' : 'not moved'),
  },
  first: (s) => read(s).lost.find((c) => c.set === 'triage')?.id,
  ask: ASK,
  // A few calls a tick: five while the model you run is recorded, then four while the candidate is judged.
  replay: { of: (s) => s.cases.length * 2, next: (at, s) => (at < s.cases.length ? Math.min(s.cases.length, at + 5) : at + 4) },
  closing: {
    says: (s) => `This was the lab’s ${s.cases.length} calls. The Stack runs the same check on yours, in your own repository and on your own model key, and opens this station on your own files.`,
    href: hubUrl('stacks/model-migration/'),
    label: 'See the Model migration Stack',
  },
}
