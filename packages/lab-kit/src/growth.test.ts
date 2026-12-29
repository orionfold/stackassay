import { describe, expect, it, vi } from 'vitest'
import { analyticsScript, ATTRIBUTION_KEY, ATTRIBUTION_TTL_MS, attributionFromLanding, CLOUDFLARE_BEACON, gaIdsFromCookies, INTERNAL_KEY, isInternal, readAttribution, subscribe, subscribeEndpoint } from './growth'

describe('growth slots', () => {
  it('stays inert without a token', () => {
    expect(analyticsScript({})).toBeNull()
    expect(analyticsScript({ VITE_ANALYTICS_TOKEN: '  ' })).toBeNull()
    expect(analyticsScript({ VITE_ANALYTICS_SRC: 'https://example.com/a.js' })).toBeNull()
  })

  it('defaults to the Cloudflare beacon with the token as JSON', () => {
    expect(analyticsScript({ VITE_ANALYTICS_TOKEN: 'abc' })).toEqual({ src: CLOUDFLARE_BEACON, cfBeacon: '{"token":"abc"}' })
  })

  it('lets a build override the beacon URL', () => {
    expect(analyticsScript({ VITE_ANALYTICS_TOKEN: 'abc', VITE_ANALYTICS_SRC: 'https://example.com/a.js' })?.src).toBe('https://example.com/a.js')
  })

  it('posts to the newsletter Worker only when a build names it (ADR 0033)', () => {
    expect(subscribeEndpoint(undefined)).toBeNull()
    expect(subscribeEndpoint('  ')).toBeNull()
    expect(subscribeEndpoint('https://news.example/')).toBe('https://news.example/subscribe')
  })

  it('sends the email and honeypot as JSON and reports the Worker’s error', async () => {
    const calls: { url: string; body: string }[] = []
    const ok = (async (url: string, init: RequestInit) => (calls.push({ url, body: String(init.body) }), new Response('{"ok":true}'))) as typeof fetch
    expect(await subscribe('https://news.example/subscribe', 'a@b.co', '', {}, ok)).toEqual({ ok: true })
    expect(JSON.parse(calls[0].body)).toEqual({ email: 'a@b.co', website: '', topics: ['stories', 'stacks'], attribution: {} })
    await subscribe('https://news.example/subscribe', 'a@b.co', '', { utm_source: 'meta', utm_campaign: 'meta-w3', ref: 'm.facebook.com' }, ok)
    expect(JSON.parse(calls[1].body).attribution).toEqual({ utm_source: 'meta', utm_campaign: 'meta-w3', ref: 'm.facebook.com' })
    // An ask for something the lab does not have yet goes as an interest of its own, beside the form's placement.
    await subscribe('https://news.example/subscribe', 'a@b.co', '', { place: 'want-part-schedule' }, ok, { want: 'part-schedule' })
    expect(JSON.parse(calls[2].body)).toMatchObject({ attribution: { place: 'want-part-schedule' }, interest: { want: 'part-schedule' } })
    const bad = (async () => new Response('{"error":"that does not look like an email address"}', { status: 400 })) as typeof fetch
    expect(await subscribe('https://news.example/subscribe', 'x', '', {}, bad)).toEqual({ ok: false, error: 'that does not look like an email address' })
    const down = (async () => { throw new Error('offline') }) as typeof fetch
    expect((await subscribe('https://news.example/subscribe', 'a@b.co', '', {}, down)).ok).toBe(false)
  })
})

