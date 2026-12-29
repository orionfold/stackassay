/**
 * A2UI v0.9 (Google, Apache-2.0) — JSON messages (createSurface / updateComponents /
 * updateDataModel) against a negotiated catalog. Structure and data are separate:
 * components bind to a per-surface data model by JSON Pointer path.
 */
import { A2uiSurface } from '@a2ui/react/v0_9'
import { MessageProcessor, type A2uiMessage } from '@a2ui/web_core/v0_9'
import { basicCatalog } from '@a2ui/web_core/v0_9/basic_catalog'
import { memo, useEffect, useRef, useState } from 'react'

const S = 'dash'
const msg = (m: object) => JSON.stringify({ version: 'v0.9', ...m })

/** Streamed as JSONL: structure arrives in chunks first, then data fills the bindings. */
export const A2UI_SAMPLE =
  [
    msg({ createSurface: { surfaceId: S, catalogId: basicCatalog.id } }),
    msg({
      updateComponents: {
        surfaceId: S,
        components: [
          { id: 'root', component: 'Column', children: ['title', 'subtitle', 'kpis', 'regionsCard', 'actions'] },
          { id: 'title', component: 'Text', text: 'Q3 Performance — Northwind Coffee', variant: 'h3' },
          { id: 'subtitle', component: 'Text', text: 'Jul–Sep 2026, 212 stores', variant: 'caption' },
          { id: 'kpis', component: 'Row', children: ['c1', 'c2', 'c3'] },
        ],
      },
    }),
    msg({
      updateComponents: {
        surfaceId: S,
        components: [
          { id: 'c1', component: 'Card', child: 'k1' },
          { id: 'k1', component: 'Column', children: ['k1l', 'k1v', 'k1d'] },
          { id: 'k1l', component: 'Text', text: 'Revenue', variant: 'caption' },
          { id: 'k1v', component: 'Text', text: { path: '/kpi/revenue' }, variant: 'h3' },
          { id: 'k1d', component: 'Text', text: { path: '/kpi/revenueDelta' }, variant: 'caption' },
          { id: 'c2', component: 'Card', child: 'k2' },
          { id: 'k2', component: 'Column', children: ['k2l', 'k2v', 'k2d'] },
          { id: 'k2l', component: 'Text', text: 'Orders', variant: 'caption' },
          { id: 'k2v', component: 'Text', text: { path: '/kpi/orders' }, variant: 'h3' },
          { id: 'k2d', component: 'Text', text: { path: '/kpi/ordersDelta' }, variant: 'caption' },
          { id: 'c3', component: 'Card', child: 'k3' },
          { id: 'k3', component: 'Column', children: ['k3l', 'k3v', 'k3d'] },
          { id: 'k3l', component: 'Text', text: 'Avg ticket', variant: 'caption' },
          { id: 'k3v', component: 'Text', text: { path: '/kpi/ticket' }, variant: 'h3' },
          { id: 'k3d', component: 'Text', text: { path: '/kpi/ticketDelta' }, variant: 'caption' },
        ],
      },
    }),
    msg({
      updateComponents: {
        surfaceId: S,
        components: [
          { id: 'regionsCard', component: 'Card', child: 'regionsCol' },
          { id: 'regionsCol', component: 'Column', children: ['regionsTitle', 'regionList'] },
          { id: 'regionsTitle', component: 'Text', text: 'Revenue by region', variant: 'h5' },
          { id: 'regionList', component: 'List', children: { componentId: 'regionRow', path: '/regions' } },
          { id: 'regionRow', component: 'Row', children: ['rName', 'rRev', 'rQoq'] },
          { id: 'rName', component: 'Text', text: { path: 'region' } },
          { id: 'rRev', component: 'Text', text: { path: 'revenue' } },
          { id: 'rQoq', component: 'Text', text: { path: 'qoq' }, variant: 'caption' },
          { id: 'actions', component: 'Row', children: ['b1', 'b2'] },
          { id: 'b1t', component: 'Text', text: 'Drill into Pacific NW' },
          {
            id: 'b1',
            component: 'Button',
            child: 'b1t',
            variant: 'primary',
            action: { event: { name: 'ask', context: { message: 'Drill into the Pacific NW region' } } },
          },
          { id: 'b2t', component: 'Text', text: 'Export CSV' },
          {
            id: 'b2',
            component: 'Button',
            child: 'b2t',
            action: { event: { name: 'ask', context: { message: 'Export the region table as CSV' } } },
          },
        ],
      },
    }),
    msg({
      updateDataModel: {
        surfaceId: S,
        path: '/',
        value: {
          kpi: {
            revenue: '$4.82M',
            revenueDelta: '▲ 12.4% QoQ',
            orders: '612k',
            ordersDelta: '▲ 6.1% QoQ',
            ticket: '$7.88',
            ticketDelta: '▲ 5.9% QoQ',
          },
          regions: [
            { region: 'Pacific NW', revenue: '$1.64M', qoq: '+18%' },
            { region: 'California', revenue: '$1.31M', qoq: '+9%' },
            { region: 'Mountain', revenue: '$0.98M', qoq: '+11%' },
            { region: 'Texas', revenue: '$0.89M', qoq: '+7%' },
          ],
        },
      },
    }),
  ].join('\n') + '\n'

