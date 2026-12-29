import { useRef, useState } from 'react'
import { Button, ActivityLog, ExperimentSection, OptionPanel, Pill, Segmented, SourceToggle, useActivityLog, type SourceMode } from '@stackassay/lab-kit'
import { browserUse } from '@stackassay/tracks'
import { imageTokens } from '../executor/toolset'
import { playTrace, runLive, summarize, type AgentStep, type RunMode } from '../lib/run'
import { SiteView } from '../lib/site-view'
import { useSite, type SiteHandle } from '../lib/use-site'
import { Note, StepList } from '../lib/ui'
import { fmtTok, lastActing, lastUrl, marksFor, rawOf } from '../lib/format'
import { CART_TASK, CHART_TASK, PIXELS_CART, PIXELS_CHART, REFS_CART, REFS_CHART, WEBMCP_CART, WEBMCP_CHART } from '../traces'
import type { Trace } from '../traces/types'
import type { ShopState } from '../sites/shop'

type Task = 'cart' | 'chart'
type OptionKey = 'pixels' | 'refs' | 'webmcp'

const OPTIONS: { key: OptionKey; title: string; maker: string; color: string; caption: string; rec: Record<Task, Trace> }[] = [
  { key: 'pixels', title: 'Pixels', maker: 'screenshot → coordinates', color: '#c2410c', caption: `Each screenshot ≈ ${imageTokens()} tokens (800×560 ÷ 750, Anthropic vision estimate).`, rec: { cart: PIXELS_CART, chart: PIXELS_CHART } },
  { key: 'refs', title: 'Accessibility refs', maker: 'read_page / find → act by ref', color: '#2a78d6', caption: 'Tree text ≈ chars ÷ 4. Refs re-bind by accessible name each turn.', rec: { cart: REFS_CART, chart: REFS_CHART } },
  { key: 'webmcp', title: 'WebMCP tools', maker: 'document.modelContext → executeTool', color: '#12a37f', caption: 'The page declares searchProducts, addToCart, getCart, placeOrder.', rec: { cart: WEBMCP_CART, chart: WEBMCP_CHART } },
]

interface OptionRun {
  steps: AgentStep[]
  running: boolean
  success: boolean | null
  error?: string
  status?: string
}
const idle = (): OptionRun => ({ steps: [], running: false, success: null })

