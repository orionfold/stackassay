/**
 * The in-page half of the executor. `installAgent` runs INSIDE the simulated site's sandboxed frame
 * (injected with `installAgent.toString()`) and does the DOM work: it snapshots the accessibility tree
 * into refs, resolves refs and coordinates to elements, and acts. The host half (`executor.ts`) owns the
 * toolset contract, batching and every policy check, and talks to this over postMessage RPC.
 *
 * In tests the same function is called directly on a happy-dom window, so it is exercised for real.
 *
 * RULE: this function must be self-contained — no references to imports or module-level values —
 * because it is serialized with Function.prototype.toString. `agent.test.ts` enforces this.
 */

export interface AgentRequest {
  op: 'exec' | 'rect' | 'state' | 'selector_of' | 'act_selector' | 'webmcp_list' | 'webmcp_call' | 'url' | 'set_net' | 'focused'
  args?: Record<string, unknown>
}

export interface ExecResponse {
  ok: boolean
  text?: string
  /** base64 PNG (no data: prefix) */
  image?: string
  url: string
  title: string
}

export interface SiteHandle {
  url: string
  title: string
  go: (url: string) => void
  state: () => unknown
}

export interface AgentOptions {
  /** Hit testing for coordinate targets. Defaults to document.elementFromPoint (tests inject a layout). */
  hit?: (x: number, y: number) => Element | null
}

