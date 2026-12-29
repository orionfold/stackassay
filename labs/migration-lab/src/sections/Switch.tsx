import { Cite, ExperimentSection, Panel, Pill, Segmented } from '@stackassay/lab-kit'
import { modelMigration } from '@stackassay/tracks'
import { useState } from 'react'
import { pct } from '../lib/analysis'
import { SWITCH } from '../traces'
import type { Switch } from '../traces/types'
import { Table, Verdict } from './Experiments'

const exp = (id: string) => modelMigration.experiments.find((e) => e.id === id)!
const label = (id: string) => SWITCH.models.find((m) => m.id === id)!.label
const feature = (id: string) => SWITCH.features.find((f) => f.id === id)!
type Cell = Switch['features'][number]['cells'][string]

const HOW: Record<Switch['pairs'][number]['breaks'][number]['how'], string> = { rejected: 'rejected', cut: 'cut off at the limit', failed: 'failed' }

/** One cell as a reader sees it: passes of four, or what stopped it. */
function CellMark({ c }: { c: Cell }) {
  if (c.rejected === c.trials) return <Pill tone="warn">Rejected</Pill>
  if (c.passed === 0 && c.cut === c.trials) return <Pill tone="warn">Cut off</Pill>
  return (
    <span className={c.passed === c.trials ? '' : 'font-semibold text-ink'}>
      {c.passed} of {c.trials}
    </span>
  )
}

/** A cell of the direct calls: passes, the API's own reason for refusing, or no parameter to send. */
function DirectMark({ c }: { c: Switch['direct']['features'][number]['cells'][string] }) {
  if (c.state === 'rejected')
    return (
      <span className="font-sans">
        <Pill tone="warn">Rejected</Pill>
        <span className="mt-1 block text-xs text-ink-2">{c.reason}</span>
      </span>
    )
  if (c.state === 'not sent') return <span className="font-sans text-ink-2">No such setting</span>
  return (
    <span>
      {c.passed} of {c.trials}
    </span>
  )
}

const RULE: Record<Switch['rules']['rows'][number]['rule'], string> = {
  prefill: 'No prefilled answer; its opening asked for in the instruction',
  'forced tool': 'tool_choice auto, with the instruction that the tool must be called',
  'reply limit': 'The reply limit raised by 1,024 tokens',
}
const RULES_FIXED = SWITCH.rules.rows.filter((r) => r.passed === r.trials).length

/** The features where any model did other than pass every trial, then how many held everywhere. */
const MOVED = SWITCH.features.filter((f) => SWITCH.models.some((m) => f.cells[m.id].passed < f.cells[m.id].trials))
const NAMED = SWITCH.pairs.filter((p) => p.named)
const breaksOf = (p: Switch['pairs'][number]) => (p.breaks.length ? p.breaks.map((b) => `${feature(b.feature).title}, ${HOW[b.how]}`).join('; ') : 'None')

export function RequestBreaks() {
  const e = exp('request-breaks')
  const goWithBreak = NAMED.filter((p) => p.verdict === 'go' && p.breaks.length > 0).length
  const go = NAMED.filter((p) => p.verdict === 'go').length
  const adaptedModels = Object.keys(SWITCH.adapted.cases[0].cells)
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          The 100 cases send no request settings, so they cannot show a request the new model will not accept. Here a case every model passed is sent again {SWITCH.features.length} ways, each with one feature the vendors’ migration guides name (<Cite href="https://platform.claude.com/docs/en/models/sonnet-5-5/migration-guide">Anthropic</Cite>, <Cite href="https://developers.openai.com/api/docs/guides/upgrading-to-gpt-5p6-sol.md">OpenAI</Cite>, <Cite href="https://docs.cloud.google.com/vertex-ai/generative-ai/docs/migrate">Google</Cite>, read 30 November 2026): a sampling setting, a forced tool, a prefilled answer, a reply limit, an output format. The task is one every model passes, so a failure is the feature. All eleven models answered four times, {SWITCH.requests.calls} calls.
        </>
      }
    >
      <div className="space-y-4">
        <Table
          title="The request features that did not pass everywhere"
          caption={`Passing trials of four per model. Rejected: the endpoint returned an error on every trial. Cut off: every reply stopped at the limit before an answer. The other ${SWITCH.features.length - MOVED.length} features, the two controls among them, passed on every trial of every model.`}
          head={['Feature', ...SWITCH.models.map((m) => m.label)]}
          rows={MOVED.map((f) => [f.title, ...SWITCH.models.map((m) => <CellMark key={m.id} c={f.cells[m.id]} />)])}
        />
        <Table
          title="The six named pairs, with their requests"
          caption={`A request break is a feature the old model passed on every trial that the new model rejected or failed on every trial. ${goWithBreak} of the ${go} pairs that got a go carry one.`}
          head={['Pair', 'Verdict on the 100 calls', 'Request breaks']}
          rows={NAMED.map((p) => [`${label(p.from)} to ${label(p.to)}`, <Verdict key="v" v={p.verdict} />, <span key="b" className="font-sans">{breaksOf(p)}</span>])}
        />
        <Table
          title="The reply limit, with the request adapted"
          caption={`The six models that failed a reply-limit case, on the same two cases with the request changed, ${SWITCH.adapted.calls} calls. Raising the limit fixed every one. Asking for less thinking at the same limit fixed some.`}
          head={['Adapted request', ...adaptedModels.map(label)]}
          rows={SWITCH.adapted.cases.map((c) => [c.title, ...adaptedModels.map((m) => <CellMark key={m} c={c.cells[m]} />)])}
        />
        <Table
          title="The Stack’s three request rules, replayed"
          caption={`Each request break a rule answers, sent again to the same model with the request changed by the rule, ${SWITCH.rules.calls} calls, graded by the case’s own checks. ${RULES_FIXED} of ${SWITCH.rules.rows.length} passed on every trial. These are the rules of the Model migration Stack, which accepts one for a case only when every trial passes.`}
          head={['Model', 'Request break', 'The request as changed', 'Trials passed']}
          rows={SWITCH.rules.rows.map((r) => [label(r.model), <span key="f" className="font-sans">{feature(r.feature).title}</span>, <span key="r" className="font-sans">{RULE[r.rule]}</span>, `${r.passed} of ${r.trials}`])}
        />
        <Table
          title="The sampling settings on two vendors’ own APIs"
          caption={`Through the gateway no model rejected any of these. Here the same requests went to the vendor’s API, ${SWITCH.direct.trials} trials each, ${SWITCH.direct.calls} calls, recorded ${SWITCH.direct.recordedOn}. Rejected: the API returned an error on every trial, quoted beneath. No such setting: that API has no parameter to send, so the request was not made.`}
          head={['Setting', ...SWITCH.direct.models.map((m) => `${m.label}, ${m.api}`)]}
          rows={SWITCH.direct.features.map((f) => [f.title, ...SWITCH.direct.models.map((m) => <DirectMark key={m.id} c={f.cells[m.id]} />)])}
        />
        <Panel className="p-4 text-sm text-ink-2">
          What this does not show. One case per feature, four trials through the gateway and two on the vendors’ APIs. The Google models were called on Vertex AI and not on Gemini’s own API, and no OpenAI model was called directly. The stop sequence Anthropic’s API rejected was two line breaks, and one with other characters may pass. The GPT models answered a prefilled turn from the start instead of continuing it. The checks passed, yet a product that joins the prefill to the reply would get a doubled brace. Each rule was replayed on one case per break. No rule removes a sampling setting, since a request without it may answer less steadily and a few trials cannot show that it does not.
        </Panel>
      </div>
    </ExperimentSection>
  )
}

