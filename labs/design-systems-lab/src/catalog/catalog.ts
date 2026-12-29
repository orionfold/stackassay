/**
 * One neutral catalog (json-render, Vercel Labs, Apache-2.0) that every design system implements. The model composes
 * against these 15 components; each system's registry decides what they look like. This is the generative UI track's
 * "catalog / design system" layer, made swappable.
 */
import { defineCatalog } from '@json-render/core'
import { schema } from '@json-render/react/schema'
import { z } from 'zod'

const tone = z.enum(['neutral', 'success', 'attention', 'danger', 'accent'])

export const catalog = defineCatalog(schema, {
  components: {
    Page: { props: z.object({ title: z.string(), description: z.string().nullable() }), slots: ['default'], description: 'Top-level page: a title, an optional description, then children stacked vertically' },
    Stack: { props: z.object({ direction: z.enum(['vertical', 'horizontal']).nullable(), gap: z.enum(['sm', 'md', 'lg']).nullable() }), slots: ['default'], description: 'Lays children out in a column (default) or a wrapping row' },
    Card: { props: z.object({ title: z.string().nullable() }), slots: ['default'], description: 'A bordered container with an optional title' },
    Heading: { props: z.object({ text: z.string(), level: z.enum(['2', '3']).nullable() }), description: 'A section heading (level 2 or 3)' },
    Text: { props: z.object({ text: z.string(), tone: z.enum(['default', 'muted']).nullable() }), description: 'A paragraph of body text' },
    Button: { props: z.object({ label: z.string(), variant: z.enum(['primary', 'secondary', 'danger']).nullable() }), description: "A button; emits 'press'" },
    Link: { props: z.object({ text: z.string(), href: z.string() }), description: 'An inline link' },
    TextInput: { props: z.object({ label: z.string(), placeholder: z.string().nullable(), value: z.string().nullable() }), description: 'A labelled single-line text field' },
    Select: { props: z.object({ label: z.string(), options: z.array(z.string()) }), description: 'A labelled dropdown of options' },
    Checkbox: { props: z.object({ label: z.string(), checked: z.boolean().nullable() }), description: 'A labelled checkbox' },
    Banner: { props: z.object({ tone: z.enum(['info', 'success', 'warning', 'critical']), title: z.string(), body: z.string().nullable() }), description: 'A status message banner' },
    Badge: { props: z.object({ text: z.string(), tone: tone.nullable() }), description: 'A small status label' },
    ProgressBar: { props: z.object({ label: z.string(), value: z.number() }), description: 'A labelled progress bar, value 0–100' },
    Table: { props: z.object({ caption: z.string(), columns: z.array(z.string()), rows: z.array(z.array(z.string())) }), description: 'A data table with a caption; rows are arrays of cell strings' },
    Avatar: { props: z.object({ name: z.string() }), description: 'A round avatar showing a person’s initials' },
  },
  actions: {
    press: { params: z.object({ id: z.string() }), description: 'A button was pressed' },
  },
})

export const COMPONENTS = Object.keys(catalog.data.components) as (keyof typeof catalog.data.components)[]
export type ComponentName = (typeof COMPONENTS)[number]