export function installAgent(win: Window & typeof globalThis & { __site?: SiteHandle; __net?: (u: string) => boolean }, opts: AgentOptions = {}) {
  const doc = win.document
  // Simulated network allowlist: sites consult this before loading any page, including redirect targets.
  let allow: string[] | null = null
  win.__net = (u: string) => {
    if (!allow) return true
    let host = ''
    try {
      host = new URL(u).hostname
    } catch {
      return false
    }
    return allow.some((h) => host === h || host.endsWith('.' + h))
  }
  const site = () => win.__site as SiteHandle
  const hit = opts.hit ?? ((x: number, y: number) => doc.elementFromPoint(x, y))

  /* ---------- refs ---------- */
  let counter = 0
  let genUrl = ''
  let refOf = new WeakMap<Element, string>()
  let byRef = new Map<string, Element>()
  const history: string[] = []
  let hIndex = -1

  const sync = () => {
    const u = site().url
    if (u !== genUrl) {
      // Navigation: every ref handed out for the old page is now stale. Counter keeps going (never renumber).
      genUrl = u
      refOf = new WeakMap()
      byRef = new Map()
      if (history[hIndex] !== u) {
        history.splice(hIndex + 1)
        history.push(u)
        hIndex = history.length - 1
      }
    }
  }
  const refFor = (el: Element) => {
    let r = refOf.get(el)
    if (!r) {
      r = `ref_${++counter}`
      refOf.set(el, r)
      byRef.set(r, el)
    }
    return r
  }
  const resolveRef = (ref: string): Element | null => {
    sync()
    const el = byRef.get(ref)
    return el && el.isConnected ? el : null
  }

  /* ---------- accessibility ---------- */
  const INTERACTIVE = new Set(['link', 'button', 'textbox', 'checkbox', 'radio', 'combobox', 'searchbox', 'option', 'menuitem', 'tab', 'switch'])
  const STRUCT = new Set(['main', 'navigation', 'banner', 'contentinfo', 'form', 'list', 'listitem', 'dialog', 'region', 'article', 'table', 'row', 'group', 'radiogroup'])

  const isHidden = (el: Element) => {
    if (el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true') return true
    const st = win.getComputedStyle?.(el)
    return !!st && (st.display === 'none' || st.visibility === 'hidden')
  }
  const clean = (s: string | null | undefined, max = 120) => {
    const t = (s ?? '').replace(/\s+/g, ' ').trim()
    return t.length > max ? t.slice(0, max - 1) + '…' : t
  }
  const roleOf = (el: Element): string => {
    const explicit = el.getAttribute('role')
    if (explicit) return explicit
    const tag = el.tagName.toLowerCase()
    if (tag === 'a') return el.hasAttribute('href') ? 'link' : ''
    if (tag === 'button') return 'button'
    if (tag === 'select') return 'combobox'
    if (tag === 'textarea') return 'textbox'
    if (tag === 'input') {
      const t = (el.getAttribute('type') ?? 'text').toLowerCase()
      if (t === 'checkbox') return 'checkbox'
      if (t === 'radio') return 'radio'
      if (t === 'submit' || t === 'button') return 'button'
      if (t === 'search') return 'searchbox'
      if (t === 'hidden') return ''
      return 'textbox'
    }
    if (/^h[1-6]$/.test(tag)) return 'heading'
    if (tag === 'img') return 'img'
    if (tag === 'canvas') return 'canvas'
    if (tag === 'iframe') return 'iframe'
    if (tag === 'main') return 'main'
    if (tag === 'nav') return 'navigation'
    if (tag === 'header') return 'banner'
    if (tag === 'footer') return 'contentinfo'
    if (tag === 'form') return 'form'
    if (tag === 'ul' || tag === 'ol') return 'list'
    if (tag === 'li') return 'listitem'
    if (tag === 'dialog') return 'dialog'
    if (tag === 'article') return 'article'
    if (tag === 'section' && el.hasAttribute('aria-label')) return 'region'
    return ''
  }
  const nameOf = (el: Element, role: string): string => {
    const aria = el.getAttribute('aria-label')
    if (aria) return clean(aria)
    const by = el.getAttribute('aria-labelledby')
    if (by) return clean(by.split(/\s+/).map((id) => doc.getElementById(id)?.textContent ?? '').join(' '))
    if (role === 'img') return clean(el.getAttribute('alt'))
    if (role === 'iframe') return clean(el.getAttribute('title'))
    if (role === 'textbox' || role === 'searchbox' || role === 'combobox' || role === 'checkbox' || role === 'radio') {
      const id = el.getAttribute('id')
      const lab = (id && doc.querySelector(`label[for="${id}"]`)) || el.closest('label')
      if (lab) return clean(lab.textContent)
      return clean(el.getAttribute('placeholder') ?? el.getAttribute('title') ?? el.getAttribute('name'))
    }
    if (STRUCT.has(role)) return ''
    return clean(el.textContent)
  }
  const ownText = (el: Element, max = 400) => {
    let t = ''
    el.childNodes.forEach((n) => {
      if (n.nodeType === 3) t += n.textContent
    })
    return clean(t, max)
  }
  const stateOf = (el: Element, role: string) => {
    const bits: string[] = []
    const inp = el as HTMLInputElement
    if ((role === 'checkbox' || role === 'radio') && inp.checked) bits.push('checked')
    if (el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-checked') === 'true') bits.push('checked')
    if ((el as HTMLButtonElement).disabled) bits.push('disabled')
    if ((role === 'textbox' || role === 'searchbox') && inp.value) bits.push(inp.type === 'password' ? 'value="••••"' : `value="${clean(inp.value, 40)}"`)
    if (role === 'combobox' && el.tagName === 'SELECT') bits.push(`value="${(el as HTMLSelectElement).value}"`)
    if (role === 'iframe') bits.push('cross-origin: contents not readable')
    if (role === 'canvas') bits.push('no accessible content')
    return bits.length ? ` (${bits.join(', ')})` : ''
  }
  const quote = (s: string) => `"${s.replace(/"/g, '\\"')}"`

  /** One line per element, `role "name" [ref_N]`, indented by structural depth (filter=all). */
  const snapshot = (root: Element, filter: 'visible' | 'interactive' | 'all', maxDepth: number) => {
    const lines: string[] = []
    const walk = (el: Element, depth: number) => {
      const tag = el.tagName.toLowerCase()
      if (tag === 'script' || tag === 'style' || tag === 'template' || tag === 'head') return
      if (filter !== 'all' && isHidden(el)) return
      const role = roleOf(el)
      let line = ''
      if (role && (filter !== 'interactive' || INTERACTIVE.has(role))) {
        const name = nameOf(el, role)
        line = `${role}${name ? ' ' + quote(name) : ''} [${refFor(el)}]${stateOf(el, role)}`
      }
      if (!line && filter !== 'interactive' && !role) {
        const t = ownText(el)
        if (t) line = `text ${quote(t)} [${refFor(el)}]`
      }
      if (line) lines.push(`${filter === 'interactive' ? '' : '  '.repeat(depth)}${line}`)
      // Leaf roles: don't descend (their text is already the name).
      const leaf = role && !STRUCT.has(role) && role !== 'heading'
      if (leaf || depth >= maxDepth) return
      const next = line && STRUCT.has(role) ? depth + 1 : depth
      for (const c of Array.from(el.children)) walk(c, next)
    }
    walk(root, 0)
    return lines
  }

  const describe = (el: Element) => {
    const role = roleOf(el) || el.tagName.toLowerCase()
    const name = nameOf(el, role) || ownText(el)
    return `${role}${name ? ' ' + quote(clean(name, 60)) : ''}`
  }

  /* ---------- acting ---------- */
  const ACTIONABLE = 'a[href],button,input,select,textarea,label,summary,[role=button],[role=link],[role=radio],[role=checkbox],[role=tab],[tabindex]'

  const targetEl = (target: unknown): { el: Element | null; error?: string; at?: string } => {
    const t = target as { type?: string; ref?: string; x?: number; y?: number } | undefined
    if (!t || (t.type !== 'ref' && t.type !== 'coordinate')) return { el: null, error: 'Error: target must be {type:"ref"} or {type:"coordinate"}.' }
    if (t.type === 'ref') {
      const el = resolveRef(String(t.ref))
      return el ? { el } : { el: null, error: `Error: ${t.ref} is stale or not found on the current page. Re-read the page to get fresh references.` }
    }
    const x = Math.round(Number(t.x))
    const y = Math.round(Number(t.y))
    const raw = hit(x, y)
    const el = raw ? raw.closest(ACTIONABLE) ?? raw : null
    return { el, at: `(${x}, ${y})` }
  }

  const fire = (el: Element, type: string) => el.dispatchEvent(new win.MouseEvent(type, { bubbles: true, cancelable: true }))

  const after = (before: string, text: string): string => {
    const now = site().url
    return now !== before ? `${text}\nNavigated to ${now}` : text
  }

  const shot = async (region?: number[]): Promise<string | null> => {
    try {
      const W = 800
      const H = 560
      const clone = doc.documentElement.cloneNode(true) as HTMLElement
      clone.querySelectorAll('script').forEach((s) => s.remove())
      const src = doc.querySelectorAll('canvas')
      const dst = clone.querySelectorAll('canvas')
      src.forEach((c, i) => {
        const img = doc.createElement('img')
        img.setAttribute('src', c.toDataURL())
        img.setAttribute('style', c.getAttribute('style') ?? '')
        img.setAttribute('class', c.getAttribute('class') ?? '')
        img.setAttribute('width', String(c.width))
        img.setAttribute('height', String(c.height))
        dst[i]?.replaceWith(img)
      })
      const si = doc.querySelectorAll('input,select,textarea')
      const di = clone.querySelectorAll('input,select,textarea')
      si.forEach((e, i) => {
        const d = di[i]
        if (!d) return
        const s = e as HTMLInputElement
        if (s.type === 'checkbox' || s.type === 'radio') {
          if (s.checked) d.setAttribute('checked', '')
          else d.removeAttribute('checked')
        } else if (e.tagName === 'SELECT') {
          d.querySelectorAll('option').forEach((o) => (o.value === s.value ? o.setAttribute('selected', '') : o.removeAttribute('selected')))
        } else if (e.tagName === 'TEXTAREA') d.textContent = s.value
        else d.setAttribute('value', s.value)
      })
      clone.querySelectorAll('iframe').forEach((f) => {
        const ph = doc.createElement('div')
        ph.setAttribute('style', (f.getAttribute('style') ?? '') + ';background:#eee;border:1px dashed #bbb')
        ph.setAttribute('class', f.getAttribute('class') ?? '')
        f.replaceWith(ph)
      })
      const xml = new win.XMLSerializer().serializeToString(clone)
      const fullH = Math.max(H, doc.documentElement.scrollHeight)
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><foreignObject x="${-win.scrollX}" y="${-win.scrollY}" width="${W}" height="${fullH}">${xml}</foreignObject></svg>`
      const img = new win.Image()
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
      await img.decode()
      const canvas = doc.createElement('canvas')
      const [x0, y0, x1, y1] = region ?? [0, 0, W, H]
      canvas.width = x1 - x0
      canvas.height = y1 - y0
      const ctx = canvas.getContext('2d')
      if (!ctx) return null
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, x0, y0, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height)
      return canvas.toDataURL('image/png').split(',')[1] ?? null
    } catch {
      return null
    }
  }

  const exec = async (name: string, input: Record<string, unknown>): Promise<ExecResponse> => {
    sync()
    const before = site().url
    const ok = (text: string, image?: string): ExecResponse => {
      sync()
      return { ok: true, text, image, url: site().url, title: site().title }
    }
    const fail = (text: string): ExecResponse => ({ ok: false, text, url: site().url, title: site().title })

    switch (name) {
      case 'read_page': {
        const filter = input.filter === 'interactive' ? 'interactive' : input.filter === 'all' ? 'all' : 'visible'
        const depth = Math.max(1, Number(input.depth ?? 15))
        let root: Element = doc.body
        if (input.ref) {
          const el = resolveRef(String(input.ref))
          if (!el) return fail(`Error: ${input.ref} is stale or not found on the current page. Re-read the page to get fresh references.`)
          root = el
        }
        return ok(snapshot(root, filter, depth).join('\n'))
      }
      case 'find': {
        const words = String(input.query ?? '').toLowerCase().split(/[^a-z0-9$.-]+/).filter((w) => w.length > 1)
        const lines = snapshot(doc.body, 'visible', 50).map((l) => l.trim())
        const scored = lines
          .map((l) => ({ l, s: words.reduce((a, w) => a + (l.toLowerCase().includes(w) ? 1 : 0), 0) }))
          .filter((x) => x.s > 0)
          .sort((a, b) => b.s - a.s)
          .slice(0, 20)
        return ok(scored.length ? scored.map((x) => x.l).join('\n') : 'No matching elements found.')
      }
      case 'get_page_text': {
        const out: string[] = []
        const walk = (el: Element) => {
          const tag = el.tagName.toLowerCase()
          if (tag === 'script' || tag === 'style' || isHidden(el)) return
          const t = ownText(el, 4000)
          if (t) out.push(t)
          if (tag === 'img' && el.getAttribute('alt')) out.push(`[image: ${clean(el.getAttribute('alt'), 400)}]`)
          for (const c of Array.from(el.children)) walk(c)
        }
        walk(doc.body)
        return ok(`Title: ${site().title}\nURL: ${site().url}\n\n${out.join('\n')}`)
      }
      case 'left_click':
      case 'double_click':
      case 'triple_click':
      case 'right_click':
      case 'middle_click': {
        const { el, error, at } = targetEl(input.target)
        if (error) return fail(error)
        if (!el) return ok(`Clicked at ${at}: nothing there.`)
        if (name === 'right_click') {
          fire(el, 'contextmenu')
          return ok(`Right-clicked ${describe(el)}`)
        }
        ;(el as HTMLElement).focus?.()
        const times = name === 'double_click' ? 2 : name === 'triple_click' ? 3 : 1
        for (let i = 0; i < times; i++) (el as HTMLElement).click()
        if (times === 2) fire(el, 'dblclick')
        return ok(after(before, `Clicked ${describe(el)}${at ? ` at ${at}` : ''}`))
      }
      case 'hover': {
        const { el, error, at } = targetEl(input.target)
        if (error) return fail(error)
        if (!el) return ok(`Hovered at ${at}: nothing there.`)
        fire(el, 'mouseover')
        return ok(`Hovered ${describe(el)}`)
      }
      case 'type': {
        const el = doc.activeElement as HTMLInputElement | null
        if (!el || !('value' in el) || el === (doc.body as unknown)) return fail('Error: no focused text field to type into.')
        el.value = (el.value ?? '') + String(input.text ?? '')
        el.dispatchEvent(new win.Event('input', { bubbles: true }))
        return ok(el.type === 'password' ? 'Typed into a password field' : `Typed ${quote(String(input.text ?? ''))}`)
      }
      case 'key': {
        const keys = String(input.text ?? '').split(/\s+/).filter(Boolean)
        const repeat = Math.min(100, Math.max(1, Number(input.repeat ?? 1)))
        for (let r = 0; r < repeat; r++) {
          for (const k of keys) {
            const el = doc.activeElement as HTMLInputElement | null
            if (k === 'Enter') {
              const form = el?.closest?.('form')
              const btn = form?.querySelector('button[type=submit],button:not([type]),input[type=submit]') as HTMLElement | null
              if (btn) btn.click()
              else if (el && el !== (doc.body as unknown)) (el as HTMLElement).click()
            } else if (k === 'Backspace' && el && 'value' in el) {
              el.value = el.value.slice(0, -1)
              el.dispatchEvent(new win.Event('input', { bubbles: true }))
            } else if (/^(ctrl|cmd|meta)\+a$/i.test(k) && el && 'select' in el) {
              el.select()
            }
            el?.dispatchEvent(new win.KeyboardEvent('keydown', { key: k, bubbles: true }))
          }
        }
        return ok(after(before, `Pressed ${keys.join(' ')}${repeat > 1 ? ` ×${repeat}` : ''}`))
      }
      case 'form_input': {
        const t = input.target as { type?: string; ref?: string } | undefined
        if (t?.type !== 'ref') return fail('Error: form_input requires a ref target.')
        const el = resolveRef(String(t.ref)) as HTMLInputElement | null
        if (!el) return fail(`Error: ${t.ref} is stale or not found on the current page. Re-read the page to get fresh references.`)
        const v = input.value
        if (el.type === 'checkbox') el.checked = v === true || v === 'true'
        else if (el.type === 'radio') {
          if (v === true || v === 'true' || String(v) === el.value) el.click()
        } else if (el.tagName === 'SELECT') {
          const sel = el as unknown as HTMLSelectElement
          const opt = Array.from(sel.options).find((o) => o.value === String(v) || clean(o.textContent) === String(v))
          if (!opt) return fail(`Error: no option ${quote(String(v))} in ${describe(el)}.`)
          sel.value = opt.value
        } else if ('value' in el) el.value = String(v ?? '')
        else return fail(`Error: ${describe(el)} is not a form field.`)
        el.dispatchEvent(new win.Event('input', { bubbles: true }))
        el.dispatchEvent(new win.Event('change', { bubbles: true }))
        return ok(el.type === 'password' ? `Set ${describe(el)}` : `Set ${describe(el)} to ${quote(String(v))}`)
      }
      case 'scroll': {
        const dir = String(input.scroll_direction ?? 'down')
        const amt = Math.min(10, Math.max(1, Number(input.scroll_amount ?? 3))) * 100
        win.scrollBy?.(dir === 'left' ? -amt : dir === 'right' ? amt : 0, dir === 'up' ? -amt : dir === 'down' ? amt : 0)
        return ok(`Scrolled ${dir}`)
      }
      case 'scroll_to': {
        const t = input.target as { ref?: string } | undefined
        const el = resolveRef(String(t?.ref))
        if (!el) return fail(`Error: ${t?.ref} is stale or not found on the current page. Re-read the page to get fresh references.`)
        ;(el as HTMLElement).scrollIntoView?.({ block: 'center' })
        return ok(`Scrolled ${describe(el)} into view`)
      }
      case 'navigate': {
        const url = String(input.url ?? '')
        if (url === 'back' || url === 'forward') {
          const i = hIndex + (url === 'back' ? -1 : 1)
          if (i < 0 || i >= history.length) return fail(`Error: cannot go ${url}: no history.`)
          hIndex = i
          site().go(history[i])
          return ok(`Navigated ${url} to ${site().url}`)
        }
        if (url === 'reload') {
          site().go(site().url)
          return ok(`Reloaded ${site().url}`)
        }
        if (!/^https?:\/\//i.test(url)) return fail('Error: Navigation refused. Only http and https URLs are allowed.')
        site().go(url)
        return ok(`Navigated to ${site().url}`)
      }
      case 'screenshot':
      case 'zoom': {
        const img = await shot(name === 'zoom' ? (input.region as number[]) : undefined)
        return img ? ok('', img) : ok('[screenshot unavailable in this environment]')
      }
      case 'wait':
        return ok(`Waited ${Number(input.duration ?? 0)}s`)
      case 'list_tabs':
        return ok(`Available tabs:\n* tab-1: ${site().title} (${site().url})`)
      case 'new_tab':
      case 'switch_tab':
      case 'close_tab':
        return fail('Error: this simulated browser has a single tab.')
      default:
        return fail(`Error: ${name} is not simulated in this lab.`)
    }
  }

  /* ---------- extra ops for the labs ---------- */
  const rectOf = (target: unknown) => {
    const { el } = targetEl(target)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: r.left, y: r.top, w: r.width, h: r.height, label: describe(el) }
  }

  /** A cacheable description of an element, for deterministic replay (Experiment 4). */
  const selectorOf = (ref: string) => {
    const el = resolveRef(ref)
    if (!el) return null
    const role = roleOf(el)
    return { testid: el.getAttribute('data-testid'), role, name: nameOf(el, role) }
  }

  const actSelector = (sel: { testid?: string | null; role: string; name: string }, action: string, value?: unknown) => {
    sync()
    let el: Element | null = null
    let via = ''
    if (sel.testid) {
      el = doc.querySelector(`[data-testid="${sel.testid}"]`)
      if (el) via = 'testid'
    }
    if (!el) {
      el = Array.from(doc.body.querySelectorAll('*')).find((e) => !isHidden(e) && roleOf(e) === sel.role && nameOf(e, sel.role) === sel.name) ?? null
      if (el) via = 'role+name'
    }
    if (!el) return { ok: false, error: `Error: cached selector not found (testid=${sel.testid ?? '—'}, ${sel.role} ${quote(sel.name)}).` }
    const before = site().url
    if (action === 'fill') {
      const inp = el as HTMLInputElement
      if (inp.type === 'radio' || inp.type === 'checkbox') inp.click()
      else inp.value = String(value ?? '')
      inp.dispatchEvent(new win.Event('change', { bubbles: true }))
    } else (el as HTMLElement).click()
    sync()
    return { ok: true, via, text: after(before, `${action === 'fill' ? 'Filled' : 'Clicked'} ${describe(el)} via ${via}`) }
  }

  type MC = {
    getTools: () => Promise<{ name: string; description: string; inputSchema?: string | object; annotations?: object }[]>
    executeTool: (tool: unknown, input?: object) => Promise<string>
  }
  const mc = () => (doc as unknown as { modelContext?: MC }).modelContext

  const handle = async (req: AgentRequest): Promise<unknown> => {
    const a = req.args ?? {}
    switch (req.op) {
      case 'exec':
        return exec(String(a.name), (a.input as Record<string, unknown>) ?? {})
      case 'rect':
        return rectOf(a.target)
      case 'state':
        return site().state()
      case 'url':
        return { url: site().url, title: site().title }
      case 'focused': {
        const el = doc.activeElement
        const form = el && el !== doc.body ? el.closest('form') : null
        const btn = form?.querySelector('button[type=submit],button:not([type]),input[type=submit]') ?? null
        return { label: btn ? describe(btn) : el && el !== doc.body ? describe(el) : null, inForm: !!form }
      }
      case 'set_net':
        allow = Array.isArray(a.allow) ? (a.allow as string[]) : null
        return { ok: true }
      case 'selector_of':
        return selectorOf(String(a.ref))
      case 'act_selector':
        return actSelector(a.sel as { testid?: string; role: string; name: string }, String(a.action ?? 'click'), a.value)
      case 'webmcp_list': {
        const m = mc()
        if (!m) return { error: 'This page does not expose document.modelContext.' }
        const tools = await m.getTools()
        return {
          tools: tools.map((t) => ({
            name: t.name,
            description: t.description,
            inputSchema: typeof t.inputSchema === 'string' ? JSON.parse(t.inputSchema) : t.inputSchema,
            annotations: t.annotations,
          })),
        }
      }
      case 'webmcp_call': {
        const m = mc()
        if (!m) return { error: 'This page does not expose document.modelContext.' }
        const tools = await m.getTools()
        const tool = tools.find((t) => t.name === a.name)
        if (!tool) return { error: `NotFoundError: no tool named ${a.name}` }
        try {
          return { result: await m.executeTool(tool, (a.input as object) ?? {}) }
        } catch (e) {
          return { error: `${(e as Error).name}: ${(e as Error).message}` }
        }
      }
    }
    return { error: `unknown op ${req.op}` }
  }

  // Inside a frame: answer RPCs from the host page. The host filters by event.source.
  // Which document this is, so the host can ignore messages from a frame's previous document.
  const docId = (win as unknown as { __docId?: number }).__docId ?? 0
  if (win.parent && win.parent !== win) {
    win.addEventListener('message', (e: MessageEvent) => {
      const d = e.data as { __bu?: number; op?: AgentRequest['op']; args?: Record<string, unknown> }
      if (typeof d?.__bu !== 'number' || !d.op) return
      handle({ op: d.op, args: d.args }).then(
        (res) => win.parent.postMessage({ __bu: d.__bu, doc: docId, res }, '*'),
        (err) => win.parent.postMessage({ __bu: d.__bu, doc: docId, res: { error: String(err) } }, '*'),
      )
    })
    win.parent.postMessage({ __bu: 'ready', doc: docId }, '*')
  }

  const api = { handle, exec }
  ;(win as unknown as { __agent?: typeof api }).__agent = api
  return api
}

export type AgentHandle = ReturnType<typeof installAgent>