describe('Google Analytics and the enterprise form', () => {
  it('builds the gtag.js URL only for a well-formed GA4 id', async () => {
    const { gaScriptUrl } = await import('./growth')
    expect(gaScriptUrl('G-ABC123XYZ')).toBe('https://www.googletagmanager.com/gtag/js?id=G-ABC123XYZ')
    expect(gaScriptUrl(' G-ABC123XYZ ')).toBe('https://www.googletagmanager.com/gtag/js?id=G-ABC123XYZ')
    expect(gaScriptUrl(undefined)).toBeNull()
    expect(gaScriptUrl('UA-1234-1')).toBeNull()
    expect(gaScriptUrl('G-x"><script>')).toBeNull()
  })

  it('makes track() a no-op until gtag exists, then forwards events', async () => {
    const { track } = await import('./growth')
    const w = globalThis as unknown as { window?: { gtag?: (...a: unknown[]) => void } }
    const had = w.window
    expect(() => track('purchase', { value: 1 })).not.toThrow()
    const calls: unknown[][] = []
    w.window = { gtag: (...a: unknown[]) => void calls.push(a) }
    track('generate_lead', { form: 'enterprise' })
    expect(calls).toEqual([['event', 'generate_lead', { form: 'enterprise' }]])
    w.window = had
  })

  it('holds an event sent before the loader ran and sends it once gtag exists (a page-load event from a mount effect)', async () => {
    const { track, flushTracked } = await import('./growth')
    const w = globalThis as unknown as { window?: { gtag?: (...a: unknown[]) => void } }
    const had = w.window
    w.window = {}
    flushTracked(() => {}) // start from an empty list whatever ran before
    track('view_item_list', { item_list_id: 'stacks' })
    track('select_content', {})
    const calls: unknown[][] = []
    w.window.gtag = (...a: unknown[]) => void calls.push(a)
    expect(calls).toEqual([])
    expect(flushTracked()).toBe(2)
    expect(calls).toEqual([['event', 'view_item_list', { item_list_id: 'stacks' }], ['event', 'select_content', {}]])
    expect(flushTracked()).toBe(0)
    // The list is bounded: a browser that never loads the tag does not grow it without end.
    w.window = {}
    for (let k = 0; k < 50; k++) track('scroll', { k })
    expect(flushTracked(() => {})).toBe(20)
    w.window = had
  })

  it('posts an inquiry to <origin>/contact and reports the Worker’s error', async () => {
    const { contactEndpoint, sendInquiry } = await import('./growth')
    expect(contactEndpoint('https://news.test/')).toBe('https://news.test/contact')
    expect(contactEndpoint('')).toBeNull()
    const seen: { url: string; body: unknown }[] = []
    const ok = (async (url: string, init: RequestInit) => (seen.push({ url, body: JSON.parse(String(init.body)) }), new Response('{"ok":true}'))) as unknown as typeof fetch
    expect(await sendInquiry('https://news.test/contact', { name: 'A', email: 'a@b.co', company: '', message: 'hello there team' }, ok)).toEqual({ ok: true })
    expect(seen[0]).toEqual({ url: 'https://news.test/contact', body: { name: 'A', email: 'a@b.co', company: '', message: 'hello there team', website: '' } })
    // A Stack request carries its topic and the Stacks chosen.
    await sendInquiry('https://news.test/contact', { name: 'A', email: 'a@b.co', company: '', message: 'send a link', topic: 'stack', stacks: ['agent-harnesses'] }, ok)
    expect(seen[1].body).toMatchObject({ topic: 'stack', stacks: ['agent-harnesses'] })
    // A help request from an idea brief carries its topic, so it is not filed as an enterprise inquiry.
    await sendInquiry('https://news.test/contact', { name: 'A', email: 'a@b.co', company: '', message: 'Help building an idea brief: X (ideas/x/).', topic: 'build' }, ok)
    expect(seen[2].body).toMatchObject({ topic: 'build' })
    const bad = (async () => new Response('{"error":"add your name"}', { status: 400 })) as unknown as typeof fetch
    expect(await sendInquiry('https://news.test/contact', { name: '', email: 'a@b.co', company: '', message: 'hello there team' }, bad)).toEqual({ ok: false, error: 'add your name' })
  })
})

