import { useRef, useState } from 'react'
import { Button, Code, ExperimentSection, Panel, Pill, Segmented, SourceToggle, type SourceMode } from '@stackassay/lab-kit'
import { browserUse } from '@stackassay/tracks'
import type { BrowserState } from '../executor/toolset'
import { createPlayer, runLive, summarize, type AgentStep } from '../lib/run'
import { SiteView } from '../lib/site-view'
import { useSite } from '../lib/use-site'
import { Note, StepList } from '../lib/ui'
import { lastUrl, marksFor, rawOf } from '../lib/format'
import { CART_TASK, LOOP_SCENARIOS } from '../traces'

const BLURB: Record<string, string> = {
  'loop-happy': 'Read → click by ref → find → a two-call batch. Every result echoes toolset_name and ends with a browser_state block.',
  'loop-stale': 'The agent reuses a ref from before a navigation. The executor must refuse it with the exact docs error, never act on a lookalike.',
  'loop-batch': 'Three calls in one turn; the first fails. The other two come back as “Not executed: an earlier action in this turn failed.”',
  'loop-disabled': 'javascript_exec is opt-in and off. Disabling hides a member from the model but doesn’t stop it being named, so the executor still answers with an error.',
}

export function Loop({ liveOk }: { liveOk: boolean }) {
  const exp = browserUse.experiments.find((l) => l.id === 'loop')!
  const [scenario, setScenario] = useState(LOOP_SCENARIOS[0].id)
  const [source, setSource] = useState<SourceMode>('scripted')
  const [steps, setSteps] = useState<AgentStep[]>([])
  const [selected, setSelected] = useState<number | undefined>()
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<string | null>(null)
  const site = useSite('shop')
  const player = useRef<ReturnType<typeof createPlayer> | null>(null)
  const rec = LOOP_SCENARIOS.find((s) => s.id === scenario)!

  const reset = async (id = scenario) => {
    setSteps([])
    setSelected(undefined)
    setDone(false)
    setError(null)
    await site.remount()
    player.current = createPlayer(LOOP_SCENARIOS.find((s) => s.id === id)!, site.page)
  }

  const step = async () => {
    setBusy(true)
    try {
      if (!player.current) await reset()
      const s = await player.current!.next()
      if (s) {
        setSteps((x) => [...x, s])
        setSelected(s.turn)
      }
      if (!s || player.current!.done()) setDone(true)
    } finally {
      setBusy(false)
    }
  }

  const runToEnd = async () => {
    setBusy(true)
    try {
      if (source === 'live') {
        await reset()
        await runLive(site.page, {
          system: 'You are a browser agent acting for the user on https://shop.example (already open).',
          task: CART_TASK,
          mode: 'any',
          maxSteps: 12,
          onStep: (s) => {
            setSteps((x) => [...x, s])
            setSelected(s.turn)
          },
          onStatus: setStatus,
        })
        setDone(true)
      } else {
        if (!player.current || done) await reset()
        for (;;) {
          const s = await player.current!.next()
          if (!s) break
          setSteps((x) => [...x, s])
          setSelected(s.turn)
          await new Promise((r) => setTimeout(r, 350))
        }
        setDone(true)
      }
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setStatus(null)
      setBusy(false)
    }
  }

  const sel = steps.find((s) => s.turn === selected)
  const state = sel?.records
    .map((r) => (Array.isArray(r.result.content) ? r.result.content.find((b): b is BrowserState => b.type === 'browser_state') : undefined))
    .filter(Boolean)
    .at(-1)
  const m = summarize(steps)

  return (
    <ExperimentSection
      id="loop"
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro="Step through a browser agent’s tool loop: the model emits tool_use blocks, the executor checks and runs each against the page, and tool_result blocks go back. Pick a scenario to see the contract’s sharp edges."
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented<string>
          label="Scenario"
          value={scenario}
          onChange={(v) => {
            setScenario(v)
            void reset(v)
          }}
          options={LOOP_SCENARIOS.map((s) => ({ value: s.id, label: s.title, disabled: busy }))}
        />
        <SourceToggle value={source} onChange={setSource} liveOk={liveOk} />
        {source === 'scripted' && (
          <Button onClick={step} disabled={busy || done} variant="ghost">
            Step ▸
          </Button>
        )}
        <Button onClick={runToEnd} disabled={busy}>
          {source === 'live' ? 'Run live' : 'Run to end'}
        </Button>
        <Button onClick={() => reset()} disabled={busy} variant="ghost">
          Reset
        </Button>
      </div>
      <p className="mb-4 text-sm text-ink-2">
        {source === 'live' ? (
          <>
            Live: Claude does <span className="text-ink">“{CART_TASK}”</span> with the full toolset; whatever it does, the same executor enforces the same contract.
          </>
        ) : (
          BLURB[scenario]
        )}
      </p>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <Panel className="p-3">
          <SiteView handle={site} marks={marksFor(sel)} url={lastUrl(steps, 'https://shop.example/')} />
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-ink">browser_state</span>
            {state ? (
              state.tabs.map((t) => (
                <code key={t.tab_id} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[13px] text-ink-2">
                  {t.active ? '● ' : ''}
                  {t.tab_id}, {t.title}, {t.url}
                </code>
              ))
            ) : (
              <span className="text-ink-3">{!sel ? '—' : sel.records.length ? 'none: error results never carry browser_state' : 'none: no tool calls this turn'}</span>
            )}
          </div>
          <dl className="mt-3 grid grid-cols-4 gap-2 text-center">
            {[
              ['Turns', m.modelCalls],
              ['Tool calls', m.toolCalls],
              ['Errors', m.errors],
              ['Not executed', steps.reduce((a, s) => a + s.records.filter((r) => r.check === 'skipped').length, 0)],
            ].map(([k, v]) => (
              <div key={k} className="rounded bg-surface-2 px-1.5 py-1">
                <dt className="text-[13px] text-ink-3">{k}</dt>
                <dd className="font-mono text-sm text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel className="p-3">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-ink">Timeline: {source === 'live' ? 'live run' : rec.title}</h3>
            {status && <Pill tone="ai">{status}</Pill>}
          </div>
          {error && <div className="mb-2 text-sm text-warn">Live run failed: {error}</div>}
          <StepList steps={steps} selected={selected} onSelect={setSelected} empty="Press Step ▸ or Run to end." maxHeight={520} />
        </Panel>
      </div>
      <Panel className="mt-4 p-3">
        <h3 className="mb-2 text-sm font-semibold text-ink">Raw: {sel ? `turn ${sel.turn}` : 'select a turn'}</h3>
        <Code className="max-h-[420px] whitespace-pre-wrap break-all">{sel ? rawOf([sel]) : '// tool_use and tool_result blocks for the selected turn appear here'}</Code>
      </Panel>
      <Note>
        Block shapes and error texts are copied from the browser_toolset_20260801 docs: member name in <code>name</code>, <code>toolset_name: "browser"</code>,
        targets as <code>{'{type:"ref"}'}</code> or <code>{'{type:"coordinate"}'}</code>, and at most one browser_state per successful result.
      </Note>
    </ExperimentSection>
  )
}
