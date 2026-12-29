import { useState } from 'react'
import { Button, Cite, ExperimentSection, Panel, Pill, Segmented, SourceToggle, type SourceMode } from '@stackassay/lab-kit'
import { browserUse } from '@stackassay/tracks'
import { describeStep, learningPage, replayCache, type CachedStep, type ReplayOutcome } from '../lib/cache'
import { playTrace, runLive, summarize, type AgentStep } from '../lib/run'
import { SiteView } from '../lib/site-view'
import { useSite } from '../lib/use-site'
import { Note, StepList } from '../lib/ui'
import { fmtMs, fmtTok, lastUrl } from '../lib/format'
import { CART_TASK, REPLAY_HEAL, REPLAY_RUN1 } from '../traces'
import type { ShopConfig, ShopState } from '../sites/shop'

type Variant = NonNullable<ShopConfig['variant']>
interface Row {
  label: string
  modelCalls: number
  tokens: number
  ms: number
  ok: boolean
  note: string
}

const SYSTEM = 'You are a browser agent acting for the user on https://shop.example (already open).'

export function Replay({ liveOk }: { liveOk: boolean }) {
  const exp = browserUse.experiments.find((l) => l.id === 'replay')!
  const [source, setSource] = useState<SourceMode>('scripted')
  const [variant, setVariant] = useState<Variant>('default')
  const [cache, setCache] = useState<CachedStep[]>([])
  const [rows, setRows] = useState<Row[]>([])
  const [log, setLog] = useState<(ReplayOutcome & { healed?: boolean })[]>([])
  const [steps, setSteps] = useState<AgentStep[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const site = useSite('shop', { variant })

  const cartOk = async () => {
    const s = await site.page.call<ShopState>('state')
    return s.cart.length === 1 && s.cart[0].sku === 't-04' && s.cart[0].size === 'M'
  }

  const guarded = async (fn: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const reason = () => guarded(async () => {
    setVariant('default')
    setLog([])
    setSteps([])
    setRows([])
    await new Promise((r) => setTimeout(r, 0))
    await site.remount()
    const learned: CachedStep[] = []
    const page = learningPage(site.page, learned)
    const onStep = (s: AgentStep) => setSteps((x) => [...x, s])
    const t0 = performance.now()
    const out =
      source === 'scripted'
        ? await playTrace(REPLAY_RUN1, page, { onStep, pace: 300 })
        : await runLive(page, { system: SYSTEM, task: CART_TASK, mode: 'refs', maxSteps: 12, onStep })
    const m = summarize(out)
    setCache(learned)
    setRows([{ label: 'Run 1, model reasons every step', modelCalls: m.modelCalls, tokens: m.tokens, ms: Math.round(performance.now() - t0), ok: await cartOk(), note: `learned ${learned.length} cached steps` }])
  })

  const replay = () => guarded(async () => {
    await site.remount()
    setSteps([])
    setLog([])
    const t0 = performance.now()
    const outcome: (ReplayOutcome & { healed?: boolean })[] = []
    const r = await replayCache(site.page, cache, (o) => (outcome.push(o), setLog([...outcome])))
    let current = cache
    let modelCalls = 0
    let tokens = 0
    let note = r.missAt < 0 ? `all ${cache.length} steps hit (${[...new Set(outcome.map((o) => o.via))].join(', ')})` : ''
    if (r.missAt >= 0) {
      // Self-heal: hand just the failed step to the model, learn the new selector, continue.
      const healed: CachedStep[] = []
      const page = learningPage(site.page, healed)
      const onStep = (s: AgentStep) => setSteps((x) => [...x, s])
      const hs =
        source === 'scripted'
          ? await playTrace(REPLAY_HEAL, page, { onStep, pace: 300 })
          : await runLive(page, { system: SYSTEM, task: REPLAY_HEAL.task, mode: 'refs', maxSteps: 5, onStep })
      const hm = summarize(hs)
      modelCalls = hm.modelCalls
      tokens = hm.tokens
      current = [...cache.slice(0, r.missAt), ...healed, ...cache.slice(r.missAt + 1)]
      healed.forEach((h) => outcome.push({ step: h, ok: true, via: 'model', text: 'healed by the model', ms: 0, healed: true }))
      setLog([...outcome])
      const rest = await replayCache(site.page, cache.slice(r.missAt + 1), (o) => (outcome.push(o), setLog([...outcome])))
      note = `missed step ${r.missAt + 1}; healed with ${hm.modelCalls} model calls; cache updated${rest.missAt >= 0 ? ', then another miss' : ''}`
      setCache(current)
    }
    const ok = await cartOk()
    setRows((x) => [
      ...x,
      { label: `Replay on ${variant === 'default' ? 'the same site' : variant === 'moved' ? 'site with the button moved' : 'site with the button renamed'}`, modelCalls, tokens, ms: Math.round(performance.now() - t0), ok, note },
    ])
  })

  return (
    <ExperimentSection
      id="replay"
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          Pay the model once, then replay the path as code. Run 1 reasons through the task and caches each action as a stable selector (test id, then role + accessible
          name). Replays cost zero model calls until the site changes enough to miss; then one step goes back to the model and the cache heals. The pattern behind{' '}
          <Cite href="https://www.browserbase.com/changelog">Stagehand caching</Cite> and Anchor’s Action Index.
        </>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SourceToggle value={source} onChange={setSource} liveOk={liveOk} />
        <Button onClick={reason} disabled={busy}>
          1, Reason (learn path)
        </Button>
        <Segmented<Variant>
          label="Site version"
          value={variant}
          onChange={setVariant}
          options={[
            { value: 'default', label: 'Unchanged', disabled: busy },
            { value: 'moved', label: 'Button moved', disabled: busy },
            { value: 'renamed', label: 'Button renamed', disabled: busy },
          ]}
        />
        <Button onClick={replay} disabled={busy || !cache.length} variant="ghost" title={cache.length ? '' : 'Run 1 first'}>
          2, Replay cache
        </Button>
      </div>
      {error && <div className="mb-3 text-sm text-warn">Run failed: {error}</div>}

      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <Panel className="p-3">
          <SiteView handle={site} url={lastUrl(steps, 'https://shop.example/')} />
          <h3 className="mt-4 text-sm font-semibold text-ink">Cache ({cache.length} steps)</h3>
          {cache.length ? (
            <ol className="mt-2 space-y-1">
              {cache.map((c, i) => {
                const o = log.find((x) => x.step === c)
                return (
                  <li key={i} className="flex flex-wrap items-center gap-2 font-mono text-[13px]">
                    <span className="text-ink-3">{i + 1}.</span>
                    <span className="text-ink">{describeStep(c)}</span>
                    {o && (o.healed ? <Pill tone="you">healed</Pill> : o.ok ? <Pill tone="ai">hit, {o.via}</Pill> : <Pill tone="warn">miss</Pill>)}
                  </li>
                )
              })}
            </ol>
          ) : (
            <p className="mt-1 text-sm text-ink-3">Empty. Run 1 fills it.</p>
          )}
          {log.some((o) => !o.ok) && (
            <p className="mt-2 font-mono text-[13px] text-warn">{log.find((o) => !o.ok)?.text}</p>
          )}
        </Panel>
        <Panel className="p-3">
          <h3 className="mb-2 text-sm font-semibold text-ink">Model steps</h3>
          <StepList steps={steps} empty="Model turns (Run 1, or a self-heal) appear here. Pure replays have none." maxHeight={420} />
        </Panel>
      </div>

      <Panel className="mt-4 overflow-x-auto p-4">
        <h3 className="font-semibold text-ink">Cost per run</h3>
        <table className="mt-2 w-full min-w-[560px] text-sm">
          <thead className="text-left text-xs text-ink-3">
            <tr>
              <th className="py-1 font-medium">Run</th>
              <th className="py-1 text-right font-medium">Model calls</th>
              <th className="py-1 text-right font-medium">Tokens</th>
              <th className="py-1 text-right font-medium">Time</th>
              <th className="py-1 pl-3 font-medium">Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((r, i) => (
                <tr key={i} className="border-t border-line/70">
                  <td className="py-1.5 text-ink">
                    {r.label}
                    <span className="block text-xs text-ink-3">{r.note}</span>
                  </td>
                  <td className="py-1.5 text-right font-mono tabular-nums">{r.modelCalls}</td>
                  <td className="py-1.5 text-right font-mono tabular-nums">{fmtTok(r.tokens)}</td>
                  <td className="py-1.5 text-right font-mono tabular-nums">{fmtMs(r.ms)}</td>
                  <td className="py-1.5 pl-3">{r.ok ? <Pill tone="ai">✓ in cart</Pill> : <Pill tone="warn">✗</Pill>}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="py-2 text-ink-3">
                  Try: 1, Reason → 2, Replay → Button moved → Replay → Button renamed → Replay → Replay again.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Panel>
      <Note>
        Scripted time includes a deliberate pause per model turn so you can watch; live time is real. Replay time is the executor alone. Tokens ≈ chars ÷ 4 of what the
        model read and wrote.
      </Note>
    </ExperimentSection>
  )
}
