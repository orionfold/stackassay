/** The neutral catalog, implemented with GitHub Primer (@primer/react + Primer Primitives tokens). */
import '@primer/primitives/dist/css/primitives.css'
import '@primer/primitives/dist/css/functional/themes/light.css'
import { defineRegistry } from '@json-render/react'
import { Avatar, Banner, BaseStyles, Button, Checkbox, FormControl, Heading, Label, Link, ProgressBar, Select, Stack, Text, TextInput, ThemeProvider } from '@primer/react'
import type { ReactNode } from 'react'
import { catalog } from '../catalog/catalog'
import { initialsSvg } from './initials'

const gap = { sm: 'condensed', md: 'normal', lg: 'spacious' } as const
const label = { neutral: 'secondary', success: 'success', attention: 'attention', danger: 'danger', accent: 'accent' } as const
const banner = { info: 'info', success: 'success', warning: 'warning', critical: 'critical' } as const
const cell = { padding: 'var(--space-sm) var(--space-md)', borderBottom: 'var(--borderWidth-thin) solid var(--borderColor-muted)', textAlign: 'left' } as const

export const { registry } = defineRegistry(catalog, {
  components: {
    Page: ({ props, children }) => (
      <Stack gap="spacious" as="main">
        <div>
          <Heading as="h1" variant="large">{props.title}</Heading>
          {props.description && <Text as="p" style={{ color: 'var(--fgColor-muted)' }}>{props.description}</Text>}
        </div>
        {children}
      </Stack>
    ),
    Stack: ({ props, children }) => (
      <Stack direction={props.direction ?? 'vertical'} gap={gap[props.gap ?? 'md']} wrap="wrap" align={props.direction === 'horizontal' ? 'center' : 'stretch'}>
        {children}
      </Stack>
    ),
    Card: ({ props, children }) => (
      <section style={{ border: 'var(--borderWidth-thin) solid var(--borderColor-default)', borderRadius: 'var(--borderRadius-large)', padding: 'var(--space-lg)', background: 'var(--bgColor-default)' }}>
        {props.title && <Heading as="h2" variant="small" style={{ marginBottom: 'var(--space-md)' }}>{props.title}</Heading>}
        <Stack gap="normal">{children}</Stack>
      </section>
    ),
    Heading: ({ props }) => <Heading as={props.level === '3' ? 'h3' : 'h2'} variant="medium">{props.text}</Heading>,
    Text: ({ props }) => <Text as="p" style={props.tone === 'muted' ? { color: 'var(--fgColor-muted)' } : undefined}>{props.text}</Text>,
    Button: ({ props, emit }) => (
      <div>
        <Button variant={props.variant === 'danger' ? 'danger' : props.variant === 'primary' ? 'primary' : 'default'} onClick={() => emit('press')}>{props.label}</Button>
      </div>
    ),
    Link: ({ props }) => <Link href={props.href}>{props.text}</Link>,
    TextInput: ({ props }) => (
      <FormControl>
        <FormControl.Label>{props.label}</FormControl.Label>
        <TextInput defaultValue={props.value ?? undefined} placeholder={props.placeholder ?? undefined} block />
      </FormControl>
    ),
    Select: ({ props }) => (
      <FormControl>
        <FormControl.Label>{props.label}</FormControl.Label>
        <Select>
          {props.options.map((o) => <Select.Option key={o} value={o}>{o}</Select.Option>)}
        </Select>
      </FormControl>
    ),
    Checkbox: ({ props }) => (
      <FormControl>
        <Checkbox defaultChecked={props.checked ?? false} />
        <FormControl.Label>{props.label}</FormControl.Label>
      </FormControl>
    ),
    Banner: ({ props }) => <Banner title={props.title} description={props.body ?? undefined} variant={banner[props.tone]} hideTitle={false} />,
    Badge: ({ props }) => <Label variant={label[props.tone ?? 'neutral']}>{props.text}</Label>,
    ProgressBar: ({ props }) => (
      <div>
        <Text as="p" size="small" style={{ color: 'var(--fgColor-muted)', marginBottom: 'var(--space-xs)' }}>{props.label}</Text>
        <ProgressBar progress={props.value} aria-label={props.label} />
      </div>
    ),
    Table: ({ props }) => (
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-body-size-medium)' }}>
        <caption style={{ textAlign: 'left', fontWeight: 'var(--base-text-weight-semibold)', paddingBottom: 'var(--space-sm)' }}>{props.caption}</caption>
        <thead>
          <tr>{props.columns.map((c) => <th key={c} scope="col" style={{ ...cell, color: 'var(--fgColor-muted)' }}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {props.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} style={cell}>{c}</td>)}</tr>)}
        </tbody>
      </table>
    ),
    Avatar: ({ props }) => <Avatar src={initialsSvg(props.name, '#ddf4ff', '#0969da')} alt={props.name} size={32} />,
  },
  actions: { press: async () => {} },
})

export function Provider({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider colorMode="light">
      <BaseStyles>{children}</BaseStyles>
    </ThemeProvider>
  )
}
