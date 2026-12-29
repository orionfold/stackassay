/**
 * Lab primitives. Every experiment across tracks follows one pattern:
 *
 *   Question → Controls (Scripted | Live via the model bridge) → side-by-side Options
 *   (each with UI/Raw toggle and metrics) → Activity log.
 *
 * Plus two safety primitives that recur in every agentic track: an in-page
 * approval gate (no native dialogs) and a sandboxed iframe with a postMessage bridge.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { liveAvailable } from './stream'
import { Code, Panel, Pill, SectionHeader, Segmented } from './ui'

/* ---------- Live availability ---------- */

/** True when the local model bridge is up. Polled once on mount. */
export function useLiveAvailable(): boolean {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    liveAvailable().then(setOk)
  }, [])
  return ok
}

/* ---------- Lab frame ---------- */

export function ExperimentSection({
  id,
  kicker,
  title,
  question,
  children,
  intro,
}: {
  id: string
  kicker: string
  title: string
  /** The single question this experiment answers — shown prominently. */
  question: string
  intro?: ReactNode
  children: ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-32">
      <SectionHeader kicker={kicker} title={title}>
        <p className="font-medium text-ink">Q: {question}</p>
        {intro && <div className="mt-2">{intro}</div>}
      </SectionHeader>
      {children}
    </section>
  )
}

export type SourceMode = 'scripted' | 'live'

export function SourceToggle({
  value,
  onChange,
  liveOk,
  liveHint = 'Uses your Claude plan through the local model bridge',
  offHint = 'Start the model bridge: pnpm dev',
}: {
  value: SourceMode
  onChange: (v: SourceMode) => void
  liveOk: boolean
  /** Tooltip for Live when available / unavailable (defaults describe the Claude plan bridge). */
  liveHint?: string
  offHint?: string
}) {
  return (
    <Segmented<SourceMode>
      label="Source"
      value={value}
      onChange={onChange}
      options={[
        { value: 'scripted', label: 'Scripted' },
        {
          value: 'live',
          label: 'Live',
          disabled: !liveOk,
          title: liveOk ? liveHint : offHint,
        },
      ]}
    />
  )
}

/* ---------- Options ---------- */

export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded bg-surface-2 px-1.5 py-1">
      <dt className="text-[13px] text-ink-3">{label}</dt>
      <dd className="font-mono text-sm tabular-nums text-ink">{value}</dd>
    </div>
  )
}

/**
 * One option in a side-by-side comparison. `ui` renders the result; `raw` is the raw
 * model output / protocol trace shown when the viewer flips to "Raw".
 */
export function OptionPanel({
  title,
  maker,
  caption,
  color,
  stats,
  ui,
  raw,
  streaming,
  minHeight = 420,
}: {
  title: string
  maker?: string
  caption?: string
  color: string
  stats?: { label: string; value: string }[]
  ui: ReactNode
  raw: string
  streaming?: boolean
  minHeight?: number
}) {
  const [view, setView] = useState<'ui' | 'raw'>('ui')
  return (
    <Panel className="flex min-w-0 flex-col overflow-hidden">
      <div className="border-b border-line p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: color }} aria-hidden />
              <h3 className="truncate font-semibold text-ink">{title}</h3>
            </div>
            {maker && <div className="text-[13px] text-ink-3">{maker}</div>}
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
        {caption && <div className="mt-2 text-[13px] text-ink-3">{caption}</div>}
        {stats && (
          <dl className="mt-2 grid gap-2 text-center" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}>
            {stats.map((s) => (
              <Stat key={s.label} {...s} />
            ))}
          </dl>
        )}
      </div>
      <div className="flex-1 p-3" style={{ minHeight }}>
        {view === 'raw' ? (
          <Code className="max-h-[520px] whitespace-pre-wrap break-all" streaming={streaming}>
            {raw || ' '}
          </Code>
        ) : (
          ui
        )}
      </div>
    </Panel>
  )
}

/* ---------- Activity log ---------- */

export interface ActivityEvent {
  from: string
  name: string
  detail?: unknown
  at: number
}

