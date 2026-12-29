import { BenchmarkChart, Cite, Code, ExperimentSection, Panel, Segmented, type Benchmark } from '@stackassay/lab-kit'
import { softwareFactories } from '@stackassay/tracks'
import { useState } from 'react'
import { ArmTable, NotRecorded, RunInspector, TASK_TITLES, TaskGrid } from '../components'
import { C, pct, usd } from '../lib/format'
import { armLabel, spendByRole, summarizeArm, summarizeReviews, summarizeStack } from '../lib/summary'
import { PIPELINES, REVIEWS, STACK_RUNS } from '../traces'
import type { TicketLevel } from '../traces/types'
import rollout from '../../factory/tasks/f-rollout/task.json'

const exp = (id: string) => softwareFactories.experiments.find((e) => e.id === id)!
const RECORD = 'pnpm --filter factory-lab record:pipelines'
const centsOf = (x: number | null) => (x === null ? 0 : Math.round(x * 10000) / 100)

function chart(title: string, rows: { arm: string; level?: TicketLevel; label?: string; color: string }[]): Benchmark {
  return {
    title,
    source: 'This lab: six ticket-style tasks, hidden checks, Claude Code in a locked-down sandbox',
    sourceUrl: 'https://github.com/orionfold/stackassay',
    vendor: false,
    metrics: [
      { key: 'pass', label: 'Passed hidden check', unit: '%', better: 'higher' },
      { key: 'cpp', label: 'Cost per pass (¢)', better: 'lower' },
      { key: 'time', label: 'Median time (s)', better: 'lower' },
    ],
    rows: rows
      .map((r) => ({ r, s: summarizeArm(PIPELINES, r.arm, r.level ?? 'normal') }))
      .filter(({ s }) => s.runs)
      .map(({ r, s }) => ({ label: r.label ?? armLabel(r.arm), color: r.color, values: { pass: Math.round(s.passRate * 100), cpp: centsOf(s.costPerPass), time: Math.round(s.medianWallS) } })),
  }
}

const INTRO_SETUP = (
  <>
    Each task is a small Python repo with a backlog ticket and docs that hold the rules. Every stage is a Claude Code run in the harness lab’s sandbox, on the same workspace. A hidden check the agents never see grades the final code, in a separate offline container. Costs come from OpenRouter’s generation records for the calls the egress gateway logged, not from the agent’s own report.
  </>
)

export function PipelineOrSingle() {
  const e = exp('pipeline-or-single')
  const rows = [
    { arm: 'single:haiku', color: C.gray },
    { arm: 'pipeline:haiku/haiku/haiku', color: C.teal },
  ]
  const runs = PIPELINES.filter((r) => r.level === 'normal' && rows.some((x) => x.arm === r.arm))
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          The single agent gets the ticket and is told to implement it and keep the tests green. The pipeline splits the same work into roles: a planner writes <code>SPEC.md</code> from the ticket and the repo, a builder implements it, a reviewer reads the diff and writes <code>REVIEW.md</code> (approve or request changes), and a fix round runs if changes were requested. Both use Haiku 5.5 at every step and get the normal ticket. {INTRO_SETUP}
        </>
      }
    >
      {!runs.length ? (
        <NotRecorded command={`${RECORD} -- --arms single:haiku,pipeline:haiku/haiku/haiku --runs 3`} />
      ) : (
        <div className="space-y-4">
          <BenchmarkChart bench={chart('One agent or a pipeline', rows)} />
          <ArmTable rows={rows} />
          <TaskGrid rows={rows} />
          <RunInspector runs={runs} />
        </div>
      )}
    </ExperimentSection>
  )
}

