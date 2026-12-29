import { ActivityLog, Button, ExperimentSection, OptionPanel, SourceToggle, useActivityLog, type SourceMode } from '@stackassay/lab-kit'
import { systemOneModels } from '@stackassay/tracks'
import { useState } from 'react'
import { TRIAGE_QUESTIONS } from '../data/triage'
import { LatencyDots } from '../lib/charts'
import { COLORS, MODEL_LABEL, ms, pct, usd } from '../lib/format'
import { useRuns, type RunSpec } from '../lib/runs'
import { summarize } from '../lib/summary'
import { RECORDED } from '../traces'
import { DecisionList } from './parts'

export const FAST: RunSpec = { set: 'triage', model: 'claude-haiku-5-5', effort: 'low' }
export const SLOW: RunSpec = { set: 'triage', model: 'claude-opus-5-5', effort: 'medium' }

const exp = systemOneModels.experiments.find((e) => e.id === 'fast-slow')!

export function FastSlow({ liveOk }: { liveOk: boolean }) {
  const runs = useRuns()
  const [mode, setMode] = useState<SourceMode>('scripted')
  const log = useActivityLog(8)
  const fast = runs.get(FAST)
  const slow = runs.get(SLOW)
  const running = fast.running || slow.running

  const run = () => {
    for (const spec of [FAST, SLOW]) {
      runs.start(spec, mode, (t) => log.push(MODEL_LABEL[t.model], `${t.itemId}`, t.error ? `error: ${t.error}` : `${ms(t.meta.apiMs)} API, ${ms(t.meta.totalMs)} total`))
    }
  }

  const panels = [
    { spec: FAST, state: fast, color: COLORS.fast, title: 'System 1, Haiku 5.5', maker: 'effort low' },
    { spec: SLOW, state: slow, color: COLORS.slow, title: 'System 2, Opus 5.5', maker: 'effort medium' },
  ]
  const sums = panels.map((p) => summarize(p.state.traces))

  return (
    <ExperimentSection
      id={exp.id}
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          Both models answer the same three typed questions about 40 actions an agent wants to take: is it <b>consequential</b> (yes/no), what is the <b>intent</b> (one of five), and how <b>urgent</b> is it (low, normal, high). Claude imitates a decision model here: JSON only, plus a stated probability. Latency is the model API time the CLI reports, which leaves out CLI start-up.
        </>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SourceToggle value={mode} onChange={setMode} liveOk={liveOk} />
        <Button onClick={run} disabled={running}>{running ? 'Running…' : mode === 'live' ? 'Run 80 live calls' : 'Replay recording'}</Button>
        {running && <Button variant="ghost" onClick={() => [FAST, SLOW].forEach(runs.stop)}>Stop</Button>}
        <span className="text-xs text-ink-3">
          {mode === 'live' ? 'Live: 40 calls per model, 4 at a time, on your Claude plan.' : `Recorded ${RECORDED.recordedAt} through the model bridge, one call per item.`}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {panels.map((p, i) => {
          const s = sums[i]
          return (
            <OptionPanel
              key={p.title}
              title={p.title}
              maker={`${p.maker}, ${p.state.source === 'live' ? 'live run' : 'recorded'}${p.state.error ? `, ${p.state.error}` : ''}`}
              color={p.color}
              streaming={p.state.running}
              stats={[
                { label: 'Accuracy', value: s.decisions.length ? pct(s.accuracy, 1) : '–' },
                { label: 'p50 API', value: ms(s.p50Api) },
                { label: 'p50 total', value: ms(s.p50Total) },
                { label: 'List cost', value: s.decisions.length ? usd(s.costUsd) : '–' },
              ]}
              minHeight={300}
              raw={p.state.traces.map((t) => `// ${t.itemId}\n${t.error ? `[error] ${t.error}` : t.raw}`).join('\n')}
              ui={<DecisionList summary={s} questions={Object.keys(TRIAGE_QUESTIONS)} total={40} />}
            />
          )
        })}
      </div>

      <div className="mt-4 rounded-md border border-line bg-surface p-4">
        <LatencyDots
          title="Model API time per call"
          series={panels.map((p, i) => ({
            label: MODEL_LABEL[p.spec.model],
            color: p.color,
            values: p.state.traces.map((t) => t.meta.apiMs).filter((v): v is number => v !== null),
            median: sums[i].p50Api,
          }))}
        />
        <p className="mt-2 text-xs text-ink-3">
          Through the CLI both models take about 2 seconds per decision, and the CLI adds roughly another second to start. That is not representative of the API (LiteLLM measured Haiku 4.5 at 688 ms p50), and a decision model like Jev answers in 100–127 ms (see Experiment 4). Compare the two dots here, not the absolute numbers. The list cost is the CLI’s list-price estimate; your subscription isn’t billed per call.
        </p>
      </div>

      <ActivityLog title="Calls" empty="Replay the recording or run live to see each call arrive." events={log.events} />
    </ExperimentSection>
  )
}