export function useActivityLog(max = 6) {
  const [events, setEvents] = useState<ActivityEvent[]>([])
  const push = useCallback(
    (from: string, name: string, detail?: unknown) =>
      setEvents((e) => [{ from, name, detail, at: Date.now() + Math.random() }, ...e].slice(0, max)),
    [max],
  )
  return { events, push, clear: () => setEvents([]) }
}

export function ActivityLog({ title, empty, events }: { title: string; empty: ReactNode; events: ActivityEvent[] }) {
  return (
    <Panel className="mt-4 p-4">
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      {events.length === 0 ? (
        <div className="mt-1 text-sm text-ink-3">{empty}</div>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {events.map((e) => (
            <li key={e.at} className="enter flex items-start gap-2 text-sm">
              <Pill tone="you">{e.from}</Pill>
              <code className="font-mono text-xs text-ink-2">
                {e.name}
                {e.detail !== undefined ? ` ${typeof e.detail === 'string' ? e.detail : JSON.stringify(e.detail)}` : ''}
              </code>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}

/* ---------- Approval gate (no native dialogs) ---------- */

export interface ApprovalRequest {
  id: number
  text: string
  resolve: (ok: boolean) => void
}

/**
 * Returns `ask(text) => Promise<boolean>` for agent code, and the pending request for the UI.
 * Render <ApprovalPrompt request={pending} /> wherever the person should decide.
 */
export function useApprovalGate() {
  const [pending, setPending] = useState<ApprovalRequest | null>(null)
  const seq = useRef(0)
  const ask = useCallback(
    (text: string) =>
      new Promise<boolean>((resolve) => {
        const id = ++seq.current
        setPending({
          id,
          text,
          resolve: (ok) => {
            setPending((p) => (p?.id === id ? null : p))
            resolve(ok)
          },
        })
      }),
    [],
  )
  return { pending, ask }
}

export function ApprovalPrompt({ request, title = 'The agent wants to act on your behalf' }: { request: ApprovalRequest | null; title?: string }) {
  if (!request) return null
  return (
    <div role="alertdialog" aria-label="Agent needs your approval" className="enter mt-3 rounded-md border border-warn/50 bg-warn/10 p-3">
      <div className="text-sm font-semibold text-ink">{title}</div>
      <div className="text-sm text-ink-2">“{request.text}”</div>
      <div className="mt-2 flex gap-2">
        <button onClick={() => request.resolve(true)} className="rounded bg-ink px-3 py-1.5 text-sm font-medium text-bg hover:opacity-85">
          Allow
        </button>
        <button onClick={() => request.resolve(false)} className="rounded border border-line bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-2">
          Deny
        </button>
      </div>
    </div>
  )
}

/* ---------- Sandboxed frame with a message bridge ---------- */

const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:">`

/**
 * Renders untrusted HTML (model-written widgets, simulated web pages) in an iframe with
 * sandbox="allow-scripts" (no same-origin → no access to host DOM, cookies or storage) and a
 * strict CSP (no network). The only I/O is postMessage; `onMessage` receives messages from
 * this frame only.
 */
export function SandboxFrame({
  html,
  title,
  onMessage,
  className = '',
  style,
  frameRef,
}: {
  html: string
  title: string
  onMessage?: (data: unknown) => void
  className?: string
  style?: CSSProperties
  /** Exposes the iframe, e.g. to postMessage into it (an agent executor driving a simulated site). */
  frameRef?: RefObject<HTMLIFrameElement | null>
}) {
  const own = useRef<HTMLIFrameElement>(null)
  const frame = frameRef ?? own
  const cb = useRef(onMessage)
  useEffect(() => {
    cb.current = onMessage
  }, [onMessage])
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return
      cb.current?.(e.data)
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [frame])
  const srcDoc = useMemo(() => (html.includes('<head>') ? html.replace('<head>', `<head>${CSP}`) : CSP + html), [html])
  return (
    <iframe
      ref={frame}
      title={title}
      sandbox="allow-scripts"
      srcDoc={srcDoc}
      className={`w-full rounded-md border border-line bg-white ${className}`}
      style={style}
    />
  )
}