export const A2UI_SYSTEM_PROMPT = `You are a generative UI engine speaking the A2UI v0.9 protocol.
Respond ONLY with JSONL: one complete JSON message per line, no prose, no code fences.

Messages (every message has "version":"v0.9"):
1. {"version":"v0.9","createSurface":{"surfaceId":"dash","catalogId":"${basicCatalog.id}"}}  — always first.
2. {"version":"v0.9","updateComponents":{"surfaceId":"dash","components":[...]}} — add/replace components. Send several of these, each with a few components, so the UI can render progressively.
3. {"version":"v0.9","updateDataModel":{"surfaceId":"dash","path":"/","value":{...}}} — set data the components bind to. Send last.

Components are a FLAT list: {"id":"...","component":"<Type>", ...props}. Exactly one must have id "root".
Children are referenced by id: "children":["a","b"] for Row/Column/List, "child":"id" for Card and Button.
A templated list repeats one component over an array: "children":{"componentId":"rowId","path":"/items"}; inside the template, paths are relative to the item (e.g. {"path":"name"}).
Any dynamic value may be a literal or a data binding {"path":"/json/pointer"}.

Basic catalog:
- Layout: Column, Row, List, Card(child), Tabs, Modal, Divider
- Content: Text(text, variant: h1|h2|h3|h4|h5|caption|body), Image(url), Icon(name)
- Input: Button(child, variant: default|primary|borderless, action), TextField, CheckBox, ChoicePicker, Slider, DateTimeInput
Button action: {"event":{"name":"ask","context":{"message":"<what the user wants next>"}}}`

export const A2uiView = memo(function A2uiView({
  text,
  onAction,
}: {
  text: string
  onAction: (name: string, context: unknown) => void
}) {
  const onActionRef = useRef(onAction)
  onActionRef.current = onAction
  const [state, setState] = useState(() => makeProcessor(onActionRef))
  const [, force] = useState(0)

  useEffect(() => {
    const lines = text.split('\n')
    const complete = text.endsWith('\n') ? lines.slice(0, -1) : lines.slice(0, -1)
    let s = state
    if (complete.length < s.applied) {
      // Stream restarted — rebuild processor.
      s = makeProcessor(onActionRef)
      setState(s)
    }
    for (let i = s.applied; i < complete.length; i++) {
      const line = complete[i].trim()
      if (!line) continue
      try {
        s.processor.processMessages([JSON.parse(line) as A2uiMessage])
      } catch (e) {
        console.warn('[a2ui] bad message', e)
      }
    }
    s.applied = complete.length
    force((n) => n + 1)
  }, [text, state])

  const surfaces = [...state.processor.model.surfacesMap.values()]
  return (
    <div className="a2ui-host">
      {surfaces.map((s) => (
        // web_core resolves zod 3 while @a2ui/react's types see zod 4: a type-only mismatch.
        <A2uiSurface key={s.id} surface={s as unknown as Parameters<typeof A2uiSurface>[0]['surface']} />
      ))}
    </div>
  )
})

function makeProcessor(ref: { current: (name: string, ctx: unknown) => void }) {
  return {
    processor: new MessageProcessor([basicCatalog], (action) =>
      ref.current(action.name, action.context),
    ),
    applied: 0,
  }
}
