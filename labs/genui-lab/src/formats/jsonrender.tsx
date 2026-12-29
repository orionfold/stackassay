/**
 * json-render (Vercel Labs, Apache-2.0) — zod catalog → flat element map, streamed as
 * JSONL RFC 6902 patches. Components below are our own (Tailwind), which is the point:
 * the catalog is the design system, the model only chooses and arranges.
 */
import { createSpecStreamCompiler, defineCatalog, type Spec } from '@json-render/core'
import { defineRegistry, JSONUIProvider, Renderer } from '@json-render/react'
import { schema } from '@json-render/react/schema'
import { memo, useMemo } from 'react'
import { z } from 'zod'

export const catalog = defineCatalog(schema, {
  components: {
    Page: {
      props: z.object({ title: z.string(), subtitle: z.string().nullable() }),
      slots: ['default'],
      description: 'Top-level page with a title and subtitle; renders children vertically',
    },
    Row: {
      props: z.object({ gap: z.enum(['sm', 'md', 'lg']).nullable() }),
      slots: ['default'],
      description: 'Horizontal row that wraps; children share space equally',
    },
    Card: {
      props: z.object({ title: z.string().nullable() }),
      slots: ['default'],
      description: 'Bordered container with optional title',
    },
    Metric: {
      props: z.object({
        label: z.string(),
        value: z.string(),
        delta: z.string().nullable(),
        trend: z.enum(['up', 'down', 'flat']).nullable(),
      }),
      description: 'A single KPI tile: label, big value, and an optional delta with trend',
    },
    Table: {
      props: z.object({ columns: z.array(z.string()), rows: z.array(z.array(z.string())) }),
      description: 'Simple data table; rows are arrays of cell strings',
    },
    Button: {
      props: z.object({ label: z.string(), variant: z.enum(['primary', 'secondary']).nullable() }),
      description: "Clickable button; emits 'press' — bind it to an action with on.press",
    },
  },
  actions: {
    ask: {
      params: z.object({ message: z.string() }),
      description: 'Send a follow-up message from the user back to the assistant',
    },
  },
})

export const JSONRENDER_SAMPLE = [
  `{"op":"add","path":"/root","value":"page"}`,
  `{"op":"add","path":"/elements/page","value":{"type":"Page","props":{"title":"Q3 Performance — Northwind Coffee","subtitle":"Jul–Sep 2026, 212 stores"},"children":["kpis","regions","actions"]}}`,
  `{"op":"add","path":"/elements/kpis","value":{"type":"Row","props":{"gap":"md"},"children":["k1","k2","k3"]}}`,
  `{"op":"add","path":"/elements/k1","value":{"type":"Metric","props":{"label":"Revenue","value":"$4.82M","delta":"+12.4% QoQ","trend":"up"},"children":[]}}`,
  `{"op":"add","path":"/elements/k2","value":{"type":"Metric","props":{"label":"Orders","value":"612k","delta":"+6.1% QoQ","trend":"up"},"children":[]}}`,
  `{"op":"add","path":"/elements/k3","value":{"type":"Metric","props":{"label":"Avg ticket","value":"$7.88","delta":"+5.9% QoQ","trend":"up"},"children":[]}}`,
  `{"op":"add","path":"/elements/regions","value":{"type":"Card","props":{"title":"Revenue by region"},"children":["table"]}}`,
  `{"op":"add","path":"/elements/table","value":{"type":"Table","props":{"columns":["Region","Revenue","QoQ"],"rows":[["Pacific NW","$1.64M","+18%"],["California","$1.31M","+9%"],["Mountain","$0.98M","+11%"],["Texas","$0.89M","+7%"]]},"children":[]}}`,
  `{"op":"add","path":"/elements/actions","value":{"type":"Row","props":{"gap":"sm"},"children":["b1","b2"]}}`,
  `{"op":"add","path":"/elements/b1","value":{"type":"Button","props":{"label":"Drill into Pacific NW","variant":"primary"},"on":{"press":{"action":"ask","params":{"message":"Drill into the Pacific NW region"}}},"children":[]}}`,
  `{"op":"add","path":"/elements/b2","value":{"type":"Button","props":{"label":"Export CSV","variant":"secondary"},"on":{"press":{"action":"ask","params":{"message":"Export the region table as CSV"}}},"children":[]}}`,
].join('\n') + '\n'

