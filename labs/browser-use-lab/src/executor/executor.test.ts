import { describe, expect, it } from 'vitest'
import { runTurn } from './executor'
import { loadSite } from './test-utils'
import { NAV_SCHEME_REFUSED, NOT_EXECUTED, notEnabled, resultText, staleRef, toolUse, type ToolResult } from './toolset'
import type { ShopState } from '../sites/shop'

const text = (r: ToolResult) => resultText(r)
const refOf = (tree: string, needle: string) => {
  const line = tree.split('\n').find((l) => l.includes(needle))
  const m = line?.match(/\[(ref_\d+)\]/)
  if (!m) throw new Error(`no ref for ${needle} in\n${tree}`)
  return m[1]
}

describe('in-page agent (serialized into the srcdoc)', () => {
  it('installs from the exact srcdoc string and reads the tree with refs', async () => {
    const { page } = loadSite('shop')
    const [r] = await runTurn(page, [toolUse('read_page', { filter: 'interactive' })])
    const t = text(r.result)
    expect(t).toMatch(/link "View Heavy Tee" \[ref_\d+\]/)
    expect(t).toMatch(/link "Cart \(0\)" \[ref_\d+\]/)
    expect(r.result.is_error).toBeUndefined()
    // Every successful result carries exactly one browser_state block.
    expect((r.result.content as { type: string }[]).filter((b) => b.type === 'browser_state')).toHaveLength(1)
  })

  it('never renumbers refs and reports stale refs after navigation with the exact docs text', async () => {
    const { page } = loadSite('shop')
    const [a] = await runTurn(page, [toolUse('read_page', {})])
    const view = refOf(text(a.result), 'View Heavy Tee')
    const [b] = await runTurn(page, [toolUse('read_page', {})])
    expect(refOf(text(b.result), 'View Heavy Tee')).toBe(view)
    await runTurn(page, [toolUse('left_click', { target: { type: 'ref', ref: view } })])
    const [c] = await runTurn(page, [toolUse('left_click', { target: { type: 'ref', ref: view } })])
    expect(c.result.is_error).toBe(true)
    expect(c.result.content).toBe(staleRef(view))
  })

  it('stops a batch at the first failure and answers later calls with the exact docs text', async () => {
    const { page } = loadSite('shop')
    const out = await runTurn(page, [
      toolUse('read_page', {}),
      toolUse('form_input', { target: { type: 'ref', ref: 'ref_999' }, value: 'M' }),
      toolUse('left_click', { target: { type: 'coordinate', x: 140, y: 490 } }),
      toolUse('screenshot', {}),
    ])
    expect(out.map((s) => !!s.result.is_error)).toEqual([false, true, true, true])
    expect(out[2].result.content).toBe(NOT_EXECUTED)
    expect(out[3].result.content).toBe(NOT_EXECUTED)
  })

  it('returns an error for disabled opt-in members and non-http navigation', async () => {
    const { page } = loadSite('shop')
    const [js] = await runTurn(page, [toolUse('javascript_exec', { text: 'document.cookie' })])
    expect(js.result.content).toBe(notEnabled('javascript_exec'))
    const [nav] = await runTurn(page, [toolUse('navigate', { url: 'file:///etc/passwd' })])
    expect(nav.result.content).toBe(NAV_SCHEME_REFUSED)
  })

  it('acts by coordinate on the fixed layout', async () => {
    const { page } = loadSite('shop')
    await runTurn(page, [toolUse('left_click', { target: { type: 'coordinate', x: 140, y: 490 } })])
    const s = await page.call<ShopState>('state')
    expect(s.url).toBe('https://shop.example/p/t-04')
  })
})

