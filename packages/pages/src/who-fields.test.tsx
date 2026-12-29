import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { WhoFieldsView } from '@stackassay/lab-kit'

const known = { email: null as string | null, name: null as string | null, company: null as string | null }

const ask = [
  { key: 'name' as const, label: 'Name', required: true },
  { key: 'email' as const, label: 'Email', required: true },
  { key: 'company' as const, label: 'Company' },
]
const render = () => renderToStaticMarkup(<WhoFieldsView id="f" ask={ask} field="x" label="y" known={known} />)

/** The founder, 2026-12-08: a signed-in reader is never asked for their address, nor a name or company given once. */
describe('WhoFields', () => {
  it('asks for all three when nothing is known', () => {
    const html = render()
    expect(html).toContain('id="f-name"')
    expect(html).toContain('type="email"')
    expect(html).toContain('id="f-company"')
    expect(html).not.toContain('From ')
  })
  it('asks only for what is not known, and carries the rest as hidden values', () => {
    Object.assign(known, { email: 'ada@engines.test', name: 'Ada', company: null })
    const html = render()
    expect(html).not.toContain('type="email"')
    expect(html).not.toContain('id="f-name"')
    expect(html).toContain('id="f-company"')
    expect(html).toContain('<input type="hidden" name="email" value="ada@engines.test"/>')
    expect(html).toContain('<input type="hidden" name="name" value="Ada"/>')
    expect(html).toContain('From Ada, ada@engines.test.')
  })
})
