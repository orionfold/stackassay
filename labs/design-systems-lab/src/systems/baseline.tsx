/** The neutral catalog as careful hand-written semantic HTML and Tailwind: what "no design system" looks like. */
import './baseline.css'
import { defineRegistry } from '@json-render/react'
import { useId, type ReactNode } from 'react'
import { catalog } from '../catalog/catalog'
import { initialsOf } from './initials'

const gap = { sm: 'gap-2', md: 'gap-3', lg: 'gap-5' } as const
const tone = { neutral: 'bg-gray-100 text-gray-800', success: 'bg-green-100 text-green-800', attention: 'bg-amber-100 text-amber-900', danger: 'bg-red-100 text-red-800', accent: 'bg-blue-100 text-blue-800' } as const
const banner = { info: 'border-blue-300 bg-blue-50', success: 'border-green-300 bg-green-50', warning: 'border-amber-300 bg-amber-50', critical: 'border-red-300 bg-red-50' } as const

function Labelled({ label, render }: { label: string; render: (id: string) => ReactNode }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-gray-900">{label}</label>
      {render(id)}
    </div>
  )
}

export const { registry } = defineRegistry(catalog, {
  components: {
    Page: ({ props, children }) => (
      <main className="flex flex-col gap-5">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{props.title}</h1>
          {props.description && <p className="text-gray-600">{props.description}</p>}
        </div>
        {children}
      </main>
    ),
    Stack: ({ props, children }) => <div className={`flex flex-wrap ${props.direction === 'horizontal' ? 'flex-row items-center' : 'flex-col'} ${gap[props.gap ?? 'md']}`}>{children}</div>,
    Card: ({ props, children }) => (
      <section className="flex flex-col gap-3 rounded border border-gray-300 bg-white p-4">
        {props.title && <h2 className="font-semibold text-gray-900">{props.title}</h2>}
        {children}
      </section>
    ),
    Heading: ({ props }) => (props.level === '3' ? <h3 className="font-semibold text-gray-900">{props.text}</h3> : <h2 className="text-lg font-semibold text-gray-900">{props.text}</h2>),
    Text: ({ props }) => <p className={props.tone === 'muted' ? 'text-gray-600' : 'text-gray-900'}>{props.text}</p>,
    Button: ({ props, emit }) => (
      <div>
        <button
          type="button"
          onClick={() => emit('press')}
          className={`rounded-md px-3 py-1.5 text-sm font-medium ${props.variant === 'danger' ? 'bg-red-700 text-white' : props.variant === 'secondary' ? 'border border-gray-400 bg-white text-gray-900' : 'bg-blue-700 text-white'}`}
        >
          {props.label}
        </button>
      </div>
    ),
    Link: ({ props }) => <a href={props.href} className="text-blue-700 underline">{props.text}</a>,
    TextInput: ({ props }) => <Labelled label={props.label} render={(id) => <input id={id} defaultValue={props.value ?? undefined} placeholder={props.placeholder ?? undefined} className="rounded-md border border-gray-400 px-2 py-1" />} />,
    Select: ({ props }) => <Labelled label={props.label} render={(id) => <select id={id} className="rounded-md border border-gray-400 px-2 py-1">{props.options.map((o) => <option key={o}>{o}</option>)}</select>} />,
    Checkbox: ({ props }) => (
      <label className="inline-flex items-center gap-2 text-gray-900">
        <input type="checkbox" defaultChecked={props.checked ?? false} /> {props.label}
      </label>
    ),
    Banner: ({ props }) => (
      <div role={props.tone === 'critical' ? 'alert' : 'status'} className={`rounded-md border p-3 ${banner[props.tone]}`}>
        <p className="font-semibold text-gray-900">{props.title}</p>
        {props.body && <p className="text-sm text-gray-800">{props.body}</p>}
      </div>
    ),
    Badge: ({ props }) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${tone[props.tone ?? 'neutral']}`}>{props.text}</span>,
    ProgressBar: ({ props }) => <Labelled label={props.label} render={(id) => <progress id={id} max={100} value={props.value} className="w-full" />} />,
    Table: ({ props }) => (
      <table className="w-full text-left text-sm">
        <caption className="pb-2 text-left font-semibold text-gray-900">{props.caption}</caption>
        <thead>
          <tr className="border-b border-gray-300 text-gray-600">{props.columns.map((c) => <th key={c} scope="col" className="py-1 pr-3 font-medium">{c}</th>)}</tr>
        </thead>
        <tbody>
          {props.rows.map((r, i) => <tr key={i} className="border-b border-gray-200">{r.map((c, j) => <td key={j} className="py-1 pr-3 text-gray-900">{c}</td>)}</tr>)}
        </tbody>
      </table>
    ),
    Avatar: ({ props }) => <span role="img" aria-label={props.name} className="inline-grid size-8 place-items-center rounded-full bg-blue-100 text-xs font-semibold text-blue-900">{initialsOf(props.name)}</span>,
  },
  actions: { press: async () => {} },
})

export function Provider({ children }: { children: ReactNode }) {
  return <div className="font-sans text-base">{children}</div>
}
