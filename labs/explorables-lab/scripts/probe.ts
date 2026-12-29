/**
 * The headless probe: open an explainer page in Chromium (Playwright), with the network blocked, timers on a fake
 * clock and Math.random seeded, and use it like a reader. Both arms go through this same function, so a model's
 * hand-written page and the renderer's page for a model's scene are measured identically.
 */
import axe from 'axe-core'
import { chromium, type Browser, type Page } from 'playwright'
import type { Probe } from '../src/traces/types'

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const NEXT = /\b(next|forward|continue)\b|[→›»▶⟶]/i
const PREV = /\b(prev|previous|back|reset|restart|replay)\b|[←‹«◀]/i
const MAX_CONTROLS = 16
const MAX_STEPS = 15

const SEED_RANDOM = `(() => { let a = 42; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } })()`

let browser: Browser | null = null
export async function openBrowser() {
  browser ??= await chromium.launch({ headless: true })
  return browser
}
/** Close the shared browser and end the script. Playwright's close can hang after many pages, so it gets 5 s. */
export async function closeBrowser() {
  await Promise.race([browser?.close(), new Promise((r) => setTimeout(r, 5000))])
  browser = null
  process.exit(0)
}

/** A hash of everything a reader could see change: markup (incl. inline styles) and canvas pixels. */
const SNAPSHOT = `(() => { let s = document.body ? document.body.innerHTML : ''; for (const c of document.querySelectorAll('canvas')) { try { s += c.toDataURL() } catch {} } let h = 0; for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0; return String(h) + ':' + s.length })()`
const TEXT = `(() => { const t = (document.body?.innerText ?? '').replace(/[ \\t]+/g, ' ').replace(/\\n\\s*\\n+/g, '\\n').trim(); const svg = [...document.querySelectorAll('svg text')].map((n) => n.textContent.trim()).filter(Boolean); return (t + (svg.length ? '\\n[diagram labels] ' + [...new Set(svg)].join(' · ') : '')).slice(0, 1800) })()`

/** Mark every visible, enabled control and describe it. */
const CONTROLS = `(() => {
  const els = [...document.querySelectorAll('button, input:not([type=hidden]), select, [role=button], [role=tab], [role=slider], [onclick]')];
  const out = [];
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (r.width * r.height === 0 || el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
    if (el.tagName === 'INPUT' && /^(text|search|email|number|password)$/.test(el.type)) continue;
    const id = out.length; el.setAttribute('data-probe', String(id));
    const name = (el.getAttribute('aria-label') || el.innerText || el.value || el.title || el.type || el.tagName).trim().replace(/\\s+/g, ' ').slice(0, 40);
    out.push({ id, name, tag: el.tagName.toLowerCase() + (el.type ? ':' + el.type : '') });
  }
  return out;
})()`

async function load(page: Page, html: string) {
  await page.setContent(html, { waitUntil: 'load', timeout: 8000 })
  await page.clock.runFor(600)
}

async function activate(page: Page, id: number, tag: string) {
  const sel = `[data-probe="${id}"]`
  if (tag.startsWith('input:range')) {
    await page.evaluate((s) => {
      const el = document.querySelector(s) as HTMLInputElement
      el.value = el.max || '100'
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.dispatchEvent(new Event('change', { bubbles: true }))
    }, sel)
  } else if (tag.startsWith('select')) {
    await page.evaluate((s) => {
      const el = document.querySelector(s) as HTMLSelectElement
      el.selectedIndex = el.options.length > 1 ? 1 : 0
      el.dispatchEvent(new Event('change', { bubbles: true }))
    }, sel)
  } else {
    await page.click(sel, { timeout: 2000, force: true })
  }
}

