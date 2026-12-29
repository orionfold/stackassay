import type { ActionEvent } from '@openuidev/react-lang'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  approxTokens,
  Button,
  ActivityLog,
  OptionPanel,
  ExperimentSection,
  live,
  Panel,
  replay,
  Segmented,
  SourceToggle,
  useActivityLog,
  type SourceMode,
  type StreamHandle,
} from '@stackassay/lab-kit'
import { generativeUi } from '@stackassay/tracks'
import { A2uiView, A2UI_SAMPLE, A2UI_SYSTEM_PROMPT } from '../formats/a2ui'
import { ARENA_BRIEF } from '../formats/brief'
import { JsonRenderView, JSONRENDER_SAMPLE, jsonrenderSystemPrompt } from '../formats/jsonrender'
import { OpenUIView, OPENUI_SAMPLE, openuiSystemPrompt } from '../formats/openui'
import { FORMAT_COLORS, type FormatKey } from '../data/research'

type Source = SourceMode

interface OptionState {
  text: string
  done: boolean
  startedAt: number
  firstPaintMs: number | null
  doneMs: number | null
  error: string | null
}

const empty = (): OptionState => ({ text: '', done: false, startedAt: 0, firstPaintMs: null, doneMs: null, error: null })

const OPTIONS: {
  key: FormatKey
  maker: string
  sample: string
  system: () => string
  /** Heuristic: has the stream produced something renderable yet? */
  painted: (t: string) => boolean
  format: string
}[] = [
  {
    key: 'openui',
    maker: 'Thesys, MIT',
    sample: OPENUI_SAMPLE,
    system: openuiSystemPrompt,
    painted: (t) => /\n\s*\w+\s*=/.test(t),
    format: 'Line DSL, positional args, forward refs',
  },
  {
    key: 'jsonrender',
    maker: 'Vercel Labs, Apache-2.0',
    sample: JSONRENDER_SAMPLE,
    system: jsonrenderSystemPrompt,
    painted: (t) => t.split('\n').length > 2,
    format: 'JSONL of RFC 6902 patches, flat element map',
  },
  {
    key: 'a2ui',
    maker: 'Google, Apache-2.0',
    sample: A2UI_SAMPLE,
    system: () => A2UI_SYSTEM_PROMPT,
    painted: (t) => t.split('\n').length > 2,
    format: 'JSON messages, surfaces + data model',
  },
]

const stripFences = (t: string) => t.replace(/^```[a-z]*\n?/i, '').replace(/\n?```\s*$/i, '')