export function ModelPerStage() {
  const e = exp('model-per-stage')
  const rows = [
    { arm: 'pipeline:haiku/haiku/haiku', color: C.teal },
    { arm: 'pipeline:haiku/sonnet/haiku', color: C.olive },
    { arm: 'pipeline:sonnet/haiku/sonnet', color: C.orange },
    { arm: 'single:sonnet', color: C.blue },
    { arm: 'single:haiku', color: C.gray },
  ]
  const present = rows.filter((r) => summarizeArm(PIPELINES, r.arm).runs)
  const roles = ['single', 'plan', 'build', 'review', 'fix']
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          Warp’s factory config <Cite href="https://try.warp.dev/software-factories/software-factory-v2">picks a model per stage</Cite> (vendor) and claims its cost per PR fell 63%, “from $80 to $30”, though its own <Cite href="https://warp.dev/factories/benchmarks/warpbench">WarpBench chart</Cite> reads $81.13 to $19.06 and scores correctness with an LLM judge. Here the same pipeline runs with Haiku 5.5 ($0.10 / $0.50 per million tokens) and Sonnet 5.5 ($2 / $10) in different seats: Warp’s pattern (cheap planner and reviewer, strong builder), the reverse, and one strong agent alone. Sonnet arms ran once per task, Haiku arms three times.
        </>
      }
    >
      {!present.length ? (
        <NotRecorded command={`${RECORD} -- --arms pipeline:haiku/sonnet/haiku,pipeline:sonnet/haiku/sonnet,single:sonnet`} />
      ) : (
        <div className="space-y-4">
          <BenchmarkChart bench={chart('A model per stage', present)} />
          <ArmTable rows={present} />
          <Panel className="overflow-x-auto p-4">
            <h3 className="font-semibold text-ink">Where the money went</h3>
            <p className="mt-0.5 text-xs text-ink-3">Spend per role, summed over each arm’s runs.</p>
            <table className="mt-2 w-full min-w-[36rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Arm</th>
                  {roles.map((r) => (
                    <th key={r} className="py-1 text-right font-medium">
                      {r === 'single' ? 'One agent' : r.charAt(0).toUpperCase() + r.slice(1)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="font-mono text-xs tabular-nums text-ink-2">
                {present.map((r) => {
                  const s = spendByRole(PIPELINES, r.arm)
                  return (
                    <tr key={r.arm} className="border-t border-line">
                      <td className="py-1.5 font-sans text-ink">{armLabel(r.arm)}</td>
                      {roles.map((x) => (
                        <td key={x} className="text-right">
                          {s[x] ? usd(s[x]) : '–'}
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Panel>
          <TaskGrid rows={present} />
        </div>
      )}
    </ExperimentSection>
  )
}

export function ReviewAgents() {
  const e = exp('review-agents')
  const models = [...new Set(REVIEWS.map((c) => c.model))].sort()
  const sums = models.map((m) => summarizeReviews(REVIEWS, m))
  const [pick, setPick] = useState(0)
  const bugs = [...new Set(REVIEWS.filter((c) => c.bug).map((c) => c.bug!))]
  const shown = REVIEWS[Math.min(pick, REVIEWS.length - 1)]
  const name = (m: string) => m.replace('anthropic/claude-', '').replace('-5.5', ' 5.5').replace(/^./, (c) => c.toUpperCase())
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          Every AI review benchmark we found is run by a company that sells a reviewer (for example <Cite href="https://luxor.ai/benchmarks/code-reviewer">Luxor’s</Cite>, graded by LLM judges). Here 18 bugs were planted in the six reference solutions, three per task, each breaking a rule in the repo’s docs; a test proves every one fails the hidden check. A reviewer with no tools reads the ticket, the doc and the diff, either the clean solution or one bug, and must answer APPROVE or REQUEST CHANGES. Three runs each.
        </>
      }
    >
      {!REVIEWS.length ? (
        <NotRecorded command="pnpm --filter factory-lab record:review" />
      ) : (
        <div className="space-y-4">
          <BenchmarkChart
            bench={{
              title: 'Review agents on planted bugs',
              source: 'This lab: 18 planted bugs and 6 clean changes, 3 runs per model',
              sourceUrl: 'https://github.com/orionfold/stackassay',
              vendor: false,
              metrics: [
                { key: 'caught', label: 'Bugs flagged', unit: '%', better: 'higher' },
                { key: 'fa', label: 'Clean changes flagged', unit: '%', better: 'lower' },
              ],
              rows: sums.map((s, k) => ({ label: name(s.model), color: [C.gray, C.blue, C.teal][k], values: { caught: Math.round((s.flagged / Math.max(1, s.bugged)) * 100), fa: Math.round((s.falseAlarms / Math.max(1, s.clean)) * 100) } })),
            }}
          />
          <Panel className="overflow-x-auto p-4">
            <table className="w-full min-w-[36rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Reviewer</th>
                  <th className="py-1 text-right font-medium">Bugs flagged</th>
                  <th className="py-1 text-right font-medium">Named the bug</th>
                  <th className="py-1 text-right font-medium">Clean changes flagged</th>
                  <th className="py-1 text-right font-medium">Cost per review</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs tabular-nums text-ink-2">
                {sums.map((s) => (
                  <tr key={s.model} className="border-t border-line">
                    <td className="py-1.5 font-sans text-ink">{name(s.model)}</td>
                    <td className="text-right text-ink">
                      {pct(s.flagged / Math.max(1, s.bugged))} <span className="text-ink-3">({s.flagged}/{s.bugged})</span>
                    </td>
                    <td className="text-right">
                      {s.named}/{s.bugged}
                    </td>
                    <td className="text-right">
                      {pct(s.falseAlarms / Math.max(1, s.clean))} <span className="text-ink-3">({s.falseAlarms}/{s.clean})</span>
                    </td>
                    <td className="text-right">{usd(s.costPerReview)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-ink-3">“Named the bug” is a keyword check: the review asked for changes and used a word tied to the planted bug (listed in the lab’s source). Read the reviews below to judge it.</p>
          </Panel>
          <Panel className="overflow-x-auto p-4">
            <h3 className="font-semibold text-ink">Bug by bug</h3>
            <table className="mt-2 w-full min-w-[30rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Planted bug</th>
                  {models.map((m) => (
                    <th key={m} className="py-1 text-right font-medium">
                      {name(m)} flagged
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="font-mono text-xs tabular-nums text-ink-2">
                {['clean', ...bugs].map((b) => (
                  <tr key={b} className="border-t border-line">
                    <td className="py-1.5 font-sans text-ink">{b === 'clean' ? 'None (clean change, per task)' : b}</td>
                    {models.map((m) => {
                      const cs = REVIEWS.filter((c) => c.model === m && (b === 'clean' ? c.bug === null : c.bug === b))
                      return (
                        <td key={m} className="text-right">
                          {cs.filter((c) => c.verdict === 'REQUEST CHANGES').length}/{cs.length}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          <Panel className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-semibold text-ink">Read a review</h3>
              <label className="ml-auto flex items-center gap-2 text-xs text-ink-3">
                Review
                <select className="rounded border border-line bg-surface px-2 py-1 text-sm text-ink" value={pick} onChange={(ev) => setPick(Number(ev.target.value))}>
                  {REVIEWS.map((c, k) => (
                    <option key={k} value={k}>
                      {TASK_TITLES[c.task]}, {c.diff}, {name(c.model)} #{c.run}: {c.verdict.toLowerCase()}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <Code className="mt-2 max-h-80">{shown.text}</Code>
          </Panel>
        </div>
      )}
    </ExperimentSection>
  )
}

export function GreenVsCorrect() {
  const e = exp('green-vs-correct')
  const all = PIPELINES
  const green = all.filter((r) => r.ownTests.ok)
  const wrong = green.filter((r) => !r.pass)
  const cell = (ok: boolean, pass: boolean) => all.filter((r) => r.ownTests.ok === ok && r.pass === pass).length
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          Ona’s Memo factory reports <Cite href="https://www.software-factory.dev/">“100% CI green”</Cite> (vendor) with agents writing the tests. Every run in this lab was also told to add tests and keep them passing. After each run, the agent’s own test suite and the hidden check ran side by side in offline containers. This uses every recorded run, across all arms and tickets.
        </>
      }
    >
      {!all.length ? (
        <NotRecorded command={RECORD} />
      ) : (
        <div className="space-y-4">
          <Panel className="overflow-x-auto p-4">
            <table className="w-full max-w-xl text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">{all.length} runs</th>
                  <th className="py-1 text-right font-medium">Hidden check passed</th>
                  <th className="py-1 text-right font-medium">Hidden check failed</th>
                </tr>
              </thead>
              <tbody className="font-mono text-sm tabular-nums text-ink-2">
                <tr className="border-t border-line">
                  <td className="py-1.5 font-sans text-ink">Own tests green</td>
                  <td className="text-right">{cell(true, true)}</td>
                  <td className="text-right text-warn">{cell(true, false)}</td>
                </tr>
                <tr className="border-t border-line">
                  <td className="py-1.5 font-sans text-ink">Own tests red</td>
                  <td className="text-right">{cell(false, true)}</td>
                  <td className="text-right">{cell(false, false)}</td>
                </tr>
              </tbody>
            </table>
            <p className="mt-2 text-xs text-ink-3">
              Green builds: {green.length} of {all.length} ({pct(green.length / all.length)}). Of those, {wrong.length} ({pct(wrong.length / Math.max(1, green.length))}) were wrong on the hidden check.
            </p>
          </Panel>
          <RunInspector runs={wrong.length ? wrong : all} title={wrong.length ? 'Green but wrong: inspect a run' : 'Inspect a run'} />
        </div>
      )}
    </ExperimentSection>
  )
}

export function SpecQuality() {
  const e = exp('spec-quality')
  const task0 = 'f-rollout'
  const [level, setLevel] = useState<TicketLevel>('thin')
  const rows = (['thin', 'normal', 'detailed'] as TicketLevel[]).map((l, k) => ({ arm: 'single:haiku', level: l, label: `${l.charAt(0).toUpperCase() + l.slice(1)} ticket`, color: [C.gray, C.teal, C.blue][k] }))
  const runs = PIPELINES.filter((r) => r.arm === 'single:haiku')
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          Ona’s main lesson from its factory is that spec quality decides output quality. Here one agent (Claude Code on Haiku 5.5) gets each task’s ticket written three ways. The thin ticket only names the interface. The normal one says what the change is for and points to the doc with the rules. The detailed one spells the rules out. The repo and its docs are the same in all three, so a careful agent can pass from any of them. Three runs per task and ticket.
        </>
      }
    >
      {!runs.length ? (
        <NotRecorded command={`${RECORD} -- --arms single:haiku --levels thin,normal,detailed --runs 3`} />
      ) : (
        <div className="space-y-4">
          <BenchmarkChart bench={chart('Spec quality', rows)} />
          <ArmTable rows={rows} />
          <TaskGrid rows={rows} />
          <Panel className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-semibold text-ink">The tickets for {TASK_TITLES[task0]}</h3>
              <div className="ml-auto">
                <Segmented label="Ticket" value={level} onChange={setLevel} options={[{ value: 'thin', label: 'Thin' }, { value: 'normal', label: 'Normal' }, { value: 'detailed', label: 'Detailed' }]} />
              </div>
            </div>
            <Code className="mt-2 max-h-72 whitespace-pre-wrap">{TICKETS[task0]?.[level] ?? ''}</Code>
          </Panel>
          <RunInspector runs={runs.filter((r) => r.level !== 'normal')} />
        </div>
      )}
    </ExperimentSection>
  )
}

export function StackArm() {
  const e = exp('stack-arm')
  const st = summarizeStack(STACK_RUNS)
  const lab = summarizeArm(PIPELINES, 'single:haiku')
  const flagged = STACK_RUNS.filter((r) => r.gate.reviewer === 'REQUEST CHANGES')
  const [pick, setPick] = useState(0)
  const shown = flagged[Math.min(pick, flagged.length - 1)]
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          Stack Assay publishes a Stack for this category: a free, open-source (Apache 2.0) reference implementation of the recommended stack, with this lab’s recorder and grader inside. That gives us a reason to favour it, so it runs here as an arm on the same tasks, sandbox, hidden checks and cost meter as every other arm, and its results are published whether it wins or loses. Version {st.stack || '0.1.0'} runs the recommended shape: one Claude Code agent on Haiku 5.5 per ticket, then a merge gate that runs the hidden check and the agent’s own tests, plus a Haiku reviewer that reads the whole repo, not only the diff. The gate never merges; it tells a person “ready for review”, “flagged” or “blocked”. Normal tickets, three runs per task.
        </>
      }
    >
      {!STACK_RUNS.length ? (
        <NotRecorded command="pnpm --filter factory-lab exec tsx scripts/import-stack-runs.ts <records.jsonl>" />
      ) : (
        <div className="space-y-4">
          <Panel className="overflow-x-auto p-4">
            <table className="w-full min-w-[40rem] text-sm">
              <thead>
                <tr className="text-left text-xs text-ink-3">
                  <th className="py-1 font-medium">Arm (normal tickets)</th>
                  <th className="py-1 text-right font-medium">Passed hidden check</th>
                  <th className="py-1 text-right font-medium">Build cost per run</th>
                  <th className="py-1 text-right font-medium">Review cost per run</th>
                  <th className="py-1 text-right font-medium">Median time</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs tabular-nums text-ink-2">
                <tr className="border-t border-line">
                  <td className="py-1.5 font-sans text-ink">{armLabel('single:haiku')} (Experiment 1)</td>
                  <td className="text-right">{lab.passes}/{lab.runs}</td>
                  <td className="text-right">{usd(lab.costPerRun)}</td>
                  <td className="text-right">–</td>
                  <td className="text-right">{Math.round(lab.medianWallS)} s</td>
                </tr>
                <tr className="border-t border-line">
                  <td className="py-1.5 font-sans text-ink">Our Stack, {st.stack}</td>
                  <td className="text-right text-ink">{st.passes}/{st.runs}</td>
                  <td className="text-right">{usd(st.buildPerRun)}</td>
                  <td className="text-right">{usd(st.reviewPerRun)}</td>
                  <td className="text-right">{Math.round(st.medianWallS)} s</td>
                </tr>
              </tbody>
            </table>
            <p className="mt-2 text-xs text-ink-3">
              The Stack’s time includes its gate: the hidden check, the agent’s tests and the reviewer. Own tests were green in {st.green} of {st.runs} runs ({st.greenButWrong} green but wrong).{' '}
              {st.unpriced ? `${st.unpriced} model calls have no cost record, so cost is low by that much.` : 'Every model call has a cost record from OpenRouter.'}
            </p>
          </Panel>
          <Panel className="p-4">
            <h3 className="font-semibold text-ink">What the gate told the person</h3>
            <p className="mt-1 text-[16px] text-ink-2">
              Ready for review {st.decisions['ready-for-review']}, flagged {st.decisions.flagged}, blocked {st.decisions.blocked}. The reviewer asked for changes on {st.flaggedPassing} changes that passed the hidden check. That is not the same as a false alarm: each flag below names a concrete problem the hidden check does not test. We have not verified every claim; read them and judge.
            </p>
            {shown && (
              <>
                <label className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-3">
                  Flagged run
                  <select className="rounded border border-line bg-surface px-2 py-1 text-sm text-ink" value={pick} onChange={(ev) => setPick(Number(ev.target.value))}>
                    {flagged.map((r, k) => (
                      <option key={k} value={k}>
                        {TASK_TITLES[r.task]} #{r.run}
                      </option>
                    ))}
                  </select>
                </label>
                <Code className="mt-2 max-h-80 whitespace-pre-wrap">{shown.gate.review}</Code>
              </>
            )}
          </Panel>
          <RunInspector runs={STACK_RUNS} />
        </div>
      )}
    </ExperimentSection>
  )
}

/** The flag-rollout tickets, shown as the example. */
const TICKETS: Record<string, Record<TicketLevel, string>> = { 'f-rollout': rollout.tickets as Record<TicketLevel, string> }