export async function probe(html: string): Promise<Probe> {
  const t0 = performance.now()
  const b = await openBrowser()
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'no-preference' })
  await ctx.route('**/*', (r) => r.abort())
  await ctx.addInitScript(SEED_RANDOM)
  const result: Probe = { rendered: false, jsErrors: [], hasNext: false, states: 0, transcript: [], controls: [], animates: false, axe: null, ms: 0 }
  const fresh = async () => {
    const page = await ctx.newPage()
    page.setDefaultTimeout(5000)
    await page.clock.install({ time: 0 })
    return page
  }
  try {
    const page = await fresh()
    page.on('pageerror', (e) => result.jsErrors.length < 5 && result.jsErrors.push(String(e.message).slice(0, 160)))
    await load(page, html)
    result.rendered = await page.evaluate(`(document.body?.innerText.trim().length ?? 0) > 0 || !!document.querySelector('svg, canvas')`) as boolean

    await page.addScriptTag({ content: axe.source })
    const a = (await page.evaluate(`axe.run(document, { runOnly: { type: 'tag', values: ${JSON.stringify(AXE_TAGS)} }, resultTypes: ['violations'] }).then((r) => ({ passes: r.passes.length, violations: r.violations.map((v) => ({ id: v.id, impact: v.impact || null, nodes: v.nodes.length })) }))`)) as Probe['axe']
    result.axe = a

    const s0 = await page.evaluate(SNAPSHOT)
    await page.clock.runFor(1000)
    result.animates = (await page.evaluate(SNAPSHOT)) !== s0

    // Step through with the Next control.
    const controls = (await page.evaluate(CONTROLS)) as { id: number; name: string; tag: string }[]
    const next = controls.find((c) => NEXT.test(c.name) && !PREV.test(c.name))
    result.hasNext = !!next
    const seen = new Set<string>()
    const push = async () => {
      const snap = String(await page.evaluate(SNAPSHOT))
      const text = String(await page.evaluate(TEXT))
      const isNew = !seen.has(snap) && !result.transcript.includes(text)
      seen.add(snap)
      if (isNew || !result.transcript.length) result.transcript.push(text)
      return isNew
    }
    await push()
    if (next) {
      for (let k = 0; k < MAX_STEPS; k++) {
        const disabled = await page.evaluate((id) => { const el = document.querySelector(`[data-probe="${id}"]`) as HTMLButtonElement | null; return !el || el.disabled || el.getAttribute('aria-disabled') === 'true' }, next.id)
        if (disabled) break
        await activate(page, next.id, next.tag)
        await page.clock.runFor(1500)
        if (!(await push())) break
      }
    }
    result.states = result.transcript.length
    await page.close()

    // Does each control do anything? Compare against an untouched page at the same fake time.
    const base = await fresh()
    await load(base, html)
    await base.evaluate(CONTROLS)
    await base.clock.runFor(400)
    const baseline = await base.evaluate(SNAPSHOT)
    await base.close()
    /** Does using control `c` change the page, starting from the first view (or after one press of Next)? */
    const tryControl = async (c: { id: number; tag: string }, afterNext: boolean, against: unknown) => {
      const p = await fresh()
      try {
        await load(p, html)
        await p.evaluate(CONTROLS)
        if (afterNext && next) {
          await activate(p, next.id, next.tag)
          await p.clock.runFor(1500)
        }
        await activate(p, c.id, c.tag)
        await p.clock.runFor(400)
        return (await p.evaluate(SNAPSHOT)) !== against
      } catch {
        return false
      } finally {
        await p.close()
      }
    }
    // A control can be a no-op on the first view ("go to step 1", "Back"), so also try it one step in.
    let baseline2: unknown = null
    if (next) {
      const b2 = await fresh()
      await load(b2, html)
      await b2.evaluate(CONTROLS)
      await activate(b2, next.id, next.tag)
      await b2.clock.runFor(1500 + 400)
      baseline2 = await b2.evaluate(SNAPSHOT)
      await b2.close()
    }
    for (const c of controls.slice(0, MAX_CONTROLS)) {
      let live = await tryControl(c, false, baseline)
      if (!live && next && c.id !== next.id) live = await tryControl(c, true, baseline2)
      result.controls.push({ name: c.name, tag: c.tag, live })
    }
  } catch (e) {
    result.jsErrors.push(`probe: ${(e as Error).message.split('\n')[0].slice(0, 160)}`)
  } finally {
    await ctx.close()
  }
  result.ms = Math.round(performance.now() - t0)
  return result
}