export function Arena({ liveOk }: { liveOk: boolean }) {
  const [source, setSource] = useState<Source>('scripted')
  const [tps, setTps] = useState(50)
  const [prompt, setPrompt] = useState(ARENA_BRIEF)
  const [options, setOptions] = useState<Record<FormatKey, OptionState>>({ openui: empty(), jsonrender: empty(), a2ui: empty() })
  const { events, push } = useActivityLog()
  const handles = useRef<StreamHandle[]>([])

  const stop = () => {
    handles.current.forEach((h) => h.cancel())
    handles.current = []
  }

  const run = useCallback(() => {
    stop()
    const t0 = performance.now()
    setOptions({ openui: { ...empty(), startedAt: t0 }, jsonrender: { ...empty(), startedAt: t0 }, a2ui: { ...empty(), startedAt: t0 } })
    for (const opt of OPTIONS) {
      const onChunk = (acc: string, done: boolean) => {
        // Line-oriented formats apply a line only once its newline arrives; flush the last one at end of stream.
        const stripped = stripFences(acc)
        const text = done && !stripped.endsWith('\n') ? `${stripped}\n` : stripped
        setOptions((prev) => {
          const p = prev[opt.key]
          const now = performance.now() - t0
          return {
            ...prev,
            [opt.key]: {
              ...p,
              text,
              done,
              firstPaintMs: p.firstPaintMs ?? (opt.painted(text) ? now : null),
              doneMs: done ? now : null,
            },
          }
        })
      }
      handles.current.push(
        source === 'scripted'
          ? replay(opt.sample, tps, onChunk)
          : live(
              'openui',
              prompt,
              onChunk,
              (err) => setOptions((prev) => ({ ...prev, [opt.key]: { ...prev[opt.key], error: err, done: true } })),
              opt.system(),
            ),
      )
    }
  }, [source, tps, prompt])

  // Auto-play once on mount with the trace.
  useEffect(() => {
    run()
    return stop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const exp = generativeUi.experiments.find((l) => l.id === 'arena')!
  return (
    <ExperimentSection
      id="arena"
      kicker={exp.kicker}
      title={exp.title}
      question={exp.question}
      intro={
        <>
          One screen brief, three wire formats, streamed side by side at the <em>same</em> token rate. The difference is
          pure format overhead. Every renderer here is the real library, not a re-implementation.
        </>
      }
    >
      <Panel className="mb-4 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <SourceToggle value={source} onChange={setSource} liveOk={liveOk} />
          {source === 'scripted' && (
            <Segmented<string>
              label="Model speed"
              value={String(tps)}
              onChange={(v) => setTps(Number(v))}
              options={[
                { value: '25', label: '25 tok/s' },
                { value: '50', label: '50 tok/s' },
                { value: '100', label: '100 tok/s' },
              ]}
            />
          )}
          <Button onClick={run}>{options.openui.startedAt ? 'Replay' : 'Play'}</Button>
          <span className="text-xs text-ink-3">Tokens ≈ chars ÷ 4.</span>
        </div>
        {source === 'live' ? (
          <textarea
            aria-label="Prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={2}
            className="mt-3 w-full resize-y rounded border border-line bg-bg p-2 text-sm text-ink outline-none focus:border-accent"
          />
        ) : (
          <p className="mt-3 text-sm text-ink-2">
            <span className="font-medium text-ink">Brief:</span> {ARENA_BRIEF}
          </p>
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-3">
        {OPTIONS.map((opt) => (
          <FormatOption key={opt.key} opt={opt} state={options[opt.key]} onEvent={push} />
        ))}
      </div>

      <ActivityLog
        title="Activity: UI actions → back to the model"
        events={events}
        empty={
          <>
            Click a button inside any generated UI. In a real agent these events become the next user message (OpenUI’s
            <code className="mx-1 font-mono text-xs">@ToAssistant</code>, json-render’s action handlers, A2UI’s
            <code className="mx-1 font-mono text-xs">event</code> payloads).
          </>
        }
      />
    </ExperimentSection>
  )
}

function FormatOption({
  opt,
  state,
  onEvent,
}: {
  opt: (typeof OPTIONS)[number]
  state: OptionState
  onEvent: (from: string, name: string, detail?: unknown) => void
}) {
  const streaming = state.startedAt > 0 && !state.done
  const name = FORMAT_COLORS[opt.key].name
  const onOpenUI = useCallback((e: ActionEvent) => onEvent(name, e.type, { message: e.humanFriendlyMessage ?? e.params }), [onEvent, name])
  const onJR = useCallback((n: string, p: unknown) => onEvent(name, n, p), [onEvent, name])
  const onA2 = useCallback((n: string, c: unknown) => onEvent(name, n, c), [onEvent, name])
  const ui = state.error ? (
    <p className="text-sm text-warn">{state.error}</p>
  ) : opt.key === 'openui' ? (
    <OpenUIView text={state.text} streaming={streaming} onAction={onOpenUI} />
  ) : opt.key === 'jsonrender' ? (
    <JsonRenderView text={state.text} streaming={streaming} onAction={onJR} />
  ) : (
    <A2uiView text={state.text} onAction={onA2} />
  )
  return (
    <OptionPanel
      title={name}
      maker={opt.maker}
      caption={opt.format}
      color={FORMAT_COLORS[opt.key].color}
      streaming={streaming}
      raw={state.text}
      ui={ui}
      stats={[
        { label: 'tokens', value: approxTokens(state.text).toLocaleString() },
        { label: 'first paint', value: state.firstPaintMs != null ? `${(state.firstPaintMs / 1000).toFixed(1)}s` : '—' },
        { label: 'complete', value: state.doneMs != null ? `${(state.doneMs / 1000).toFixed(1)}s` : streaming ? '…' : '—' },
      ]}
    />
  )
}
