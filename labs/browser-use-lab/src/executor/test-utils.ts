/**
 * Test harness: loads a site's real srcdoc (the exact string the browser frame gets, serialized
 * functions and all) into happy-dom with script evaluation on, and returns a `Page` over the agent.
 */
import { Window } from 'happy-dom'
import type { AgentHandle } from './agent'
import { siteHtml, type Page, type SiteId } from './frame-bridge'
import type { ShopConfig } from '../sites/shop'

/**
 * happy-dom has no layout engine. Our sites use absolute px positioning (`left/top/width/height`
 * inline), so we can hit-test from inline styles: sum each ancestor's left/top, deepest match wins.
 */
function layoutHit(doc: Document) {
  const px = (v: string) => (v.endsWith('px') ? parseFloat(v) : NaN)
  return (x: number, y: number): Element | null => {
    let best: Element | null = null
    for (const el of Array.from(doc.body.querySelectorAll<HTMLElement>('*'))) {
      const w = px(el.style.width)
      const h = px(el.style.height)
      if (isNaN(w) || isNaN(h)) continue
      let left = 0
      let top = 0
      for (let p: HTMLElement | null = el; p && p !== doc.body; p = p.parentElement) {
        left += px(p.style.left) || 0
        top += px(p.style.top) || 0
      }
      if (x >= left && x < left + w && y >= top && y < top + h) best = el
    }
    return best
  }
}

export function loadSite(site: SiteId, cfg: ShopConfig = {}) {
  const win = new Window({
    url: 'about:blank',
    width: 800,
    height: 560,
    settings: { enableJavaScriptEvaluation: true, suppressInsecureJavaScriptEnvironmentWarning: true, navigation: { disableChildFrameNavigation: true } },
  } as ConstructorParameters<typeof Window>[0])
  win.document.write(siteHtml(site, cfg))
  const doc = win.document as unknown as Document
  ;(doc as { elementFromPoint: (x: number, y: number) => Element | null }).elementFromPoint = layoutHit(doc)
  const agent = (win as unknown as { __agent?: AgentHandle }).__agent
  if (!agent) throw new Error('agent did not install: the serialized site or agent threw')
  const page: Page = { call: (op, args) => agent.handle({ op, args }) as Promise<never> }
  return { win, page, doc }
}
