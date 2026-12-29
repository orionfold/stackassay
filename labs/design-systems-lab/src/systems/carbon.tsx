/** The neutral catalog, implemented with IBM Carbon (@carbon/react + @carbon/styles, White theme). */
import '@carbon/styles/css/styles.css'
import { defineRegistry } from '@json-render/react'
import {
  Button, Checkbox, Heading, InlineNotification, Link, ProgressBar, Section, Select, SelectItem, Stack, Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow, Tag, TextInput, Tile,
} from '@carbon/react'
import { useId, type ReactNode } from 'react'
import { catalog } from '../catalog/catalog'
import { initialsOf } from './initials'

const gap = { sm: 3, md: 5, lg: 7 } as const
const tag = { neutral: 'gray', success: 'green', attention: 'warm-gray', danger: 'red', accent: 'blue' } as const
const kind = { info: 'info', success: 'success', warning: 'warning', critical: 'error' } as const

function Field({ render }: { render: (id: string) => ReactNode }) {
  return <>{render(useId())}</>
}

export const { registry } = defineRegistry(catalog, {
  components: {
    Page: ({ props, children }) => (
      <main>
        <Section level={1}>
          <Stack gap={7}>
            <div>
              <Heading>{props.title}</Heading>
              {props.description && <p className="cds--body-01" style={{ color: 'var(--cds-text-secondary)' }}>{props.description}</p>}
            </div>
            <Section level={2}>
              <Stack gap={6}>{children}</Stack>
            </Section>
          </Stack>
        </Section>
      </main>
    ),
    Stack: ({ props, children }) => (
      <Stack orientation={props.direction === 'horizontal' ? 'horizontal' : 'vertical'} gap={gap[props.gap ?? 'md']} style={props.direction === 'horizontal' ? { alignItems: 'center', flexWrap: 'wrap' } : undefined}>
        {children}
      </Stack>
    ),
    Card: ({ props, children }) => (
      <Tile>
        <Section>
          <Stack gap={5}>
            {props.title && <Heading>{props.title}</Heading>}
            {children}
          </Stack>
        </Section>
      </Tile>
    ),
    Heading: ({ props }) => <Heading>{props.text}</Heading>,
    Text: ({ props }) => <p className="cds--body-01" style={props.tone === 'muted' ? { color: 'var(--cds-text-secondary)' } : undefined}>{props.text}</p>,
    Button: ({ props, emit }) => (
      <div>
        <Button kind={props.variant === 'danger' ? 'danger' : props.variant === 'secondary' ? 'secondary' : 'primary'} onClick={() => emit('press')}>{props.label}</Button>
      </div>
    ),
    Link: ({ props }) => <Link href={props.href}>{props.text}</Link>,
    TextInput: ({ props }) => <Field render={(id) => <TextInput id={id} labelText={props.label} defaultValue={props.value ?? undefined} placeholder={props.placeholder ?? undefined} />} />,
    Select: ({ props }) => (
      <Field render={(id) => <Select id={id} labelText={props.label}>{props.options.map((o) => <SelectItem key={o} value={o} text={o} />)}</Select>} />
    ),
    Checkbox: ({ props }) => <Field render={(id) => <Checkbox id={id} labelText={props.label} defaultChecked={props.checked ?? false} />} />,
    Banner: ({ props }) => <InlineNotification kind={kind[props.tone]} title={props.title} subtitle={props.body ?? undefined} hideCloseButton lowContrast />,
    Badge: ({ props }) => <Tag type={tag[props.tone ?? 'neutral']}>{props.text}</Tag>,
    ProgressBar: ({ props }) => <ProgressBar label={props.label} value={props.value} />,
    Table: ({ props }) => (
      <Table aria-label={props.caption}>
        <TableHead>
          <TableRow>{props.columns.map((c) => <TableHeader key={c}>{c}</TableHeader>)}</TableRow>
        </TableHead>
        <TableBody>
          {props.rows.map((r, i) => <TableRow key={i}>{r.map((c, j) => <TableCell key={j}>{c}</TableCell>)}</TableRow>)}
        </TableBody>
      </Table>
    ),
    Avatar: ({ props }) => (
      <span role="img" aria-label={props.name} style={{ display: 'inline-grid', placeItems: 'center', width: '2rem', height: '2rem', borderRadius: '50%', background: 'var(--cds-layer-accent-01)', color: 'var(--cds-text-primary)', fontSize: 'var(--cds-label-01-font-size, 0.75rem)' }}>
        {initialsOf(props.name)}
      </span>
    ),
  },
  actions: { press: async () => {} },
})

export function Provider({ children }: { children: ReactNode }) {
  return <div className="cds--white">{children}</div>
}