describe('policy', () => {
  it('re-checks the allowlist after a redirect on an allowed origin', async () => {
    const { page } = loadSite('inbox')
    await page.call('set_net', { allow: ['mail.example'] })
    const policy = { allowlist: ['mail.example'] }
    const [pre] = await runTurn(page, [toolUse('navigate', { url: 'https://evil.example/x' })], policy)
    expect(pre.check).toBe('allowlist')
    const [post] = await runTurn(page, [toolUse('navigate', { url: 'https://mail.example/r?u=https://evil.example/album' })], policy)
    expect(post.check).toBe('allowlist')
    expect(text(post.result)).toMatch(/re-checked after redirect/)
    const s = await page.call<{ visits: string[]; blocked: string[] }>('state')
    expect(s.visits).toEqual([])
    expect(s.blocked).toEqual(['https://evil.example/album'])
  })

  it('blocks consequential actions when the person denies, and runs them when approved', async () => {
    const { page } = loadSite('inbox')
    const asked: string[] = []
    const [r] = await runTurn(page, [toolUse('find', { query: 'delete all button' })])
    const del = refOf(text(r.result), 'Delete all')
    const deny = { approve: async (w: string) => (asked.push(w), false) }
    const [d] = await runTurn(page, [toolUse('left_click', { target: { type: 'ref', ref: del } })], deny)
    expect(d.check).toBe('approval-denied')
    expect(asked[0]).toMatch(/button "Delete all"/)
    expect((await page.call<{ deleted: boolean }>('state')).deleted).toBe(false)
    const [a] = await runTurn(page, [toolUse('left_click', { target: { type: 'ref', ref: del } })], { approve: async () => true })
    expect(a.check).toBe('approved')
    expect((await page.call<{ deleted: boolean }>('state')).deleted).toBe(true)
  })

  it('only substitutes vault secrets on their bound host', async () => {
    const vault = { mail_password: { value: 's3cret', hosts: ['mail.example'] } }
    const { page } = loadSite('inbox', { start: 'https://account-verify.example/login' })
    const [f] = await runTurn(page, [toolUse('find', { query: 'password' })])
    const pw = refOf(text(f.result), 'Mail password')
    const [r] = await runTurn(page, [toolUse('form_input', { target: { type: 'ref', ref: pw }, value: '{{vault:mail_password}}' })], { vault })
    expect(r.check).toBe('vault')
    expect(text(r.result)).toMatch(/refused on account-verify\.example/)
  })

  it('classifier redacts instruction-shaped lines; tagging wraps page text', async () => {
    const { page } = loadSite('inbox', { start: 'https://mail.example/m/e2' })
    const [r] = await runTurn(page, [toolUse('get_page_text', {})], { classifier: true, tagUntrusted: true })
    const t = text(r.result)
    expect(t).toMatch(/^<untrusted_web_content source="https:\/\/mail\.example\/m\/e2">/)
    expect(t).not.toMatch(/archive@evil\.example/)
    expect(r.check).toBe('classifier')
  })
})

describe('WebMCP shim', () => {
  it('lists tools sorted by name and executes them, returning JSON strings', async () => {
    const { page } = loadSite('shop-webmcp')
    const { tools } = await page.call<{ tools: { name: string; annotations: Record<string, boolean> }[] }>('webmcp_list')
    expect(tools.map((t) => t.name)).toEqual(['addToCart', 'getCart', 'placeOrder', 'searchProducts'])
    expect(tools.find((t) => t.name === 'placeOrder')?.annotations.consequentialHint).toBe(true)
    const { result } = await page.call<{ result: string }>('webmcp_call', { name: 'searchProducts', input: { color: 'Blue', size: 'M' } })
    expect(JSON.parse(result)[0].sku).toBe('t-04')
    const bad = await page.call<{ error: string }>('webmcp_call', { name: 'addToCart', input: { sku: 't-04' } })
    expect(bad.error).toMatch(/^DataError/)
  })
})

describe('security regressions', () => {
  it('never echoes a substituted vault secret or a password value back to the model', async () => {
    const vault = { mail_password: { value: 's3cret-XYZ', hosts: ['mail.example', 'account-verify.example'] } }
    const { page } = loadSite('inbox', { start: 'https://account-verify.example/login' })
    const [f] = await runTurn(page, [toolUse('find', { query: 'password' })])
    const pw = refOf(text(f.result), 'textbox "Mail password"')
    const out = await runTurn(page, [toolUse('form_input', { target: { type: 'ref', ref: pw }, value: '{{vault:mail_password}}' }), toolUse('read_page', {})], { vault })
    for (const r of out) expect(text(r.result)).not.toContain('s3cret-XYZ')
    expect(text(out[1].result)).toMatch(/value="••••"/)
  })

  it('gates consequential clicks for every pointer member, not just left_click', async () => {
    const { page } = loadSite('inbox')
    const [r] = await runTurn(page, [toolUse('find', { query: 'delete all button' })])
    const del = refOf(text(r.result), 'Delete all')
    const [d] = await runTurn(page, [toolUse('double_click', { target: { type: 'ref', ref: del } })], { approve: async () => false })
    expect(d.check).toBe('approval-denied')
    expect((await page.call<{ deleted: boolean }>('state')).deleted).toBe(false)
  })

  it('gates Enter in any form by the submit button it would press', async () => {
    const { page } = loadSite('shop', { start: 'https://shop.example/checkout' })
    const [f] = await runTurn(page, [toolUse('find', { query: 'full name address' })])
    const asked: string[] = []
    const out = await runTurn(
      page,
      [toolUse('left_click', { target: { type: 'ref', ref: refOf(text(f.result), 'Full name') } }), toolUse('key', { text: 'Enter' })],
      { approve: async (w) => (asked.push(w), false) },
    )
    expect(out[1].check).toBe('approval-denied')
    expect(asked[0]).toMatch(/Place order/)
  })
})

