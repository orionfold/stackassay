import { createAgent } from '@ui-sdk/react/agent'
import { Button as UButton } from '@ui-sdk/react/button'
import { createParts } from '@ui-sdk/react/primitive'
import { Select, SelectContent, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@ui-sdk/react/select'
import { Switch, SwitchThumb } from '@ui-sdk/react/switch'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs'
import { useEffect, useState } from 'react'
import { ApprovalPrompt, Button, Code, Panel, Pill, SectionHeader } from '@stackassay/lab-kit'
import { rating } from '../lib/rating'

/* ---------- Agent bridge with an in-page approval prompt (no native dialogs) ---------- */

type Pending = { text: string; resolve: (ok: boolean) => void } | null
let setPendingGlobal: ((p: Pending) => void) | null = null

const agent = createAgent({
  allow: (step, { signal }) => {
    if (!step.confirm) return true
    return new Promise<boolean>((resolve) => {
      setPendingGlobal?.({ text: step.confirm!, resolve })
      signal.addEventListener('abort', () => {
        setPendingGlobal?.(null)
        resolve(false)
      })
    })
  },
  timeout: 60_000,
})

const { Root: RatingRoot, Star: RatingStar } = createParts(rating, { root: 'div', star: 'button' })

type Step = { ref: string; action: string; args?: unknown[] }

/** Scripted agent: what a model would plan from a snapshot. Shown verbatim so it is inspectable. */
const SCRIPTS: { ask: string; steps: Step[] }[] = [
  {
    ask: 'Make it a large, rate it 5 stars',
    steps: [
      { ref: 'Size', action: 'setValue', args: ['Large'] },
      { ref: 'Rate your last drink', action: 'rate', args: [5] },
    ],
  },
  {
    ask: 'Oat milk please, then show delivery',
    steps: [
      { ref: 'Oat milk', action: 'setChecked', args: [true] },
      { ref: 'Order options', action: 'setValue', args: ['delivery'] },
    ],
  },
  {
    ask: 'Place the order',
    steps: [{ ref: 'Place order', action: 'press' }],
  },
]

export function Behaviors() {
  const [snapshot, setSnapshot] = useState('')
  const [log, setLog] = useState<{ ask: string; ok: boolean; detail: string }[]>([])
  const [pending, setPending] = useState<Pending>(null)
  const [placed, setPlaced] = useState(false)
  const [running, setRunning] = useState(false)
  const [webmcp, setWebmcp] = useState(false)
  const [lastScript, setLastScript] = useState<Step[] | null>(null)

  useEffect(() => {
    setPendingGlobal = setPending
    setWebmcp(typeof (document as unknown as { modelContext?: unknown }).modelContext !== 'undefined')
    const refresh = () => setSnapshot(JSON.stringify(agent.snapshot(), null, 2))
    const t = setTimeout(refresh, 50)
    const unsub = agent.subscribe(refresh)
    return () => {
      clearTimeout(t)
      unsub()
      setPendingGlobal = null
    }
  }, [])

  const run = async (s: (typeof SCRIPTS)[number]) => {
    setRunning(true)
    setLastScript(s.steps)
    try {
      const res = await agent.act({ steps: s.steps })
      setLog((l) => [{ ask: s.ask, ok: res.ok, detail: res.ok ? 'applied' : String(res.error ?? 'refused') }, ...l].slice(0, 5))
    } catch (e) {
      setLog((l) => [{ ask: s.ask, ok: false, detail: (e as Error).message }, ...l].slice(0, 5))
    } finally {
      setRunning(false)
    }
  }

  return (
    <section id="behaviors" className="scroll-mt-32">
      <SectionHeader kicker="Experiment 4, Agent operability" title="Behaviors, and UI that agents can operate">
        Vercel’s UI SDK reframes the problem: instead of a renderer, it ships tested <em>behaviors</em> (focus, keys,
        selection, popups) that an agent composes into accessible components, plus an agent bridge (snapshot / act /
        query, also exposed over WebMCP) so the UI is a tool surface. Consequential actions carry a{' '}
        <code className="font-mono text-sm">data-agent-confirm</code> mark and wait for the person.
      </SectionHeader>

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Panel className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold text-ink">Order panel</h3>
            <Pill>@ui-sdk/react, unstyled + Tailwind data-attributes</Pill>
          </div>
          <Tabs defaultValue="pickup">
            <TabsList aria-label="Order options" className="inline-flex rounded bg-surface-2 p-0.5">
              {['pickup', 'delivery'].map((v) => (
                <TabsTab
                  key={v}
                  value={v}
                  className="rounded-md px-3 py-1 text-sm text-ink-3 capitalize outline-none focus-visible:ring-2 focus-visible:ring-accent data-selected:bg-surface data-selected:text-ink data-selected:"
                >
                  {v}
                </TabsTab>
              ))}
            </TabsList>
            <TabsPanel value="pickup" className="mt-3 text-sm text-ink-2">Pick up at Pike Place in ~6 min.</TabsPanel>
            <TabsPanel value="delivery" className="mt-3 text-sm text-ink-2">Delivery to 400 Broad St, ~22 min, +$2.</TabsPanel>
          </Tabs>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Select defaultValue="medium">
              <SelectLabel className="mb-1 block text-xs font-medium text-ink-3">Size</SelectLabel>
              <SelectTrigger className="flex w-full items-center justify-between rounded border border-line bg-bg px-3 py-2 text-sm text-ink outline-none focus-visible:ring-2 focus-visible:ring-accent">
                <SelectValue />
                <span aria-hidden className="text-ink-3">▾</span>
              </SelectTrigger>
              <SelectContent className="z-50 min-w-[var(--anchor-width)] rounded border border-line bg-surface p-1 shadow-md">
                {[
                  ['small', 'Small'],
                  ['medium', 'Medium'],
                  ['large', 'Large'],
                ].map(([v, l]) => (
                  <SelectItem
                    key={v}
                    value={v}
                    className="cursor-pointer rounded-md px-2.5 py-1.5 text-sm text-ink outline-none data-highlighted:bg-surface-2 data-selected:font-semibold"
                  >
                    {l}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <label className="flex items-end justify-between gap-3">
              <span className="text-sm text-ink">Oat milk</span>
              <Switch
                aria-label="Oat milk"
                className="relative inline-flex h-6 w-11 items-center rounded-full bg-surface-2 transition outline-none focus-visible:ring-2 focus-visible:ring-accent data-checked:bg-ai"
              >
                <SwitchThumb className="ml-0.5 block size-5 rounded-full bg-white transition data-checked:translate-x-5 shadow-sm" />
              </Switch>
            </label>
          </div>

          <div className="mt-4">
            <div className="mb-1 text-xs font-medium text-ink-3">Rate your last drink (custom primitive built from behaviors)</div>
            {/* The stars are the rating control itself, not emoji standing in for icons (tell T12 opt-out). */}
            <RatingRoot defaultValue={3} aria-label="Rate your last drink" className="flex gap-1" data-tell-ok="T12">
              {[1, 2, 3, 4, 5].map((n) => (
                <RatingStar
                  key={n}
                  value={String(n)}
                  aria-label={`${n} star${n > 1 ? 's' : ''}`}
                  className="text-2xl text-line outline-none focus-visible:ring-2 focus-visible:ring-accent data-filled:text-[#eda100]"
                >
                  ★
                </RatingStar>
              ))}
            </RatingRoot>
          </div>

          <UButton
            data-agent-confirm="Charges $5.40 to your saved card"
            onClick={() => setPlaced(true)}
            className="mt-5 w-full rounded bg-accent px-3 py-2 text-sm font-medium text-white outline-none hover:opacity-90 focus-visible:ring-2 focus-visible:ring-accent"
          >
            Place order
          </UButton>
          {placed && <p className="enter mt-2 text-sm text-ai">✓ Order placed (demo, no card was charged)</p>}
        </Panel>

        <Panel className="flex flex-col p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold text-ink">In-page agent</h3>
            <Pill tone={webmcp ? 'ai' : 'neutral'}>WebMCP {webmcp ? 'available' : 'not in this browser'}</Pill>
          </div>
          <p className="mb-3 text-sm text-ink-2">
            Each request below is a plan of <code className="font-mono text-xs">act()</code> steps, the shape a model
            produces after reading the snapshot. Steps address components by their accessible label.
          </p>
          <div className="flex flex-wrap gap-2">
            {SCRIPTS.map((s) => (
              <Button key={s.ask} variant="ghost" onClick={() => run(s)} disabled={running}>
                {s.ask}
              </Button>
            ))}
          </div>

          <ApprovalPrompt
            request={
              pending && {
                id: 0,
                text: pending.text,
                resolve: (ok) => {
                  pending.resolve(ok)
                  setPending(null)
                },
              }
            }
          />

          {log.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm">
              {log.map((l, i) => (
                <li key={i} className="enter flex gap-2">
                  <Pill tone={l.ok ? 'ai' : 'warn'}>{l.ok ? 'ok' : 'refused'}</Pill>
                  <span className="text-ink-2">
                    {l.ask} <span className="text-ink-3">· {l.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {lastScript && <Code className="mt-3">{`agent.act(${JSON.stringify({ steps: lastScript }, null, 1)})`}</Code>}
          <div className="mt-3 min-h-0 flex-1">
            <div className="mb-1 text-xs font-medium text-ink-3">agent.snapshot(): live, what the model sees</div>
            <Code className="max-h-72">{snapshot || '[]'}</Code>
          </div>
        </Panel>
      </div>
    </section>
  )
}
