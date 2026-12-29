import type { ActionEvent } from '@openuidev/react-lang'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  approxTokens,
  Button,
  Code,
  ActivityLog,
  ExperimentSection,
  live,
  Panel,
  Pill,
  replay,
  SandboxFrame,
  Segmented,
  useActivityLog,
  type StreamHandle,
} from '@stackassay/lab-kit'
import { generativeUi } from '@stackassay/tracks'
import { OpenUIView } from '../formats/openui'
import {
  DECLARATIVE_OPENUI,
  OPEN_ENDED_HTML,
  OPEN_ENDED_SYSTEM_PROMPT,
  PLANS,
  SPECTRUM_INTENT,
  STATIC_TOOL_CALL,
} from '../formats/spectrum-samples'

export function Spectrum({ liveOk }: { liveOk: boolean }) {
  const { events, push } = useActivityLog(5)
  const post = useCallback((from: string, text: string) => push(from, text), [push])
  const exp = generativeUi.experiments.find((l) => l.id === 'spectrum')!

  return (
    <ExperimentSection
      id="spectrum"
      kicker={exp.kicker}
      title="The spectrum: static → declarative → open-ended"
      question={exp.question}
      intro="The same intent, answered three ways. Most products need all three: typed components for known shapes, a catalog for the long tail, and a sandbox for the truly bespoke."
    >
      <Panel className="mb-4 flex flex-wrap items-center gap-3 p-4">
        <Pill tone="you">User</Pill>
        <span className="text-sm text-ink">{SPECTRUM_INTENT}</span>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-3">
        <StaticColumn onMessage={(t) => post('static', t)} />
        <DeclarativeColumn onMessage={(t) => post('declarative', t)} />
        <OpenEndedColumn liveOk={liveOk} onMessage={(t) => post('open-ended', t)} />
      </div>
      <ActivityLog title="Messages back to the conversation" events={events} empty="Interact with any column. Each style has a different return path." />
    </ExperimentSection>
  )
}

function ColumnShell({
  title,
  tag,
  tokens,
  control,
  cost,
  children,
  raw,
}: {
  title: string
  tag: string
  tokens: number
  control: string
  cost: string
  children: React.ReactNode
  raw: string
}) {
  const [view, setView] = useState<'ui' | 'raw'>('ui')
  return (
    <Panel className="flex min-w-0 flex-col overflow-hidden">
      <div className="border-b border-line p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold text-ink">{title}</h3>
            <div className="text-[13px] text-ink-3">{tag}</div>
          </div>
          <Segmented<'ui' | 'raw'>
            label={`${title} view`}
            value={view}
            onChange={setView}
            options={[
              { value: 'ui', label: 'UI' },
              { value: 'raw', label: 'Raw' },
            ]}
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Pill>≈{tokens.toLocaleString()} output tokens</Pill>
          <Pill tone="ai">control: {control}</Pill>
          <Pill tone="warn">{cost}</Pill>
        </div>
      </div>
      <div className="min-h-[380px] flex-1 p-3">
        {view === 'ui' ? children : <Code className="max-h-[460px] whitespace-pre-wrap break-all">{raw}</Code>}
      </div>
    </Panel>
  )
}

function StaticColumn({ onMessage }: { onMessage: (t: string) => void }) {
  const wire = JSON.stringify(STATIC_TOOL_CALL, null, 2)
  const { recommended, reason } = STATIC_TOOL_CALL.input
  return (
    <ColumnShell
      title="Static"
      tag="Typed tool part → hand-built component (AI SDK pattern)"
      tokens={approxTokens(JSON.stringify(STATIC_TOOL_CALL.input))}
      control="total"
      cost="new shape = new code"
      raw={`// message.parts[] entry the client switches on\n${wire}`}
    >
      <div className="space-y-2">
        {PLANS.map((p) => {
          const best = p.id === recommended
          return (
            <div
              key={p.id}
              className={`enter flex items-center justify-between rounded-md border p-3 ${best ? 'border-accent bg-accent/5' : 'border-line'}`}
            >
              <div>
                <div className="flex items-center gap-2 font-semibold text-ink">
                  {p.name} {best && <Pill tone="you">Recommended</Pill>}
                </div>
                <div className="text-xs text-ink-3">{p.perks.join(', ')}</div>
              </div>
              <div className="text-right">
                <div className="text-lg font-semibold tabular-nums text-ink">${p.price}</div>
                <div className="text-[13px] text-ink-3">{p.cups} cups/mo</div>
              </div>
            </div>
          )
        })}
        <p className="pt-1 text-sm text-ink-2">{reason}</p>
        <button
          onClick={() => onMessage(`Start the ${recommended} plan`)}
          className="w-full rounded bg-accent px-3 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Start {PLANS.find((p) => p.id === recommended)!.name}
        </button>
      </div>
    </ColumnShell>
  )
}

