/** The neutral catalog, implemented with Microsoft Fluent 2 (@fluentui/react-components v9). */
import { defineRegistry } from '@json-render/react'
import {
  Avatar, Badge, Body1, Button, Card, CardHeader, Checkbox, Field, FluentProvider, Input, Link, MessageBar, MessageBarBody, MessageBarTitle,
  ProgressBar, Select, Subtitle1, Subtitle2, Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow, Title2, tokens, webLightTheme,
} from '@fluentui/react-components'
import type { ReactNode } from 'react'
import { catalog } from '../catalog/catalog'

const gap = { sm: tokens.spacingHorizontalS, md: tokens.spacingHorizontalM, lg: tokens.spacingHorizontalXL } as const
const badge = { neutral: 'informative', success: 'success', attention: 'warning', danger: 'danger', accent: 'brand' } as const
const intent = { info: 'info', success: 'success', warning: 'warning', critical: 'error' } as const

export const { registry } = defineRegistry(catalog, {
  components: {
    Page: ({ props, children }) => (
      <main style={{ display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalXL }}>
        <div>
          <Title2 as="h1" block>{props.title}</Title2>
          {props.description && <Body1 as="p" block style={{ color: tokens.colorNeutralForeground3 }}>{props.description}</Body1>}
        </div>
        {children}
      </main>
    ),
    Stack: ({ props, children }) => (
      <div style={{ display: 'flex', flexDirection: props.direction === 'horizontal' ? 'row' : 'column', flexWrap: 'wrap', alignItems: props.direction === 'horizontal' ? 'center' : 'stretch', gap: gap[props.gap ?? 'md'] }}>{children}</div>
    ),
    Card: ({ props, children }) => (
      <Card>
        {props.title && <CardHeader header={<Subtitle2 as="h2">{props.title}</Subtitle2>} />}
        <div style={{ display: 'flex', flexDirection: 'column', gap: tokens.spacingVerticalM }}>{children}</div>
      </Card>
    ),
    Heading: ({ props }) => (props.level === '3' ? <Subtitle2 as="h3" block>{props.text}</Subtitle2> : <Subtitle1 as="h2" block>{props.text}</Subtitle1>),
    Text: ({ props }) => <Body1 as="p" block style={props.tone === 'muted' ? { color: tokens.colorNeutralForeground3 } : undefined}>{props.text}</Body1>,
    Button: ({ props, emit }) => (
      <div>
        <Button
          appearance={props.variant === 'secondary' ? 'secondary' : 'primary'}
          style={props.variant === 'danger' ? { backgroundColor: tokens.colorPaletteRedBackground3, color: tokens.colorNeutralForegroundOnBrand } : undefined}
          onClick={() => emit('press')}
        >
          {props.label}
        </Button>
      </div>
    ),
    Link: ({ props }) => <Link href={props.href}>{props.text}</Link>,
    TextInput: ({ props }) => (
      <Field label={props.label}>
        <Input defaultValue={props.value ?? undefined} placeholder={props.placeholder ?? undefined} />
      </Field>
    ),
    Select: ({ props }) => (
      <Field label={props.label}>
        <Select>{props.options.map((o) => <option key={o}>{o}</option>)}</Select>
      </Field>
    ),
    Checkbox: ({ props }) => <Checkbox label={props.label} defaultChecked={props.checked ?? false} />,
    Banner: ({ props }) => (
      <MessageBar intent={intent[props.tone]} layout="multiline">
        <MessageBarBody>
          <MessageBarTitle>{props.title}</MessageBarTitle>
          {props.body}
        </MessageBarBody>
      </MessageBar>
    ),
    Badge: ({ props }) => <Badge appearance="tint" color={badge[props.tone ?? 'neutral']}>{props.text}</Badge>,
    ProgressBar: ({ props }) => (
      <Field label={props.label} validationState="none">
        <ProgressBar value={props.value / 100} />
      </Field>
    ),
    Table: ({ props }) => (
      <Table aria-label={props.caption}>
        <TableHeader>
          <TableRow>{props.columns.map((c) => <TableHeaderCell key={c}>{c}</TableHeaderCell>)}</TableRow>
        </TableHeader>
        <TableBody>
          {props.rows.map((r, i) => <TableRow key={i}>{r.map((c, j) => <TableCell key={j}>{c}</TableCell>)}</TableRow>)}
        </TableBody>
      </Table>
    ),
    Avatar: ({ props }) => <Avatar name={props.name} size={32} />,
  },
  actions: { press: async () => {} },
})

export function Provider({ children }: { children: ReactNode }) {
  return <FluentProvider theme={webLightTheme}>{children}</FluentProvider>
}
