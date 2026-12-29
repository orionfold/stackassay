import { ExperimentSection, Panel } from '@stackassay/lab-kit'
import { modelMigration } from '@stackassay/tracks'
import { cents, pairName, pct } from '../lib/analysis'
import { RECORDING, RUN_PLAN, SWITCH } from '../traces'
import { Table } from './Experiments'

const VERDICT: Record<string, string> = { go: 'Go', 'no-go': 'No-go', none: 'No verdict' }
const n = (x: number) => x.toLocaleString('en-US')

export function RunPlanSection() {
  const e = modelMigration.experiments.find((x) => x.id === 'run-plan')!
  const p = RUN_PLAN
  const s = p.switches
  const one = p.quality.byTrials[0]
  const name = (id: string) => pairName(RECORDING.pairs.find((x) => x.id === id)!)
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          Four trials of {p.cases} cases is {s.fullCalls} calls for every candidate, and a team with three candidates pays for {n(3 * s.fullCalls)} before it knows anything. So each cheaper way to run a switch was replayed on the answers already on file, on every one of the {s.n} switches between the {p.models === 11 ? 'eleven' : p.models} models, and set against what all four trials decided. No model was called.
        </>
      }
    >
      <div className="space-y-4">
        <Table
          title="Ending a no-go early, on the six named successors"
          caption={`The old model’s answers are on file. The candidate takes one trial of every case, then the remaining trials of only the cases that failed it and that the old model passed every time. One of those failing every trial is a lost case, and the run ends. Across all ${s.n} switches, ${s.verdicts['no-go']} were a no-go and ended at ${s.noGoCalls.mean} of ${s.fullCalls} calls on average (${s.noGoCalls.least} at the least, ${s.noGoCalls.most} at the most). The ${s.verdicts.go} that were a go, and the ${s.verdicts.none} with no verdict, needed every call.`}
          head={['Switch', 'Verdict, all four trials', 'Failed the first trial', 'Lost', 'Candidate’s calls']}
          rows={s.named.map((r) => [name(r.id), VERDICT[r.verdict], r.suspects, r.lost, `${r.calls} of ${s.fullCalls}`])}
        />
        <Table
          title="Which of two models is better, read from fewer trials"
          caption={`All ${p.quality.pairs} pairs of the ${p.models} models, compared case by case with an exact sign test at 95%. On all four trials ${p.quality.full.winner} pairs had a better model and ${p.quality.full.same} could not be told apart.`}
          head={['Trials of every case', 'Calls a model', 'Same answer as four trials', 'Difference not seen', 'Difference seen that four trials did not', 'Wrong model named']}
          rows={p.quality.byTrials.map((r) => [r.trials, r.callsASide, `${r.same} of ${p.quality.pairs}`, r.missed, r.extra, r.opposite])}
        />
        <Table
          title="What one trial of every case gives on time and cost"
          caption="Each model’s figure from its first trial of every case, against the same figure from all four trials."
          head={['Measure', 'Off by, typical model', 'Off by, the model furthest off']}
          rows={[
            ['Time of a call at the median', pct(p.firstTrial.medianMs.typical), pct(p.firstTrial.medianMs.worst)],
            ['Cost of a call', pct(p.firstTrial.usdPerCall.typical), pct(p.firstTrial.usdPerCall.worst)],
          ]}
        />
        <Panel className="p-4 text-sm text-ink-2">
          The model furthest off on cost is {SWITCH.models.find((m) => m.id === p.firstTrial.repeatCheaper.model)?.label ?? p.firstTrial.repeatCheaper.model}. Its first call of a case cost {cents(p.firstTrial.repeatCheaper.firstUsd)} on average and its fourth {cents(p.firstTrial.repeatCheaper.lastUsd)}, since the provider bills a prompt it has seen before at a lower price. The first trial is the cost of a request arriving once, and repeats understate it.
        </Panel>
        <Panel className="p-4 text-sm text-ink-2">
          Skipping the cases that look settled does not hold up. For each pair, between {p.alwaysPassed.fewestCases} and {p.alwaysPassed.mostCases} of the {p.cases} cases were passed on every trial by all nine other models. The two models being compared still failed those cases on {n(p.alwaysPassed.failed)} of {n(p.alwaysPassed.trials)} trials, in {p.alwaysPassed.pairsWithAFailure} of the {p.alwaysPassed.pairs} pairs.
        </Panel>
        <Panel className="p-4 text-sm text-ink-2">
          A no-go is cheap to prove and a go is not. One lost case settles a no-go, so it ended at {s.noGoCalls.mean} of {s.fullCalls} calls on average, with the verdict all four trials gave. A go has to show that nothing was lost, and that took every call. One trial of every case never named the wrong model as better, and it left {one.missed} of {p.quality.full.winner} real differences unseen. What this does not show. This is one suite of single-turn calls and eleven mid-size and small models, and the plans were replayed on answers already recorded, where a live run would draw new ones. Reproduce it with <code>pnpm --filter migration-lab build:run-plan</code>, free and offline.
        </Panel>
      </div>
    </ExperimentSection>
  )
}