function DeclarativeColumn({ onMessage }: { onMessage: (t: string) => void }) {
  const [text, setText] = useState('')
  const [streaming, setStreaming] = useState(false)
  const play = useCallback(() => {
    setStreaming(true)
    return replay(DECLARATIVE_OPENUI, 60, (acc, done) => {
      setText(acc)
      if (done) setStreaming(false)
    })
  }, [])
  useEffect(() => {
    const h = play()
    return () => h.cancel()
  }, [play])
  const onAction = useCallback((e: ActionEvent) => onMessage(e.humanFriendlyMessage ?? JSON.stringify(e.params)), [onMessage])
  return (
    <ColumnShell
      title="Declarative"
      tag="Catalog spec → your components (OpenUI Lang, stock library)"
      tokens={approxTokens(DECLARATIVE_OPENUI)}
      control="design system"
      cost="catalog design"
      raw={DECLARATIVE_OPENUI}
    >
      <OpenUIView text={text} streaming={streaming} onAction={onAction} />
    </ColumnShell>
  )
}

function OpenEndedColumn({ liveOk, onMessage }: { liveOk: boolean; onMessage: (t: string) => void }) {
  const [html, setHtml] = useState(OPEN_ENDED_HTML)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ask, setAsk] = useState('An interactive widget comparing Northwind coffee plans: Weekender $18/mo 20 cups, Daily $39/mo 30 cups, Unlimited $59/mo. Let me drag my weekly habit.')
  const handle = useRef<StreamHandle | null>(null)
  // Host side of the MCP Apps-style bridge: SandboxFrame delivers messages from this frame only.
  const onFrameMessage = useCallback(
    (data: unknown) => {
      const d = data as { type?: string; text?: string }
      if (d?.type === 'ui/message' && typeof d.text === 'string') onMessage(d.text.slice(0, 200))
    },
    [onMessage],
  )

  const generate = () => {
    handle.current?.cancel()
    setBusy(true)
    setError(null)
    let latest = ''
    handle.current = live(
      'html',
      ask,
      (acc, done) => {
        latest = acc.replace(/^```[a-z]*\n?/i, '').replace(/\n?```\s*$/i, '')
        if (done) {
          setHtml(latest)
          setBusy(false)
        }
      },
      (e) => {
        setError(e)
        setBusy(false)
      },
      OPEN_ENDED_SYSTEM_PROMPT,
    )
  }

  return (
    <ColumnShell
      title="Open-ended"
      tag="Model-written HTML in a sandboxed iframe (MCP Apps pattern)"
      tokens={approxTokens(html)}
      control="none"
      cost="5–10× tokens, off-brand"
      raw={html}
    >
      <SandboxFrame html={html} title="Model-generated widget (sandboxed)" onMessage={onFrameMessage} className="h-[340px]" />
      <div className="mt-2 space-y-2">
        <textarea
          aria-label="Ask"
          value={ask}
          onChange={(e) => setAsk(e.target.value)}
          rows={2}
          disabled={!liveOk}
          className="w-full resize-y rounded border border-line bg-bg p-2 text-xs text-ink outline-none focus:border-accent disabled:opacity-50"
        />
        <div className="flex items-center gap-2">
          <Button onClick={generate} disabled={!liveOk || busy} variant="ghost" title={liveOk ? '' : 'Start the bridge with pnpm dev'}>
            {busy ? 'Generating…' : 'Generate live with Claude'}
          </Button>
          {busy && <span className="text-xs text-ink-3">Waits for the full document: no incremental streaming in this style</span>}
          {error && <span className="text-xs text-warn">{error}</span>}
        </div>
      </div>
    </ColumnShell>
  )
}