const CURRENT = SWITCH.models.filter((m) => !m.successor)
const LARGER = ['anthropic/claude-sonnet-5.5', 'google/gemini-3.8-flash', 'openai/gpt-6.1-terra']

export function SwitchVendor() {
  const e = exp('switch-vendor')
  const [from, setFrom] = useState(LARGER[0])
  const rows = (ps: Switch['pairs']) => ps.map((p) => [`${label(p.from)} to ${label(p.to)}`, <span key="r" className="whitespace-nowrap">{`${pct(p.passRate.before)} to ${pct(p.passRate.after)}`}</span>, p.lost.length, p.unsteady, p.fixed, <span key="v" className="whitespace-nowrap"><Verdict v={p.verdict} /></span>, <span key="b" className="font-sans">{breaksOf(p)}</span>])
  const head = ['Switch', 'Trials passed', 'Lost', 'Unsteady now', 'Fixed', 'Verdict', 'Request breaks']
  const larger = SWITCH.pairs.filter((p) => p.latest && LARGER.includes(p.from) && LARGER.includes(p.to))
  const others = SWITCH.pairs.filter((p) => p.latest && p.from === from && !(LARGER.includes(p.from) && LARGER.includes(p.to)))
  const retiring = SWITCH.pairs.filter((p) => !p.latest && !p.sameVendor)
  return (
    <ExperimentSection
      id={e.id}
      kicker={e.kicker}
      title={e.title}
      question={e.question}
      intro={
        <>
          Experiments 1 to 7 follow a retirement. Teams also switch vendor when another vendor’s model moves ahead on a leaderboard. The stored answers already hold that comparison. Every current model answered the same 100 calls four times, so each one can be sorted against the others by the same rule, and the request features of Experiment 7 are read the same way. No new calls were made.
        </>
      }
    >
      <div className="space-y-4">
        <Table title="The six switches between the three larger current models" caption="Lost: the model switched from passed on every trial and the model switched to failed on every trial. A no-go is any lost case." head={head} rows={rows(larger)} />
        <Panel className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="font-semibold text-ink">Every other switch from a current model</h3>
            <Segmented label="Switch from" value={from} onChange={setFrom} options={CURRENT.map((m) => ({ value: m.id, label: m.label }))} />
          </div>
        </Panel>
        <Table title={`From ${label(from)} to another vendor’s current model`} caption="The smaller models are here too, so some of these switches trade a larger model for a smaller one." head={head} rows={rows(others)} />
        <Table
          title="From a retiring model to another vendor’s successor"
          caption={`${retiring.filter((p) => p.verdict === 'go').length} of ${retiring.length} got a go on the 100 calls, and ${retiring.filter((p) => p.verdict === 'go' && p.breaks.length === 0).length} of those carry no request break.`}
          head={head}
          rows={rows(retiring)}
        />
        <Panel className="p-4 text-sm text-ink-2">
          What this does not show. These are mid-size and small models, and no vendor’s largest model is here. The lost cases belong to these models on these 100 calls. Another pair on another product will lose different ones, which is why the switch is replayed on your own cases.
        </Panel>
      </div>
    </ExperimentSection>
  )
}