export function Perception({ liveOk }: { liveOk: boolean }) {
  const exp = browserUse.experiments.find((l) => l.id === 'perception')!
  const [task, setTask] = useState<Task>('cart')
  const [shuffle, setShuffle] = useState(false)
  const [source, setSource] = useState<SourceMode>('scripted')
  const [runs, setRuns] = useState<Record<OptionKey, OptionRun>>({ pixels: idle(), refs: idle(), webmcp: idle() })
  const { events, push } = useActivityLog(8)
  const cfg = { shuffle }
  const sites: Record<OptionKey, SiteHandle> = {
    pixels: useSite('shop', cfg),
    refs: useSite('shop', cfg),
    webmcp: useSite('shop-webmcp', cfg),
  }
  const cancel = useRef({ cancelled: false })
  const running = Object.values(runs).some((r) => r.running)

  const runLane = async (key: OptionKey, sig: { cancelled: boolean }) => {
    const opt = OPTIONS.find((l) => l.key === key)!
    const site = sites[key]
    const set = (patch: Partial<OptionRun>) => setRuns((r) => ({ ...r, [key]: { ...r[key], ...patch } }))
    set({ ...idle(), running: true })
    await site.remount()
    const onStep = (s: AgentStep) => {
      setRuns((r) => ({ ...r, [key]: { ...r[key], steps: [...r[key].steps, s] } }))
      s.records.forEach((rec) => push(opt.title, rec.use.name, rec.result.is_error ? 'error' : 'ok'))
    }
    try {
      const steps =
        source === 'scripted'
          ? await playTrace(opt.rec[task], site.page, { onStep, pace: 450, signal: sig })
          : await runLive(site.page, {
              system: 'You are a browser agent acting for the user on https://shop.example (already open).',
              task: task === 'cart' ? CART_TASK : CHART_TASK,
              mode: key as RunMode,
              maxSteps: 12,
              onStep,
              onStatus: (status) => set({ status }),
              signal: sig,
            })
      const state = await site.page.call<ShopState>('state')
      const final = steps.at(-1)?.final ?? ''
      const success = task === 'cart' ? state.cart.length === 1 && state.cart[0].sku === 't-04' && state.cart[0].size === 'M' : /\b56\b/.test(final)
      set({ running: false, success, status: undefined })
      push(opt.title, success ? 'task succeeded' : 'task failed', task === 'cart' ? state.cart.map((c) => `${c.name} ${c.size}`).join(', ') || 'empty cart' : final.slice(0, 60))
    } catch (e) {
      set({ running: false, success: false, error: (e as Error).message, status: undefined })
    }
  }

  const runAll = () => {
    cancel.current.cancelled = true
    const sig = { cancelled: false }
    cancel.current = sig
    OPTIONS.forEach((l) => void runLane(l.key, sig))
  }

  return (
    <ExperimentSection
      id="perception"
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          One task, three ways for the agent to see and act on the same shop. Shuffle the layout to replay each opt’s plan against a changed page: refs re-bind by
          accessible name (as the model would from a fresh <code>read_page</code>); scripted coordinates don’t. The canvas size chart is the case only pixels can read.
        </>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented<Task>
          label="Task"
          value={task}
          onChange={setTask}
          options={[
            { value: 'cart', label: 'Add cheapest blue M tee' },
            { value: 'chart', label: 'Read the size chart' },
          ]}
        />
        <Segmented<'default' | 'shuffled'>
          label="Layout"
          value={shuffle ? 'shuffled' : 'default'}
          onChange={(v) => setShuffle(v === 'shuffled')}
          options={[
            { value: 'default', label: 'Default layout' },
            { value: 'shuffled', label: 'Shuffled layout' },
          ]}
        />
        <SourceToggle value={source} onChange={setSource} liveOk={liveOk} />
        <Button onClick={runAll} disabled={running}>
          {running ? 'Running…' : 'Run all three'}
        </Button>
      </div>
      <p className="mb-4 text-sm text-ink-2">
        Task: <span className="font-medium text-ink">{task === 'cart' ? CART_TASK : CHART_TASK}</span>
      </p>

      <div className="grid gap-4 lg:grid-cols-3">
        {OPTIONS.map((l) => {
          const r = runs[l.key]
          const m = summarize(r.steps)
          return (
            <OptionPanel
              key={l.key}
              title={l.title}
              maker={l.maker}
              caption={l.caption}
              color={l.color}
              streaming={r.running}
              minHeight={560}
              stats={[
                { label: 'Model calls', value: String(m.modelCalls) },
                { label: 'Tokens', value: fmtTok(m.tokens) },
                { label: 'Errors', value: String(m.errors) },
                { label: 'Result', value: r.success === null ? '—' : r.success ? '✓' : '✗' },
              ]}
              raw={rawOf(r.steps)}
              ui={
                <div className="space-y-3">
                  <SiteView handle={sites[l.key]} marks={marksFor(lastActing(r.steps))} url={lastUrl(r.steps, 'https://shop.example/')} />
                  {r.status && <Pill tone="ai">{r.status}</Pill>}
                  {r.error && <div className="text-sm text-warn">Live run failed: {r.error}</div>}
                  <StepList steps={r.steps} maxHeight={300} empty="Not run yet." />
                </div>
              }
            />
          )
        })}
      </div>
      <Note>
        Tokens are estimates of what each model call reads and writes: text ≈ chars ÷ 4, screenshots ≈ width × height ÷ 750. They exclude the system prompt and the
        growing transcript, which add the same overhead per call in every opt, so model calls are the honest multiplier. Scripted traces are scripted references
        executed for real against the simulated shop; Live runs Claude through your Claude Code subscription, one CLI call per turn.
      </Note>
      <ActivityLog title="Activity: what flowed back to each agent" empty="Run the arena to see tool results flow back." events={events} />
    </ExperimentSection>
  )
}