let cachedPrompt: string | null = null
export function jsonrenderSystemPrompt(): string {
  cachedPrompt ??= catalog.prompt({
    system: 'You are a generative UI engine. Respond ONLY with JSONL patch lines — no prose, no code fences.',
    customRules: ['Use a single Page as the root element', 'Every element must include "children": []'],
  })
  return cachedPrompt
}

const gapCls = { sm: 'gap-2', md: 'gap-3', lg: 'gap-5' } as const

const { registry } = defineRegistry(catalog, {
  components: {
    Page: ({ props, children }) => (
      <div className="enter flex flex-col gap-4">
        <header>
          <h3 className="text-lg font-semibold text-ink">{props.title}</h3>
          {props.subtitle && <p className="text-sm text-ink-3">{props.subtitle}</p>}
        </header>
        {children}
      </div>
    ),
    Row: ({ props, children }) => (
      <div className={`enter flex flex-wrap ${gapCls[props.gap ?? 'md']} [&>*]:flex-1 [&>*]:min-w-[8rem]`}>{children}</div>
    ),
    Card: ({ props, children }) => (
      <section className="enter rounded-md border border-line bg-surface p-4">
        {props.title && <h4 className="mb-3 text-sm font-semibold text-ink">{props.title}</h4>}
        {children}
      </section>
    ),
    Metric: ({ props }) => (
      <div className="enter rounded-md border border-line bg-surface p-4">
        <div className="text-xs text-ink-3">{props.label}</div>
        <div className="mt-1 text-2xl font-semibold tabular-nums text-ink">{props.value}</div>
        {props.delta && (
          <div className={`mt-1 text-xs font-medium ${props.trend === 'down' ? 'text-warn' : 'text-ai'}`}>
            {props.trend === 'down' ? '▼' : props.trend === 'flat' ? '■' : '▲'} {props.delta}
          </div>
        )}
      </div>
    ),
    Table: ({ props }) => (
      <table className="enter w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left text-ink-3">
            {props.columns.map((c) => (
              <th key={c} className="py-1.5 pr-3 font-medium">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {props.rows.map((r, i) => (
            <tr key={i} className="border-b border-line/60 last:border-0">
              {r.map((c, j) => (
                <td key={j} className="py-1.5 pr-3 tabular-nums text-ink-2">{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    ),
    Button: ({ props, emit }) => (
      <button
        onClick={() => emit('press')}
        className={`enter rounded px-3 py-2 text-sm font-medium transition ${
          props.variant === 'secondary'
            ? 'border border-line bg-surface text-ink hover:bg-surface-2'
            : 'bg-accent text-white hover:opacity-90'
        }`}
      >
        {props.label}
      </button>
    ),
  },
  actions: { ask: async () => {} },
})

/** Incrementally compile a (possibly partial) JSONL stream into a spec. */
export function compileJsonl(text: string): Spec | null {
  const c = createSpecStreamCompiler<Spec>()
  // Only complete lines are applied; a trailing partial line is held back by the compiler.
  const { result } = c.push(text)
  const spec = result as Spec | null
  // Mid-stream the root id can arrive before any elements; render nothing until the root element exists.
  return spec?.root && spec.elements?.[spec.root] ? ({ ...spec } as Spec) : null
}

export const JsonRenderView = memo(function JsonRenderView({
  text,
  streaming,
  onAction,
}: {
  text: string
  streaming: boolean
  onAction: (name: string, params: unknown) => void
}) {
  const spec = useMemo(() => {
    try {
      return compileJsonl(text)
    } catch {
      return null
    }
  }, [text])
  const handlers = useMemo(() => ({ ask: (p: unknown) => onAction('ask', p) }), [onAction])
  return (
    <JSONUIProvider registry={registry} handlers={handlers}>
      <Renderer spec={spec} registry={registry} loading={streaming} />
    </JSONUIProvider>
  )
})