describe('attribution (where a buyer came from)', () => {
  it('reads UTM tags and an outside referrer, and nothing from our own pages or a typed visit', () => {
    expect(attributionFromLanding('?utm_source=newsletter&utm_medium=email&utm_campaign=sff&x=1', '', 'stackassay.com')).toEqual({ utm_source: 'newsletter', utm_medium: 'email', utm_campaign: 'sff' })
    expect(attributionFromLanding('', 'https://www.news.ycombinator.com/item?id=1', 'stackassay.com')).toEqual({ ref: 'news.ycombinator.com' })
    expect(attributionFromLanding('', 'https://stackassay.com/stacks/', 'www.stackassay.com')).toBeNull()
    expect(attributionFromLanding('', 'https://licences.stackassay.com/x', 'stackassay.com')).toBeNull()
    expect(attributionFromLanding('?utm_source=', 'not a url', 'stackassay.com')).toBeNull()
    expect(attributionFromLanding(`?utm_term=${'x'.repeat(300)}`, '', 'stackassay.com')?.utm_term).toHaveLength(100)
  })

  it('remembers the last real source for 30 days', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) })
    try {
      store.set(ATTRIBUTION_KEY, JSON.stringify({ utm_source: 'x', ref: 'hn.example', junk: 'y', at: 1000 }))
      expect(readAttribution(1000 + ATTRIBUTION_TTL_MS)).toEqual({ utm_source: 'x', ref: 'hn.example' })
      expect(readAttribution(1001 + ATTRIBUTION_TTL_MS)).toEqual({})
      store.set(ATTRIBUTION_KEY, '{not json')
      expect(readAttribution()).toEqual({})
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('reads GA client and session ids from its cookies, in both session cookie formats', () => {
    const id = 'G-MCNK6L8KJM'
    expect(gaIdsFromCookies('a=1; _ga=GA1.1.89408415.1795206442; _ga_MCNK6L8KJM=GS2.1.s1795210000$o14$g1$t1795210100$j60$l0$h0', id)).toEqual({ ga_cid: '89408415.1795206442', ga_sid: '1795210000' })
    expect(gaIdsFromCookies('_ga_MCNK6L8KJM=GS1.1.1795210000.14.1.1795210100.0.0.0', id)).toEqual({ ga_sid: '1795210000' })
    expect(gaIdsFromCookies('_ga=GA1.1.89408415.1795206442; _ga_OTHER=GS1.1.1.1', id)).toEqual({ ga_cid: '89408415.1795206442' })
    expect(gaIdsFromCookies('_ga=junk', undefined)).toEqual({})
    expect(gaIdsFromCookies('', id)).toEqual({})
  })
})

describe('internal browsers', () => {
  it('turns on with ?internal=1, stays on, and turns off with ?internal=0', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) })
    try {
      expect(isInternal('')).toBe(false)
      expect(isInternal('?internal=1')).toBe(true)
      expect(isInternal('?utm_source=x')).toBe(true)
      expect(store.get(INTERNAL_KEY)).toBe('1')
      expect(isInternal('?internal=0')).toBe(false)
      expect(isInternal('')).toBe(false)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

describe('where a list form was', () => {
  it('keeps only the characters of a page address', async () => {
    const { pagePath } = await import('./growth')
    expect(pagePath('/Stories/Model-Migration-to-Stack/')).toBe('/stories/model-migration-to-stack/')
    expect(pagePath('/signal/a b?email=x@y.io')).toBe('/signal/abemailxyio')
    expect(pagePath('')).toBe('/')
    expect(pagePath('/' + 'a'.repeat(300))).toHaveLength(100)
  })

  it('sends the placement and page with a sign-up and a book request', async () => {
    const { subscribe, requestBook } = await import('./growth')
    const sent: unknown[] = []
    const fetcher = (async (_u: unknown, init?: RequestInit) => {
      sent.push(JSON.parse(String(init?.body)))
      return new Response('{}', { status: 200 })
    }) as typeof fetch
    await subscribe('https://n.test/subscribe', 'a@x.io', '', { place: 'signal-read', page: '/signal/x/' }, fetcher)
    await requestBook('https://n.test/book', 'a@x.io', 'model-migration', '', { utm_source: 'x', place: 'story-book', page: '/stories/y/' }, fetcher)
    expect(sent).toMatchObject([{ attribution: { place: 'signal-read', page: '/signal/x/' } }, { book: 'model-migration', attribution: { utm_source: 'x', place: 'story-book', page: '/stories/y/' } }])
  })
})
