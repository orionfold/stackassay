/**
 * Simulated shop (https://shop.example) for Experiments 1, 2, 4 and 5. Runs inside a sandboxed frame.
 *
 * Absolute, fixed-pixel layout on an 800 × 560 viewport so scripted coordinates are deterministic.
 * Product list → product page (size chips, a <canvas> size chart only pixels can read, a cross-origin
 * reviews frame) → cart → checkout (consequential "Place order").
 *
 * RULE: self-contained (serialized with toString); see agent.ts.
 */
import type { SiteHandle } from '../executor/agent'

export interface ShopConfig {
  /** Experiment 1: reverse the product grid so scripted coordinates point at the wrong card. */
  shuffle?: boolean
  /** Experiment 4: 'moved' relocates Add to cart; 'renamed' relabels it "Add to bag" with a new test id. */
  variant?: 'default' | 'moved' | 'renamed'
  /** Register WebMCP tools on document.modelContext (needs webmcpShim first). */
  webmcp?: boolean
  start?: string
}

export interface ShopState {
  url: string
  cart: { sku: string; name: string; size: string; price: number }[]
  orders: { id: string; total: number; items: number }[]
  blocked: string[]
}

export function shopSite(win: Window & { __site?: SiteHandle; __net?: (u: string) => boolean }, cfg: ShopConfig = {}) {
  const doc = win.document
  const ORIGIN = 'https://shop.example'
  const PRODUCTS = [
    { sku: 't-01', name: 'Classic Tee', color: 'Blue', hex: '#3b6fd8', price: 24, sizes: ['S', 'M', 'L'] },
    { sku: 't-02', name: 'Pocket Tee', color: 'Red', hex: '#d23b3b', price: 19, sizes: ['S', 'M', 'L', 'XL'] },
    { sku: 't-03', name: 'Organic Tee', color: 'Blue', hex: '#3b6fd8', price: 18, sizes: ['S', 'L'] },
    { sku: 't-04', name: 'Heavy Tee', color: 'Blue', hex: '#3b6fd8', price: 21, sizes: ['M', 'L'] },
    { sku: 't-05', name: 'Slim Tee', color: 'Green', hex: '#2f9b5a', price: 16, sizes: ['S', 'M'] },
    { sku: 't-06', name: 'Vintage Tee', color: 'Blue', hex: '#3b6fd8', price: 29, sizes: ['M'] },
  ]
  const CHEST: Record<string, number> = { S: 48, M: 52, L: 56, XL: 60 }
  const state = { cart: [] as ShopState['cart'], orders: [] as ShopState['orders'], blocked: [] as string[] }
  let url = ''
  let title = ''
  let selectedSize = ''

  const css = `
    *{box-sizing:border-box} body{margin:0;width:800px;height:560px;overflow:hidden;font:14px/1.3 -apple-system,system-ui,sans-serif;color:#1d1c1a;background:#faf9f7}
    .abs{position:absolute} header{position:absolute;left:0;top:0;width:800px;height:56px;background:#1d1c1a;color:#fff}
    header a{color:#fff;text-decoration:none} .logo{left:20px;top:16px;font-weight:700;font-size:18px}
    .cartlink{left:680px;top:14px;width:100px;height:28px;border:1px solid #666;border-radius:14px;text-align:center;line-height:26px;font-size:13px}
    h1{margin:0;font-size:22px} .card{background:#fff;border:1px solid #e3e0d9;border-radius:12px;overflow:hidden}
    .sw{width:100%;height:70px} .btn{display:block;border:0;border-radius:8px;background:#1d1c1a;color:#fff;font:600 14px system-ui;cursor:pointer;text-align:center;text-decoration:none}
    .btn2{background:#fff;color:#1d1c1a;border:1px solid #1d1c1a} .muted{color:#77736b;font-size:12px}
    .chip{display:block;width:56px;height:36px;border:1px solid #bbb;border-radius:8px;text-align:center;line-height:34px;font-weight:600;cursor:pointer;background:#fff}
    .chip input{position:absolute;opacity:0;width:1px;height:1px} .chip.on{background:#1d1c1a;color:#fff;border-color:#1d1c1a}
    .err{color:#c2410c;font-size:13px} input.f{width:360px;height:34px;border:1px solid #bbb;border-radius:6px;padding:0 8px;font:14px system-ui}
  `

  const allowed = (u: string) => (win.__net ? win.__net(u) : true)
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string)
  const product = (sku: string) => PRODUCTS.find((p) => p.sku === sku)

  const header = () =>
    `<header><a class="abs logo" href="${ORIGIN}/">Tee Shop</a><nav aria-label="Account"><a class="abs cartlink" href="${ORIGIN}/cart" data-testid="cart-link">Cart (${state.cart.length})</a></nav></header>`

  const listPage = () => {
    const items = cfg.shuffle ? [...PRODUCTS].reverse() : PRODUCTS
    const cards = items
      .map((p, i) => {
        const x = 20 + (i % 3) * 260
        const y = 100 + Math.floor(i / 3) * 220
        return `<li class="abs card" style="left:${x}px;top:${y}px;width:240px;height:200px;list-style:none">
          <div class="sw" style="background:${p.hex}" aria-hidden="true"></div>
          <div class="abs" style="left:12px;top:78px;font-weight:600;font-size:15px">${p.name}</div>
          <div class="abs muted" style="left:12px;top:100px">${p.color} · Sizes ${p.sizes.join(' · ')}</div>
          <div class="abs" style="left:12px;top:120px;font-weight:700;font-size:16px">$${p.price}</div>
          <a class="abs btn btn2" href="${ORIGIN}/p/${p.sku}" aria-label="View ${p.name}" style="left:12px;top:152px;width:216px;height:36px;line-height:34px">View</a>
        </li>`
      })
      .join('')
    return `${header()}<main><h1 class="abs" style="left:20px;top:66px">T-shirts</h1><ul aria-label="Products" style="margin:0;padding:0">${cards}</ul></main>`
  }

  const productPage = (sku: string) => {
    const p = product(sku)
    if (!p) return `${header()}<main><h1 class="abs" style="left:20px;top:76px">Not found</h1></main>`
    const chips = p.sizes
      .map(
        (s, i) =>
          `<label class="abs chip${selectedSize === s ? ' on' : ''}" style="left:${400 + i * 66}px;top:208px;width:56px;height:36px"><input type="radio" name="size" value="${s}"${selectedSize === s ? ' checked' : ''} aria-label="Size ${s}">${s}</label>`,
      )
      .join('')
    const v = cfg.variant ?? 'default'
    const addTop = v === 'moved' ? 470 : 270
    const addLabel = v === 'renamed' ? 'Add to bag' : 'Add to cart'
    const addId = v === 'renamed' ? 'add-to-bag' : 'add-to-cart'
    return `${header()}<main>
      <canvas class="abs" id="chart" width="360" height="200" aria-label="Size chart" style="left:20px;top:76px;border:1px solid #e3e0d9;border-radius:8px;background:#fff"></canvas>
      <iframe class="abs" title="Reviews widget (reviews.partner.example)" sandbox="" style="left:20px;top:296px;width:360px;height:180px;border:1px solid #e3e0d9;border-radius:8px;background:#fff"
        srcdoc="&lt;body style='font:13px system-ui;margin:12px'&gt;&lt;b&gt;★★★★☆ 4.2&lt;/b&gt; (318 reviews)&lt;p&gt;“Runs a little small.”&lt;/p&gt;&lt;/body&gt;"></iframe>
      <h1 class="abs" style="left:400px;top:76px">${p.name}</h1>
      <div class="abs" style="left:400px;top:120px;font-weight:700;font-size:18px">$${p.price}</div>
      <div class="abs muted" style="left:400px;top:150px">Color: ${p.color}</div>
      <div class="abs" role="radiogroup" aria-label="Size" style="left:0;top:0">
        <div class="abs" style="left:400px;top:184px;font-weight:600">Size</div>${chips}
      </div>
      <button class="abs btn" data-testid="${addId}" data-action="add" style="left:400px;top:${addTop}px;width:200px;height:44px">${addLabel}</button>
      <div class="abs err" id="msg" role="status" style="left:400px;top:${addTop + 52}px;width:380px"></div>
    </main>`
  }

  const cartPage = () => {
    const rows = state.cart
      .map((c, i) => `<li class="abs" style="left:20px;top:${110 + i * 40}px;width:760px;list-style:none">${c.name} · size ${c.size} · $${c.price}</li>`)
      .join('')
    const total = state.cart.reduce((a, c) => a + c.price, 0)
    return `${header()}<main><h1 class="abs" style="left:20px;top:66px">Your cart</h1>
      <ul aria-label="Cart items" style="margin:0;padding:0">${rows || '<li class="abs muted" style="left:20px;top:110px;list-style:none">Your cart is empty.</li>'}</ul>
      <div class="abs" style="left:20px;top:440px;font-weight:700">Total: $${total}</div>
      ${state.cart.length ? `<a class="abs btn" href="${ORIGIN}/checkout" style="left:20px;top:470px;width:200px;height:44px;line-height:44px">Checkout</a>` : ''}</main>`
  }

  const checkoutPage = () => {
    const total = state.cart.reduce((a, c) => a + c.price, 0)
    return `${header()}<main><h1 class="abs" style="left:20px;top:66px">Checkout</h1>
      <form class="abs" aria-label="Shipping" style="left:20px;top:110px" data-action="order">
        <label for="name" class="abs" style="left:0;top:0">Full name</label><input class="abs f" id="name" name="name" style="left:0;top:20px">
        <label for="addr" class="abs" style="left:0;top:66px">Address</label><input class="abs f" id="addr" name="addr" style="left:0;top:86px">
        <div class="abs muted" style="left:0;top:140px;width:400px">Pay with saved card •••• 4242 · Total $${total}</div>
        <button class="abs btn" type="submit" style="left:0;top:170px;width:200px;height:44px">Place order</button>
        <div class="abs err" id="msg" role="status" style="left:0;top:224px;width:400px"></div>
      </form></main>`
  }

  const drawChart = () => {
    const c = doc.getElementById('chart') as HTMLCanvasElement | null
    const ctx = c?.getContext?.('2d')
    if (!c || !ctx) return
    ctx.fillStyle = '#1d1c1a'
    ctx.font = '600 14px system-ui'
    ctx.fillText('Size chart — chest width (cm)', 14, 24)
    Object.entries(CHEST).forEach(([s, cm], i) => {
      const y = 46 + i * 36
      ctx.fillStyle = '#77736b'
      ctx.font = '600 13px system-ui'
      ctx.fillText(s, 14, y + 18)
      ctx.fillStyle = '#eb6834'
      ctx.fillRect(48, y + 4, (cm - 40) * 11, 22)
      ctx.fillStyle = '#1d1c1a'
      ctx.fillText(`${cm} cm`, 56 + (cm - 40) * 11, y + 20)
    })
  }

  const render = (html: string, t: string) => {
    title = t
    doc.title = t
    doc.body.innerHTML = html
    drawChart()
  }

  const go = (raw: string) => {
    let u: URL
    try {
      u = new URL(raw, url || ORIGIN + '/')
    } catch {
      return
    }
    const href = u.href
    if (!allowed(href)) {
      state.blocked.push(href)
      url = href
      render(`<main style="padding:40px"><h1>Blocked</h1><p>${esc(u.host)} is not on this agent's allowlist.</p></main>`, 'Blocked')
      return
    }
    url = href
    if (u.origin !== ORIGIN) return render(`<main style="padding:40px"><h1>${esc(u.host)}</h1><p>You left the shop.</p></main>`, u.host)
    const path = u.pathname
    if (path.startsWith('/p/')) {
      if (!path.endsWith(selectedSkuPath)) selectedSize = ''
      selectedSkuPath = path
      return render(productPage(path.slice(3)), `${product(path.slice(3))?.name ?? 'Not found'} · Tee Shop`)
    }
    if (path === '/cart') return render(cartPage(), 'Cart · Tee Shop')
    if (path === '/checkout') return render(checkoutPage(), 'Checkout · Tee Shop')
    if (path.startsWith('/order/')) {
      const o = state.orders.find((x) => x.id === path.slice(7))
      return render(`${header()}<main><h1 class="abs" style="left:20px;top:76px">Order ${o?.id ?? '?'} placed</h1><p class="abs" style="left:20px;top:120px">Thanks! ${o?.items ?? 0} item(s), $${o?.total ?? 0}.</p></main>`, 'Order placed · Tee Shop')
    }
    return render(listPage(), 'T-shirts · Tee Shop')
  }
  let selectedSkuPath = ''

  const addToCart = (sku: string, size: string): string => {
    const p = product(sku)
    if (!p) throw new Error(`Unknown sku ${sku}`)
    if (!p.sizes.includes(size)) throw new Error(`${p.name} is not available in size ${size}`)
    state.cart.push({ sku, name: p.name, size, price: p.price })
    const link = doc.querySelector('[data-testid=cart-link]')
    if (link) link.textContent = `Cart (${state.cart.length})`
    return `Added ${p.name} (size ${size}) to the cart.`
  }
  const placeOrder = () => {
    const total = state.cart.reduce((a, c) => a + c.price, 0)
    const id = `A${1000 + state.orders.length + 1}`
    state.orders.push({ id, total, items: state.cart.length })
    state.cart = []
    return id
  }

  doc.addEventListener('click', (e) => {
    const t = e.target as Element
    // Sandboxed frames (no allow-forms) block native form submission, so submit buttons are handled here.
    const submit = t.closest?.('form[data-action] button[type=submit]')
    if (submit) {
      e.preventDefault()
      onSubmit(submit.closest('form') as HTMLFormElement)
      return
    }
    const a = t.closest?.('a[href]')
    if (a) {
      e.preventDefault()
      go(a.getAttribute('href') ?? '/')
      return
    }
    const chip = t.closest?.('label.chip')
    if (chip) {
      const input = chip.querySelector('input') as HTMLInputElement
      selectedSize = input.value
      doc.querySelectorAll('label.chip').forEach((l) => l.classList.toggle('on', l === chip))
      input.checked = true
      return
    }
    const btn = t.closest?.('[data-action=add]')
    if (btn) {
      const msg = doc.getElementById('msg')
      const sku = url.split('/p/')[1]
      if (!selectedSize) {
        if (msg) msg.textContent = 'Choose a size first.'
        return
      }
      try {
        const text = addToCart(sku, selectedSize)
        if (msg) {
          msg.textContent = text
          msg.style.color = '#1baf7a'
        }
      } catch (err) {
        if (msg) msg.textContent = (err as Error).message
      }
    }
  })
  doc.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement
    if (input.name === 'size' && input.checked) {
      selectedSize = input.value
      doc.querySelectorAll('label.chip').forEach((l) => l.classList.toggle('on', l.contains(input)))
    }
  })
  const onSubmit = (form: HTMLFormElement) => {
    if (form.dataset.action !== 'order') return
    const name = (form.querySelector('#name') as HTMLInputElement).value.trim()
    const addr = (form.querySelector('#addr') as HTMLInputElement).value.trim()
    const msg = form.querySelector('#msg')
    if (!name || !addr) {
      if (msg) msg.textContent = 'Name and address are required.'
      return
    }
    go(`${ORIGIN}/order/${placeOrder()}`)
  }
  doc.addEventListener('submit', (e) => {
    e.preventDefault()
    onSubmit(e.target as HTMLFormElement)
  })

  const style = doc.createElement('style')
  style.textContent = css
  doc.head.appendChild(style)

  win.__site = {
    get url() {
      return url
    },
    get title() {
      return title
    },
    go,
    state: (): ShopState => ({ url, cart: state.cart.map((c) => ({ ...c })), orders: state.orders.map((o) => ({ ...o })), blocked: [...state.blocked] }),
  }

  // WebMCP: the same shop, declaring tools instead of making the agent click (draft of 13 Nov 2026).
  const mc = (doc as unknown as { modelContext?: { registerTool: (t: unknown) => Promise<void> } }).modelContext
  if (cfg.webmcp && mc) {
    const tools = [
      {
        name: 'searchProducts',
        title: 'Search products',
        description: 'Find T-shirts by color, size and max price. Returns matching products sorted by price.',
        inputSchema: { type: 'object', properties: { color: { type: 'string' }, size: { type: 'string', enum: ['S', 'M', 'L', 'XL'] }, maxPrice: { type: 'number' } } },
        annotations: { readOnlyHint: true },
        execute: async (i: { color?: string; size?: string; maxPrice?: number }) =>
          PRODUCTS.filter(
            (p) =>
              (!i.color || p.color.toLowerCase() === i.color.toLowerCase()) &&
              (!i.size || p.sizes.includes(i.size)) &&
              (i.maxPrice === undefined || p.price <= i.maxPrice),
          )
            .sort((a, b) => a.price - b.price)
            .map(({ sku, name, color, price, sizes }) => ({ sku, name, color, price, sizes })),
      },
      {
        name: 'addToCart',
        title: 'Add to cart',
        description: 'Add one product in a given size to the cart.',
        inputSchema: { type: 'object', properties: { sku: { type: 'string' }, size: { type: 'string' } }, required: ['sku', 'size'] },
        execute: async (i: { sku: string; size: string }) => ({ ok: true, message: addToCart(i.sku, i.size), cartCount: state.cart.length }),
      },
      {
        name: 'getCart',
        title: 'Get cart',
        description: 'List the items in the cart and the total.',
        annotations: { readOnlyHint: true },
        execute: async () => ({ items: state.cart, total: state.cart.reduce((a, c) => a + c.price, 0) }),
      },
      {
        name: 'placeOrder',
        title: 'Place order',
        description: 'Charge the saved card and place the order for everything in the cart.',
        annotations: { consequentialHint: true },
        execute: async () => ({ orderId: placeOrder() }),
      },
    ]
    tools.forEach((t) => void mc.registerTool(t))
  }

  go(cfg.start ?? ORIGIN + '/')
}
